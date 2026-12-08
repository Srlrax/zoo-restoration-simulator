import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const GAME_SLUG = 'restore-zoo';
const sdk = window.Legion?.SDK;
if (sdk) {
  window.Legion.SDK.init({ gameSlug: 'restore-zoo' });
}

const loading = document.querySelector('#loading');
const lobby = document.querySelector('#lobby');
const hud = document.querySelector('#hud');
const status = document.querySelector('#lobby-status');
const taskTitle = document.querySelector('#task-title');
const taskDescription = document.querySelector('#task-description');
const interaction = document.querySelector('#interaction');
const progressLabel = document.querySelector('#progress-label');
const progressBar = document.querySelector('#progress-bar');
const toast = document.querySelector('#toast');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb5a0);
scene.fog = new THREE.Fog(0x9bb5a0, 28, 100);
const camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.1, 180);
camera.position.set(0, 1.7, 8);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.querySelector('#game').appendChild(renderer.domElement);
renderer.domElement.style.position = 'absolute';
renderer.domElement.style.inset = '0';
renderer.domElement.style.zIndex = '0';

scene.add(new THREE.HemisphereLight(0xe5f0df, 0x53634c, 2.0));
const sun = new THREE.DirectionalLight(0xfff0d7, 2.1);
sun.position.set(-12, 22, 9);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
scene.add(sun);

const materials = {
  grass: new THREE.MeshStandardMaterial({ color: 0x526f4d, roughness: 1 }),
  concrete: new THREE.MeshStandardMaterial({ color: 0x858b82, roughness: 1 }),
  clean: new THREE.MeshStandardMaterial({ color: 0xb5b8ad, roughness: .8 }),
  wall: new THREE.MeshStandardMaterial({ color: 0xb5a98d, roughness: .9 }),
  dark: new THREE.MeshStandardMaterial({ color: 0x34443a, roughness: .8 }),
  trim: new THREE.MeshStandardMaterial({ color: 0x526a52, roughness: .7 }),
  dirty: new THREE.MeshStandardMaterial({ color: 0x4c5545, roughness: 1 }),
  crack: new THREE.MeshStandardMaterial({ color: 0x292d29, roughness: 1 }),
  paint: new THREE.MeshStandardMaterial({ color: 0x9aa98b, roughness: .8 })
};
function box(w,h,d,mat,x,y,z,cast=true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
  mesh.position.set(x,y,z); mesh.castShadow=cast; mesh.receiveShadow=true; scene.add(mesh); return mesh;
}
function plane(w,d,mat,x,y,z) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w,d),mat);
  mesh.rotation.x=-Math.PI/2; mesh.position.set(x,y,z); mesh.receiveShadow=true; scene.add(mesh); return mesh;
}

// Restoration yard and an abandoned entrance building.
plane(180,180,materials.grass,0,-.13,0);
plane(34,25,materials.concrete,0,0,0);
box(15,5,.7,materials.wall,0,2.5,-12);
box(.6,5,8,materials.wall,-7.2,2.5,-8);
box(.6,5,8,materials.wall,7.2,2.5,-8);
box(5,.35,.9,materials.trim,0,4.9,-11.5);
box(3,.18,.15,materials.dark,0,4.4,-11.1);
for(let i=0;i<5;i++){box(.12,3,.12,materials.trim,-5+i*2.5,1.5,-11.5);}
for(let i=0;i<8;i++){
  const x=-16+(i%4)*10, z=-18-Math.floor(i/4)*13;
  const trunk=box(.45,3,.45,new THREE.MeshStandardMaterial({color:0x574635}),x,1.5,z);
  const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.1,1),new THREE.MeshStandardMaterial({color:i%2?0x486c45:0x587b4e,roughness:1}));
  crown.position.set(x,4,z); crown.castShadow=true; scene.add(crown);
}
for(let i=0;i<5;i++) box(1.2,.08,.3,materials.dark,-12+i*6,.05,7+(i%2)*1.5,false);

