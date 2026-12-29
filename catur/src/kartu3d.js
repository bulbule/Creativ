// Meja kartu 3D untuk Kartu Ronda (dibundel bersama papan catur jadi ../lib/papan3d.js).
import * as THREE from 'three';
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js';
import HDRI from 'hdri';
import {varnish} from './papan3d.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI,ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,3),lerp=THREE.MathUtils.lerp;
const WARNA=['#e23a2e','#fbbf24','#2fa351','#2f78e0'];
export function createKartu(host,{pic,atlas,onDek,onFail}){
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false;
  const el=renderer.domElement;host.append(el);el.style.touchAction='none';const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(30,1,1,160);scene.background=new THREE.Color('#14261d');
  const sun=new THREE.DirectionalLight('#ffdcb0',5);sun.position.set(-7,12,-4.5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-8,right:8,top:8,bottom:-8,near:2,far:30});sun.shadow.radius=5;sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;scene.add(sun);
  const cnv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'));const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x},rebah=(tex,w,h,o={})=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,...o}));m.rotation.x=-PI/2;return m};
  // meja bundar (y=0 permukaan) dan lantai tegel, sama seperti catur
  const R=5.6,table=new THREE.Mesh(new THREE.CircleGeometry(R,96),varnish('table',{clearcoat:.6,clearcoatRoughness:.25,roughness:.55}));table.rotation.x=-PI/2;table.receiveShadow=true;scene.add(table);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(R,.17,16,110),new THREE.MeshPhysicalMaterial({color:'#3a1c0c',roughness:.4,clearcoat:1,clearcoatRoughness:.12}));rim.rotation.x=-PI/2;rim.position.y=-.08;scene.add(rim);
  const tile=cnv(512,512,c=>{for(let i=0;i<4;i++){const x=i%2*256,y=(i>>1)*256;c.fillStyle=(i===0||i===3)?'#2f5a45':'#2a523e';c.fillRect(x,y,256,256);c.save();c.translate(x+128,y+128);c.fillStyle='#c9b98a';c.globalAlpha=.2;for(let k=0;k<4;k++){c.rotate(PI/2);c.beginPath();c.moveTo(0,-14);c.quadraticCurveTo(38,-44,0,-84);c.quadraticCurveTo(-38,-44,0,-14);c.fill();c.beginPath();c.arc(-128,-128,46,0,PI/2);c.arc(-128,-128,34,PI/2,0,true);c.fill()}c.globalAlpha=1;c.restore();c.strokeStyle='#1a3428';c.lineWidth=5;c.strokeRect(x,y,256,256)}});
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.repeat.set(16,16);const lantai=rebah(tile,90,90);lantai.position.y=-4;scene.add(lantai);
  const gel=(a,b,s,y)=>{const m=rebah(cnv(256,256,c=>{const g=c.createRadialGradient(128,128,a,128,128,128);b.forEach((x,i)=>g.addColorStop(i,x));c.fillStyle=g;c.fillRect(0,0,256,256)}),s,s,{transparent:true,depthWrite:false});m.position.set(.6,y,.6);scene.add(m)};gel(74,['rgba(6,14,10,.8)','rgba(6,14,10,0)'],20,-3.9);gel(40,['rgba(6,14,10,0)','rgba(6,14,10,.85)'],90,-3.85);
  {const gl=new THREE.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.28,roughness:.05,clearcoat:1,side:THREE.DoubleSide,depthWrite:false}),ko=new THREE.MeshPhysicalMaterial({color:'#1b0a04',roughness:.12,clearcoat:1}),pi=new THREE.MeshPhysicalMaterial({color:'#c4baa8',roughness:.3,clearcoat:1}),L=(p,m)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(p.map(a=>new THREE.Vector2(...a)),40),m);o.castShadow=o.receiveShadow=true;return o};
    for(const [x,z] of [[3.75,-3.5],[-3.75,3.5]]){const g=new THREE.Group();g.position.set(x,0,z);g.scale.setScalar(.82);g.add(L([[0,.02],[.3,.02],[.56,.09],[.6,.12],[.56,.13],[.3,.06],[0,.06]],pi),L([[0,.08],[.27,.08],[.34,.62],[0,.62]],ko));const w=L([[.29,.06],[.3,.08],[.4,.86],[.37,.86],[.28,.1]],gl);w.castShadow=false;g.add(w);scene.add(g)}}
  // ---------- kartu ----------
  const TL=new THREE.TextureLoader(),texC=new Map(),tex=u=>{if(!texC.has(u))texC.set(u,TL.loadAsync(u).then(x=>{x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x}).catch(()=>null));return texC.get(u)};
  const KM=new THREE.MeshBasicMaterial({alphaTest:.5,toneMapped:false,color:'#f2f2f2'}),geo=new Map(),PUNGGUNG=54,CW=1,CH=1.5;
  const G=c=>{if(!geo.has(c)){const g=new THREE.PlaneGeometry(CW,CH),u=g.attributes.uv,x=c%10,y=c/10|0,e=.002;for(let i=0;i<4;i++)u.setXY(i,(x+(u.getX(i)?1-e:e))/10,1-(y+(u.getY(i)?e:1-e))/6);geo.set(c,g)}return geo.get(c)};
  function kartu(c,dua){const g=new THREE.Group(),f=new THREE.Mesh(G(c),KM);f.castShadow=true;g.add(f);if(dua){const b=new THREE.Mesh(G(PUNGGUNG),KM);b.rotation.y=PI;g.add(b)}return g}
  // ---------- orang & kipas kartunya ----------
  const S=5.1,org=[0,1,2,3].map(()=>{const h=new THREE.Group(),b=new THREE.Mesh(new THREE.PlaneGeometry(S,S),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));b.rotation.x=-PI/2;b.position.z=-S/2;b.renderOrder=2;b.visible=false;const k=new THREE.Group();h.add(b,k);scene.add(h);return {h,b,k,isi:-1,c:null}});
  let kursi=[],near=0;
  function sit(o,k){if(o.c===k)return;o.c=k;if(!k){o.b.visible=false;return}tex(pic(k)).then(x=>{if(o.c!==k||!x)return;o.b.material.map=x;o.b.material.needsUpdate=true;o.b.visible=true;wake()})}
  // tiap orang menghadap ke tengah meja; kipasnya berdiri di depan dadanya, agak rebah ke arahnya, jadi punggung kartunya terlihat
  function kipas(o,n){if(o.isi===n)return;o.isi=n;o.k.clear();const m=Math.min(n,14),lebar=Math.min(3.3,.42*(m-1)),j=m>1?lebar/(m-1):0,s=1.2;
    for(let i=0;i<m;i++){const q=i-(m-1)/2,c=kartu(PUNGGUNG);c.scale.setScalar(s);c.position.set(q*j,CH/2*s-Math.abs(q*j)**2*.05,.012*i);c.rotation.z=-q*j*.16;o.k.add(c)}renderer.shadowMap.needsUpdate=true;wake()}
  function duduk(chars,sisi){near=sisi;const n=chars.length,L=[];for(let i=1;i<n;i++)L.push((near+i)%n);const A=n===2?[0]:n===3?[-1,1]:[-1,0,1];kursi=[];kursi[near]=org[0];
    org[0].h.position.set(0,.1,R-.35);org[0].h.rotation.y=PI;org[0].k.visible=false;sit(org[0],chars[near]);
    for(let i=0;i<3;i++){const o=org[i+1];if(i>=L.length){sit(o,null);kipas(o,0);continue}const a=A[i];kursi[L[i]]=o; // a: -1 kiri, 0 seberang, 1 kanan
      o.h.position.set(a*(R-.45),.1,a?-.35:-(R-.35));o.h.rotation.y=a*-PI/2;o.h.rotation.order='YXZ';o.h.rotation.x=a?.1:.2;
      o.k.position.set(0,0,a?1.05:.75);o.k.rotation.set(a?-.72:-.42,0,0);sit(o,chars[L[i]])}wake()}
  // ---------- tumpukan tengah ----------
  const PS=1.55,DX=-1.0,BX=1.0,Z0=.15,sisi=new THREE.Mesh(new THREE.BoxGeometry(CW*PS*.98,1,CH*PS*.98),new THREE.MeshPhysicalMaterial({color:'#efe6d2',roughness:.6}));sisi.castShadow=sisi.receiveShadow=true;const dekAtas=kartu(PUNGGUNG);dekAtas.scale.setScalar(PS);dekAtas.rotation.x=-PI/2;scene.add(sisi,dekAtas);
  let tebal=.4;function dek(n){tebal=Math.max(.02,n*.006);sisi.scale.y=tebal;sisi.position.set(DX,tebal/2,Z0);dekAtas.position.set(DX,tebal+.004,Z0);dekAtas.visible=sisi.visible=n>0;renderer.shadowMap.needsUpdate=true}
  const buang=new THREE.Group();scene.add(buang);let urut=0;const acak=i=>{const x=Math.sin(i*127.1)*43758.5;return x-Math.floor(x)};
  const tempat=i=>({p:V(BX+(acak(i)-.5)*.22,0,Z0+(acak(i+9)-.5)*.22),r:(acak(i+5)-.5)*.75});
  function rapi(){const L=buang.children;while(L.length>6)buang.remove(L[0]);L.forEach((g,i)=>g.position.y=.012+i*.014)}
  function taruh(c){const g=kartu(c),t=tempat(urut++);g.scale.setScalar(PS);g.rotation.set(-PI/2,0,t.r);g.position.copy(t.p);buang.add(g);rapi();renderer.shadowMap.needsUpdate=true}
  // lingkaran arah main, warnanya = warna yang berlaku
  const LM=new THREE.MeshBasicMaterial({transparent:true,opacity:.9,toneMapped:false,depthWrite:false}),ling=new THREE.Group();for(const a of [0,PI]){const r=new THREE.Mesh(new THREE.RingGeometry(2.42,2.58,40,1,a+.25,PI-.75),LM),s=new THREE.Shape();s.moveTo(-.3,-.05);s.lineTo(.3,-.05);s.lineTo(0,.46);const p=new THREE.Mesh(new THREE.ShapeGeometry(s),LM),e=a+PI-.52;p.position.set(Math.cos(e)*2.5,Math.sin(e)*2.5,0);p.rotation.z=e;ling.add(r,p)}ling.position.set(0,.02,Z0);ling.rotation.x=-PI/2;scene.add(ling);
  const cW=new THREE.Color(WARNA[0]),cT=new THREE.Color(WARNA[0]);let arah=1;
  const cincin=new THREE.Mesh(new THREE.RingGeometry(.0,2.3,48),new THREE.MeshBasicMaterial({map:cnv(128,128,c=>{const g=c.createRadialGradient(64,64,8,64,64,64);g.addColorStop(0,'rgba(255,214,60,.75)');g.addColorStop(1,'rgba(255,200,40,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,toneMapped:false}));cincin.rotation.x=-PI/2;cincin.visible=false;cincin.renderOrder=1;scene.add(cincin);
  let gil=-1;function giliran(p){gil=p;const o=kursi[p];cincin.visible=!!o;if(o){cincin.position.copy(o.h.position).multiplyScalar(.8);cincin.position.y=.015}wake()}

  // ---------- animasi ----------
  let anims=[],raf=0,last=0,lalu=0,alive=false,ready=false,W=0,H=0,VH=0,cap=2,slow=0,geserY=0,T=0;
  const run=(d,f)=>new Promise(ok=>{anims.push({d,f,ok,t:0});wake()});
  const dari=(p,skala=.98)=>{const o=kursi[p];if(!o)return {p:V(0,1,0),q:new THREE.Quaternion(),s:1};if(o===org[0])return {p:V(0,2.6,R+1.2),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(-.9,0,0)),s:1.3};o.h.updateMatrixWorld(true);const v=o.k.localToWorld(V(0,CH/2,.1)),q=new THREE.Quaternion();o.k.getWorldQuaternion(q);return {p:v,q:q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),PI)),s:skala}};
  async function terbang(g,A,B,d,h){scene.add(g);await run(d,t=>{const e=ease(t);g.position.lerpVectors(A.p,B.p,e);g.position.y+=Math.sin(PI*e)*h;g.quaternion.slerpQuaternions(A.q,B.q,e);g.scale.setScalar(lerp(A.s,B.s,e));renderer.shadowMap.needsUpdate=true});scene.remove(g)}
  async function main(p,c,sisaKartu){const t=tempat(urut),A=dari(p),g=kartu(c,true);if(kursi[p]&&kursi[p]!==org[0])kipas(kursi[p],sisaKartu);await terbang(g,A,{p:t.p.clone().setY(.1),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,0,t.r)),s:PS},.48,1.5);taruh(c)}
  async function ambil(p,j,jadi){const A={p:V(DX,tebal+.05,Z0),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(PI/2,PI,0,'YXZ')),s:PS},L=[];for(let i=0;i<Math.min(j,6);i++)L.push(new Promise(r=>setTimeout(r,i*130)).then(()=>terbang(kartu(PUNGGUNG,true),{...A,q:new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,0,0))},{...dari(p),q:kursi[p]===org[0]?new THREE.Quaternion().setFromEuler(new THREE.Euler(-.9,0,0)):dari(p).q.multiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),PI))},.42,.9)));await Promise.all(L);if(kursi[p]&&kursi[p]!==org[0])kipas(kursi[p],jadi)}
  async function bagi(jml){for(const o of kursi)if(o&&o!==org[0])kipas(o,0);const L=[];for(let i=0;i<7;i++)for(let p=0;p<jml.length;p++)L.push([p,i]);await Promise.all(L.map(([p,i],k)=>new Promise(r=>setTimeout(r,k*(jml.length>2?42:60))).then(()=>terbang(kartu(PUNGGUNG,true),{p:V(DX,tebal,Z0),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,0,0)),s:PS},{...dari(p),q:new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,0,1.2))},.3,.7)).then(()=>{const o=kursi[p];if(o&&o!==org[0])kipas(o,Math.max(o.isi,i+1))})))}
  function pasang(v){anims.forEach(a=>a.ok());anims=[];buang.clear();urut=v.n*7%97;v.buang.forEach(taruh);dek(v.sisa);for(const p in kursi)if(kursi[p]&&kursi[p]!==org[0])kipas(kursi[p],v.jml[p]);warna(v.warna,true);arah=v.arah;ling.scale.y=arah>0?-1:1;giliran(v.giliran)}
  function warna(w,langsung){cT.set(WARNA[w]);if(langsung)cW.copy(cT);wake()}
  function balik(a){if(a===arah)return;arah=a;const d=ling.scale.y,b=a>0?-1:1;run(.5,t=>ling.scale.y=lerp(d,b,ease(t))||.01)}
  function pergi(p){const o=kursi[p];if(o){kipas(o,0);sit(o,null);wake()}}
  // ---------- kamera ----------
  function kamera(){const l=W/VH,tegak=l<1,e=tegak?1.08:.98,look=V(0,0,tegak?0:.2),D=V(0,Math.sin(e),Math.cos(e)),pts=[];
    if(tegak)pts.push(V(-7.6,0,0),V(7.6,0,0),V(0,0,-9.4),V(0,0,9.4));else pts.push(V(-9.4,0,0),V(9.4,0,0),V(0,0,-9),V(0,0,7.6));
    const t=V(0,0,0);let lo=8,hi=120,sh=0;const cek=d=>{cam.position.copy(look).addScaledVector(D,d);cam.lookAt(look);cam.updateMatrixWorld();let a=9,b=-9,c=0;for(const p of pts){t.copy(p).project(cam);a=Math.min(a,t.y);b=Math.max(b,t.y);c=Math.max(c,Math.abs(t.x))}sh=(a+b)/2;return Math.max((b-a)/2,c)};
    cam.clearViewOffset();cam.updateProjectionMatrix();for(let i=0;i<20;i++){const d=(lo+hi)/2;if(cek(d)>.99)lo=d;else hi=d}cek(hi);cam.setViewOffset(W,VH,0,-sh*VH/2+geserY,W,H);cam.updateMatrixWorld()}
  function render(){if(!W||!ready)return;kamera();renderer.render(scene,cam)}
  const wake=()=>{if(!raf&&alive&&ready)raf=requestAnimationFrame(tick)};
  function tick(now){raf=0;if(!alive)return;const sibuk=anims.length>0;if(!sibuk&&now-lalu<31){wake();return}
    if(sibuk&&now-last>55&&now-last<400&&++slow>8&&cap>1){cap-=.5;slow=0;size()}const dt=Math.min(.05,(now-last)/1000||.016);last=lalu=now;T+=dt;
    const L=anims;anims=[];for(const a of L){a.t=Math.min(1,a.t+dt/a.d);a.f(a.t);if(a.t>=1)a.ok();else anims.push(a)}
    cW.lerp(cT,Math.min(1,dt*7));LM.color.copy(cW);ling.rotation.z-=dt*.5*arah;if(cincin.visible)cincin.material.opacity=.65+.35*Math.sin(T*4);render();wake()}
  function size(){const r=host.getBoundingClientRect();if(!r.width||!r.height)return;W=Math.round(r.width);H=Math.round(r.height);VH=Math.max(200,Math.min(H,Math.round(innerHeight-r.top)));renderer.setPixelRatio(Math.min(devicePixelRatio||1,cap));renderer.setSize(W,H);cam.aspect=W/VH;cam.updateProjectionMatrix();if(ready&&alive)render()}
  const ro=new ResizeObserver(size);ro.observe(host);addEventListener('resize',size);
  const ray=new THREE.Raycaster();el.addEventListener('click',e=>{const r=el.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/W*2-1,1-(e.clientY-r.top)/H*2),cam);if(ray.intersectObjects([sisi,dekAtas.children[0]],false).length)onDek&&onDek()});
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;onFail&&onFail()});
  function titik(p){const o=kursi[p];if(!o||!W)return null;kamera();o.h.updateMatrixWorld(true);const v=o.h.localToWorld(V(0,.3,-2.3)).project(cam);return {x:Math.max(52,Math.min(W-52,(v.x+1)/2*W)),y:Math.max(120,Math.min(VH-120,(1-v.y)/2*H))}}
  const go=Promise.all([new EXRLoader().loadAsync(HDRI),tex(atlas)]).then(([t,a])=>{if(!a)throw 0;KM.map=a;KM.needsUpdate=true;t.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(renderer);scene.environment=p.fromEquirectangular(t).texture;t.dispose();p.dispose();scene.environmentIntensity=.3;scene.environmentRotation.y=1.55;ready=true;dek(70);size()});
  return {go,duduk,pasang,main,ambil,bagi,dek,warna,balik,giliran,pergi,titik,render,scene,cam,renderer,hidup(on){alive=on;if(on){last=0;renderer.shadowMap.needsUpdate=true;size();wake()}},geser(y){geserY=y},buangSemua(){alive=false;ro.disconnect();removeEventListener('resize',size);renderer.dispose();el.remove()}}}
