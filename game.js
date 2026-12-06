(() => {
"use strict";
const $ = id => document.getElementById(id);
const view = $("view");
const menu = $("menu"), hud = $("hud"), finish = $("finish");
let scene,camera,renderer,clock,player,ground,obstacles=[],remoteMeshes=new Map();
let peer=null,connections=new Map(),isHost=false,roomCode="",seed=1,started=false,finished=false;
let keys={},touchKeys={},velocityY=0,onGround=false,elapsed=0,lastNet=0,checkpoint=0,courseLength=520;
let nickname="Player",playerId="local",runStart=0,platforms=[];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function rng(s){let x=s>>>0;return()=>{x=(x+0x6D2B79F5)|0;let t=Math.imul(x^(x>>>15),1|x);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296}}
function codeFromSeed(s){return s.toString(36).toUpperCase().padStart(6,"0").slice(-6)}
function setStatus(t){const label=$("connection").lastElementChild;if(label)label.textContent=t;else $("connection").textContent=t}
function toast(t){$("toast").textContent=t}
function initThree(){
 if(renderer)return;
 scene=new THREE.Scene();scene.background=new THREE.Color(0x8fc7d8);scene.fog=new THREE.Fog(0xb7dce2,95,260);
 camera=new THREE.PerspectiveCamera(62,innerWidth/innerHeight,.1,500);camera.position.set(9,10,-13);camera.lookAt(0,0,18);
 renderer=new THREE.WebGLRenderer({antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;view.appendChild(renderer.domElement);
 scene.add(new THREE.HemisphereLight(0xffffff,0x78918c,2.4));
 const sun=new THREE.DirectionalLight(0xfff4d8,3.2);sun.position.set(-24,38,18);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);scene.add(sun);
 const mat=new THREE.MeshStandardMaterial({color:0x789d91,roughness:.95});
 ground=new THREE.Mesh(new THREE.BoxGeometry(24,2,courseLength+80),mat);ground.position.set(0,-2,(courseLength-20)/2);ground.receiveShadow=true;scene.add(ground);
 const grid=new THREE.GridHelper(24,24,0x668c7c,0x9ab8aa);grid.position.set(0,-.98,courseLength/2);scene.add(grid);
 player=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.85,4,8),new THREE.MeshStandardMaterial({color:0x72e0bd}));body.position.y=.85;body.castShadow=true;player.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),new THREE.MeshStandardMaterial({color:0xffd5aa}));head.position.y=1.65;player.add(head);scene.add(player);
 clock=new THREE.Clock();window.addEventListener("resize",resize);animate();
}
function resize(){if(!renderer)return;camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight)}
function addBlock(x,y,z,w,h,d,color=0xf0a44b,type="solid"){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color,roughness:.7,emissive:type==="hazard"?0x441000:0x000000}));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;m.userData={type,w,h,d,baseY:y,baseX:x,phase:Math.random()*6};scene.add(m);obstacles.push(m);return m;
}
function clearCourse(){for(const o of obstacles)scene.remove(o);obstacles=[];for(const m of remoteMeshes.values())scene.remove(m);remoteMeshes.clear();scene.remove(ground);if(player)scene.remove(player);ground=null;player=null}
function buildCourse(s){
 initThree();clearCourse();seed=s>>>0;const rand=rng(seed);courseLength=520;
 ground=new THREE.Mesh(new THREE.BoxGeometry(24,2,courseLength+50),new THREE.MeshStandardMaterial({color:0x263941,roughness:.95}));ground.position.set(0,-2,courseLength/2);ground.receiveShadow=true;scene.add(ground);
 const g=new THREE.GridHelper(24,24,0x52736b,0x344b4a);g.position.set(0,-.98,courseLength/2);scene.add(g);
 player=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.42,.85,4,8),new THREE.MeshStandardMaterial({color:0x72e0bd}));body.position.y=.85;body.castShadow=true;player.add(body);const head=new THREE.Mesh(new THREE.SphereGeometry(.27,12,10),new THREE.MeshStandardMaterial({color:0xffd5aa}));head.position.y=1.65;player.add(head);scene.add(player);
 // Start and finish platforms
 addBlock(0,-.35,0,8,.7,8,0x72e0bd);addBlock(0,-.35,courseLength,10,.7,10,0x72e0bd);
 let z=10;
 while(z<courseLength-10){
   const gap=7+rand()*3;z+=gap;
   const x=(rand()-.5)*8, type=Math.floor(rand()*6);
   if(type===0){
     addBlock(x,0,z,2.8,.7,2.8,0xf0a44b);
     addBlock(x+(rand()-.5)*5,.65,z+4,2.5,.7,2.5,0xf0a44b);
   } else if(type===1){
     const opening=(rand()-.5)*7;
     const leftWidth=opening+5.5, rightWidth=5.5-opening;
     addBlock((opening-8.5)/2,1.35,z,leftWidth,2.7,1.1,0x537caa);
     addBlock((opening+8.5)/2,1.35,z,rightWidth,2.7,1.1,0x537caa);
   } else if(type===2){
     addBlock(x,.55,z,5,1.1,1.1,0xf0a44b);
     addBlock(0,.2,z+4,18,.4,1.4,0xff5964,"hazard");
   } else if(type===3){
     addBlock(x,.35,z,2,.7,2,0x72e0bd);
     addBlock(x+(rand()-.5)*6,.85,z+3,2,.7,2,0x72e0bd);
     addBlock(x,.35,z+6,2,.7,2,0x72e0bd);
   } else if(type===4){
     addBlock(x,2.15,z,7,.55,1.2,0x9a8cff);
     addBlock(x-3.1,1,z,.7,2,1.2,0x9a8cff);
     addBlock(x+3.1,1,z,.7,2,1.2,0x9a8cff);
   } else {
     addBlock(x,.65,z,3,.7,2.4,0x9a8cff,"moving");
     addBlock(-x*.65,.25,z+4,3,.5,2.2,0xf0a44b,"bounce");
   }
 }
 addBlock(0,1,courseLength+2,3,2,1,0x72e0bd);
 player.position.set(0,0,2);velocityY=0;elapsed=0;finished=false;runStart=performance.now();checkpoint=0;
}
function resetRun(){buildCourse(seed);toast("Course reset!")}
function startGame(s){$("game").classList.add("playing");menu.classList.add("hidden");finish.classList.add("hidden");hud.classList.remove("hidden");started=true;buildCourse(s);$("stage").textContent="ROUTE 01";toast("Reach the green finish platform!")}
function makeRemote(id,name,color){
 let p=remoteMeshes.get(id);if(p)return p;p=new THREE.Group();const m=new THREE.Mesh(new THREE.CapsuleGeometry(.4,.8,4,8),new THREE.MeshStandardMaterial({color:color||0xffd166}));m.position.y=.8;p.add(m);const h=new THREE.Mesh(new THREE.SphereGeometry(.25,10,8),new THREE.MeshStandardMaterial({color:0xffd5aa}));h.position.y=1.5;p.add(h);scene.add(p);remoteMeshes.set(id,p);return p;
}
function broadcast(data){for(const c of connections.values())if(c.open)try{c.send(data)}catch(e){}}
function connectPeer(hosting){
 if(!window.Peer){setStatus("P2P library failed to load. Try refreshing.");return}
 isHost=hosting;nickname=($("nickname").value.trim()||"Player").slice(0,16);playerId="p"+Math.random().toString(36).slice(2,9);
 setStatus(hosting?"Creating room…":"Connecting…");
 const id=hosting?"pakour-"+Math.random().toString(36).slice(2,8):undefined;
 peer=new Peer(id,{debug:1});
 peer.on("open",id=>{
  if(hosting){roomCode=id.replace("pakour-","").toUpperCase();$("roomCode").value=roomCode;seed=(Math.random()*0xffffffff)>>>0;setStatus("Room "+roomCode+" ready — share the code!");startGame(seed)}
  else setStatus("Connected to room host.");
 });
 peer.on("connection",c=>{if(isHost)setupConnection(c)});
 peer.on("error",e=>{setStatus("Network: "+e.type+" — check connection or try another room.");console.warn(e)});
 peer.on("disconnected",()=>setStatus("P2P disconnected. Reconnecting…"));
 peer.on("close",()=>setStatus("Connection closed."));
 if(!hosting){const code=$("roomCode").value.trim().toLowerCase();if(!code){setStatus("Enter a room code first.");peer.destroy();return}const c=peer.connect("pakour-"+code,{reliable:true});setupConnection(c,true)}
}
function setupConnection(c,isClient=false){
 c.on("open",()=>{connections.set(c.peer,c);if(isHost)c.send({type:"welcome",seed,hostName:nickname});else c.send({type:"hello",name:nickname,id:playerId});setStatus("P2P connected · "+connections.size+" guest(s)");});
 c.on("data",d=>{
  if(!d||typeof d!=="object")return;
  if(isHost&&d.type==="hello"){c.send({type:"welcome",seed,hostName:nickname});}
  if(d.type==="welcome"){if(!isHost){startGame(d.seed);toast("Joined "+d.hostName+"'s course")}}
  if(d.type==="state"&&isHost){broadcast({type:"remote",id:c.peer,name:d.name,x:d.x,y:d.y,z:d.z})}
  if(d.type==="remote"&&!isHost){const p=makeRemote(d.id,d.name);p.position.set(d.x,d.y,d.z)}
  if(d.type==="remote"&&isHost){const p=makeRemote(d.id,d.name);p.position.set(d.x,d.y,d.z)}
 });
 c.on("close",()=>{connections.delete(c.peer);const p=remoteMeshes.get(c.peer);if(p){scene.remove(p);remoteMeshes.delete(c.peer)}setStatus("Player left · "+connections.size+" connected")});
 c.on("error",e=>console.warn("P2P connection",e));
}
function joinRoom(){const code=$("roomCode").value.trim().toLowerCase();if(!code){setStatus("Enter a room code first.");return}connectPeer(false)}
function solo(){nickname=($("nickname").value.trim()||"Player").slice(0,16);seed=(Math.random()*0xffffffff)>>>0;startGame(seed)}
function endToMenu(){$("game").classList.remove("playing");started=false;hud.classList.add("hidden");finish.classList.add("hidden");menu.classList.remove("hidden");if(peer){peer.destroy();peer=null}connections.clear();setStatus("Not connected")}
function complete(){if(finished)return;finished=true;const t=((performance.now()-runStart)/1000);$("finishTime").textContent="Time: "+t.toFixed(2)+" seconds";finish.classList.remove("hidden");hud.classList.add("hidden");}
function update(dt){
 if(!started||!player)return;
 // W/up runs down the course (+Z); S/down runs back; A/D move left/right.
 const forward=(keys.w||keys.ArrowUp||touchKeys.w?1:0)-(keys.s||keys.ArrowDown||touchKeys.s?1:0);
 const side=(keys.d||keys.ArrowRight||touchKeys.d?1:0)-(keys.a||keys.ArrowLeft||touchKeys.a?1:0);
 const inputLen=Math.hypot(forward,side)||1;
 const speed=(keys.Shift?12:7.5)*dt;
 player.position.z+=forward/inputLen*speed;
 player.position.x=clamp(player.position.x+side/inputLen*speed,-10.5,10.5);
 if(forward||side)player.rotation.y=Math.atan2(side,forward);
 const jumping=keys[" "]||touchKeys.space;if(jumping&&onGround){velocityY=10.5;onGround=false}
 velocityY-=25*dt;player.position.y+=velocityY*dt;
 if(player.position.y<0){player.position.y=0;velocityY=0;onGround=true}
 // Obstacles use simple platform/hazard collision.
 for(const o of obstacles){
  const dx=Math.abs(player.position.x-o.position.x),dz=Math.abs(player.position.z-o.position.z);
  if(o.userData.type==="moving"){o.position.x=o.userData.baseX+Math.sin(performance.now()*.001+o.userData.phase)*2.2}
  if(dx<o.userData.w/2+.38&&dz<o.userData.d/2+.38){
   const top=o.position.y+o.userData.h/2;
   if(o.userData.type==="hazard"){
    if(player.position.y<top+1.5){player.position.set(0,0,Math.max(2,checkpoint));velocityY=0;toast("Hazard! Back to checkpoint.");}
   } else if(player.position.y>=top-.35&&player.position.y<top+1.2&&velocityY<=0){
    player.position.y=top;velocityY=0;onGround=true;
    if(o.userData.type==="bounce"){velocityY=15;onGround=false}
   } else if(player.position.y<top-.35){
    const overlapX=o.userData.w/2+.38-dx, overlapZ=o.userData.d/2+.38-dz;
    if(overlapX<overlapZ)player.position.x+=Math.sign(player.position.x-o.position.x||1)*overlapX;
    else player.position.z-=overlapZ;
   }
  }
 }
 if(player.position.y<-8||player.position.z< -5){player.position.set(0,0,Math.max(2,checkpoint));velocityY=0}
 if(player.position.z>courseLength){complete()}
 const camTarget=new THREE.Vector3(player.position.x*.45,player.position.y+4.5,player.position.z-8);
 camera.position.lerp(camTarget,Math.min(1,dt*5));camera.lookAt(player.position.x,player.position.y+1,player.position.z+3);
 $("timer").textContent=((performance.now()-runStart)/1000).toFixed(1)+"s";
 if(player.position.z>checkpoint+70){checkpoint=Math.floor(player.position.z/70)*70;toast("Checkpoint reached!")}
 if(peer&&peer.open&&performance.now()-lastNet>80){lastNet=performance.now();const state={type:"state",name:nickname,x:player.position.x,y:player.position.y,z:player.position.z};if(isHost)broadcast({type:"remote",id:playerId,...state});else for(const c of connections.values())if(c.open)c.send(state)}
}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock?clock.getDelta():.016,.04);if(started)update(dt);else if(camera){camera.position.x=9+Math.sin(performance.now()*.00018)*1.5;camera.lookAt(0,0,18)}if(renderer)renderer.render(scene,camera)}
window.addEventListener("keydown",e=>{keys[e.key]=true;if([" ","ArrowUp","ArrowDown","ArrowLeft","ArrowRight"].includes(e.key))e.preventDefault();if(e.key.toLowerCase()==="r"&&started)resetRun()});
window.addEventListener("keyup",e=>keys[e.key]=false);
document.querySelectorAll("[data-key]").forEach(b=>{const k=b.dataset.key;b.addEventListener("pointerdown",e=>{e.preventDefault();touchKeys[k]=true;b.setPointerCapture(e.pointerId)});["pointerup","pointercancel","lostpointercapture"].forEach(ev=>b.addEventListener(ev,()=>touchKeys[k]=false))});
$("hostBtn").onclick=()=>connectPeer(true);$("joinBtn").onclick=joinRoom;$("soloBtn").onclick=solo;$("leaveBtn").onclick=endToMenu;$("againBtn").onclick=()=>{finish.classList.add("hidden");hud.classList.remove("hidden");buildCourse(seed)};$("menuBtn").onclick=endToMenu;
$("roomCode").addEventListener("keydown",e=>{if(e.key==="Enter")joinRoom()});
})();