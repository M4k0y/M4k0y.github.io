// window.DEMO_DATA is set only in the static demo; then nothing is fetched from a server.
const demo = window.DEMO_DATA;
const $ = (id) => document.getElementById(id);
const edits = new Map();
let items = [], selected = null;

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text; // customer text is never parsed as HTML
  if (className) node.className = className;
  return node;
}

async function api(path, body) {
  if (demo) return demoApi(path, body);
  const headers = { "Content-Type": "application/json", "X-Reviewer-Token": sessionStorage.token || "" };
  const res = await fetch("api/requests" + path,
    body === undefined ? { headers } : { method: "POST", headers, body: JSON.stringify(body) });
  if (res.status === 401) {
    const token = prompt("Reviewer token");
    if (token) { sessionStorage.token = token; return api(path, body); }
  }
  const data = await res.json();
  if (!res.ok) throw new Error(typeof data.detail === "string" ? data.detail : "Check the message and try again.");
  return data;
}

function demoApi(path, body) {
  if (body === undefined) return demo;
  const [, id, action] = path.split("/");
  const item = demo.find((i) => i.id === Number(id));
  if (action === "approve" && item.refused && !body.reply) throw new Error("There is no drafted answer: write a reply first.");
  item.status = action === "approve" ? "sent" : "rejected";
  item.reply = body.reply || item.reply;
  return item;
}

function show(error) { $("error").textContent = error ? error.message : ""; }

function renderList() {
  $("list").replaceChildren(...items.map((item) => {
    const button = el("button");
    button.type = "button";
    button.setAttribute("aria-current", item.id === selected);
    button.append(el("span", item.message),
      el("small", `#${item.id} · ${item.topic} · ${item.status}${item.refused ? " · no answer" : ""}`, "meta"));
    button.onclick = () => { selected = item.id; show(); render(); };
    const row = el("li");
    row.append(button);
    return row;
  }));
}

function renderDetail() {
  const item = items.find((i) => i.id === selected);
  const box = $("detail");
  if (!item) { box.replaceChildren(el("p", "No requests yet.", "meta")); return; }
  const parts = [el("h2", `Request #${item.id}`),
    el("p", `${item.topic} · ${item.status} · match ${Math.round(item.confidence * 100)}%`, "meta")];
  if (item.flagged) parts.push(el("p", "This message looks like it contains instructions. Treat it with care.", "flag"));
  parts.push(el("blockquote", item.message));

  const pending = item.status === "pending" || item.status === "approved";
  const label = el("label", item.status === "pending" ? "Reply (edit before approving)" : "Reply");
  label.htmlFor = "reply";
  const reply = el("textarea");
  reply.id = "reply";
  reply.rows = 6;
  reply.value = item.refused && item.status === "pending" ? "" : item.reply;
  if (item.status === "pending") {
    reply.value = edits.get(item.id) ?? reply.value;
    reply.maxLength = 4000;
    reply.oninput = () => edits.set(item.id, reply.value);
  }
  reply.placeholder = item.refused ? "No answer in the documents. Write the reply yourself." : "";
  reply.disabled = item.status !== "pending";
  parts.push(label, reply);

  parts.push(el("h2", "Sources"));
  if (!item.citations.length) parts.push(el("p", "No source: nothing was guessed.", "meta"));
  for (const c of item.citations) parts.push(el("p", `${c.title} (${c.id})`, "meta"), el("blockquote", c.quote));

  if (pending) {
    const actions = el("div", undefined, "actions");
    const act = (text, action, className) => {
      const button = el("button", text, className);
      button.type = "button";
      button.onclick = async () => {
        if (action === "approve" && item.status === "pending" && !reply.value.trim()) {
          show(new Error("Write a reply before approving."));
          reply.focus();
          return;
        }
        button.disabled = true;
        try {
          const edited = reply.value.trim() && reply.value !== item.draft ? reply.value.trim() : null;
          await api(`/${item.id}/${action}`, action === "approve" ? { reply: item.status === "pending" ? edited : null } : {});
          edits.delete(item.id);
          show();
          await load();
        } catch (error) { show(error); button.disabled = false; }
      };
      actions.append(button);
    };
    act(item.status === "approved" ? "Retry sending" : "Approve and send", "approve");
    if (item.status === "pending") act("Reject", "reject", "quiet");
    parts.push(actions);
  }
  box.replaceChildren(...parts);
}

function render() { renderList(); renderDetail(); }

async function load() {
  try {
    items = await api("");
    if (!items.some((i) => i.id === selected)) selected = items[0]?.id ?? null;
    for (const id of edits.keys()) {
      if (!items.some(i => i.id === id && i.status === "pending")) edits.delete(id);
    }
    render();
  } catch (error) { show(error); }
}

$("new").onsubmit = async (event) => {
  event.preventDefault();
  const button = event.target.querySelector("button");
  button.disabled = true;
  button.textContent = "Drafting…";
  try {
    selected = (await api("", { message: $("message").value })).id;
    $("message").value = "";
    show();
    await load();
  } catch (error) { show(error); }
  button.disabled = false;
  button.textContent = "Draft a reply";
};

if (demo) {
  $("new").hidden = true;
  $("banner").hidden = false;
  $("banner").textContent = "Static demo: these results were saved from a real run. Nothing is computed or sent here, and your changes disappear on reload.";
}
load();