const jobs = [
  {name:'Pressure wash the entrance',detail:'Clean the stained concrete patch. Hold the mouse button while looking at it.',kind:'wash',pos:new THREE.Vector3(-5,0,3),progress:0,done:false},
  {name:'Repair the cracked walkway',detail:'Move close to the marked crack and press E to repair it.',kind:'repair',pos:new THREE.Vector3(5,0,2),progress:0,done:false},
  {name:'Repaint the welcome wall',detail:'Move close to the faded wall and press E to repaint it.',kind:'paint',pos:new THREE.Vector3(0,0,-11),progress:0,done:false},
  {name:'Clear the entrance litter',detail:'Pick up the scattered rubbish by pressing E nearby.',kind:'litter',pos:new THREE.Vector3(10,0,7),progress:0,done:false}
];
const jobMeshes=[];
jobs.forEach((job,index)=>{
  const marker=new THREE.Mesh(new THREE.CylinderGeometry(.65,.65,.08,32),new THREE.MeshStandardMaterial({color:0xb6d98a,emissive:0x263d18,roughness:.5}));
  marker.position.set(job.pos.x,.08,job.pos.z); marker.receiveShadow=true; scene.add(marker);
  const beacon=new THREE.Mesh(new THREE.TorusGeometry(.42,.045,8,32),new THREE.MeshBasicMaterial({color:0xc9ec9a}));
  beacon.rotation.x=Math.PI/2; beacon.position.set(job.pos.x,.18,job.pos.z); scene.add(beacon);
  jobMeshes.push({marker,beacon});
  if(job.kind==='wash') plane(3.5,3,materials.dirty,job.pos.x,.012,job.pos.z);
  if(job.kind==='repair'){
    for(let k=0;k<3;k++) box(.08,.025,.8,materials.crack,job.pos.x-.5+k*.5,.025,job.pos.z+(k%2)*.2,false);
  }
  if(job.kind==='paint') box(4,2.6,.12,materials.dirty,job.pos.x,1.8,job.pos.z+.42);
  if(job.kind==='litter'){
    for(let k=0;k<5;k++){const bit=box(.35,.08,.25,new THREE.MeshStandardMaterial({color:k%2?0x9b9b80:0x526d83}),job.pos.x+(k-2)*.45,.1,job.pos.z+(k%2)*.3);bit.rotation.y=k*.7;}
  }
});

