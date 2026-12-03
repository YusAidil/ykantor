import * as T from './three-office.js';

const board = document.getElementById('kantor');
const stage = document.createElement('section');
stage.className = 'studio3d';
stage.innerHTML = `<div class="studio3d-head"><div><small>ykantor</small><h2>Studio Animator</h2></div><nav><button data-camera>Kamera</button><button data-pause>Jeda</button><button data-full>Layar penuh</button></nav></div><div class="studio3d-frame" aria-label="Studio Moka"></div><div class="moka-menu"><button data-menu aria-expanded="false">Menu studio ▾</button><div hidden data-options><button data-panel="bahan">Kirim bahan</button><button data-panel="edit">Edit video MP4</button><button data-panel="render">Render</button><button data-panel="hasil">Lihat hasil</button><button data-panel="antrean">Antrean episode</button></div></div><button class="moka-status" data-status><b>Moka</b><small></small></button><dialog><header><h2></h2><button aria-label="Tutup">Tutup ×</button></header><div data-content></div></dialog>`;
const frame = stage.querySelector('.studio3d-frame');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let paused = reduce.matches;
const scene = new T.Scene();
const camera = new T.OrthographicCamera(-10,10,6,-6,0.1,100);
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.15));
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

let screenCursor,screenDot;
function workstation(agent,x,z) {
  const desk=group(scene,x,0,z);desk.userData.desk=true;
  box(desk,agent.warna,0,.025,.28,3.16,.04,2.28);
  box(desk,'#e3d7c3',0,.051,.28,2.99,.023,2.11);
  box(desk,'#f0c396',0,.99,0,2.56,.17,.93);
  for (const dx of [-1.08,1.08]) box(desk,'#354857',dx,.48,0,.13,.96,.76);
  box(desk,'#374350',-.28,1.09,-.19,.53,.06,.27);
  box(desk,'#374350',-.28,1.25,-.24,.11,.34,.09);
  box(desk,'#263647',-.28,1.53,-.24,1.42,.76,.12);
  box(desk,'#4a6479',-.28,1.53,-.165,1.29,.64,.03);
  box(desk,'#24293b',-.28,1.52,-.140,1.15,.50,.012);
  for(let i=0;i<3;i++)box(desk,['#9277d1','#e9a358','#67acaf'][i],-.56+i*.19,1.33+i*.029,-.126,.38,.017,.011);
  screenCursor=box(desk,'#fff1c9',-.78,1.37,-.113,.012,.13,.008);
  screenDot=sphere(desk,'#e9a358',-.38,1.6,-.116,.051,.052,.013);
  sphere(desk,'#272934',.22,1.10,.43,.065,.035,.086);
  box(desk,'#374350',-.04,1.095,.39,.70,.048,.19);
  box(desk,agent.warna,.84,1.18,-.03,.17,.22,.17);
  box(desk,'#ede7d4',.59,1.095,.22,.24,.058,.32);
}

