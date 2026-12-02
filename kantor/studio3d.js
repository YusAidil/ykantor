import * as T from './three-office.js';

const board = document.getElementById('kantor');
const stage = document.createElement('section');
stage.className = 'studio3d';
stage.innerHTML = `<div class="studio3d-head"><div><small>STUDIO CERITA</small><h2>Studio Animator</h2></div><div class="studio3d-actions"><button type="button" data-turn="-1" aria-label="Putar ke kiri">↶</button><button type="button" data-turn="1" aria-label="Putar ke kanan">↷</button><button type="button" data-pause>Jeda animasi</button><button type="button" data-view>Lihat 2D</button></div></div><div class="studio3d-frame" aria-label="Studio 3D Animator"></div>`;
const frame = stage.querySelector('.studio3d-frame');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduce.matches;
const scene = new T.Scene();
const camera = new T.OrthographicCamera(-10,10,6,-6,0.1,100);
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.outputColorSpace = T.SRGBColorSpace;
renderer.setClearColor(0, 0);
frame.append(renderer.domElement);
scene.add(new T.HemisphereLight('#fff5dc','#8e85b0',2.2));
const sun = new T.DirectionalLight('#fff2dc',2.4);
sun.position.set(-5,10,6);
scene.add(sun);

const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({color, roughness: .84}));
  return materials.get(color);
}
const cube = new T.BoxGeometry(1,1,1);
const ball = new T.SphereGeometry(1,20,14);
function mesh(parent, geometry, color, x,y,z,w,h,d) {
  const m = new T.Mesh(geometry, material(color));
  m.position.set(x,y,z);
  m.scale.set(w,h,d);
  parent.add(m);
  return m;
}
function box(p,c,x,y,z,w,h,d) { return mesh(p,cube,c,x,y,z,w,h,d); }
function sphere(p,c,x,y,z,w,h,d) { return mesh(p,ball,c,x,y,z,w,h,d); }
function group(p,x,y,z) {
  const g = new T.Group();
  g.position.set(x,y,z);
  p.add(g);
  return g;
}

box(scene,'#283348',0,-.27,0,11.6,.50,9.6);
box(scene,'#bd8966',0,-.07,0,11.4,.16,9.4);
const boards = ['#c49671','#d3a482','#cc9a75','#d9ad89'];
for (let i=0;i<18;i++) {
  for (let j=0;j<4;j++) {
    box(scene,boards[(i*7+j*3+(i%5))%4], -5.31+i*.625,-.007,-3.51+j*2.34,.614,.035,2.322);
  }
}
box(scene,'#7898aa',0,1.28,-4.69,11.4,2.55,.18);
box(scene,'#edf1de',0,.13,-4.55,11.4,.22,.08);
for (const x of [-3.65,0,3.65]) {
  box(scene,'#eaf1ed',x,1.57,-4.55,2.47,1.24,.12);
  box(scene,'#a9d8dc',x,1.57,-4.47,2.23,1.00,.06);
  box(scene,'#eaf1ed',x,1.57,-4.40,.075,1,.06);
  box(scene,'#cee9ea',x-.52,1.81,-4.41,.78,.06,.03);
  box(scene,'#eff1e6',x,.98,-4.37,2.6,.09,.35);
}
function plant(x,z) {
  box(scene,'#a44f3b',x,.24,z,.52,.48,.52);
  box(scene,'#583f33',x,.50,z,.45,.05,.45);
  for (let i=0;i<6;i++) {
    const a=i*Math.PI/3;
    const leaf=sphere(scene,i%2?'#4d8e69':'#387254',x+Math.sin(a)*.19,.78+(i%3)*.12,z+Math.cos(a)*.19,.14,.39,.13);
    leaf.rotation.set(Math.cos(a)*.52,0,-Math.sin(a)*.52);
  }
}
plant(-5.16,-3.89); plant(5.16,-3.89); plant(-5.16,3.84); plant(5.16,3.84);
for (const x of [-3.45,3.45]) {
  box(scene,'#5b4b46',x,.53,-2.47,1.66,1.06,.64);
  box(scene,'#deab87',x,1.08,-2.47,1.78,.13,.72);
  for(let i=0;i<5;i++) box(scene,['#416471','#a95449','#d4a757'][i%3],x-.47+i*.19,1.30,-2.49,.15,.35,.28);
}
box(scene,'#506578',0,.025,3.08,3.45,.045,2.06);
box(scene,'#d6ae71',0,.051,3.08,3.2,.017,1.83);
box(scene,'#607e8b',0,.055,3.08,3.05,.02,1.67);
box(scene,'#344359',0,.32,3.74,2.65,.59,.67);
box(scene,'#61788e',0,.69,4.03,2.65,.65,.22);
for (const x of [-1.26,1.26]) box(scene,'#61788e',x,.63,3.66,.30,.47,.83);
for (const x of [-.53,.53]) box(scene,'#768d9f',x,.62,3.64,1.00,.17,.51);
box(scene,'#9b694f',0,.39,2.55,1.29,.14,.65);
for (const x of [-.5,.5]) box(scene,'#5b4849',x,.20,2.55,.09,.39,.46);