const keys={};
let playing=false, yaw=0, pitch=0, currentJob=null, washHeld=false, totalProgress=0;
const player={position:new THREE.Vector3(0,1.7,8),speed:5.2};
camera.position.copy(player.position);
function showToast(message){toast.textContent=message;toast.classList.remove('hidden');clearTimeout(showToast.timer);showToast.timer=setTimeout(()=>toast.classList.add('hidden'),2400);}
function updateJobCard(job){
  currentJob=job;
  if(!job){interaction.classList.add('hidden');taskTitle.textContent='Explore the zoo';taskDescription.textContent='Find a glowing marker to discover the next restoration task.';return;}
  taskTitle.textContent=job.done?'Completed: '+job.name:job.name;
  taskDescription.textContent=job.done?'Great work! Find another glowing marker.':job.detail;
  interaction.classList.toggle('hidden',job.done || player.position.distanceTo(job.pos)>3.2);
}
function updateProgress(){
  totalProgress=Math.round(jobs.filter(j=>j.done).length/jobs.length*100);
  progressLabel.textContent=totalProgress+'%';progressBar.style.width=totalProgress+'%';
}
function finishJob(job){
  if(job.done)return;job.done=true;job.progress=1;
  const idx=jobs.indexOf(job);jobMeshes[idx].marker.material.color.set(0x557c4b);jobMeshes[idx].beacon.material.color.set(0x7d9b75);
  if(job.kind==='wash') plane(3.5,3,materials.clean,job.pos.x,.02,job.pos.z);
  if(job.kind==='paint'){const fresh=box(4,2.6,.14,materials.paint,job.pos.x,1.8,job.pos.z+.5);fresh.castShadow=false;}
  if(job.kind==='litter')showToast('Entrance litter cleared!');
  else showToast('Restoration task completed!');
  updateProgress();updateJobCard(null);
  if(jobs.every(j=>j.done))showToast('Area restored! Excellent work, crew.');
}
function interact(){
  if(!currentJob || currentJob.done || player.position.distanceTo(currentJob.pos)>3.2)return;
  if(currentJob.kind==='wash'){showToast('Hold the left mouse button while facing the stained concrete.');return;}
  if(currentJob.kind==='repair'||currentJob.kind==='paint'||currentJob.kind==='litter')finishJob(currentJob);
}
document.querySelectorAll('.difficulty').forEach(button=>button.addEventListener('click',()=>{
  const difficulty=button.dataset.difficulty;
  document.querySelector('#difficulty-label').textContent=difficulty.toUpperCase()+' SHIFT';
  lobby.classList.add('hidden');hud.classList.remove('hidden');playing=true;
  status.textContent='';updateJobCard(jobs[0]);
  renderer.domElement.requestPointerLock?.();
  showToast(difficulty+' shift started. Welcome to the zoo!');
}));
document.querySelector('#back-button').addEventListener('click',()=>{
  playing=false;document.exitPointerLock?.();hud.classList.add('hidden');lobby.classList.remove('hidden');
});
document.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&playing)interact();});
document.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{
  if(document.pointerLockElement!==renderer.domElement||!playing)return;
  yaw-=e.movementX*.0022;pitch-=e.movementY*.0022;pitch=Math.max(-1.35,Math.min(1.35,pitch));
});
document.addEventListener('mousedown',e=>{if(e.button===0&&playing)washHeld=true;});
document.addEventListener('mouseup',()=>washHeld=false);
renderer.domElement.addEventListener('click',()=>{if(playing&&document.pointerLockElement!==renderer.domElement)renderer.domElement.requestPointerLock?.();});
document.addEventListener('pointerlockchange',()=>{if(playing&&document.pointerLockElement!==renderer.domElement)washHeld=false;});
let portalLoadingEnded = false;
function animate(){
  requestAnimationFrame(animate);
  const dt=Math.min(clock.getDelta(),.05);
  if(playing){
    const forward=new THREE.Vector3(-Math.sin(yaw),0,-Math.cos(yaw));
    const right=new THREE.Vector3(Math.cos(yaw),0,-Math.sin(yaw));
    const move=new THREE.Vector3();
    if(keys.KeyW||keys.ArrowUp)move.add(forward);
    if(keys.KeyS||keys.ArrowDown)move.sub(forward);
    if(keys.KeyD||keys.ArrowRight)move.add(right);
    if(keys.KeyA||keys.ArrowLeft)move.sub(right);
    if(move.lengthSq()>0){move.normalize().multiplyScalar(player.speed*dt);player.position.add(move);}
    player.position.x=THREE.MathUtils.clamp(player.position.x,-24,24);
    player.position.z=THREE.MathUtils.clamp(player.position.z,-25,18);
    camera.position.copy(player.position);camera.rotation.order='YXZ';camera.rotation.y=yaw;camera.rotation.x=pitch;
    let nearest=null,dist=Infinity;
    for(const job of jobs){const d=player.position.distanceTo(job.pos);if(!job.done&&d<dist){nearest=job;dist=d;}}
    if(nearest!==currentJob)updateJobCard(nearest);
    interaction.classList.toggle('hidden',!nearest||dist>3.2||nearest.done);
    if(nearest?.kind==='wash'&&washHeld&&dist<5){
      nearest.progress=Math.min(1,nearest.progress+dt*.24);
      taskDescription.textContent='Pressure washing… '+Math.round(nearest.progress*100)+'%';
      if(nearest.progress>=1)finishJob(nearest);
    }
    jobMeshes.forEach((item,i)=>{item.beacon.rotation.z+=dt*.7;item.marker.position.y=.08+Math.sin(performance.now()*.002+i)*.025;});
  }
  renderer.render(scene,camera);
  if (!portalLoadingEnded && window.Legion?.SDK?.game?.loadingEnd) {
    portalLoadingEnded = true;
    window.Legion.SDK.game.loadingEnd();
  }
}
const clock=new THREE.Clock();
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);});
loading.classList.add('hidden');
if(!sdk)status.textContent='Boxity SDK could not load. The local game can still be tested.';
animate();