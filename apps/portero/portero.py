#!/usr/bin/env python3
"""Portero: a small guard between an AI agent and your computer.

Claude Code calls it before every tool. It answers allow, ask or deny,
or leaves the question to Claude Code, and writes the decision to a log. No dependencies. Python 3.9 or later.

    portero.py install [folder]   protect a project
    portero.py remove  [folder]   stop protecting it
    portero.py log     [folder]   show the latest decisions
    portero.py check TOOL VALUE   try a decision without an agent
"""
import fnmatch
import json
import os
import re
import shlex
import sys
from datetime import datetime
from pathlib import Path

VERSION = "0.2.0"
RULES_FILE = "portero.json"

DEFAULT_RULES = {
    # Files no agent may read or change, wherever they are.
    "protected": [".env", ".env.*", "*.pem", "*.key", "id_rsa*", "id_ed25519*",
                  ".ssh", ".aws", ".gnupg", ".netrc", ".npmrc"],
    # Files an agent may read, but not change: they control Portero itself.
    "read_only": [RULES_FILE, ".claude", ".git"],
    # Commands that run without asking. The whole command has to match.
    "safe_commands": ["pwd", "git status", "git diff --stat", "git log --oneline"],
    # Commands that are always refused.
    "blocked_commands": ["sudo", "rm -rf", "rm -fr", "git push --force",
                         "git push -f", "mkfs", "diskutil erase"],
    # Tools without side effects that do not touch files.
    "safe_tools": ["TodoWrite"],
    # Other folders the agent may work in, besides the project.
    "folders": [],
    # What to do when a person should decide: "ask", or "defer" to leave it
    # to Claude Code's own permission mode. Denials are the same in both.
    "unsure": "ask",
}

READ_TOOLS = {"Read": "file_path", "Glob": "path", "Grep": "path", "LS": "path"}
WRITE_TOOLS = {"Write": "file_path", "Edit": "file_path", "MultiEdit": "file_path",
               "NotebookEdit": "notebook_path"}
PIPES = re.compile(r"\|\s*(?:env\s+)?(?:\S*/)?(?:ba|z|da|fi)?sh\b|\|\s*(?:\S*/)?python[\d.]*\b")
SECRET = re.compile(r"(?i)((?:token|secret|password|passwd|api[_-]?key|authorization)[\"']?\s*[=:]\s*)(?:bearer\s+)?\S+")


class RulesError(Exception):
    pass


def load_rules(project):
    """Default rules, with the lists in portero.json replacing the same names."""
    rules = {k: v if isinstance(v, str) else list(v) for k, v in DEFAULT_RULES.items()}
    path = Path(project) / RULES_FILE
    if not path.exists():
        path = Path(project) / ".claude" / RULES_FILE
    if not path.exists():
        return rules
    try:
        custom = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as error:
        raise RulesError(f"{RULES_FILE} cannot be read") from error
    if not isinstance(custom, dict):
        raise RulesError(f"{RULES_FILE} must be a JSON object")
    for name, value in custom.items():
        if name not in rules:
            raise RulesError(f"{RULES_FILE}: unknown rule {name}")
        if name == "unsure":
            if value not in ("ask", "defer"):
                raise RulesError(f'{RULES_FILE}: unsure must be "ask" or "defer"')
        elif not isinstance(value, list) or not all(isinstance(v, str) for v in value):
            raise RulesError(f"{RULES_FILE}: {name} must be a list of text")
        rules[name] = value
    return rules


def _matches(path, patterns):
    """True if any part of the path matches. Case does not matter on a Mac."""
    parts = [p.lower() for p in path.parts]
    return any(fnmatch.fnmatchcase(part, pat.lower()) for part in parts for pat in patterns)


def _inside(path, folder):
    try:
        path.relative_to(folder)
        return True
    except ValueError:
        return False


def _controls(path, root, rules):
    """True if the file changes what the agent or Portero may do."""
    home = Path.home().resolve()
    if _inside(path, home / ".portero") or _inside(path, log_path(root).parent.resolve()):
        return True
    if path.parent == home / ".claude" and path.name.lower().startswith("settings"):
        return True
    if path == Path(__file__).resolve():
        return True
    if not _inside(path, root):
        return False
    parts = path.relative_to(root).parts
    if parts[:2] == (".claude", "worktrees") and len(parts) > 3:
        parts = parts[3:]                       # a worktree is a copy of the project
    return bool(parts) and _matches(Path(*parts), rules["read_only"])