function person(a,x,z,index) {
  const root=group(scene,x,0,z);
  const body=group(root,0,0,0);
  const skin='#df8737';
  const coat='#191b22';
  sphere(body,coat,0,1.02,0,.27,.38,.20);
  sphere(body,'#30323b',0,1.29,-.035,.268,.115,.22);
  box(body,'#777982',0,1.03,.197,.012,.38,.012);
  for(const side of [-1,1]) box(body,'#9a9aa3',side*.068,1.18,.185,.012,.15,.012);
  sphere(body,coat,0,.71,0,.224,.185,.166);
  const head=group(body,0,1.60,0);
  sphere(head,skin,0,0,0,.35,.32,.30);
  for(const sign of [-1,1]){
    const ear=mesh(head,new T.ConeGeometry(1,1,3),'#e39249',sign*.23,.27,0,.145,.30,.115);
    ear.rotation.z=-sign*.19;
    mesh(head,new T.ConeGeometry(1,1,3),'#de9291',sign*.23,.275,.074,.084,.17,.048);
    sphere(head,'#fff1cc',sign*.129,.024,.252,.09,.104,.05);
    sphere(head,'#78451d',sign*.129,.024,.289,.062,.077,.031);
    sphere(head,'#281e21',sign*.129,.024,.307,.041,.057,.018);
    sphere(head,'#fff7ef',sign*.129-.015,.051,.322,.015,.018,.009);
    sphere(head,'#743d23',sign*.134,.132,.255,.079,.017,.025).rotation.z=sign*.16;
    sphere(head,'#ffe3b7',sign*.075,-.086,.264,.104,.071,.061);
    sphere(head,'#50475e',sign*.332,.002,-.012,.073,.128,.115);
    sphere(head,'#a99acf',sign*.377,.002,-.012,.046,.106,.093);
    for(let i=0;i<2;i++)box(head,'#f7cd99',sign*.22,-.071-i*.035,.245,.14,.008,.009).rotation.z=sign*(.11-i*.2);
  }
  sphere(head,'#a95645',0,-.059,.321,.042,.028,.022);
  sphere(head,'#33323f',0,.208,-.051,.31,.15,.27);
  sphere(head,'#242631',0,.208,-.266,.265,.032,.17);
  mesh(head,new T.TorusGeometry(.32,.026,8,32,Math.PI),'#a99acf',0,.022,-.023,1,1,1);
  for(let i=-1;i<=1;i++)sphere(head,'#a95125',i*.081,.158,.229,.026,.075,.018).rotation.z=i*.31;
  const tail=group(body,0,.78,-.16);
  const curvePoints=[[0,0,0],[.12,.05,-.23],[.30,.22,-.37],[.37,.46,-.36],[.32,.57,-.31]].map(p=>new T.Vector3(...p));
  const curve=new T.CatmullRomCurve3(curvePoints);
  for(let i=0;i<6;i++){
    const points=Array.from({length:5},(_,j)=>curve.getPoint((i+j/4)/6));
    tail.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points),6,.064,10,false),material(i===5?'#ffe5bb':i%2?'#ba622e':skin)));
  }
  const tip=curve.getPoint(1); sphere(tail,'#ffe5bb',tip.x,tip.y,tip.z,.065,.065,.065);
  const arms=[], legs=[];
  for (const side of [-1,1]) {
    const upper=group(body,side*.22,1.29,0);
    const elbow=group(upper,0,-.247,0);
    sphere(upper,coat,0,-.124,0,.087,.157,.092);
    sphere(elbow,coat,0,-.109,0,.079,.145,.084);
    sphere(elbow,skin,0,-.266,0,.071,.081,.084);
    arms.push({upper,elbow});
    const thigh=group(body,side*.124,.605,0);
    const calf=group(thigh,0,-.255,0);
    sphere(thigh,skin,0,-.116,0,.113,.163,.119);
    sphere(calf,skin,0,-.134,0,.081,.164,.081);
    const paw=group(calf,0,-.29,0);
    sphere(paw,'#ffe3b7',0,-.015,.036,.093,.064,.106);
    legs.push({thigh,calf,paw});
  }
  const marker=mesh(scene,new T.CylinderGeometry(.42,.42,.014,32),a.warna,x,.028,z,1,1,1);
  const badge=document.createElement('span');
  badge.className='studio3d-name';
  badge.textContent="Moka";
  badge.style.setProperty('--agen',a.warna);
  frame.append(badge);
  return {a,root,body,tail,head,arms,legs,marker,badge,x,z,index};
}
const animator=AGEN.find(a=>a.id==='animator');
workstation(animator,0,-1.72);
box(scene,'#504957',0,.108,-1.16,.54,.064,.27);
box(scene,'#554b70',0,.44,-.79,.57,.12,.49);
box(scene,'#695b88',0,.73,-.53,.57,.56,.11);
box(scene,'#384154',0,.24,-.79,.1,.40,.1);
box(scene,'#384154',0,.07,-.79,.57,.09,.12);
const actors=[person(animator,0,-.81,0)];
elemen.animator.sec.dataset.studioAnimator='true';
board.before(stage);
board.classList.add('studio3d-roster');
let is3d=true, angle=1.03, targetAngle=1.03, elapsed=0, previous=0;
const pauseButton=stage.querySelector('[data-pause]');
function showPause() {
  pauseButton.textContent=paused?'Putar animasi':'Jeda animasi';
  pauseButton.setAttribute('aria-pressed',String(paused));
}
showPause();
pauseButton.onclick=()=>{paused=!paused;showPause();};
reduce.addEventListener('change',event=>{paused=event.matches;showPause();});
const angles=[1.03,-.9,.4]; let view=0;
stage.querySelector('[data-camera]').onclick=()=>{view=(view+1)%angles.length;targetAngle=angles[view];resize();};
stage.querySelector('[data-full]').onclick=async()=>{try {if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}};
document.addEventListener('fullscreenchange',()=>stage.querySelector('[data-full]').textContent=document.fullscreenElement?'Keluar layar penuh':'Layar penuh');
let width=0,height=0;
const markerPoint=new T.Vector3();
function resize() {
  width=frame.clientWidth; height=frame.clientHeight;
  if(!width||!height) return;
  const aspect=width/height;
  const span=view===2?Math.max(4.5,6.5/aspect):Math.max(1.82,2.75/aspect);
  camera.left=-span*aspect; camera.right=span*aspect;
  camera.top=span; camera.bottom=-span;
  camera.updateProjectionMatrix();
  renderer.setSize(width,height,false);
}
new ResizeObserver(resize).observe(frame);
resize();

