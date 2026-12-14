import * as T from './three-office.js';
import { buatPanelV2 } from './studio-v2.js';
import { createOfficeLoop } from './office-loop.mjs';
import { makeAnimationStudio } from './animation-studio-ui.js';

const board = document.getElementById('kantor');
const stage = document.createElement('section');
stage.className = 'studio3d';
stage.innerHTML = `<div class="studio3d-head"><div><small>YKANTOR V2.8</small><h2>Kantor Interaktif</h2></div><nav><button data-camera title="Putar kamera" aria-label="Putar kamera"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5M4 4v4.5h4.5"/><path d="M12 8v4l2.5 1.5"/></svg></button><button data-pause title="Jeda animasi kantor" aria-label="Jeda animasi kantor"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg></button><button data-full title="Layar penuh" aria-label="Layar penuh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/></svg></button></nav></div><div class="studio3d-frame" aria-label="Studio Moka"></div><div class="moka-menu"><button data-menu aria-expanded="false" aria-controls="studio-options">Menu Studio <span aria-hidden="true">⌄</span></button><div hidden data-options id="studio-options"><div class="menu-group"><h3>Mulai produksi</h3><section class="main-choices"><button data-panel="buat" title="Edit Video"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m10 9 5 3-5 3z"/></svg><span>Edit Video</span><small>Potong, tata, dan edit rekaman MP4.</small></button><button data-panel="motion-graphics" title="Motion Graphics"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 18 9 6l4 8 3-5 4 9"/><path d="M3 21h18"/></svg><span>Motion Graphics</span><small>Buat diagram dan animasi edukasi.</small></button><button data-panel="animation-studio" title="Animation Studio"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 8 6 4l5 2-3 4zM11 6l5-2 5 4-5 2zM4 11h16v9H4z"/><path d="m7 13 2 2-2 2m5 0h4"/></svg><span>Animation Studio</span><small>Buat cerita dengan karakter dan dialog.</small></button></section></div><div class="menu-group"><h3>Kelola studio</h3><section class="main-choices management-choices"><button data-panel="proyek-menu" title="Proyek Saya"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h5l2 2h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M3 10h18"/></svg><span>Proyek Saya</span><small>Lanjutkan proyek tersimpan.</small></button><button data-panel="tema-menu" title="Tema &amp; Aset"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M9 9h.01M15 9h.01M8 14c1 2 3 3 5 3s4-2 5-3M12 3v2"/></svg><span>Tema &amp; Aset</span><small>Kelola tampilan dan pustaka media.</small></button><button data-panel="render" title="Preview &amp; Render"><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="4" width="18" height="14" rx="2"/><path d="m10 8 5 3-5 3zM8 21h8M12 18v3"/></svg><span>Preview &amp; Render</span><small>Periksa dan ekspor video MP4.</small></button><button data-panel="pengaturan" title="Pengaturan"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/></svg><span>Pengaturan</span><small>Atur mixer dan alat studio.</small></button></section></div></div></div><button class="moka-status" data-status title="Status pekerjaan dan bantuan"><b>Moka</b><small></small></button><dialog aria-labelledby="studio-dialog-title"><header><h2 id="studio-dialog-title"></h2><button aria-label="Tutup">Tutup ×</button></header><div data-content></div></dialog>`;
const frame = stage.querySelector('.studio3d-frame');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');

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
function tagInteraction(object, action, label) {
  object.userData.officeAction=action;
  object.userData.officeLabel=label;
  return object;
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
  const shelf=tagInteraction(group(scene,x,0,0),'proyek-menu','Proyek Saya');
  box(shelf,'#5b4b46',0,.53,-2.47,1.66,1.06,.64);
  box(shelf,'#deab87',0,1.08,-2.47,1.78,.13,.72);
  for(let i=0;i<5;i++) box(shelf,['#416471','#a95449','#d4a757'][i%3],-.47+i*.19,1.30,-2.49,.15,.35,.28);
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
  const desk=group(scene,x,0,z);
  box(desk,agent.warna,0,.025,.28,3.16,.04,2.28);
  box(desk,'#e3d7c3',0,.051,.28,2.99,.023,2.11);
  box(desk,'#f0c396',0,.99,0,2.56,.17,.93);
  for (const dx of [-1.08,1.08]) box(desk,'#354857',dx,.48,0,.13,.96,.76);
  const mainMonitor=tagInteraction(group(desk,0,0,0),'buat','Edit Video');
  box(mainMonitor,'#374350',-.28,1.09,-.19,.53,.06,.27);
  box(mainMonitor,'#374350',-.28,1.25,-.24,.11,.34,.09);
  box(mainMonitor,'#263647',-.28,1.53,-.24,1.42,.76,.12);
  box(mainMonitor,'#4a6479',-.28,1.53,-.165,1.29,.64,.03);
  box(mainMonitor,'#24293b',-.28,1.52,-.140,1.15,.50,.012);
  for(let i=0;i<3;i++)box(mainMonitor,['#9277d1','#e9a358','#67acaf'][i],-.56+i*.19,1.33+i*.029,-.126,.38,.017,.011);
  screenCursor=box(mainMonitor,'#fff1c9',-.78,1.37,-.113,.012,.13,.008);
  screenDot=sphere(mainMonitor,'#e9a358',-.38,1.6,-.116,.051,.052,.013);
  const secondMonitor=tagInteraction(group(desk,0,0,0),'render','Preview & Render');
  box(secondMonitor,'#374350',.88,1.09,-.19,.36,.06,.27);
  box(secondMonitor,'#374350',.88,1.25,-.24,.09,.30,.09);
  box(secondMonitor,'#263647',.88,1.50,-.24,1.02,.64,.12);
  box(secondMonitor,'#4a6479',.88,1.50,-.165,.91,.53,.03);
  box(secondMonitor,'#293a4d',.88,1.50,-.14,.80,.43,.012);
  box(secondMonitor,'#97d4c5',.72,1.60,-.126,.30,.025,.012);
  box(secondMonitor,'#d8bb8b',1.03,1.39,-.126,.40,.025,.012);
  const tablet=tagInteraction(group(desk,0,0,0),'motion-graphics','Motion Graphics');
  box(tablet,'#253342',-1.02,1.095,.39,.62,.045,.43);
  box(tablet,'#42627a',-1.02,1.121,.39,.53,.012,.34);
  box(tablet,'#d2c4a7',-.73,1.14,.20,.035,.025,.34);
  if(agent.id==='animator'){
    const clapper=tagInteraction(group(desk,0,0,0),'animation-studio','Animation Studio');
    box(clapper,'#263447',.43,1.12,.38,.38,.10,.30);
    const clapTop=box(clapper,'#d8bb8b',.43,1.19,.36,.39,.035,.12);clapTop.rotation.z=-.16;
    box(clapper,'#f4e8d2',.34,1.125,.224,.055,.055,.012);
    box(clapper,'#f4e8d2',.52,1.125,.224,.055,.055,.012);
  }
  sphere(desk,'#272934',.22,1.10,.43,.065,.035,.086);
  box(desk,'#374350',-.04,1.095,.39,.70,.048,.19);
  const decor=box(desk,agent.warna,.84,1.18,-.03,.17,.22,.17);
  tagInteraction(decor,'tema-menu','Tema & Aset');
  box(desk,'#ede7d4',.59,1.095,.22,.24,.058,.32);
}