function workstation(agent,x,z) {
  const desk=group(scene,x,0,z);
  box(desk,agent.warna,0,.025,.28,3.16,.04,2.28);
  box(desk,'#e3d7c3',0,.051,.28,2.99,.023,2.11);
  box(desk,'#f0c396',0,.99,0,2.56,.17,.93);
  for (const dx of [-1.08,1.08]) box(desk,'#354857',dx,.48,0,.13,.96,.76);
  box(desk,'#374350',-.28,1.09,-.19,.53,.06,.27);
  box(desk,'#374350',-.28,1.25,-.24,.11,.34,.09);
  box(desk,'#263647',-.28,1.53,-.24,1.42,.76,.12);
  box(desk,'#4a6479',-.28,1.53,-.165,1.29,.64,.03);
  for (let i=0;i<3;i++) box(desk,agent.warna,-.42+i*.07,1.40+i*.11,-.143,.47-i*.04,.032,.014);
  box(desk,'#374350',-.26,1.095,.28,.70,.048,.23);
  box(desk,agent.warna,.84,1.18,-.03,.17,.22,.17);
  box(desk,'#ede7d4',.59,1.095,.22,.24,.058,.32);
}

function person(a,x,z,index) {
  const root=group(scene,x,0,z);
  const body=group(root,0,0,0);
  const skin=a.kulit, hair=a.rambut;
  sphere(body,a.baju,0,1.02,0,.255,.37,.17);
  sphere(body,'#344253',0,.74,0,.203,.14,.145);
  const head=group(body,0,1.52,0);
  sphere(head,skin,0,0,0,.229,.26,.22);
  sphere(head,hair,0,.119,-.044,.238,.169,.218);
  sphere(head,hair,-.07,.124,.111,.16,.107,.125);
  if(a.cepol) sphere(head,hair,0,.247,-.145,.14,.13,.13);
  for (const dx of [-.084,.084]) {
    sphere(head,'#242430',dx,.016,.204,.024,.033,.017);
    if(a.kacamata) {
      const lens=mesh(head,new T.TorusGeometry(.056,.008,8,20),'#252e40',dx,.018,.224,1,1,1);
      lens.rotation.z=.05;
    }
  }
  if(a.kacamata) box(head,'#252e40',0,.028,.225,.06,.016,.013);
  sphere(head,'#973f43',0,-.095,.201,.047,.014,.018);
  const arms=[], legs=[];
  for (const side of [-1,1]) {
    const arm=group(body,side*.221,1.20,0);
    arm.rotation.z=side*.17;
    sphere(arm,a.baju,0,-.114,0,.093,.17,.09);
    sphere(arm,skin,0,-.295,0,.068,.115,.067);
    arms.push(arm);
    const thigh=group(body,side*.103,.78,0);
    const calf=group(thigh,0,-.32,0);
    sphere(thigh,'#344253',0,-.16,0,.092,.19,.093);
    sphere(calf,'#344253',0,-.145,0,.072,.166,.07);
    sphere(calf,'#232d3d',0,-.31,.053,.085,.068,.129);
    legs.push({thigh,calf});
  }
  const marker=mesh(scene,new T.CylinderGeometry(.42,.42,.014,32),a.warna,x,.028,z,1,1,1);
  const badge=document.createElement('span');
  badge.className='studio3d-name';
  badge.textContent=a.nama;
  badge.style.setProperty('--agen',a.warna);
  frame.append(badge);
  return {a,root,body,head,arms,legs,marker,badge,x,z,index};
}
const animator=AGEN.find(a=>a.id==='animator');
workstation(animator,0,-1.72);
box(scene,'#554b70',0,.44,-.79,.57,.12,.49);
box(scene,'#695b88',0,.73,-.53,.57,.56,.11);
box(scene,'#384154',0,.24,-.79,.1,.40,.1);
box(scene,'#384154',0,.07,-.79,.57,.09,.12);
const actors=[person(animator,0,-.81,0)];
elemen.animator.sec.dataset.studioAnimator='true';
board.before(stage);
board.classList.add('studio3d-roster');
let is3d=true, angle=.47, targetAngle=.47, elapsed=0, previous=0;
const pauseButton=stage.querySelector('[data-pause]');
function showPause() {
  pauseButton.textContent=paused?'Putar animasi':'Jeda animasi';
  pauseButton.setAttribute('aria-pressed',String(paused));
}
showPause();
pauseButton.onclick=()=>{paused=!paused;showPause();};
reduce.addEventListener('change',event=>{paused=event.matches;showPause();});
stage.querySelector('[data-view]').onclick=(event)=>{
  is3d=!is3d;
  frame.hidden=!is3d;
  board.classList.toggle('studio3d-roster',is3d);
  stage.querySelectorAll('[data-turn], [data-pause]').forEach(button=>button.hidden=!is3d);
  event.currentTarget.textContent=is3d?'Lihat 2D':'Lihat 3D';
};
stage.querySelectorAll('[data-turn]').forEach(button=>button.onclick=()=>{
  targetAngle=T.MathUtils.clamp(targetAngle+Number(button.dataset.turn)*.24,-.60,.60);
});
let width=0,height=0;
const markerPoint=new T.Vector3();
function resize() {
  width=frame.clientWidth; height=frame.clientHeight;
  if(!width||!height) return;
  const aspect=width/height;
  const span=Math.max(5.2,7.7/aspect);
  camera.left=-span*aspect; camera.right=span*aspect;
  camera.top=span; camera.bottom=-span;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
}
new ResizeObserver(resize).observe(frame);
resize();

