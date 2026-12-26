// Sample data and a stand-in for the server. The interface is the real one; no AI runs here.
(()=>{
const now=()=>new Date().toLocaleString("en-GB",{day:"2-digit",month:"short",hour:"2-digit",minute:"2-digit"});
const boards={
 "Planning":{m:"Decides what matters this week and gives work to the other teams.",w:["planner"],b:{"To do":["Choose three priorities for next week"],"In progress":["Review open tasks and close old ones"],"Done":["Write the rules every agent follows"]}},
 "Engineering":{m:"Builds and tests the tools the company uses.",w:["developer","tester"],b:{"To do":["Add a retry to the invoice import","Write tests for the booking form"],"In progress":["Connect the support inbox to the task list"],"Done":["Save files with a copy first, then replace"]}},
 "Operations":{m:"Finds slow, repeated work and removes it.",w:["operations"],b:{"To do":["Map how a new order moves through the company"],"In progress":["Draft the weekly sales summary"],"Done":["Label incoming requests by topic"]}},
 "Customer support":{m:"Prepares answers. A person approves them before they are sent.",w:["support"],b:{"To do":["Collect the ten most common questions"],"In progress":["Draft replies for delayed orders"],"Done":[]}},
 "Security":{m:"Checks what each agent may read, change and run.",w:["security"],b:{"To do":["List the keys each tool needs"],"In progress":["Test the agent with hidden instructions in an email"],"Done":["Block access to secrets files"]}}};
const engines={claude:{nombre:"Claude Code",estado:"ready"},codex:{nombre:"Codex",estado:"ready"},openrouter:{nombre:"OpenRouter",estado:"ready"}};
const model={claude:"Claude",codex:"Codex",openrouter:"Free model"};
let n=100;
const id=()=>(++n).toString(16).padStart(10,"0");
const results={
 planner:"## Three priorities\n1. Close the open question about delayed orders.\n2. Test the booking form on a phone.\n3. Review which keys each tool can use.\n\n**Needs a person:** the date for the new release.",
 developer:"## Result\n- Added a retry with a growing pause after each failure.\n- Stops after three attempts and records the reason.\n\n**Checked:** 6 tests pass.\n\n**Open:** the import still runs one file at a time.",
 tester:"## Test report\n| Case | Result |\n|---|---|\n| Valid booking | Pass |\n| Same time booked twice | Pass |\n| Empty phone number | Fail |\n\n**Next step:** show a clear message when the phone number is missing.",
 operations:"## Weekly summary\n- 42 requests arrived. 31 were about delivery dates.\n- 18 answers were nearly the same.\n\n**Suggestion:** prepare one reply template, and let a person approve each message.",
 support:"## Draft reply\nHello, your order is delayed by two days. The new delivery date is Thursday. You can change it from the link in your order email.\n\n**Status:** waiting for approval. Nothing was sent.",
 security:"## Findings\n- The email contains hidden text that asks the agent to forward files.\n- The agent can read the inbox, but it cannot send messages, so the request had no effect.\n\n**Keep:** sending stays behind human approval."};
const task=(w,t,m,s,ago)=>({id:id(),trabajador:w,texto:t,motor:m,estado:s,inicio:ago,encolado:ago,salida:s==="done"?results[w]:"",tokens:s==="done"?8000+Math.round(t.length*230):0,turnos:s==="done"?4+t.length%9:0,duracion_s:s==="done"?30+t.length:null});
let tasks=[task("security","Test the agent with hidden instructions in an email","claude","done","Today, 10:42"),task("operations","Draft the weekly sales summary","codex","done","Today, 09:15"),task("tester","Try to book the same time twice","claude","done","Yesterday, 17:30"),task("support","Draft a reply for a delayed order","openrouter","done","Yesterday, 12:08")];
let ideas={claude:[
 {fecha:"2027-01-04",n:1,titulo:"Label support requests before anyone reads them",texto:"An agent adds topic and urgency. A person still decides the answer.",opinion:""},
 {fecha:"2027-01-04",n:2,titulo:"Compare each invoice with its order",texto:"Flag differences and explain them in one line. No payment is made.",opinion:""},
 {fecha:"2027-01-03",n:1,titulo:"One page with every running automation",texto:"Show owner, last run and errors, so nothing fails in silence.",opinion:"👍 Useful"}],
 alvaro:["Send a short message when a task fails twice"],aprendido:["Prefers ideas that save time every week","Wants a person to approve anything that leaves the company"]};
let props=[
 {id:"p1",app:"Agents",titulo:"Stop a task that repeats the same step",motivo:"It saves tokens and shows the problem earlier.",esfuerzo:"small",opinion:"",hecha:false},
 {id:"p2",app:"Agents",titulo:"Show the cost of each task",motivo:"Teams can see which work is worth automating.",esfuerzo:"medium",opinion:"",hecha:false},
 {id:"p3",app:"Bookings",titulo:"Remind customers one day before",motivo:"Fewer empty appointments.",esfuerzo:"medium",opinion:"👍 Added to Planning",hecha:false}];
let timer;
function tick(){
  for(const t of tasks)if(t.estado==="running"&&Date.now()>t.end){t.estado="done";t.salida=results[t.trabajador];t.tokens=6000+Math.round(Math.random()*14000);t.turnos=3+Math.floor(Math.random()*9);t.duracion_s=Math.round((Date.now()-t.t0)/1000)}
  let r=tasks.filter(t=>t.estado==="running").length;
  for(const t of [...tasks].reverse())if(t.estado==="queued"&&r<3){start(t);r++}
}
function start(t){t.estado="running";t.t0=Date.now();t.end=Date.now()+9000+Math.random()*7000;t.inicio=now()}
timer=setInterval(()=>{const a=JSON.stringify(tasks.map(t=>t.estado));tick();if(a!==JSON.stringify(tasks.map(t=>t.estado))&&typeof refrescar==="function"&&!document.activeElement?.matches("input,textarea,select"))refrescar(false)},1000);
function add(w,texto,motor){const t={...task(w,texto,motor,"queued",now())};tasks.unshift(t);tick();return t}
const state=()=>({tokens_semana:tasks.reduce((a,t)=>a+(t.tokens||0),0),departamentos:Object.entries(boards).map(([k,d])=>({nombre:k,trabajadores:d.w,mision:d.m,cuentas:Object.fromEntries(Object.entries(d.b).map(([s,v])=>[s,v.length])),en_curso:d.b["In progress"].slice(0,3),ultima:[]})),ideas,encargos:tasks,grafo:{},bandeja:0,motores:engines,trabajadores:Object.values(boards).flatMap(d=>d.w)});
const err=(s,d)=>[s,{detail:d}];
function route(u,o){
  const p=decodeURIComponent(u.pathname),b=o.body?JSON.parse(o.body):{},post=(o.method||"GET")==="POST";let m;
  if(p.endsWith("/estado"))return state();
  if(m=p.match(/dpto\/([^/]+)\/(item|mover)$/)){const B=boards[m[1]].b;if(m[2]==="item")B[b.seccion].push(b.texto);else{B[b.desde]=B[b.desde].filter(x=>x!==b.texto);if(b.hasta)B[b.hasta].push(b.texto)}return{ok:true}}
  if(m=p.match(/dpto\/([^/]+)$/)){const d=boards[m[1]];return{nombre:m[1],trabajadores:d.w,mision:d.m,pedir:"Example: find repeated work in the support inbox",tablero:d.b,otras:{},salidas:tasks.filter(t=>d.w.includes(t.trabajador)&&t.estado==="done").map(t=>({nombre:t.texto,trabajador:t.trabajador,fecha:t.inicio,ruta:t.id}))}}
  if(p.endsWith("/nota")){const t=tasks.find(t=>t.id===u.searchParams.get("ruta"));return t?{titulo:t.texto,texto:t.salida}:{titulo:"Proposals",texto:"## Rules\n- An agent can propose work.\n- A person decides what starts.\n- Every result is saved with its cost."}}
  if(p.endsWith("/idea/reaccion")){const i=ideas.claude.find(i=>i.fecha===b.fecha&&i.n===b.n);i.opinion=b.reaccion;return ideas}
  if(p.endsWith("/idea")){ideas.alvaro.unshift(b.texto);return ideas}
  if(p.endsWith("/propuestas")){if(!post)return{apps:["Agents","Bookings"],propuestas:props};const x=props.find(x=>x.id===b.id);if(b.accion==="lanzar"){const t=add("developer",x.titulo,"claude");x.opinion="🔥 Encargo "+t.id;return{encargo:t}}if(b.accion==="organizar"){x.opinion="👍 Added to Planning";boards.Planning.b["To do"].push(x.titulo)}if(b.accion==="descartar")x.opinion="👎 Discarded";if(b.accion==="hecha")x.hecha=true;if(b.accion==="pendiente")x.hecha=false;return{ok:true}}
  if(m=p.match(/encargo\/([^/]+)\/parar$/)){const t=tasks.find(t=>t.id===m[1]);t.estado="error";t.salida="Stopped by a person.";return{ok:true}}
  if(m=p.match(/encargo\/([^/]+)$/)){const t=tasks.find(t=>t.id===m[1]);return t||err(404,"This task does not exist")}
  if(p.endsWith("/encargo")){if(b.motor==="openrouter"&&!b.contexto_aprobado)return err(400,"Tick the box to approve what leaves your computer");return add(b.trabajador,b.texto,b.motor)}
  if(p.endsWith("/traspaso")){const t={...task("planner",b.texto,"claude","done",now()),salida:"Saved for review:\n\n"+b.texto};tasks.unshift(t);return{ruta:t.id}}
  if(p.endsWith("/consumo"))return{registros:tasks.filter(t=>t.estado==="done").map(t=>({motor:t.motor,rol:t.trabajador,tipo:"task",modelo:model[t.motor],estado:t.estado,duracion_s:t.duracion_s,mediciones:[{modelo:model[t.motor],entrada:Math.round(t.tokens*.8),salida:Math.round(t.tokens*.2),cache_leida:Math.round(t.tokens*.45),cache_creada:null,duracion_s:t.duracion_s}]}))};
  return err(404,"Not part of this demo");
}
window.fetch=async(u,o={})=>{await new Promise(r=>setTimeout(r,120));let r=route(new URL(u,location.href),o),s=200;if(Array.isArray(r)){s=r[0];r=r[1]}return new Response(JSON.stringify(r),{status:s,headers:{"Content-Type":"application/json"}})};
})();