function person(a,x,z,index) {
  const root=tagInteraction(group(scene,x,0,z),'status','Status Moka & Bantuan');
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
  const marker=tagInteraction(mesh(scene,new T.CylinderGeometry(.42,.42,.014,32),a.warna,x,.028,z,1,1,1),'status','Status Moka & Bantuan');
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
let is3d=true, angle=1.03, targetAngle=1.03, elapsed=0;
let manualPaused=reduce.matches;
const pauseButton=stage.querySelector('[data-pause]');
function drawOffice(_now,delta,time){
  if(!is3d||!width||!height) return;
  elapsed=time;
  angle=reduce.matches?targetAngle:T.MathUtils.lerp(angle,targetAngle,1-Math.exp(-9*delta));
  camera.position.set(Math.sin(angle)*12,view===2?10:5.25,Math.cos(angle)*12-1);
  camera.lookAt(0,view===2?.5:1.07,view===2?0:-1.07);
  camera.updateMatrixWorld();
  actors.forEach(p=>animateActor(p,elapsed,delta));
  renderer.render(scene,camera);
}
const officeLoop=createOfficeLoop(drawOffice,requestAnimationFrame,cancelAnimationFrame);
function setPauseReason(reason,active){officeLoop.set(reason,active);}
function showPause() {
  const title=manualPaused?'Lanjutkan animasi kantor':'Jeda animasi kantor';
  pauseButton.title=title;
  pauseButton.setAttribute('aria-label',title);
  pauseButton.setAttribute('aria-pressed',String(manualPaused));
  pauseButton.innerHTML=manualPaused
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m8 5 11 7-11 7z"/></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
}
setPauseReason('manual',manualPaused);
showPause();
pauseButton.onclick=()=>{manualPaused=!manualPaused;setPauseReason('manual',manualPaused);showPause();};
reduce.addEventListener('change',event=>{manualPaused=event.matches;setPauseReason('manual',manualPaused);showPause();});
const angles=[1.03,-.9,.4]; let view=0;
stage.querySelector('[data-camera]').onclick=()=>{view=(view+1)%angles.length;targetAngle=angles[view];resize();};
stage.querySelector('[data-full]').onclick=async()=>{try {if(document.fullscreenElement) await document.exitFullscreen();else await document.documentElement.requestFullscreen();}catch{}};
function showFullscreenLabel(){const button=stage.querySelector('[data-full]');const label=document.fullscreenElement?'Keluar layar penuh':'Layar penuh';button.title=label;button.setAttribute('aria-label',label);}
document.addEventListener('fullscreenchange',showFullscreenLabel);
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
  const ratio=renderer.getPixelRatio();
  if(renderer.domElement.width!==Math.floor(width*ratio)||renderer.domElement.height!==Math.floor(height*ratio)){
    renderer.setSize(width,height,false);
  }
  // A paused loop may never have painted a first frame after reload.
  if(!document.hidden&&!resize.pending){
    resize.pending=requestAnimationFrame(()=>{
      resize.pending=0;
      if(!document.hidden&&officeLoop.paused) drawOffice(0,0,elapsed);
    });
  }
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


const dialog=stage.querySelector('dialog');
const destination=dialog.querySelector('[data-content]');
const renderPanel=document.getElementById('pilihEpisode').closest('.panel');
const results=document.getElementById('hasil');
const resultHeading=results.previousElementSibling;
const panelV2 = buatPanelV2();
import {makePanel} from "./panel-v22.js";
import {makeMixer} from "./panel-mixer.js";
import {makeThemes} from "./panel-tema.js";
import {makeGuide} from "./panduan.js";
const guide=makeGuide({api:panggil,open:key=>{if(closePanel()!==false)openPanel(key)},refresh:ambil});
const animationUI=makeAnimationStudio();
const extra={buat:guide.create,proyek:guide.projects,tema:makeThemes(),mixer:makeMixer(),aset:makePanel(false),versi:makePanel(true),"animation-studio":animationUI};
function shortcutPanel(description, choices) {
 const panel=document.createElement("section");
 panel.className="studio-v2 studio-shortcuts";
 const note=document.createElement("p");note.textContent=description;panel.append(note);
 for(const [key,title,detail] of choices){
  const button=document.createElement("button");button.type="button";button.dataset.openPanel=key;
  const strong=document.createElement("strong");strong.textContent=title;
  const small=document.createElement("small");small.textContent=detail;
  button.append(strong,small);
  button.onclick=()=>{if(closePanel()!==false)openPanel(key);};
  panel.append(button);
 }
 return panel;
}
function makeProjectLibrary(){
 const panel=document.createElement("section");panel.className="studio-v2 project-library";
 const intro=document.createElement("p");intro.textContent="Cari proyek yang sudah tersimpan, lalu lanjutkan dari jenis produksi yang sesuai.";panel.append(intro);
 const toolbar=document.createElement("div");toolbar.className="project-library-toolbar";
 const searchLabel=document.createElement("label");searchLabel.textContent="Cari proyek";
 const search=document.createElement("input");search.type="search";search.placeholder="Nama atau ID proyek";search.setAttribute("aria-label","Cari nama atau ID proyek");searchLabel.append(search);
 const filterLabel=document.createElement("label");filterLabel.textContent="Jenis proyek";
 const filter=document.createElement("select");filter.setAttribute("aria-label","Filter jenis proyek");
 for(const [value,label] of [["all","Semua jenis"],["video","Edit Video"],["motion","Motion Graphics"],["animation","Animation Studio"]])filter.add(new Option(label,value));
 filterLabel.append(filter);
 const refresh=document.createElement("button");refresh.type="button";refresh.textContent="Muat ulang daftar";
 toolbar.append(searchLabel,filterLabel,refresh);
 const status=document.createElement("p");status.className="project-library-status";status.setAttribute("role","status");
 const cards=document.createElement("div");cards.className="project-library-cards";cards.setAttribute("aria-live","polite");
 panel.append(toolbar,status,cards);
 let snapshot=window.ykantorCatalogSnapshot||null;
 function items(){
  if(!snapshot)return [];
  const projects=[];
  for(const item of snapshot.edits||[])if(item.adaVideo)projects.push({kind:"video",id:item.nama,title:item.nama,detail:`${item.info?.durasiDtk?Math.ceil(item.info.durasiDtk)+" detik · ":""}${item.siapKode||item.siap?"siap ditinjau":"video tersimpan"}`,selection:item.siapKode?`kode:${item.nama}`:`edit:${item.nama}`});
  for(const item of snapshot.episodes||[])if(item.adaNaskah)projects.push({kind:"motion",id:item.episode,title:item.judul||item.episode,detail:`${item.scene||0} scene · ${item.durasiDtk??"durasi perkiraan"} detik · ${item.adaVoice?"voice-over tersedia":"tanpa voice-over"}`,selection:item.episode});
  for(const item of snapshot.animations||[])projects.push({kind:"animation",id:item.id,title:item.title||item.name||item.id,detail:`${item.durationSeconds??"durasi belum diatur"} detik · ${item.width||"?"}×${item.height||"?"} · ${item.fps||"?"} fps · ${item.codeReady?"kode siap":"belum ada kode"}`,selection:`animation:${item.id}`});
  return projects;
 }
 function resume(item){
  const step=item.kind==="video"?"1":"project";
  window.ykantorRememberProject?.(item.kind,item.id,step,item.selection);
  if(item.kind==="video"){
   const selected=document.getElementById("pilihEpisode");if(selected){selected.value=item.selection;selected.dispatchEvent(new Event("change",{bubbles:true}));}
  }else if(item.kind==="motion"){
   const selected=document.getElementById("pilihEpisode");if(selected){selected.value=item.selection;selected.dispatchEvent(new Event("change",{bubbles:true}));}
  }else{
   const selected=document.getElementById("pilihEpisode");if(selected){selected.value=item.selection;selected.dispatchEvent(new Event("change",{bubbles:true}));}
  }
  const route=item.kind==="video"?"buat":item.kind==="motion"?"motion-graphics":"animation-studio";
  if(closePanel()!==false)openPanel(route);
 }
 function render(){
  cards.replaceChildren();
  if(!snapshot){status.textContent="Memuat katalog proyek dari API lokal…";return;}
  const all=items();
  if(snapshot.status==="gagal")status.textContent=all.length?"Katalog gagal diperbarui. Daftar terakhir tetap ditampilkan; pilih Muat ulang daftar untuk mencoba lagi.":"Gagal memuat katalog. Periksa koneksi lokal, lalu coba lagi.";
  else if(snapshot.animationStatus==="gagal"&&filter.value!=="video"&&filter.value!=="motion")status.textContent="Daftar Edit Video dan Motion Graphics tersedia; katalog Animation Studio gagal dimuat.";
  else status.textContent=all.length?`${all.length} proyek tersimpan.`:"Belum ada proyek tersimpan.";
  const query=search.value.trim().toLocaleLowerCase();
  const shown=all.filter(item=>(filter.value==="all"||item.kind===filter.value)&&(!query||`${item.title} ${item.id}`.toLocaleLowerCase().includes(query)));
  if(!shown.length){const empty=document.createElement("p");empty.textContent=all.length?"Tidak ada proyek yang cocok dengan pencarian ini.":snapshot.status==="siap"?"Buat proyek baru melalui salah satu jalur produksi.":"Belum ada data untuk ditampilkan.";cards.append(empty);return;}
  for(const item of shown){
   const card=document.createElement("article");card.className="project-library-card";
   const heading=document.createElement("h3");heading.textContent=item.title;
   const meta=document.createElement("p");meta.textContent=`${({video:"Edit Video",motion:"Motion Graphics",animation:"Animation Studio"})[item.kind]} · ${item.id}`;
   const detail=document.createElement("p");detail.textContent=item.detail;
   const actions=document.createElement("div");actions.className="project-library-actions";
   const button=document.createElement("button");button.type="button";button.textContent="Lanjutkan";button.dataset.resume="";button.onclick=()=>resume(item);
   actions.append(button);card.append(heading,meta,detail,actions);cards.append(card);
  }
 }
 search.addEventListener("input",render);filter.addEventListener("change",render);
 refresh.onclick=async()=>{status.textContent="Memuat ulang katalog…";refresh.disabled=true;try{await window.ykantorRefreshProjects?.();}finally{refresh.disabled=false;}};
 window.addEventListener("ykantor:catalog",event=>{snapshot=event.detail;render();});
 render();return panel;
}
const projectMenu=makeProjectLibrary();
const themeMenu=shortcutPanel("Atur tampilan video dan media yang tersedia.",[
 ["tema","Tema video","Pilih, impor, atau kelola tema."],
 ["aset","Pustaka aset","Hubungkan media pada proyek."],
]);
const settingsMenu=shortcutPanel("Pengaturan dan alat lanjutan YKANTOR.",[
 ["edit","Edit MP4 lanjutan","Kelola video, rencana, audio, dan kode."],
 ["transkrip","Transkrip & waktu","Periksa, koreksi, atau ekspor transkrip."],
 ["paket","Paket AI","Ekspor paket sesuai jenis proyek aktif."],
 ["mixer","Mixer audio","Atur kanal dan versi campuran."],
 ["safe","Safe Zone","Atur panduan area aman preview."],
 ["versi","Riwayat versi","Pulihkan versi proyek sebelumnya."],
 ["status","Status Moka","Lihat status pekerjaan dan panduan."],
]);
function setActiveProject(value=pilihEl.value){
 if(!value)window.proyekStudio=null;
 else if(value.startsWith("animation:"))window.proyekStudio="animation/"+value.slice("animation:".length);
 else {const match=/^(edit|kode):(.+)$/.exec(value);window.proyekStudio=match?(match[1]+"/"+match[2]):"episode/"+value;}
 window.ykantorProjectMode=window.proyekStudio?.startsWith("animation/")?"animation":window.proyekStudio?.startsWith("episode/")?"motion":"video";
 renderMokaStatus();
}
window.ykantorSetProject=setActiveProject;
pilihEl.addEventListener("change",()=>setActiveProject());
const motionPanel=document.createElement('section');
motionPanel.className='studio-v2 motion-workbench';
motionPanel.hidden=true;
motionPanel.innerHTML='<p class="motion-intro">Buat animasi tanpa wajah dari naskah, storyboard, voice-over, ilustrasi, dan kode episode. MP4 sumber tidak wajib.</p><h3>Buat atau perbarui episode</h3>';
motionPanel.append(formEl);
const motionChildren=[...formEl.children];
const motionStepDefs=[
 {id:"project",title:"1 · Proyek & tema",hint:"Tentukan nama episode dan arah visual.",nodes:motionChildren.slice(0,3)},
 {id:"script",title:"2 · Naskah & suara",hint:"Tulis atau unggah naskah, lalu tambahkan voice-over bila ada.",nodes:motionChildren.slice(3,8)},
 {id:"code",title:"3 · Kode & kirim",hint:"Kode Remotion bersifat opsional. Periksa atau kirim bahan setelah siap.",nodes:motionChildren.slice(8)},
];
const motionStepper=document.createElement("div");motionStepper.className="motion-stepper";motionStepper.setAttribute("role","group");motionStepper.setAttribute("aria-label","Langkah Motion Graphics");
const motionPages=[];
for(const [index,definition] of motionStepDefs.entries()){
 const button=document.createElement("button");button.type="button";button.dataset.motionStep=definition.id;button.textContent=definition.title;button.setAttribute("aria-current",index===0?"step":"false");motionStepper.append(button);
 const page=document.createElement("section");page.className="motion-step-page";page.dataset.motionPage=definition.id;page.hidden=index!==0;
 const heading=document.createElement("h4");heading.textContent=definition.title;
 const hint=document.createElement("p");hint.className="motion-step-hint";hint.textContent=definition.hint;
 page.append(heading,hint,...definition.nodes);
 const actions=document.createElement("div");actions.className="motion-step-actions";
 if(index>0){const previous=document.createElement("button");previous.type="button";previous.textContent="Kembali";previous.onclick=()=>showMotionStep(motionStepDefs[index-1].id);actions.append(previous);}
 if(index<motionStepDefs.length-1){const next=document.createElement("button");next.type="button";next.className="utama";next.textContent="Lanjut";next.onclick=()=>showMotionStep(motionStepDefs[index+1].id);actions.append(next);}
 page.append(actions);motionPages.push(page);
}
function showMotionStep(id){
 motionPages.forEach(page=>page.hidden=page.dataset.motionPage!==id);
 motionStepper.querySelectorAll("[data-motion-step]").forEach(button=>button.setAttribute("aria-current",button.dataset.motionStep===id?"step":"false"));
 motionPanel.querySelectorAll("[data-yk-primary]").forEach(button=>delete button.dataset.ykPrimary);
 const page=motionPages.find(item=>item.dataset.motionPage===id);
 const primary=page?.querySelector(".motion-step-actions button.utama")||(id==="code"?document.getElementById("tombolKirim"):null);
 if(primary)primary.dataset.ykPrimary="";
 const selected=pilihEl.value;
 if(selected&&!selected.startsWith("animation:")){const project=pilihanTerpilih(selected);if(project.jenis==="episode")window.ykantorRememberProject?.("motion",project.nama,id,selected);}
}
motionStepper.querySelectorAll("[data-motion-step]").forEach(button=>button.addEventListener("click",()=>showMotionStep(button.dataset.motionStep)));
formEl.prepend(motionStepper,...motionPages);
const episodeHeading=document.createElement('h3');episodeHeading.textContent='Episode Motion Graphics';
motionPanel.append(episodeHeading,document.getElementById('episode'));
const motionActions=shortcutPanel('Lanjutkan ke keluaran episode yang dipilih.',[
 ['render','Preview & Render','Periksa preview atau mulai render episode.'],
 ['paket','Paket AI','Salin prompt dan paket sesuai proyek episode.'],
]);
motionPanel.append(motionActions);stage.append(motionPanel);
const mokaPanel=document.createElement('section');
mokaPanel.className='studio-v2 moka-work-status';
mokaPanel.innerHTML='<p data-moka-state></p><p data-moka-project></p><p data-moka-progress></p><p class="moka-guide">Panduan: Edit Video untuk rekaman MP4, Motion Graphics untuk episode edukasi, atau Animation Studio untuk cerita karakter. Setiap jalur bisa dipreview dan dirender tanpa mencampur proyek.</p>';
setActiveProject();
const parts={buat:[guide.create],"motion-graphics":[motionPanel],"animation-studio":[animationUI.panel],"proyek-menu":[projectMenu],proyek:[guide.projects],"tema-menu":[themeMenu],tema:[extra.tema],mixer:[extra.mixer],aset:[extra.aset],versi:[extra.versi],paket:[panelV2.paket],safe:[panelV2.safe],transkrip:[panelV2.transkrip],edit:[document.getElementById('formEditVideo')],render:[...renderPanel.children].filter(el=>!['H2'].includes(el.tagName)&&el!==results),hasil:[resultHeading,results],pengaturan:[settingsMenu],status:[mokaPanel,elemen.animator.sec,document.getElementById('diperbarui'),document.getElementById('tombolDemo')]};
const labels={buat:"Edit Video","motion-graphics":"Motion Graphics","animation-studio":"Animation Studio","proyek-menu":"Proyek Saya",proyek:"Daftar Proyek","tema-menu":"Tema & Aset",tema:"Tema Video",mixer:"Mixer Audio",aset:"Pustaka Aset",versi:"Riwayat Versi",paket:'Paket AI',safe:'Safe Zone',transkrip:"Transkrip & Waktu",edit:'Edit Video MP4',render:'Preview & Render',hasil:"Hasil Render",pengaturan:"Pengaturan",status:'Status Moka'};
const anchors=new Map();
for(const node of Object.values(parts).flat()){
 const anchor=document.createComment('panel studio');node.before(anchor);anchors.set(node,anchor);
}
let active=null;
let lastFocus=null;
function openPanel(key){
 if(dialog.open) return;
 if(key==='animation-studio')window.ykantorProjectMode='animation';
 else if(key==='motion-graphics')window.ykantorProjectMode='motion';
 else if(key==='buat'||key==='edit')window.ykantorProjectMode='video';
 extra[key]?.open().catch(e=>{
   const host=extra[key].panel||extra[key];
   const message=host.querySelector?.("[data-status],[role=status]");
   if(message)message.textContent=e.message;
   else console.error(e);
 });
 if(key==='motion-graphics')motionPanel.hidden=false;
 panelV2.buka(key);
 if(key==="render" && window.proyekStudio){
   const [type,name]=window.proyekStudio.split("/");
   const wanted=type==="animation"?"animation:"+name:type==="edit"?"edit:"+name:type==="kode"?"kode:"+name:name;
   if(wanted!==pilihEl.value){
     const match=[...pilihEl.options].find(o=>wanted===o.value);
     if(match){pilihEl.value=match.value;pilihEl.dispatchEvent(new Event("change",{bubbles:true}));aturTombol();}
   }
 }
 active=key; dialog.querySelector('h2').textContent=labels[key];
 const focused=document.activeElement;
 lastFocus=focused&&focused!==document.body&&!options.contains(focused)?focused:stage.querySelector('[data-menu]');
 destination.append(...parts[key]);dialog.showModal();setPauseReason('panel',true);toggleMenu(false);
}
window.ykantorOpenPanel=(key)=>{if(dialog.open)return active===key;openPanel(key);return true;};
function closePanel(){if(extra[active]?.close()===false)return false;panelV2.tutup(active);for(const node of parts[active]||[]){const anchor=anchors.get(node);if(anchor?.parentNode)anchor.after(node);else node.remove();}if(active==='motion-graphics')motionPanel.hidden=true;active=null;dialog.close();syncOfficePause();setPauseReason('panel',false);if(lastFocus?.isConnected)lastFocus.focus();lastFocus=null;}
dialog.addEventListener('cancel',event=>{event.preventDefault();closePanel();});
dialog.querySelector('header button').onclick=closePanel;
const back=document.createElement("button");
back.textContent="Kembali";
back.onclick=()=>{if(closePanel()!==false)toggleMenu(true);};
dialog.querySelector("header").prepend(back);
dialog.onclick=e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel();}};
const options=stage.querySelector('[data-options]');
const menuButton=stage.querySelector('[data-menu]');
function toggleMenu(show){options.hidden=!show;menuButton.setAttribute('aria-expanded',String(show));if(!show&&options.contains(document.activeElement))menuButton.focus();}
menuButton.onclick=()=>toggleMenu(options.hidden);
stage.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>openPanel(b.dataset.panel));
document.addEventListener('keydown',e=>{if(e.key==='Escape')toggleMenu(false);});
stage.querySelector('[data-status]').onclick=()=>openPanel('status');
const statusText=stage.querySelector('[data-status] small');
function renderMokaStatus(){
 const snapshot=window.ykantorStatusSnapshot?.()||{};
 const state=mokaPanel.querySelector('[data-moka-state]');
 const project=mokaPanel.querySelector('[data-moka-project]');
 const badge=stage.querySelector('[data-status]');
 const progress=mokaPanel.querySelector('[data-moka-progress]');
 const agent=snapshot.animator||{};
 badge.dataset.state=snapshot.demo?'demo':snapshot.connected===false?'error':agent.status||'nunggu';
 state.textContent=snapshot.demo?'Mode demo aktif — status yang tampil adalah contoh, bukan progres pekerjaan.':
  snapshot.connected===false?'Koneksi status lokal terputus.':`Status aktual Moka: ${agent.status||elemen.animator.lencana.textContent} · ${agent.message||elemen.animator.pesan.textContent}`;
 const current=window.proyekStudio;
 project.textContent='Proyek aktif: '+(current?current.replace(/^episode\//,'Motion Graphics · ').replace(/^animation\//,'Animation Studio · ').replace(/^edit\//,'Edit Video · ').replace(/^kode\//,'Edit Video kode · '):'belum ada proyek dipilih.');
 if(snapshot.demo)progress.textContent='Progres render/transkripsi aktual tidak tersedia dalam mode demo.';
 else if(snapshot.job?.known&&snapshot.job.status==='jalan')progress.textContent=`Render ${snapshot.job.jenis==='animation'?'Animation Studio':snapshot.job.jenis==='episode'?'Motion Graphics':'Edit Video'} · ${snapshot.job.episode||''}: ${Number.isFinite(snapshot.job.persen)?snapshot.job.persen+'%':'sedang berjalan'}`;
 else if(snapshot.transcription)progress.textContent='Transkripsi: '+snapshot.transcription;
 else if(agent.status==='kerja'&&/(render|transkrip|whisper).*\d{1,3}\s*%/i.test(agent.message||''))progress.textContent=agent.message;
 else if(snapshot.job?.known)progress.textContent='Tidak ada render aktif; progres transkripsi tidak tersedia.';
 else progress.textContent='Progres render/transkripsi belum tersedia.';
}
function syncOfficePause(){
 const busy=Boolean(jobJalan||previewSibuk||previewData?.status==='menyalakan'||previewData?.status==='siap');
 setPauseReason('heavy',busy);
 window.dispatchEvent(new CustomEvent("ykantor:preview-state",{detail:previewData}));
 renderMokaStatus();
}
function refresh(){statusText.textContent='Animator · '+elemen.animator.lencana.textContent+' · '+elemen.animator.pesan.textContent;renderMokaStatus();}
new MutationObserver(refresh).observe(elemen.animator.sec,{childList:true,subtree:true,attributes:true}); refresh();
const ray=new T.Raycaster();
const interactiveTargets=[];
scene.traverse(node=>{if(node.userData.officeAction)interactiveTargets.push(node);});
const tooltip=document.createElement('div');
tooltip.className='moka-tooltip';tooltip.setAttribute('role','tooltip');tooltip.hidden=true;stage.append(tooltip);
let hovered=null, pointer=null;
const originalMaterials=new Map();
function setHighlight(target,active){
 if(!target)return;
 target.traverse(node=>{
  if(!node.isMesh)return;
  if(active&&!originalMaterials.has(node)){
   const original=node.material;
   const glow=Array.isArray(original)?original.map(m=>m.clone()):original.clone();
   for(const material of (Array.isArray(glow)?glow:[glow]))if(material.emissive){material.emissive.set('#b9d6ff');material.emissiveIntensity=.24;}
   originalMaterials.set(node,{original,glow});node.material=glow;
  }else if(!active&&originalMaterials.has(node)){
   const {original,glow}=originalMaterials.get(node);node.material=original;
   for(const material of (Array.isArray(glow)?glow:[glow]))material.dispose();
   originalMaterials.delete(node);
  }
 });
}
function setHovered(target,event){
 if(target!==hovered){setHighlight(hovered,false);hovered=target;setHighlight(hovered,true);}
 frame.style.cursor=target?'pointer':'grab';
 tooltip.hidden=!target;
 if(target){tooltip.textContent=target.userData.officeLabel;tooltip.style.left=Math.min(innerWidth-190,event.clientX+14)+'px';tooltip.style.top=Math.min(innerHeight-54,event.clientY+14)+'px';}
}
function hitTarget(event){
 const reasons=officeLoop.reasons;
 if(reasons.has('panel')||reasons.has('hidden')||reasons.has('heavy'))return null;
 const rect=frame.getBoundingClientRect();
 if(!rect.width||!rect.height)return null;
 ray.setFromCamera(new T.Vector2((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2),camera);
 const hit=ray.intersectObjects(interactiveTargets,true)[0];
 let node=hit?.object;
 while(node&&!node.userData.officeAction)node=node.parent;
 return node||null;
}
frame.addEventListener('pointerdown',event=>{
 if(!event.isPrimary||(event.pointerType==='mouse'&&event.button!==0))return;
 pointer={id:event.pointerId,x:event.clientX,y:event.clientY,lastX:event.clientX,dragging:false};
 try{frame.setPointerCapture(event.pointerId);}catch{}
});
frame.addEventListener('pointermove',event=>{
 if(pointer?.id===event.pointerId){
  const dx=event.clientX-pointer.lastX;pointer.lastX=event.clientX;
  if(Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)>7)pointer.dragging=true;
  if(pointer.dragging){targetAngle-=dx*.008;setHovered(null,event);return;}
 }
 if(event.pointerType!=='touch')setHovered(hitTarget(event),event);
});
frame.addEventListener('pointerup',event=>{
 if(pointer?.id!==event.pointerId)return;
 const wasDrag=pointer.dragging;pointer=null;
 try{frame.releasePointerCapture(event.pointerId);}catch{}
 if(wasDrag){setHovered(null,event);return;}
 const target=hitTarget(event);
 setHovered(target,event);
 if(target)openPanel(target.userData.officeAction);
});
frame.addEventListener('pointercancel',event=>{if(pointer?.id===event.pointerId)pointer=null;setHovered(null,event);});
frame.addEventListener('pointerleave',event=>{if(!pointer)setHovered(null,event);});
document.addEventListener('visibilitychange',()=>{setPauseReason('hidden',document.hidden);syncOfficePause();if(!document.hidden&&officeLoop.paused)resize();});
renderer.domElement.addEventListener('webglcontextrestored',resize);
setPauseReason('hidden',document.hidden);
window.ykantorOfficeSync=syncOfficePause;
syncOfficePause();
document.body.classList.add('moka-live');
document.documentElement.classList.remove('moka-boot');
resize();
