// Solo para ver la interfaz en un navegador (dentro del plugin __JUCE__ ya existe).
(function(){
 const R={gate_thr:[-80,-20,-55,' dB',1],gate_rel:[10,500,120,' ms',.5],gate_rng:[0,60,30,' dB',1],afinar:[0,100,70,' %',1],fuerza:[0,100,100,' %',1],
 hp_f:[20,500,90,' Hz',.4],ls_f:[40,500,180,' Hz',.4],ls_g:[-18,18,0,' dB',1],b1_f:[100,4000,400,' Hz',.35],b1_g:[-18,18,-2,' dB',1],b1_q:[.2,10,1.2,'',.4],
 b2_f:[500,12000,3200,' Hz',.35],b2_g:[-18,18,2,' dB',1],b2_q:[.2,10,.9,'',.4],hs_f:[2000,18000,10000,' Hz',.4],hs_g:[-18,18,4,' dB',1],lp_f:[3000,20000,20000,' Hz',.4],
 ds_f:[3000,10000,5500,' Hz',.5],ds_thr:[-50,0,-28,' dB',1],ds_rng:[0,24,10,' dB',1],c_thr:[-50,0,-20,' dB',1],c_rat:[1,20,4,':1',.5],c_att:[.1,80,5,' ms',.4],c_rel:[10,800,90,' ms',.4],
 c_knee:[0,18,6,' dB',1],c_gain:[0,24,6,' dB',1],c_mix:[0,100,100,' %',1],sat_drv:[0,24,6,' dB',1],sat_mix:[0,100,40,' %',1],lim_ceil:[-12,0,-.3,' dB',1],lim_gain:[0,24,0,' dB',1],w_ancho:[0,200,100,' %',1],w_mono:[0,300,120,' Hz',1],lim_rel:[10,500,60,' ms',.5],
 voz:[-24,6,0,' dB',1],salida:[-24,12,0,' dB',1],eco_envio:[0,100,20,' %',1],eco_fb:[0,90,35,' %',1],eco_ancho:[0,100,80,' %',1],eco_duck:[0,100,60,' %',1],sala_envio:[0,100,20,' %',1],sala_tam:[0,100,55,' %',1],
 sala_oscuro:[0,100,40,' %',1],sala_duck:[0,100,40,' %',1],doble_envio:[0,100,40,' %',1],doble_ancho:[0,100,70,' %',1],doble_vida:[0,100,50,' %',1],radio_envio:[0,100,30,' %',1],radio_drive:[0,100,50,' %',1],radio_banda:[0,100,50,' %',1]};
 const D={};
 const tog={gate_on:1,afinar_on:1,eq_on:1,ds_on:1,comp_on:1,sat_on:1,lim_on:1,w_on:0,eco_on:1,sala_on:1,doble_on:0,radio_on:0};
 const cmb={tonica:[12,0],escala:[3,0],eco_div:[4,1],ruteo:[2,1],fuente:[5,0]};
 const sl=Object.keys(R);const val={};sl.forEach(k=>val[k]=R[k]?R[k][2]:D[k]);Object.assign(val,tog);for(const k in cmb)val[k]=cmb[k][1];
 const L={};const send=(id,ev)=>(L[id]||[]).forEach(f=>f(ev));
 window.__MOCKPRESETS__={};window.__JUCE__={initialisationData:{__juce__sliders:sl,__juce__toggles:Object.keys(tog),__juce__comboBoxes:Object.keys(cmb),__juce__platform:["macos"]},
  backend:{addEventListener(id,f){(L[id]=L[id]||[]).push(f);return[id,f]},removeEventListener(){},
   emitEvent(id,ev){const n=id.replace(/^__juce__(slider|toggle|comboBox)/,'');
    if(ev.eventType==='requestInitialUpdate')setTimeout(()=>{
      if(id.startsWith('__juce__slider')){const r=R[n];send(id,{eventType:'propertiesChanged',start:r[0],end:r[1],skew:r[4],name:n,label:r[3],numSteps:1000,interval:.01,parameterIndex:0});send(id,{eventType:'valueChanged',value:val[n]});}
      else if(id.startsWith('__juce__toggle')){send(id,{eventType:'propertiesChanged',name:n,parameterIndex:0});send(id,{eventType:'valueChanged',value:!!val[n]});}
      else{const c=cmb[n][0];send(id,{eventType:'propertiesChanged',name:n,parameterIndex:0,choices:[...Array(c)].map((_,i)=>''+i)});send(id,{eventType:'valueChanged',value:val[n]/(c-1)});}},0);
    else if(ev.eventType==='valueChanged'){val[n]=cmb[n]?Math.round(ev.value*(cmb[n][0]-1)):ev.value;}}}};
 let t=0;setInterval(()=>{t+=1/30;const s=Math.max(0,Math.sin(t*2.2));const v=-40+34*s;
  send('meters',{inDb:v,outDb:v+4,comp:6*s,gate:s>.1?1:0,ds:4*s,lim:1.5*s,cLvl:v,sr:48000,lufsM:-12+3*s,lufsS:-11,lufsI:-11.5,duck:v,nIn:57+Math.sin(t*3)*.3,nOut:57,bus:[v,-24+8*Math.sin(t),-20+6*Math.cos(t*.7),val.doble_on?-26:-80,val.radio_on?-22:-80],activas:[true,true,true,false,false]});},33);
})();
