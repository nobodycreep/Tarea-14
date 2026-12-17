const el = id => document.getElementById(id);
const canvas = document.querySelector('canvas');
const ctx = canvas.getContext('2d');
const modos = document.querySelectorAll('[data-mode]');
const colores = document.querySelectorAll('[data-hue]');
const TAU = Math.PI * 2;
let ancho, alto, radio, tiempo=0, anterior=0, cuadro;
let modo=0, tono=267, energia, escala, pausa=false, onda=2;
let centro={x:.5,y:.51}, destino={...centro};

// Cada punto conserva su distancia al filamento, tamaño y velocidad.
const puntos = Array.from({length:720}, (_,i)=>({
  angulo: i*TAU/720,
  capa: Math.random(),
  velocidad: .18+Math.random()*.16,
  tam: .45+Math.random()**3*1.8
}));

function ajustar(){
  ancho=canvas.clientWidth;
  alto=canvas.clientHeight;
  const dpr=Math.min(devicePixelRatio,2);
  canvas.width=ancho*dpr;
  canvas.height=alto*dpr;
  ctx.setTransform(dpr,0,0,dpr,0,0);
  radio=Math.min(ancho,alto)*.39;
  dibujar();
}

// La misma función define la silueta de los hilos y las partículas.
function distancia(a,capa){
  let r=.72+.13*Math.sin(3*a+tiempo+capa*3)+.06*Math.cos(5*a-tiempo);
  if(modo===1) r=.64+.26*Math.sin(2*a+tiempo+capa*2)+.07*Math.sin(8*a-tiempo);
  if(modo===2) r=.68+.23*Math.cos(6*a+tiempo+capa*2);
  const impulso=.19*Math.exp(-12*(onda-.4)**2);
  return radio*escala*(r+.21*(capa-.5)+impulso);
}

function dibujar(){
  ctx.clearRect(0,0,ancho,alto);
  ctx.save();
  ctx.translate(centro.x*ancho,centro.y*alto);
  ctx.globalCompositeOperation='lighter';
  const halo=ctx.createRadialGradient(0,0,0,0,0,radio*1.3);
  halo.addColorStop(0,'transparent');
  halo.addColorStop(.53,'hsla('+tono+',100%,55%,.19)');
  halo.addColorStop(1,'transparent');
  ctx.fillStyle=halo;
  ctx.fillRect(-ancho,-alto,ancho*2,alto*2);
  for(let i=0;i<65;i++){
    const capa=i/64;
    ctx.beginPath();
    for(let j=0;j<240;j++){
      const a=j*TAU/240;
      const r=distancia(a,capa);
      ctx.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    ctx.closePath();
    ctx.strokeStyle='hsla('+(tono-36+65*capa)+',100%,65%,.24)';
    ctx.lineWidth=.85;
    ctx.stroke();
  }
  for(const p of puntos){
    const a=p.angulo+tiempo*p.velocidad;
    const r=distancia(a,p.capa)+radio*.17*Math.sin(p.angulo*123+tiempo);
    ctx.beginPath();
    ctx.arc(r*Math.cos(a),r*Math.sin(a),p.tam,0,TAU);
    ctx.fillStyle='hsla('+(tono+60*p.capa-30)+',100%,80%,.8)';
    ctx.fill();
  }
  if(onda<1){
    ctx.beginPath();
    ctx.arc(0,0,radio*onda*1.5,0,TAU);
    ctx.strokeStyle='rgba(255,255,255,'+(1-onda)+')';
    ctx.stroke();
  }
  ctx.restore();
}

function animar(ahora){
  const dt=Math.min(.05,(ahora-anterior)/1000);
  anterior=ahora;
  tiempo+=dt*(.15+energia*1.6);
  onda+=dt;
  // El centro alcanza al puntero poco a poco.
  centro.x+=(destino.x-centro.x)*dt*6;
  centro.y+=(destino.y-centro.y)*dt*6;
  dibujar();
  cuadro=requestAnimationFrame(animar);
}
function parametros(){
  energia=el('power').value/100;
  escala=el('size').value/100;
  el('level').value=el('power').value+'%';
  el('widthLabel').value=el('size').value+'%';
  document.body.style.setProperty('--beat',(3.5-energia*3)+'s');
}
el('power').oninput=el('size').oninput=parametros;
function seleccionar(grupo,activo){
  for(const boton of grupo) boton.setAttribute('aria-pressed',boton===activo);
}
for(const boton of modos) boton.onclick=()=>{
  modo=Number(boton.dataset.mode);
  seleccionar(modos,boton);
};
for(const boton of colores){
  boton.style.background='hsl('+boton.dataset.hue+',95%,74%)';
  boton.onclick=()=>{
    tono=Number(boton.dataset.hue);
    document.body.style.setProperty('--h',tono);
    seleccionar(colores,boton);
  };
}
function seguir(e){
  if(pausa) return;
  const rect=canvas.getBoundingClientRect();
  destino.x=(e.clientX-rect.left)/ancho;
  destino.y=(e.clientY-rect.top)/alto;
}
canvas.onpointermove=seguir;
canvas.onpointerdown=e=>{if(!pausa){seguir(e);onda=0}};
canvas.onpointerleave=()=>{destino={x:.5,y:.51}};
el('pulse').onclick=()=>{onda=0};

function detener(valor){
  pausa=valor;
  document.body.classList.toggle('paused',pausa);
  el('pause').textContent=pausa?'▶　Reanudar':'Ⅱ　Pausar';
  el('pause').setAttribute('aria-pressed',pausa);
  el('state').textContent=pausa?'En pausa':'En movimiento';
  for(const control of document.querySelectorAll('aside button,aside input')) control.disabled=pausa;
  cancelAnimationFrame(cuadro);
  if(!pausa){
    anterior=performance.now();
    cuadro=requestAnimationFrame(animar);
  }
}
el('pause').onclick=()=>detener(!pausa);
const preferencia=matchMedia('(prefers-reduced-motion: reduce)');
preferencia.addEventListener('change',e=>detener(e.matches));
window.addEventListener('resize',ajustar);
parametros();
ajustar();
detener(preferencia.matches);