function animateActor(p,t,delta) {
  const state=[...elemen[p.a.id].sec.classList].find(c=>c.startsWith('s-'));
  const work=state==='s-kerja';
  const cheer=state==='s-selesai';
  const walk=state==='s-nunggu'||state==='s-antre'||state==='s-siap';
  const cycle=t*.68+p.index*1.81;
  const stride=t*8+p.index;
  const x=p.x+(walk?Math.sin(cycle)*.66:0);
  const z=p.z+(walk?.54+Math.cos(cycle)*.24:0);
  const heading=work?Math.PI:walk?Math.atan2(Math.cos(cycle)*.66,-Math.sin(cycle)*.24):.34;
  const blend=1-Math.exp(-8*delta);
  p.root.position.x=T.MathUtils.lerp(p.root.position.x,x,blend);
  p.root.position.z=T.MathUtils.lerp(p.root.position.z,z,blend);
  p.root.rotation.y+=Math.atan2(Math.sin(heading-p.root.rotation.y),Math.cos(heading-p.root.rotation.y))*blend;
  const cheerPulse=cheer?Math.pow(Math.max(0,Math.sin(t*2.2+p.index)),5):0;
  p.body.position.y=(work?-.23:walk?Math.abs(Math.sin(stride))*.045:cheerPulse*.25);
  p.head.rotation.z=state==='s-error'?.18:Math.sin(t*2+p.index)*.07;
  p.legs.forEach(({thigh,calf},i)=>{
    const step=Math.sin(stride+i*Math.PI);
    thigh.rotation.x=work?-1.19:walk?step*.48:0;
    calf.rotation.x=work?1.48:walk?Math.max(0,step)*.45:0;
  });
  p.arms.forEach((arm,i)=>{
    const sign=i===0?-1:1;
    arm.rotation.x=work?-1.08+Math.sin(t*15+i*Math.PI)*.15:walk?-Math.sin(stride+i*Math.PI)*.47:0;
    arm.rotation.z=sign*(.18+cheerPulse*2.20);
  });
  p.marker.position.x=p.root.position.x;
  p.marker.position.z=p.root.position.z;
  p.marker.material=material(state==='s-error'?'#f87171':p.a.warna);
  markerPoint.set(p.root.position.x,2.03+p.body.position.y,p.root.position.z).project(camera);
  p.badge.style.transform=`translate(${(markerPoint.x*.5+.5)*width}px,${(-markerPoint.y*.5+.5)*height}px) translate(-50%,-100%)`;
}

function draw(now) {
  requestAnimationFrame(draw);
  const delta=Math.min(.08,(now-(previous||now))/1000);
  previous=now;
  if(!is3d||!width||!height) return;
  if(!paused) elapsed+=delta;
  angle=reduce.matches?targetAngle:T.MathUtils.lerp(angle,targetAngle,1-Math.exp(-9*delta));
  camera.position.set(Math.sin(angle)*16,13,Math.cos(angle)*16);
  camera.lookAt(0,.5,0);
  camera.updateMatrixWorld();
  actors.forEach(p=>animateActor(p,elapsed,delta));
  renderer.render(scene,camera);
}
requestAnimationFrame(draw);