function solveLimb(upper,lower,height,reach,lengthA,lengthB,bend) {
  const distance=T.MathUtils.clamp(Math.hypot(height,reach),Math.abs(lengthA-lengthB)+.001,lengthA+lengthB-.001);
  const cosine=(distance*distance-lengthA*lengthA-lengthB*lengthB)/(2*lengthA*lengthB);
  const joint=bend*Math.acos(T.MathUtils.clamp(cosine,-1,1));
  upper.rotation.x=-Math.atan2(reach,height)-Math.atan2(lengthB*Math.sin(joint),lengthA+lengthB*Math.cos(joint));
  lower.rotation.x=joint;
}

const motionSets={
  work:['type','drag','review','headphones','piano','doubleTake','conduct'],
  idle:['groom','tailSpy','stretch','sneeze','airBox','doze'],
  done:['cheer'],error:['puzzle']
};
function actionAt(p,mode,t){
  let action=p.action;
  if(!action||action.mode!==mode||t>=action.start+action.duration){
    const bag=action?.mode===mode?action.bag:[];
    if(!bag.length){
      bag.push(...motionSets[mode]);
      for(let i=bag.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [bag[i],bag[j]]=[bag[j],bag[i]];
      }
      if(bag.length>1&&bag[bag.length-1]===action?.name){
        [bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];
      }
    }
    const name=bag.pop();
    action=p.action={name,mode,bag,start:t,duration:3.3+Math.random()*2.6,rate:.9+Math.random()*.22};
  }
  return action;
}
function animateActor(p,t,delta){
  const cls=elemen[p.a.id].sec.classList;
  const work=cls.contains('s-kerja'),done=cls.contains('s-selesai'),error=cls.contains('s-error');
  const mode=work?'work':done?'done':error?'error':'idle';
  const action=actionAt(p,mode,t);
  const age=t-action.start, clock=age*action.rate;
  const fade=T.MathUtils.smoothstep(age,0,.45)*(1-T.MathUtils.smoothstep(age,action.duration-.45,action.duration));
  const weight=name=>action.name===name?fade:0;
  const wave=(speed,offset=0)=>Math.sin(clock*speed+offset);
  const pulse=(speed,offset=0)=>(1+wave(speed,offset))*.5;
  const drag=weight('drag'),review=weight('review'),adjust=weight('headphones');
  const piano=weight('piano'),surprise=weight('doubleTake'),conduct=weight('conduct');
  const groom=weight('groom'),spy=weight('tailSpy'),stretch=weight('stretch');
  const sneeze=weight('sneeze'),boxer=weight('airBox'),doze=weight('doze');
  const recoil=sneeze*(Math.exp(-((clock-1.45)**2)/.018)+.65*Math.exp(-((clock-2.15)**2)/.024));
  const peek=surprise*pulse(4)**4;
  const blend=1-Math.exp(-6*delta);
  p.sit=T.MathUtils.lerp(p.sit||0,work?1:0,blend);
  const sit=p.sit,jump=weight('cheer')*pulse(2.8)**5;
  p.root.position.x=p.x;
  p.root.position.z=T.MathUtils.lerp(p.root.position.z,p.z+(work?0:.92),blend);
  const heading=work?Math.PI:.46;
  p.root.rotation.y+=Math.atan2(Math.sin(heading-p.root.rotation.y),Math.cos(heading-p.root.rotation.y))*blend;
  p.body.position.y=-.075*sit+jump*.105;
  p.body.rotation.x=.035*drag-.05*review-.08*peek+.085*recoil;
  p.head.rotation.x=.08*(work?1:0)-.18*review-.30*peek+.46*recoil+.35*doze*pulse(1.7)+.19*groom*pulse(5);
  p.head.rotation.y=.06*Math.sin(t)+.22*drag*wave(1.8)-.5*peek+.98*spy+.26*groom;
  p.head.rotation.z=.19*adjust+.13*piano*wave(6)+.14*conduct*wave(4)+.21*(error?1:0)+.18*spy+.10*boxer*wave(4);
  p.tail.rotation.y=.24*Math.sin(t*1.7)+spy*.74*wave(3)+piano*.18*wave(6);
  p.tail.rotation.x=-jump*.38-.35*stretch+.20*doze;
  p.legs.forEach(({thigh,calf,paw})=>{
    const footY=T.MathUtils.lerp(.080,.159,sit)+jump*.105;
    solveLimb(thigh,calf,thigh.position.y+p.body.position.y-footY,T.MathUtils.lerp(.012,.285,sit),.255,.29,1);
    paw.rotation.x=-thigh.rotation.x-calf.rotation.x-p.body.rotation.x;
  });
  p.arms.forEach(({upper,elbow},i)=>{
    const side=i===0?-1:1,offset=i*Math.PI;
    const key=work?1-Math.max(drag,review,adjust,conduct,surprise):0;
    const tap=wave(13,offset)*.026*key+piano*pulse(7,offset)*.14;
    const touch=i===1?adjust:0;
    const reach=.465+.018*key*wave(13,offset)-.09*review-.37*touch-.14*peek-.22*conduct;
    const height=upper.position.y+p.body.position.y-1.14-tap-.40*touch-.20*peek-conduct*(.16+.13*wave(4,offset));
    solveLimb(upper,elbow,height,reach,.247,.286,-1);
    const jab=boxer*pulse(6,offset)**2;
    const wash=i===1?groom:0;
    upper.rotation.x=T.MathUtils.lerp(-.12-.98*jab-.82*wash-.42*recoil,upper.rotation.x,sit);
    elbow.rotation.x=T.MathUtils.lerp(-.26-1.4*boxer*(1-jab)-1.92*wash-.40*wash*wave(6)-.52*doze,elbow.rotation.x,sit);
    upper.rotation.y=-side*.14*sit+(i===0?drag*(-.21+.12*wave(2)):0)+side*(piano*.13*wave(6)+conduct*.32*wave(4,offset));
    upper.rotation.z=side*(.06+.21*touch+2.50*stretch+.38*wash+.23*spy+.35*recoil+jump*(i===0?2.40:.45));
  });
  if(screenCursor){
    const progress=work?(t*.20+drag*.12*wave(2))%1:.17;
    screenCursor.position.x=-.78+progress*.95;
    screenDot.position.x=-.38+.25*Math.sin(progress*Math.PI*2);
    screenDot.position.y=1.58+.10*Math.abs(Math.sin(progress*Math.PI*3));
  }
  p.marker.position.x=p.root.position.x;p.marker.position.z=p.root.position.z;
}

