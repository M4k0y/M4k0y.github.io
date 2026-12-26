// Invented businesses and a stand-in for the server. Nothing is sent and no one is called.
(()=>{
const day=n=>{const d=new Date();d.setDate(d.getDate()+n);return d.toLocaleDateString("sv-SE")};
const S={web:{nombre:"One-page website",precio:250,tipo:"One payment",horas:6,incluye:"Home, services, opening hours, map and a call button, adapted to phones.",coste:"About €12 a year for the domain, in the client's name.",mercado:"Freelance price in Spain: €300 to €800."},
 booking:{nombre:"Website with online booking",precio:320,tipo:"One payment",horas:8,incluye:"The website, a calendar and reminders for customers.",coste:"About €12 a year for the domain.",mercado:"Booking platforms often charge every month."},
 menu:{nombre:"Digital menu with QR code",precio:150,tipo:"One payment",horas:4,incluye:"A phone menu with sections and prices that are easy to change.",coste:"No extra hosting cost.",mercado:"Menu platforms often charge every month."},
 google:{nombre:"Google business profile",precio:60,tipo:"One payment",horas:2,incluye:"Opening hours, services, photos and a link to the website.",coste:"The profile is free.",mercado:"Checked before each proposal."},
 care:{nombre:"Maintenance",precio:15,tipo:"Monthly",horas:.5,incluye:"Changes to prices, opening hours and photos.",coste:"No extra cost.",mercado:"Common range: €15 to €49 a month."}};
const T={barberia:["Barbershops","booking"],hosteleria:["Restaurants and cafés","menu"],belleza:["Beauty","booking"],talleres:["Garages","web"],comercio:["Shops","web"]};
let k=0;
function biz(nombre,tipo,zona,ph,ig,hours,estado="",when=null){
  const sig=[];if(ph)sig.push("public phone");if(ig)sig.push("active on Instagram");if(hours)sig.push("clear opening hours");
  const pts=2+(ph?3:0)+(ig?2:0)+(hours?2:0),nivel=pts>=8?"High":pts>=6?"Medium":"Low",main=S[T[tipo][1]],lines=[main,S.google],suma=lines.reduce((a,l)=>a+l.precio,0),pack=Math.round(suma*.92/5)*5;
  const id="b"+(++k),need=[{texto:"No website found"},{texto:T[tipo][1]==="menu"?"The menu is only on paper":T[tipo][1]==="booking"?"Customers have to call to book":"Services and prices are not online"}];
  return{id,nombre,tipo,zona,zona_id:zona==="Northport"?"north":"east",telefono:ph?"020 7946 0"+(200+k):"",instagram:ig?"@example"+k:"",direccion:`${k} Example Street, ${zona}`,estado,proxima:when===null?"":day(when),presupuesto:pack,potencial:nivel,demo:tipo==="barberia"&&estado?"demo":"",
   siguiente:({"To call":"Call today with the script","Contacted":"Wait for an answer, or try again in three days","Interested":"Arrange a day to show the demo","Meeting":"Show the demo and agree the price"})[estado]||"",
   diagnostico:{necesidades:need,potencial:{nivel,puntos:pts,senales:sig},propuesta:{pack,suma,minimo:main.precio,mantenimiento:15,lineas:lines}},
   guion:["Say who you are and why you are calling.","Ask how customers book or find prices today.","Offer to show an example made for this business.","Agree a day, or thank them and close."],
   mensaje:`Hello, I made an example website for ${nombre}. It shows your services and lets customers get in touch from a phone. Can I show it to you this week?`,historial:estado&&estado!=="To review"?[{f:day(-2),e:"To review"}]:[]};
}
let clients=[biz("Harbour Barbers","barberia","Northport",1,1,1,"To call",0),biz("The Corner Table","hosteleria","Northport",1,1,0,"To call",0),biz("Willow Nails","belleza","Eastbay",1,1,1,"To call",0),
 biz("Anchor Garage","talleres","Eastbay",1,0,1,"Contacted",2),biz("Mill Lane Bakery","comercio","Northport",1,1,1,"Interested",1),biz("Fade & Co","barberia","Eastbay",1,1,0,"Meeting",3),biz("Lantern Café","hosteleria","Eastbay",1,0,0,"To review"),biz("Saltwater Studio","belleza","Northport",1,1,0,"To review"),{...biz("Oak Street Books","comercio","Eastbay",1,0,1,"Client"),ganado:310}];
let found=[biz("Quay Street Barbers","barberia","Northport",1,1,1),biz("Little Fig","hosteleria","Eastbay",1,1,1),biz("North Pier Grill","hosteleria","Northport",1,0,1),biz("Bright Side Beauty","belleza","Eastbay",1,1,0),biz("Station Motors","talleres","Northport",1,0,1),biz("Paper & Thread","comercio","Eastbay",0,1,1),biz("Sharp Side","barberia","Eastbay",0,1,0),biz("Old Yard Garage","talleres","Eastbay",1,0,0)];
let ops=[{id:"o1",titulo:"Booking without monthly fees",para:"Barbershops and beauty",precio:"€320",esfuerzo:"8 hours",decision:"",debilidad:"Many shops take every booking by phone.",oferta:"A website and a booking app for the shop.",coste:"One day of work and a domain.",riesgo:"The shop may already use another platform. Ask first.",listo:"Yes. The booking demo works."},
 {id:"o2",titulo:"A menu that is easy to change",para:"Restaurants and cafés",precio:"€150",esfuerzo:"4 hours",decision:"cola",debilidad:"Printed menus go out of date when prices change.",oferta:"A phone menu with a QR code.",coste:"Half a day of work.",riesgo:"Prices need regular updates.",listo:"Almost. It needs a second visual style."}];
const F=[["revisar","To review",["To review"],"Look at each one and decide if it is worth a call."],["gustan","Shortlist",["Shortlist"],"Good matches, ready when you have time."],["llamar","To call",["To call","No answer"],"Call with the script. Start with the ones for today."],["contactados","Contacted",["Contacted"],"Wait for an answer, or try again in three days."],["interesados","Interested",["Interested"],"They want to see it. Arrange a meeting."],["cita","Meeting",["Meeting"],"Show the demo and agree the price and the date."],["clientes","Clients",["Client"],"Ask for texts, photos and the logo."],["descartados","Discarded",["Discarded"],"Not interested. You can bring them back."]];
function route(u,o){
  const p=u.pathname,b=o.body?JSON.parse(o.body):null,q=u.searchParams;let m;
  if(p.endsWith("/necesidades"))return{servicios:S,zonas:{north:"Northport",east:"Eastbay"},tipos:Object.fromEntries(Object.entries(T).map(([a,x])=>[a,x[0]]))};
  if(p.endsWith("/agenda")){const a=clients.filter(c=>c.proxima&&!["Client","Discarded","To review","Shortlist"].includes(c.estado));return{hoy:a.filter(c=>c.proxima<=day(0)),proximos:a.filter(c=>c.proxima>day(0)).sort((x,y)=>x.proxima<y.proxima?-1:1),ganado:clients.filter(c=>c.estado==="Client").reduce((s,c)=>s+c.presupuesto,0)}}
  if(p.endsWith("/embudo"))return{fases:F.map(([clave,fase,st,que])=>{const n=clients.filter(c=>st.includes(c.estado));return{clave,fase,que,total:n.length,hoy:n.filter(c=>c.proxima&&c.proxima<=day(0)).length,importe:n.reduce((s,c)=>s+c.presupuesto,0),negocios:n}})};
  if(p.endsWith("/ranking")){const f=[...found].sort((x,y)=>y.diagnostico.potencial.puntos-x.diagnostico.potencial.puntos);return{total:f.length,buscadas:2,ciudades:2,progreso:{},fichas:f}}
  if(/\/(todos|buscar)$/.test(p)){const f=found.filter(x=>x.zona_id===q.get("zona")&&(p.endsWith("todos")||x.tipo===q.get("tipo")));return{total:f.length,fichas:f}}
  if(p.endsWith("/web"))return{sin_web:true,probadas:[1,2]};
  if(p.endsWith("/decidir")){const x=found.find(f=>f.id===b.id);found=found.filter(f=>f!==x);if(b.decision==="no"||!x)return{nuevos:[]};Object.assign(x,b.decision==="ya"?{estado:"To call",proxima:day(0),siguiente:"Call today with the script"}:{estado:"To review"},{demo:x.tipo==="barberia"?"demo":""});clients.push(x);return{nuevos:[x]}}
  if(m=p.match(/captacion\/([^/]+)\/contacto$/)){const c=clients.find(c=>c.id===m[1]);let e=b.estado;c.historial.push({f:day(0),e});if(e==="Start now")e="To call";c.estado=e;c.proxima=({"To call":day(0),"No answer":day(1),"Contacted":day(3),"Interested":day(1),"Meeting":(b.fecha||"").slice(0,10)})[e]||"";if(e==="Meeting")c.cita=b.fecha;if(e==="No answer")c.intentos=(c.intentos||0)+1;c.siguiente=({"To call":"Call today with the script","No answer":"Try again tomorrow","Contacted":"Wait for an answer, or try again in three days","Interested":"Arrange a day to show the demo","Meeting":"Show the demo and agree the price"})[e]||"";return{ok:true}}
  if(p.endsWith("/demo"))return{ok:true};
  if(m=p.match(/oportunidades\/(.+)$/)){ops.find(o=>o.id===m[1]).decision=b.decision;return{ok:true}}
  if(p.endsWith("/oportunidades"))return{oportunidades:ops};
  return null;
}
window.fetch=async(u,o={})=>{await new Promise(r=>setTimeout(r,150));const r=route(new URL(u,location.href),o);return new Response(JSON.stringify(r??{detail:"Not part of this demo"}),{status:r?200:404,headers:{"Content-Type":"application/json"}})};
})();