def _file(tool, value, project, rules, writing):
    root = Path(project).resolve()
    asked = Path(os.path.expanduser(value or "."))
    asked = asked if asked.is_absolute() else root / asked
    real = asked.resolve()                      # follows ".." and links
    if _matches(asked, rules["protected"]) or _matches(real, rules["protected"]):
        return "deny", "This file is protected because it can hold secrets."
    if writing and (_controls(asked, root, rules) or _controls(real, root, rules)):
        return "deny", "This file controls the agent's own limits."
    extra = [Path(os.path.expanduser(f)).resolve() for f in rules["folders"]]
    if not any(_inside(real, folder) for folder in [root, *extra]):
        if writing:
            return "deny", "The agent may not change files outside the project."
        return "ask", "This file is outside the project."
    if tool == "Grep":
        return "ask", "A search can show the contents of protected files."
    return ("ask", "The agent wants to change a file.") if writing else ("allow", "Reading inside the project.")


def _names_secret(word, project, patterns):
    """In a command, "e.key" may be code. Patterns like *.key need a real path."""
    exact = [p for p in patterns if not p.startswith("*")]
    if _matches(Path(word), exact):
        return True
    path = Path(os.path.expanduser(word))
    try:
        real = "/" in word or (Path(project) / path).exists()
    except (OSError, ValueError):
        real = False
    return real and _matches(path, patterns)


def _command(command, project, rules):
    text = " ".join(command.split())
    try:
        words = shlex.split(command)
    except ValueError:
        return "ask", "The command is hard to read, so a person has to check it."
    plain = " ".join(words)
    for bad in rules["blocked_commands"]:
        pattern = r"(?<![\w-])" + re.escape(bad) + r"(?![\w-])"
        if re.search(pattern, text) or re.search(pattern, plain):
            return "deny", f"The command contains “{bad}”."
    if re.search(r"\b(curl|wget)\b", text) and PIPES.search(text):
        return "deny", "The command downloads code and runs it."
    for word in re.split(r"[\s=:@<>|;&()\"'`]+", text + " " + plain):
        if word and _names_secret(word, project, rules["protected"]):
            return "deny", "The command names a protected file."
    if command.strip() in rules["safe_commands"]:
        return "allow", "The command is on the safe list."
    return "ask", "Commands need a person's approval."


def decide(tool, data, project, rules):
    """Return (decision, reason). Anything unknown needs a person."""
    if tool in READ_TOOLS or tool in WRITE_TOOLS:
        writing = tool in WRITE_TOOLS
        value = data.get((WRITE_TOOLS if writing else READ_TOOLS)[tool])
        if value is not None and not isinstance(value, str) or (value is None and tool not in ("Glob", "Grep", "LS")):
            return "deny", "The request has no valid file path."
        if tool == "Glob" and isinstance(data.get("pattern"), str):
            pattern = data["pattern"]
            if pattern.startswith(("/", "~")) or ".." in Path(pattern).parts:
                return "ask", "The search goes outside the project."
        return _file(tool, value, project, rules, writing)
    if tool == "Bash":
        command = data.get("command")
        if not isinstance(command, str) or not command.strip():
            return "deny", "The request has no command."
        return _command(command, project, rules)
    if tool in rules["safe_tools"]:
        return "allow", "This tool is on the safe list."
    return "ask", "Portero does not know this tool."


def log_path(project):
    """The log lives outside the project, so it is not part of the agent's files."""
    home = Path(os.environ.get("PORTERO_HOME", Path.home() / ".portero"))
    name = re.sub(r"[^\w-]+", "-", str(Path(project).resolve())).strip("-")
    return home / f"{name}.jsonl"


def write_log(project, tool, data, decision, reason):
    target = next((data[k] for k in ("command", "file_path", "notebook_path", "path", "url", "pattern")
                   if isinstance(data.get(k), str)), "")
    line = {"time": datetime.now().isoformat(timespec="seconds"), "tool": tool,
            "target": SECRET.sub(r"\1[hidden]", target)[:300], "decision": decision, "reason": reason}
    path = log_path(project)
    path.parent.mkdir(parents=True, exist_ok=True, mode=0o700)
    fd = os.open(path, os.O_WRONLY | os.O_APPEND | os.O_CREAT, 0o600)
    with os.fdopen(fd, "a", encoding="utf-8") as f:
        f.write(json.dumps(line, ensure_ascii=False) + "\n")