function draw(now) {
  requestAnimationFrame(draw);
  if(document.hidden || now-previous<(jobJalan?65:32)) return;
  const delta=Math.min(.08,(now-(previous||now))/1000);
  previous=now;
  if(!is3d||!width||!height) return;
  if(!paused) elapsed+=delta;
  angle=reduce.matches?targetAngle:T.MathUtils.lerp(angle,targetAngle,1-Math.exp(-9*delta));
  camera.position.set(Math.sin(angle)*12,view===2?10:5.25,Math.cos(angle)*12-1);
  camera.lookAt(0,view===2?.5:1.07,view===2?0:-1.07);
  camera.updateMatrixWorld();
  actors.forEach(p=>animateActor(p,elapsed,delta));
  renderer.render(scene,camera);
}
requestAnimationFrame(draw);
const dialog=stage.querySelector('dialog');
const destination=dialog.querySelector('[data-content]');
const renderPanel=document.getElementById('pilihEpisode').closest('.panel');
const results=document.getElementById('hasil');
const resultHeading=results.previousElementSibling;
const parts={bahan:[formEl],edit:[document.getElementById('formEditVideo')],render:[...renderPanel.children].filter(el=>!['H2'].includes(el.tagName)&&el!==results),hasil:[results],antrean:[document.getElementById('episode')],status:[elemen.animator.sec,document.getElementById('diperbarui'),document.getElementById('tombolDemo')]};
const labels={bahan:'Kirim bahan episode',edit:'Edit video MP4 dengan AI',render:'Render video',hasil:'Hasil video',antrean:'Antrean episode',status:'Status Moka'};
const anchors=new Map();
for(const node of Object.values(parts).flat()){
 const anchor=document.createComment('panel studio');node.before(anchor);anchors.set(node,anchor);
}
let active=null;
function openPanel(key){
 if(dialog.open) return;
 active=key; dialog.querySelector('h2').textContent=labels[key];
 destination.append(...parts[key]);dialog.showModal();toggleMenu(false);
}
function closePanel(){for(const node of parts[active]||[])anchors.get(node).after(node);active=null;dialog.close();}
dialog.addEventListener('cancel',event=>{event.preventDefault();closePanel();});
dialog.querySelector('header button').onclick=closePanel;
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}};
const options=stage.querySelector('[data-options]');
function toggleMenu(show){options.hidden=!show;stage.querySelector('[data-menu]').setAttribute('aria-expanded',String(show));}
stage.querySelector('[data-menu]').onclick=()=>toggleMenu(options.hidden);
stage.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false);});
stage.querySelector('[data-status]').onclick=()=>openPanel('status');
const statusText=stage.querySelector('[data-status] small');
function refresh(){statusText.textContent='Animator · '+elemen.animator.lencana.textContent+' · '+elemen.animator.pesan.textContent;}
new MutationObserver(refresh).observe(elemen.animator.sec,{childList:true,subtree:true,attributes:true}); refresh();
const ray=new T.Raycaster();
frame.onclick=e=>{
 const rect=frame.getBoundingClientRect();ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
 const hit=ray.intersectObjects(scene.children,true)[0];if(!hit)return;
 let node=hit.object;
 while(node){if(node===actors[0].root){openPanel('status');return;}if(node.userData.desk){toggleMenu(options.hidden);return;}node=node.parent;}
 toggleMenu(false);
};
document.body.classList.add('moka-live');
resize();
