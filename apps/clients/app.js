import {$, esc, api, status, problem} from "./base.js";

const euros = n => `€${Number(n || 0).toLocaleString("en-GB")}`;
const hoyISO = () => new Date().toLocaleDateString("sv-SE");
const fecha = s => s ? new Date(s.length > 10 ? s : s + "T12:00").toLocaleString("en-GB", s.length > 10
  ? {weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit"} : {weekday: "short", day: "numeric", month: "short"}) : "";
const COLORES = {barberia: "linear-gradient(135deg,#c8a36a,#8a6a3c)", hosteleria: "linear-gradient(135deg,#f59e0b,#b45309)",
  belleza: "linear-gradient(135deg,#f0a6ca,#b8578a)", talleres: "linear-gradient(135deg,#60a5fa,#2563eb)", comercio: "linear-gradient(135deg,#34d399,#0f766e)"};
const iniciales = n => (n || "?").replace(/[^\p{L}\p{N} ]/gu, "").split(/\s+/).filter(w => w.length > 1 || /\d/.test(w)).slice(0, 2).map(w => w[0]).join("").toUpperCase() || "·";
const ICO = {
  tel: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/></svg>',
  wa: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5z"/></svg>',
  mail: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></svg>',
  web: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18"/></svg>',
  baja: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12m-5-5 5 5 5-5M5 21h14"/></svg>',
  lupa: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
};
let catalogo = null, agendaDatos = null, embudoDatos = null;

function tab(nombre) {
  document.querySelectorAll("[data-tab]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.tab === nombre)));
  ["hoy", "embudo", "buscar", "oportunidades", "precios"].forEach(t => $(`#tab-${t}`).hidden = t !== nombre);
  history.replaceState(null, "", "#" + nombre);
  window.scrollTo({top: 0});
  if (nombre === "precios") pintarPrecios();
  if (nombre === "embudo") cargarEmbudo();
  if (nombre === "oportunidades") cargarOportunidades();
  if (nombre === "buscar" && !$("#resultados").innerHTML.trim() && catalogo) buscar();
}

const chip = (texto, clase = "") => `<span class="chip ${esc(clase)}">${esc(texto)}</span>`;
const avatar = c => `<div class="av" style="--av:${COLORES[c.tipo] || "var(--grad)"}">${esc(iniciales(c.nombre))}</div>`;
const necesidades = d => d?.necesidades?.length ? `<ul class="nec">${d.necesidades.map(n => `<li>${esc(n.texto)}</li>`).join("")}</ul>` : "";

function mailto(c) {
  const co = c.correo || {};
  return `mailto:${encodeURIComponent(c.email || "")}?subject=${encodeURIComponent(co.asunto || "")}&body=${encodeURIComponent(co.cuerpo || "")}`;
}

function ficha(c, {fechaEnMeta = false} = {}) {
  const tel = (c.telefono || "").replace(/\s/g, "");
  const demo = c.demo ? "../booking/app.html" : "";
  const d = c.diagnostico || {}, p = d.propuesta, senales = d.potencial?.senales || [];
  return `<article class="ficha" data-id="${esc(c.id)}">
    <div class="fila">${avatar(c)}
      <div class="tit"><h3><button class="nombre" data-vcli="${esc(c.id)}" title="Preview">${esc(c.nombre)}</button></h3>
        <div class="meta">${fechaEnMeta && c.proxima ? `<span>${esc(fecha(c.proxima))}</span>` : ""}<span>${esc(c.zona || "")}</span>${c.telefono ? `<span>${esc(c.telefono)}</span>` : ""}${c.cita ? `<span>Meeting ${esc(fecha(c.cita))}</span>` : ""}</div></div>
      <div class="importe"><b>${c.presupuesto ? euros(c.presupuesto) : "—"}</b><small class="muted">proposal</small></div></div>
    <div class="chips">${chip(c.estado, (c.estado || "").split(" ")[0])}${c.potencial ? chip(c.potencial + " potential", c.potencial) : ""}${catalogo?.tipos?.[c.tipo] ? chip(catalogo.tipos[c.tipo], "plain") : ""}</div>
    ${c.siguiente ? `<p class="sig">${esc(c.siguiente)}</p>` : ""}
    ${necesidades(d)}
    <div class="acciones">
      ${tel ? `<button class="principal" data-call>${ICO.tel}Call</button>` : ""}
      <button data-vcli="${esc(c.id)}">${ICO.lupa}Preview</button>
      ${c.whatsapp ? `<a class="button" href="${esc(c.whatsapp)}" target="_blank" rel="noopener">${ICO.wa}WhatsApp</a>` : ""}
      ${c.correo ? `<a class="button" href="${esc(mailto(c))}">${ICO.mail}${c.email ? "Email" : "Email (no address)"}</a>` : ""}
      ${demo ? `<a class="button" href="${demo}" target="_blank" rel="noopener">${ICO.web}See the demo</a>` : ""}
      ${c.google ? `<a class="button" href="${esc(c.google)}" target="_blank" rel="noopener">${ICO.lupa}Has a website?</a>` : ""}
    </div>
    <div class="pliegues">
      
      ${c.guion?.length ? `<details><summary>Call script</summary><ol>${c.guion.map(x => `<li>${esc(x)}</li>`).join("")}</ol>
        ${senales.length ? `<p class="muted" style="font-size:.84rem;margin:0 0 12px">Why it looks promising: ${esc(senales.join(", "))}.</p>` : ""}</details>` : ""}
      ${p ? `<details><summary>Proposal · ${euros(p.pack)}</summary>
        ${p.lineas.map(l => `<div class="linea"><span>${esc(l.nombre)}</span><b>${euros(l.precio)}</b></div>`).join("")}
        <p class="muted" style="font-size:.84rem;margin:10px 0 12px">Separately ${euros(p.suma)} · smallest first step ${euros(p.minimo)} · maintenance ${euros(p.mantenimiento)}a month, optional.</p></details>` : ""}
      ${c.mensaje ? `<details><summary>Message to ask for a meeting</summary><pre>${esc(c.mensaje)}</pre><button data-copiar="${esc(c.id)}" style="margin-bottom:12px">Copy</button></details>` : ""}
      ${c.mensaje_si ? `<details><summary>If they say yes</summary><p class="muted" style="font-size:.84rem;margin:0 0 8px">Attach the demo and save the meeting.</p><pre>${esc(c.mensaje_si)}</pre>
        <button data-copiar="${esc(c.id)}" data-cual="mensaje_si" style="margin-bottom:12px">Copy</button>${c.whatsapp_si ? ` <a class="button" href="${esc(c.whatsapp_si)}" target="_blank" rel="noopener" style="margin-bottom:12px">${ICO.wa}Open in WhatsApp</a>` : ""}</details>` : ""}
    </div>
    <div class="resultado">${acciones(c)}</div>
    ${c.verificacion || c.motivo ? `<p class="muted hist">✓ ${esc(c.motivo || c.verificacion)}</p>` : ""}
    ${c.historial?.length ? `<p class="muted hist">${c.historial.slice(-4).reverse().map(h => `${esc(fecha(h.f))} · ${esc(ETIQ[h.e] || h.e)}`).join("  ·  ")}</p>` : ""}
  </article>`;
}

const ETIQ = {"To review": "Back to review", "Shortlist": "Shortlist", "Start now": "Started", "To call": "To call", "No answer": "No answer",
  Contacted: "Contacted", Interested: "Interested", Meeting: "Meeting", Client: "Client", Discarded: "Discarded"};
const ETAPA = {"To review": "revisar", "Shortlist": "gustan", "To call": "llamar", "No answer": "llamar", Contacted: "contactados",
  Interested: "interesados", Meeting: "cita", Client: "clientes", Discarded: "descartados"};
function acciones(c) {
  const id = esc(c.id), B = (est, txt, cls = "") => `<button data-est="${est}" data-id="${id}" class="${cls}">${txt}</button>`;
  const cita = `<input type="datetime-local" aria-label="Date and time of the meeting" data-cita="${id}" min="${hoyISO()}T00:00">${B("Meeting", "Save meeting")}`;
  const ver = `<button data-vcli="${id}">Preview</button>`;
  switch (ETAPA[c.estado] || "llamar") {
    case "revisar": return ver + B("Shortlist", "Shortlist", "ok") + B("Start now", "Start now", "ok") + B("Discarded", "No", "no");
    case "gustan": return ver + B("Start now", "Start now", "ok") + B("To review", "Remove from shortlist") + B("Discarded", "No", "no");
    case "llamar": return `<span class="paso">${c.intentos ? `No answer ${c.intentos}×` : "Call"}</span>` + B("No answer", "No answer") + B("Contacted", "I made contact") + B("Interested", "Interested", "ok") + cita + B("Discarded", "Not interested", "no");
    case "contactados": return B("No answer", "Try another day") + B("Interested", "Interested", "ok") + cita + B("Discarded", "Not interested", "no");
    case "interesados": return cita + B("Client", "Accepted", "ok") + B("Discarded", "Not this time", "no");
    case "cita": return B("Client", "Accepted", "ok") + B("Interested", "Move meeting") + B("Discarded", "Not this time", "no");
    case "clientes": return `<span class="paso">Client</span>` + B("Interested", "Back to interested");
    default: return B("To review", "Bring back") ;
  }
}

const vacio = (titulo, texto) => `<div class="vacio"><b>${esc(titulo)}</b>${esc(texto)}</div>`;

async function cargarAgenda() {
  try { agendaDatos = await api("/api/captacion/agenda"); } catch (e) { $("#hoy").innerHTML = problem(e); return; }
  const d = agendaDatos, todos = [...d.hoy, ...d.proximos];
  const citas = todos.filter(c => c.estado === "Meeting").length;
  const enJuego = todos.reduce((s, c) => s + (c.presupuesto || 0), 0);
  $("#kpis").innerHTML = [["For today", d.hoy.length, "var(--accent)"], ["Meetings", citas, "var(--info)"],
    ["In proposals", euros(enJuego), "var(--warn)"], ["Accepted", euros(d.ganado), "var(--ok)"]]
    .map(([t, v, c]) => `<div class="kpi" style="--c:${c}"><small class="muted"><span class="punto" style="background:${c};box-shadow:none"></span>${t}</small><strong>${v}</strong></div>`).join("");
  $("#n-hoy").textContent = d.hoy.length || "";
  $("#c-hoy").textContent = d.hoy.length ? `${d.hoy.length} businesses` : "";
  $("#c-prox").textContent = d.proximos.length ? `${d.proximos.length} planned` : "";
  $("#hoy").innerHTML = d.hoy.length ? d.hoy.map(c => ficha(c)).join("")
    : vacio("All done", "Find new businesses to call.");
  $("#proximos").innerHTML = d.proximos.length ? d.proximos.map(c => ficha(c, {fechaEnMeta: true})).join("") : vacio("Nothing planned", "Calls for another day will appear here.");
}

let etapaSel = "revisar";
async function cargarEmbudo() {
  try { embudoDatos = await api("/api/captacion/embudo"); } catch (e) { $("#tablero").innerHTML = problem(e); return; }
  const F = embudoDatos.fases, activos = F.filter(f => !["descartados", "clientes"].includes(f.clave)).reduce((s, f) => s + f.total, 0);
  $("#n-embudo").textContent = activos || "";
  if (!F.some(f => f.clave === etapaSel && f.total)) etapaSel = (F.find(f => f.total && f.clave !== "descartados") || F[0]).clave;
  $("#tablero").innerHTML = `<div class="etapas">${F.map((f, i) => `<button class="etapa ${f.clave === etapaSel ? "on" : ""} ${f.clave === "descartados" ? "gris" : ""}" data-etapa="${f.clave}">
      <span class="num">${i + 1}</span><b>${esc(f.fase)}</b><strong>${f.total}</strong>
      <small>${f.clave === "llamar" && f.hoy ? `${f.hoy} for today` : f.importe ? euros(f.importe) : "&nbsp;"}</small></button>`).join("")}</div>`;
  const f = F.find(x => x.clave === etapaSel);
  $("#detalle").innerHTML = `<div class="que"><b>${esc(f.fase)}</b> · ${esc(f.que)}</div>` +
    (f.negocios.length ? f.negocios.map(c => ficha(c, {fechaEnMeta: true})).join("") : vacio("Nothing here", "Businesses will appear when they reach this step."));
}

async function marcar(id, estado) {
  const body = {estado};
  if (estado === "Meeting") {
    body.fecha = document.querySelector(`[data-cita="${CSS.escape(id)}"]`)?.value || "";
    if (!body.fecha) return aviso("Choose the date and time of the meeting first.", true);
  }
  try {
    await api(`/api/captacion/${encodeURIComponent(id)}/contacto`, body);
    aviso({"No answer": "It comes back on the next working day.", Contacted: "Saved. It comes back in three days if there is no answer.", Interested: "Next step: show the demo tomorrow.",
      Meeting: "Meeting saved.", "To review": "Back to review.", "Shortlist": "Saved to the shortlist.", "Start now": "Started. It is now in Today.", Client: "New client. Ask for texts, photos and the logo.", Discarded: "Discarded."}[estado] || "Saved.");
    cargarAgenda();
    if (!$("#tab-embudo").hidden) cargarEmbudo();
  } catch (e) { aviso(e.message, true); }
}

let avisoT;
function aviso(texto, error = false) {
  status(texto, error);
  clearTimeout(avisoT);
  avisoT = setTimeout(() => status(""), 3500);
}

/* ---------- buscar ---------- */
function fichaBusqueda(f, puesto = 0, total = 0) {
  vistos.set(f.id, f);
  const d = f.diagnostico || {}, p = d.propuesta || {}, pot = d.potencial || {};
  // degradado: el n.º 1 en verde intenso y, hacia abajo, cada vez más apagado
  const t = total > 1 ? (puesto - 1) / (total - 1) : 0;
  const borde = puesto ? `border-left:4px solid hsl(${150 - t * 150} ${70 - t * 55}% ${55 - t * 20}%)` : "";
  return `<article class="ficha" style="${borde}">${puesto ? `<span class="chip plain" style="justify-self:start;font-variant-numeric:tabular-nums">#${puesto}</span>` : ""}
    <div class="fila">${avatar(f)}
      <div class="tit"><h3>${esc(f.nombre)}</h3><div class="meta"><span>${esc(f.zona)}</span><span>${f.telefono ? esc(f.telefono) : "no phone"}</span>${f.instagram ? `<span>IG ${esc(f.instagram)}</span>` : ""}</div></div>
      <div class="importe"><b>${euros(p.pack)}</b><small class="muted">proposal</small></div></div>
    <div class="chips">${chip(`${pot.nivel || ""} potential · ${pot.puntos ?? 0} points`, pot.nivel)}${chip(catalogo?.tipos?.[f.tipo] || f.tipo, "plain")}</div>
    ${necesidades(d)}
    ${pot.senales?.length ? `<p class="muted" style="font-size:.84rem;margin:0">Signals: ${esc(pot.senales.join(", "))}</p>` : ""}
    <div class="acciones">
      <button class="principal" data-vista="${esc(f.id)}">Preview</button>
      <button data-decidir="ya" data-zona="${esc(f.zona_id || "")}" data-fid="${esc(f.id)}" data-tipo="${esc(f.tipo)}">Start now</button>
      <button data-decidir="cola" data-zona="${esc(f.zona_id || "")}" data-fid="${esc(f.id)}" data-tipo="${esc(f.tipo)}">Review later</button>
      <button data-decidir="no" data-zona="${esc(f.zona_id || "")}" data-fid="${esc(f.id)}" data-tipo="${esc(f.tipo)}" style="color:var(--bad)">No</button>
      <button data-web="${esc(f.nombre)}">${ICO.web}Has a website?</button>
    </div><p class="muted" data-res-web style="margin:0;font-size:.86rem"></p>
  </article>`;
}

const vistos = new Map();  // id → ficha del buscador, para la vista previa
let vistaActual = null;
function vistaTab(cual) {
  const f = vistaActual; if (!f) return;
  const src = {web: f._web, app: f._app}[cual];
  document.querySelectorAll("[data-vtab]").forEach(x => x.classList.toggle("on", x.dataset.vtab === cual));
  $("#vframe").src = src || "about:blank";
}
function abrirVista(id, cliente = null) {
  const f = cliente || vistos.get(id);
  if (!f) return;
  const p = f.diagnostico?.propuesta || {};
  const demo = f.tipo === "barberia" ? "../booking/app.html" : "";
  f._web = demo;
  f._app = "";
  vistaActual = f;
  $("#vtit").textContent = f.nombre;
  const botones = cliente ? `
      ${f.estado === "To review" ? `<button class="principal" data-est="Start now" data-id="${esc(f.id)}">Start now</button>` : `<button data-est="To review" data-id="${esc(f.id)}">Review later</button>`}
      <button data-est="Discarded" data-id="${esc(f.id)}" style="color:var(--bad)">No</button>` : `
      <button class="principal" data-decidir="ya" data-zona="${esc(f.zona_id || "")}" data-fid="${esc(f.id)}" data-tipo="${esc(f.tipo)}">Start now</button>
      <button data-decidir="cola" data-zona="${esc(f.zona_id || "")}" data-fid="${esc(f.id)}" data-tipo="${esc(f.tipo)}">Review later</button>
      <button data-decidir="no" data-zona="${esc(f.zona_id || "")}" data-fid="${esc(f.id)}" data-tipo="${esc(f.tipo)}" style="color:var(--bad)">No</button>`;
  $("#vlado").innerHTML = `${f.foto ? `<img class="vfoto" src="${esc(f.foto)}" alt="Photo of ${esc(f.nombre)}">` : ""}
    <small class="muted">${esc(f.direccion || f.zona || "")}${f.telefono ? " · " + esc(f.telefono) : ""}</small>
    <div class="acciones">
    </div>
    ${f.potencial ? `<div class="chips">${typeof f.potencial === "string" ? `<span class="chip">${esc(f.potencial)} potential</span>` : ""}${f.estado ? `<span class="chip">${esc(f.estado)}</span>` : ""}</div>` : ""}
    ${necesidades(f.diagnostico)}
    <div class="linea" style="display:flex;justify-content:space-between"><span>Proposal</span><b>${euros(p.pack || f.presupuesto)}</b></div>
    <p class="muted" style="font-size:.82rem;margin:0">${f._web ? "The example the shop would see is on the right." : "There is no example for this type of business in the demo."}</p>
    <div class="acciones">${botones}</div>`;
  $("#vtabs").innerHTML = [["web", "Booking demo"]].filter(([k]) => f["_" + k])
    .map(([k, n]) => `<button data-vtab="${k}">${n}</button>`).join("");
  vistaTab("web");
  $("#vista").showModal();
}

let sondeo;
async function rankingEspana() {
  clearTimeout(sondeo);
  try {
    const d = await api("/api/captacion/ranking"), pr = d.progreso;
    const cabecera = `<p class="muted" style="margin:6px 0 0">${d.total} businesses without a website in ${d.buscadas} towns, best match first.
      ${pr.en_marcha ? `` : ""}${pr.fallos?.length ? ` No answer: ${esc(pr.fallos.join(", "))}.` : ""}</p>`;
    $("#resultados").innerHTML = cabecera + (d.fichas.length ? d.fichas.map((f, i) => fichaBusqueda(f, i + 1, d.fichas.length)).join("")
      : vacio("Searching…", "This can take a minute."));
    if (pr.en_marcha && !$("#tab-buscar").hidden && $("#zona").value === "espana") sondeo = setTimeout(rankingEspana, 15000);
  } catch (e) { $("#resultados").innerHTML = problem(e); }
}

async function buscar() {
  const zona = $("#zona").value, tipo = $("#tipo").value;
  if (zona === "espana") return rankingEspana();
  $("#resultados").innerHTML = vacio("Searching…", "One moment.");
  try {
    const d = tipo === "todos" ? await api(`/api/captacion/todos?zona=${zona}`) : await api(`/api/captacion/buscar?zona=${zona}&tipo=${tipo}`);
    $("#resultados").innerHTML = d.fichas.length ? `<p class="muted" style="margin:6px 0 0">${d.total} businesses without a website that are not on your list yet.</p>` + d.fichas.map(fichaBusqueda).join("")
      : vacio("Nothing new", "You already have every business of this type in this town.");
  } catch (e) { $("#resultados").innerHTML = problem(e); }
}

async function decidirNegocio(boton) {
  if (boton.closest("#vista")) {  // decisión desde la vista previa: cierra y actúa sobre la ficha de la lista
    $("#vista").close();
    const enLista = document.querySelector(`#resultados [data-decidir="${boton.dataset.decidir}"][data-fid="${CSS.escape(boton.dataset.fid)}"]`);
    if (enLista) return decidirNegocio(enLista);
  }
  const art = boton.closest(".ficha"), d = boton.dataset.decidir;
  art.querySelectorAll("[data-decidir]").forEach(b => b.disabled = true);
  if (d !== "no") boton.textContent = "Preparing…";
  try {
    const r = await api("/api/captacion/decidir", {id: boton.dataset.fid, zona: boton.dataset.zona || $("#zona").value, tipo: boton.dataset.tipo, decision: d});
    const n = r.nuevos[0];
    aviso(d === "no" ? "Discarded. It will not come back." : !n ? "It was already on your list."
      : d === "ya" ? `${n.nombre} is ready to call today.` : `${n.nombre} is waiting for review.`);
    art.style.transition = "opacity .3s, transform .3s"; art.style.opacity = "0"; art.style.transform = "scale(.98)";
    setTimeout(() => art.remove(), 300);
    cargarAgenda();
  } catch (e) { art.querySelectorAll("[data-decidir]").forEach(b => b.disabled = false); aviso(e.message, true); }
}

/* ---------- oportunidades ---------- */
const DEC = {ya: "Start now", cola: "To review", no: "Discarded", "": "Not decided"};
async function cargarOportunidades() {
  let d;
  try { d = await api("/api/oportunidades"); } catch (e) { $("#oportunidades").innerHTML = problem(e); return; }
  $("#n-op").textContent = d.oportunidades.filter(o => !o.decision).length || "";
  $("#oportunidades").innerHTML = d.oportunidades.map(o => `<article class="ficha op" style="${o.decision === "no" ? "opacity:.55" : ""}">
    <div class="fila"><div class="tit"><h3>${esc(o.titulo)}</h3><div class="meta"><span>${esc(o.para)}</span></div></div>
      <div class="importe"><b style="font-size:1rem">${esc(o.precio)}</b><small class="muted">proposed price</small></div></div>
    <div class="chips">${chip(DEC[o.decision], o.decision || "plain")}${o.encargo ? chip(`Agencia: ${o.estado_encargo || "en cola"}`, /hech|termin/i.test(o.estado_encargo) ? "ya" : "cola") : ""}${chip(o.esfuerzo, "plain")}</div>
    ${o.decision === "ya" && o.error ? `<p class="sig" style="color:var(--bad)">No se pudo poner en marcha: ${esc(o.error)}. Pulsa «Empezar ya» otra vez para reintentar.</p>` : ""}
    ${o.encargo ? `<p class="muted" style="margin:0;font-size:.84rem">En marcha en la Sede (encargo ${esc(o.encargo)}): <a href="/sede">ver en la Sede</a>.</p>` : ""}
    <dl><dt>Problem</dt><dd>${esc(o.debilidad)}</dd><dt>Offer</dt><dd>${esc(o.oferta)}</dd>
      <dt>Your cost</dt><dd>${esc(o.coste)}</dd><dt>Risk</dt><dd>${esc(o.riesgo)}</dd><dt>Ready?</dt><dd>${esc(o.listo)}</dd></dl>
    <div class="decidir">
      <button class="si" data-op="${esc(o.id)}" data-dec="ya" ${o.decision === "ya" ? 'aria-pressed="true"' : ""}>Start now</button>
      <button data-op="${esc(o.id)}" data-dec="cola" ${o.decision === "cola" ? 'aria-pressed="true"' : ""}>Review later</button>
      <button class="no" data-op="${esc(o.id)}" data-dec="no" ${o.decision === "no" ? 'aria-pressed="true"' : ""}>No</button>
      ${o.decision ? `<button data-op="${esc(o.id)}" data-dec="">Undo</button>` : ""}
    </div></article>`).join("");
}

async function tieneWeb(boton) {
  const out = boton.closest(".ficha").querySelector("[data-res-web]");
  boton.disabled = true; out.textContent = "Checking domains…";
  try {
    const r = await api(`/api/captacion/web?nombre=${encodeURIComponent(boton.dataset.web)}`);
    out.innerHTML = r.sin_web ? `No website answers with this name. In the real app, check the map listing too.`
      : `Puede que tenga web: ${r.posibles.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener">${esc(u)}</a>`).join(", ")}. Ábrela y comprueba que es suya.`;
  } catch (e) { out.textContent = e.message; }
  boton.disabled = false;
}

/* ---------- servicios ---------- */
function pintarPrecios() {
  if (!catalogo) return;
  $("#precios").innerHTML = Object.values(catalogo.servicios).map(s => `<article class="ficha serv">
    <div class="chips">${chip(s.tipo, "plain")}${chip(`~${s.horas} h`, "plain")}</div>
    <h3 style="margin:0;font-size:1.1rem;letter-spacing:-.02em">${esc(s.nombre)}</h3>
    <div class="cifra">${euros(s.precio)}${s.tipo === "Monthly" ? "<small class='muted'> a month</small>" : ""}</div>
    <dl><dt>Includes</dt><dd>${esc(s.incluye)}</dd><dt>Your cost</dt><dd>${esc(s.coste)}</dd><dt>Market</dt><dd>${esc(s.mercado)}</dd></dl>
  </article>`).join("");
}

/* ---------- arranque ---------- */
document.addEventListener("click", e => {
  const b = e.target.closest("button");
  if (!b) return;
  if ("call" in b.dataset) return aviso("In the real app this opens the phone. The numbers here are invented.");
  if (b.dataset.tab) tab(b.dataset.tab);
  else if (b.dataset.ir) tab(b.dataset.ir);
  else if (b.dataset.est) { if (b.closest("#vista")) $("#vista").close(); marcar(b.dataset.id, b.dataset.est); }
  else if (b.dataset.decidir) decidirNegocio(b);
  else if (b.dataset.vista) abrirVista(b.dataset.vista);
  else if (b.id === "vcerrar") $("#vista").close();
  else if (b.dataset.op) api(`/api/oportunidades/${encodeURIComponent(b.dataset.op)}`, {decision: b.dataset.dec})
    .then(() => { aviso({ya: "Started.", cola: "Waiting.", no: "Discarded.", "": "Not decided."}[b.dataset.dec]); cargarOportunidades(); }, e => aviso(e.message, true));
  else if (b.dataset.web) tieneWeb(b);
  else if (b.dataset.etapa) { etapaSel = b.dataset.etapa; cargarEmbudo(); }
  else if (b.dataset.ver) {
    const c = embudoDatos.fases.flatMap(f => f.negocios).find(x => x.id === b.dataset.ver);
    $("#detalle").innerHTML = ficha(c, {fechaEnMeta: true});
    abrirVista(c.id, c);
  }
  else if (b.dataset.vcli) {
    const c = [...(agendaDatos?.hoy || []), ...(agendaDatos?.proximos || []), ...(embudoDatos?.fases.flatMap(f => f.negocios) || [])].find(x => x.id === b.dataset.vcli);
    if (c) abrirVista(c.id, c);
  }
  else if (b.dataset.vtab) vistaTab(b.dataset.vtab); else if (b.dataset.demo) api(`/api/captacion/${encodeURIComponent(b.dataset.demo)}/demo`, {}).then(() => { aviso("Demo ready."); cargarAgenda(); }, err => aviso(err.message, true));
  else if (b.dataset.regenerar) {
    const estilo = document.querySelector(`[data-estilo="${CSS.escape(b.dataset.regenerar)}"]`)?.value;
    b.disabled = true;
    api(`/api/captacion/${encodeURIComponent(b.dataset.regenerar)}/estilo`, {estilo}).then(() => { aviso("Web y app regeneradas."); cargarAgenda(); }, err => { b.disabled = false; aviso(err.message, true); });
  }
  else if (b.dataset.copiar) {
    const c = [...(agendaDatos?.hoy || []), ...(agendaDatos?.proximos || []), ...(embudoDatos?.fases.flatMap(f => f.negocios) || [])].find(x => x.id === b.dataset.copiar);
    navigator.clipboard.writeText(c[b.dataset.cual || "mensaje"]).then(() => aviso("Message copied."));
  } else if (b.id === "btnBuscar") buscar();
});

(async () => {
  $("#fechaHoy").textContent = new Date().toLocaleDateString("en-GB", {weekday: "long", day: "numeric", month: "long"}).replace(/^./, m => m.toUpperCase());
  try {
    catalogo = await api("/api/necesidades");
    $("#zona").innerHTML = `<option value="espana">Both towns, best first</option>` + Object.entries(catalogo.zonas).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("");
    $("#tipo").innerHTML = Object.entries(catalogo.tipos).map(([k, v]) => `<option value="${k}">${esc(v)}</option>`).join("") + `<option value="todos">All types</option>`;
  } catch (e) { aviso(e.message, true); }
  tab(location.hash.slice(1) || "hoy");
  cargarAgenda();
  api("/api/oportunidades").then(d => { $("#n-op").textContent = d.oportunidades.filter(o => !o.decision).length || ""; }, () => {});
  api("/api/captacion/embudo").then(d => { embudoDatos = d; $("#n-embudo").textContent = d.fases.filter(f => f.fase !== "Discarded").reduce((s, f) => s + f.total, 0) || ""; }, () => {});
})();