def answer(text, project):
    """The hook itself: JSON text in, dictionary out, or None to defer. Every failure is a deny."""
    tool, data = "?", {}
    try:
        event = json.loads(text)
        tool, data = event["tool_name"], event.get("tool_input") or {}
        if not isinstance(tool, str) or not isinstance(data, dict):
            raise ValueError("wrong types")
        rules = load_rules(project)
        decision, reason = decide(tool, data, project, rules)
        if decision == "ask" and rules["unsure"] == "defer":
            decision = "defer"
        write_log(project, tool, data, decision, reason)
        if decision == "defer":
            return None
    except RulesError as error:
        decision, reason = "deny", str(error)
    except Exception as error:  # a guard that crashes must not open the door
        decision, reason = "deny", f"Portero failed ({type(error).__name__}), so nothing runs."
    return {"hookSpecificOutput": {"hookEventName": "PreToolUse", "permissionDecision": decision,
                                   "permissionDecisionReason": f"Portero: {reason}"}}


def _settings(project):
    path = Path(project) / ".claude" / "settings.local.json"  # personal, not shared by Git
    data = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    if not isinstance(data, dict):
        raise RulesError(".claude/settings.local.json is not a JSON object")
    return path, data


def _ours(group):
    return any(h.get("statusMessage") == "Portero" for h in group.get("hooks", []))


def _save(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".tmp")
    tmp.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    tmp.chmod(path.stat().st_mode & 0o777 if path.exists() else 0o600)
    tmp.replace(path)


def remove(project):
    path, data = _settings(project)
    hooks = data.get("hooks", {})
    left = [g for g in hooks.get("PreToolUse", []) if not _ours(g)]
    if left:
        hooks["PreToolUse"] = left
    else:
        hooks.pop("PreToolUse", None)
    if not hooks:
        data.pop("hooks", None)
    if path.exists():
        _save(path, data)


def install(project):
    remove(project)
    path, data = _settings(project)
    command = (f"{shlex.quote(sys.executable)} {shlex.quote(str(Path(__file__).resolve()))} "
               f"hook {shlex.quote(str(Path(project).resolve()))}")
    data.setdefault("hooks", {}).setdefault("PreToolUse", []).append(
        {"matcher": "*", "hooks": [{"type": "command", "command": command, "timeout": 10,
                                    "onFailure": "block", "statusMessage": "Portero"}]})
    _save(path, data)


def main(args):
    action = args[0] if args else "help"
    if action == "hook":
        result = answer(sys.stdin.read(), args[1] if len(args) > 1 else os.getcwd())
        if result:
            print(json.dumps(result))
        return 0
    if action == "check" and len(args) == 3:
        tool, value = args[1:]
        key = {**READ_TOOLS, **WRITE_TOOLS, "Bash": "command"}.get(tool, "value")
        print("%s: %s" % decide(tool, {key: value}, os.getcwd(), load_rules(os.getcwd())))
        return 0
    if action in ("install", "remove", "log") and len(args) <= 2:
        project = Path(args[1] if len(args) == 2 else ".").resolve()
        if not project.is_dir():
            print(f"There is no folder at {project}")
            return 1
        if action == "log":
            path = log_path(project)
            for line in path.read_text(encoding="utf-8").splitlines()[-30:] if path.exists() else []:
                d = json.loads(line)
                print(f"{d['time']}  {d['decision']:<5}  {d['tool']:<8} {d['target']}\n{'':21}{d['reason']}")
            return 0
        (install if action == "install" else remove)(project)
        print(f"Portero is {'on' if action == 'install' else 'off'} in {project}")
        return 0
    print(__doc__)
    return 0 if action in ("help", "-h", "--help") else 1


if __name__ == "__main__":
    try:
        sys.exit(main(sys.argv[1:]))
    except (RulesError, OSError, ValueError) as error:
        print(f"Portero: {error}", file=sys.stderr)
        sys.exit(2)
