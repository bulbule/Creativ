// Papan ular tangga 3D (dibundel bersama papan catur jadi ../lib/papan3d.js).
import * as THREE from 'three';
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import HDRI from 'hdri';
import {varnish} from './papan3d.js';

const V=(x,y,z)=>new THREE.Vector3(x,y,z),PI=Math.PI,Q=new THREE.Quaternion(),clamp=THREE.MathUtils.clamp;
const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2,out=t=>1-Math.pow(1-t,3);
// ---------- bentuk berwarna: semua bagian satu benda digabung, warnanya disimpan di titik ----------
const C=new THREE.Color();
function part(g,color,m){ // m: {p:[x,y,z],r:[x,y,z],s:[x,y,z]|angka}
  g=g.index?g:mergeVertices(g);for(const k of Object.keys(g.attributes))if(k!=='position'&&k!=='normal')g.deleteAttribute(k);
  if(m){const s=m.s==null?1:m.s;if(m.r||s!==1)g.applyMatrix4(new THREE.Matrix4().compose(V(0,0,0),Q.setFromEuler(new THREE.Euler(...(m.r||[0,0,0]))),Array.isArray(s)?V(...s):V(s,s,s)));if(m.p)g.translate(...m.p)}
  C.set(color);const n=g.attributes.position.count,a=new Float32Array(n*3);for(let i=0;i<n;i++)C.toArray(a,i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g}
const ball=(r,c,p,s,q=20)=>part(new THREE.SphereGeometry(r,q,Math.round(q*.7)),c,{p,s});
const lathe=(pts,c,m,q=40)=>part(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),q),c,m);
const pill=(r,l,c,p,rot,s,q=14)=>part(new THREE.CapsuleGeometry(r,l,6,q),c,{p,r:rot,s});
const donut=(R,r,c,p,rot,arc=PI*2,q=28)=>part(new THREE.TorusGeometry(R,r,10,q,arc),c,{p,r:rot});
const box=(w,h,d,r,c,p,rot)=>part(new RoundedBoxGeometry(w,h,d,2,r),c,{p,r:rot});
const join=l=>{const g=mergeGeometries(l);l.forEach(x=>x.dispose());g.computeBoundingSphere();return g};
const shape=(pts,d,c,m,curve)=>{const s=new THREE.Shape();curve?curve(s):pts.forEach((p,i)=>i?s.lineTo(...p):s.moveTo(...p));return part(new THREE.ExtrudeGeometry(s,{depth:d,bevelSize:d*.3,bevelThickness:d*.3,bevelSegments:2,curveSegments:12}),c,m)};

// wajah: ditempel di permukaan bola (jari-jari R, pusat c), menghadap +z lalu sedikit ke atas
function face(R,c,{mata='titik',mulut=1,y=0,pipi='#ff8f8f',gelap='#2a1512',jarak=.36,sc=1}){
  const L=[],at=(az,el,r=R)=>[c[0]+Math.sin(az)*Math.cos(el)*r,c[1]+Math.sin(el)*r,c[2]+Math.cos(az)*Math.cos(el)*r];
  for(const d of [-1,1]){const a=d*jarak,e=.2+y;
    if(mata==='titik'){L.push(part(new THREE.SphereGeometry(.052*sc,16,12),gelap,{p:at(a,e),r:[-e,a,0],s:[.85,1.25,.45]}));L.push(ball(.018*sc,'#fff',at(a+.05,e+.1,R+.02*sc)))}
    else L.push(donut(.06*sc,.017*sc,gelap,at(a,e-.03,R+.005),[-e,a,0],PI,12));
    if(pipi)L.push(part(new THREE.SphereGeometry(.05*sc,12,8),pipi,{p:at(d*(jarak+.24),y-.03,R-.004),r:[-y,d*(jarak+.24),0],s:[1.15,.75,.3]}))}
  if(mulut){const e=y-.1,k=.085*sc*mulut;L.push(shape(0,.02,'#7a1616',{p:at(0,e+.02,R-.012),r:[-e,0,0]},s=>{s.moveTo(-k,0);s.lineTo(k,0);s.absarc(0,0,k,0,-PI,true)}));
    L.push(part(new THREE.SphereGeometry(k*.6,12,8),'#ff7d86',{p:at(0,e-.16*sc*mulut/ (R*2.6),R+.004),r:[-e,0,0],s:[1,.6,.35]}))}
  return L}
// pion seperti gambar user: alas mengilap + kepala yang menengadah supaya mukanya kelihatan dari kamera
function pionGeo(kind){
  const A={bunga:'#e01227',labu:'#ffb800',brokoli:'#2fa310',paus:'#0a68ee',hantu:'#e9e7f6'}[kind];
  const alas=lathe([[0,0],[.36,0],[.385,.02],[.39,.06],[.385,.13],[.36,.155],[.315,.17],[.29,.2],[.235,.33],[.175,.46],[.165,.475],[.205,.485],[.222,.515],[.215,.56],[.19,.58],[0,.58]],A);
  let K=[];const Y=.3; // kepala: pusat di (0,Y,0) dari leher
  if(kind==='bunga'){
    for(let i=0;i<6;i++){const a=i*PI/3+PI/2;K.push(part(new THREE.SphereGeometry(.185,18,14),'#e63552',{p:[Math.cos(a)*.285,Y+Math.sin(a)*.285,-.02],r:[0,0,a],s:[1.12,1,.66]}))}
    K.push(part(new THREE.SphereGeometry(.23,24,18),'#ffd21f',{p:[0,Y,.05],s:[1,1,.75]}));K.push(...face(.225,[0,Y,.03],{mata:'senyum',jarak:.42,sc:.92,y:.0}));
    for(let i=0;i<5;i++){const a=i*PI*.4;K.push(ball(.045,'#fff',[.2+Math.cos(a)*.062,Y+.27+Math.sin(a)*.062,.15],[1,1,.6],10))}K.push(ball(.035,'#ffc400',[.2,Y+.27,.175],1,10));
    for(const d of [-1,1])K.push(part(new THREE.SphereGeometry(.15,14,10),'#3f9b1f',{p:[d*.2,.02,.05],r:[0,0,d*.6],s:[1.2,.45,.55]}))}
  if(kind==='labu'){
    for(let i=0;i<10;i++){const a=i*PI/5+PI/2;K.push(part(new THREE.SphereGeometry(.2,16,14),'#ff8a0a',{p:[Math.cos(a)*.17,Y-.03,Math.sin(a)*.17],r:[0,-a,0],s:[.92,1.25,.72]}))}
    K.push(...face(.325,[0,Y-.03,0],{mata:'senyum',mulut:1.5,jarak:.38,sc:1.1,gelap:'#5b1d05',pipi:'#ff6f3d'}));
    K.push(lathe([[0,.0],[.37,-.02],[.4,.0],[.37,.03],[.24,.05],[.2,.08]],'#4b2a83',{p:[0,Y+.19,-.03],r:[-.12,0,0]}));
    K.push(lathe([[.22,0],[.225,.03],[.225,.07],[.2,.08]],'#ffb52b',{p:[0,Y+.22,-.035],r:[-.12,0,0]}));K.push(box(.09,.085,.03,.01,'#ffd35a',[0,Y+.27,.19],[-.12,0,0]));
    K.push(lathe([[.2,0],[.17,.1],[.11,.22],[.07,.3],[0,.33]],'#5a35a0',{p:[0,Y+.29,-.045],r:[-.2,0,.12]}));K.push(pill(.045,.12,'#5a35a0',[-.13,Y+.58,-.11],[0,0,1.15]));
    for(const d of [-1,1])K.push(part(new THREE.SphereGeometry(.1,12,10),'#8b2be0',{p:[d*.1,-.0,.25],r:[0,0,d*.3],s:[1,.7,.5]}));K.push(ball(.045,'#a34df0',[0,0,.28]));K.push(lathe([[.2,-.09],[.33,-.13],[.3,-.05],[.2,.05]],'#6d1fb8',{p:[0,.0,0]}));
    K.push(donut(.05,.02,'#5fae1d',[.27,Y+.28,-.02],[0,.3,.4],4.6,14))}
  if(kind==='brokoli'){
    K.push(lathe([[0,-.02],[.15,0],[.175,.1],[.185,.2],[.23,.34],[.2,.42],[0,.44]],'#8fd43a'));K.push(...face(.185,[0,Y-.12,.012],{jarak:.46,sc:.95,y:.08}));
    const F=[[0,.62,.1,.19],[-.2,.55,.08,.17],[.2,.55,.08,.17],[-.31,.42,-.02,.15],[.31,.42,-.02,.15],[-.13,.68,-.06,.17],[.13,.68,-.06,.17],[0,.6,-.2,.2],[-.24,.52,-.17,.17],[.24,.52,-.17,.17],[-.28,.32,-.07,.11],[.28,.32,-.07,.11]];
    for(const [x,y,z,r] of F){K.push(ball(r,'#2f9417',[x,y,z],1,16));for(let i=0;i<7;i++){const a=i*2.4,e=.25+i*.19;K.push(ball(r*.36,i&1?'#3fae22':'#38a31c',[x+Math.cos(a)*Math.cos(e)*r*.86,y+Math.sin(e)*r*.86,z+Math.sin(a)*Math.cos(e)*r*.86],1,8))}}
    for(const d of [-1,1])K.push(ball(.075,'#5fbf24',[d*.2,.05,.08]))}
  if(kind==='paus'){
    K.push(part(new THREE.SphereGeometry(.33,28,22),'#1466e8',{p:[0,Y-.02,0],s:[1.06,.95,1]}));K.push(part(new THREE.SphereGeometry(.325,28,20,0,PI*2,PI*.56,PI*.44),'#f3f1f5',{p:[0,Y-.045,.022],s:[1.05,.97,1.03]}));
    K.push(...face(.335,[0,Y-.02,.012],{mata:'senyum',jarak:.44,sc:1.02,mulut:1.2,y:.04}));
    K.push(pill(.085,.2,'#1466e8',[.34,Y+.06,-.12],[.2,0,-.85]));for(const d of [-1,1]){K.push(part(new THREE.SphereGeometry(.1,14,10),'#1b74f5',{p:[.47+d*.075,Y+.24+(d<0?.05:0),-.15],r:[0,0,d<0?.9:-.35],s:[.62,1.25,.5]}));K.push(part(new THREE.SphereGeometry(.11,14,10),'#1b74f5',{p:[d*.3,.12,.12],r:[0,0,d*.9],s:[.6,1.2,.45]}))}
    for(const [x,y,r,z] of [[0,.42,.06,0],[-.11,.35,.05,.9],[.11,.35,.05,-.9]])K.push(part(new THREE.SphereGeometry(r,12,10),'#45c2ff',{p:[x,Y+y,.02],r:[0,0,z],s:[.75,1.4,.75]}));K.push(pill(.018,.06,'#7ad6ff',[0,Y+.32,.02]))}
  if(kind==='hantu'){
    const g=new THREE.LatheGeometry([[0,.46],[.12,.445],[.215,.38],[.265,.27],[.28,.12],[.3,-.04],[.37,-.19],[.33,-.2],[.2,-.12],[0,-.1]].map(p=>new THREE.Vector2(...p)),64),p=g.attributes.position;
    for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),k=clamp((.05-y)/.24,0,1),a=Math.atan2(z,x);if(Math.hypot(x,z)>.1){const f=1+k*.1*Math.sin(a*7);p.setX(i,x*f);p.setZ(i,z*f);p.setY(i,y+k*.045*Math.cos(a*7))}}
    g.index.array.reverse();g.computeVertexNormals();K.push(part(g,'#f4f3fb',{p:[0,Y,0]}));K.push(...face(.287,[0,Y+.15,.0],{jarak:.42,sc:1.25,y:.02,gelap:'#2b1714'}));
    for(const d of [-1,1])K.push(part(new THREE.SphereGeometry(.1,14,12),'#f4f3fb',{p:[d*.33,Y+.12,.07],r:[0,0,d*-.75],s:[.78,1.45,.75]}))}
  const kep=join(K);kep.rotateX(-.42);kep.translate(0,.6,.03);
  return join([alas,kep])}

// ---------- ular: badan mengikuti kurva berkelok, kepala besar bermuka lucu ----------
const WARNA=[['#2fb21f','#8fe03a'],['#e3202c','#ff7a55'],['#ff9a0c','#ffd047'],['#8a2be2','#d07cff'],['#1086e8','#6fd2ff'],['#ec3f8f','#ffa3cc']];
function ularGeo(a,b,w,i){ // a = kepala, b = ekor
  const D=b.clone().sub(a),L=D.length(),u=D.clone().normalize(),n=V(-u.z,0,u.x),gel=Math.max(1,Math.round(L/2.1)),amp=Math.min(.36,.13+L*.05)*(i&1?-1:1),pts=[];
  for(let k=0;k<=40;k++){const t=k/40,e=Math.sin(PI*Math.min(1,t*4)*.5)*Math.min(1,(1-t)*5);pts.push(a.clone().addScaledVector(D,t).addScaledVector(n,Math.sin(t*gel*PI*2)*amp*e).setY(0))}
  const cv=new THREE.CatmullRomCurve3(pts),N=Math.round(18+L*9),M=12,P=[],I=[],col=[],c1=new THREE.Color(w[0]),c2=new THREE.Color(w[1]),c=new THREE.Color();
  for(let k=0;k<=N;k++){const t=k/N,p=cv.getPointAt(t),T=cv.getTangentAt(t),s=V(-T.z,0,T.x),r=(t<.12?.135+.035*t/.12:.17*Math.pow(1-(t-.12)/.88,.62))+.012;
    const belang=Math.sin(t*L*7.5)>.35;
    for(let j=0;j<M;j++){const f=j/M*PI*2,h=Math.cos(f);P.push(p.x+s.x*h*r,.15+r*.92+Math.sin(f)*r*.92,p.z+s.z*h*r);c.copy(c1);if(belang&&Math.sin(f)>.25)c.lerp(c2,.75);if(Math.sin(f)<-.1)c.lerp(c2,.6);col.push(c.r,c.g,c.b);
      if(k<N){const q=k*M+j,q2=k*M+(j+1)%M;I.push(q,q2,q+M,q2,q2+M,q+M)}}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  // kepala: menghadap menjauh dari badan tapi condong ke kamera
  const T=cv.getTangentAt(0),yaw=Math.atan2(-T.x,-T.z);let y2=Math.atan2(Math.sin(yaw),Math.cos(yaw));y2=clamp(y2,-1.15,1.15);
  const K=[part(new THREE.SphereGeometry(.27,24,18),w[0],{p:[0,.06,.03],s:[1.04,.74,1.05]}),part(new THREE.SphereGeometry(.2,20,14),w[0],{p:[0,.0,.2],s:[1.15,.68,.95]}),part(new THREE.SphereGeometry(.2,20,14),w[1],{p:[0,-.055,.205],s:[1.08,.6,.93]})];
  for(const d of [-1,1]){K.push(ball(.125,'#fff',[d*.12,.225,.06],[1,1.1,1]));K.push(ball(.068,'#1d1210',[d*.112,.285,.125],[1,1.1,1]));K.push(ball(.024,'#fff',[d*.112+.03,.342,.155],1,8));K.push(ball(.017,'#23110c',[d*.06,.1,.375],1,8))}
  K.push(donut(.13,.018,'#5a1010',[0,-.0,.27],[PI/2+.25,0,PI],PI,16));K.push(box(.05,.018,.2,.008,'#ff3d5a',[0,-.03,.45],[.12,0,0]));for(const d of [-1,1])K.push(box(.028,.018,.1,.008,'#ff3d5a',[d*.028,-.045,.575],[.12,d*.45,0]));
  const kep=join(K);kep.scale(1.12,1.12,1.12);kep.rotateX(-.12);kep.rotateY(y2);kep.translate(a.x,.33,a.z);
  return {g:join([g,kep]),cv}}
function tanggaGeo(a,b){
  const D=b.clone().sub(a),L=D.length(),u=D.clone().normalize(),yaw=Math.atan2(u.x,u.z),K=[],n=Math.max(3,Math.round(L/.42)),l=L+.35;
  for(const d of [-1,1]){K.push(pill(.055,l-.1,'#f0a030',[d*.19,0,0],[PI/2,0,0],1,10));for(const e of [-1,1])K.push(ball(.066,'#ffc355',[d*.19,0,e*(l/2-.03)],1,10))}
  for(let i=0;i<n;i++)K.push(pill(.04,.34,'#ffb84a',[0,.012,(i+.5)/n*L-L/2],[0,0,PI/2],1,8));
  const g=join(K);g.rotateY(yaw);const m=a.clone().add(b).multiplyScalar(.5);g.translate(m.x,.215,m.z);return g}
// ---------- kotak misteri (peti kayu, peti raja, kado) ----------
const tanda=(c,p,r,s)=>{const g=new THREE.TorusGeometry(.12,.042,10,20,PI*1.25);return [part(g,c,{p:[p[0],p[1],p[2]],r,s}),]};
function kotakGeo(k){
  const B=[],T=[],tny=(L,c,y,z,rx,s)=>{const G=join([donut(.105,.038,c,[0,.09,0],[0,0,-.75],PI*1.28,18),pill(.038,.05,c,[0,-.045,0],[0,0,0],1,8),ball(.047,c,[0,-.155,0],1,10)]);G.scale(s,s,s*.8);G.rotateX(rx);G.translate(0,y,z);L.push(G)};
  if(k===0){B.push(box(.56,.4,.56,.03,'#a8521f',[0,.2,0]));for(const x of [-1,1])for(const z of [-1,1])B.push(box(.1,.42,.1,.025,'#d0792f',[x*.26,.21,z*.26]));B.push(box(.6,.08,.6,.025,'#d0792f',[0,.04,0]));
    T.push(box(.62,.1,.62,.03,'#d0792f',[0,.05,0]),box(.44,.02,.44,.01,'#b45d25',[0,.103,0]));for(const x of [-1,1])for(const z of [-1,1])T.push(ball(.035,'#ffc62e',[x*.25,.1,z*.25],1,10));tny(T,'#ffd21a',.125,.01,-PI/2,1.12);tny(B,'#ffd21a',.21,.295,0,.95)}
  if(k===1){B.push(box(.62,.36,.5,.04,'#b3121f',[0,.18,0]));for(const x of [-1,1])B.push(box(.1,.38,.53,.03,'#ffb91a',[x*.27,.19,0]));B.push(box(.66,.08,.54,.03,'#ffb91a',[0,.04,0]));tny(B,'#ffe04a',.2,.27,0,.9);
    T.push(part(new THREE.CylinderGeometry(.25,.25,.58,24,1,false,0,PI),'#c5162a',{r:[0,0,PI/2],p:[0,.05,0]}));for(const x of [-1,0,1])T.push(part(new THREE.CylinderGeometry(.27,.27,.09,24,1,false,0,PI),'#ffc021',{r:[0,0,PI/2],p:[x*.265,.05,0]}));T.push(box(.68,.09,.55,.03,'#ffb91a',[0,.04,0]),part(new THREE.OctahedronGeometry(.075),'#ff2b45',{p:[0,.36,0],s:[1,1.2,1]}),part(new THREE.OctahedronGeometry(.07),'#ff2b45',{p:[0,.07,.29],s:[1,1.2,.6]}))}
  if(k===2){B.push(box(.56,.38,.56,.05,'#8a2be2',[0,.19,0]),box(.13,.39,.575,.02,'#ffb91a',[0,.19,0]),box(.575,.39,.13,.02,'#ffb91a',[0,.19,0]));
    T.push(box(.62,.13,.62,.04,'#a040f5',[0,.06,0]),box(.14,.14,.635,.02,'#ffc021',[0,.063,0]),box(.635,.14,.14,.02,'#ffc021',[0,.063,0]),ball(.07,'#ffc933',[0,.18,0]));for(const d of [-1,1])T.push(part(new THREE.TorusGeometry(.11,.045,10,20),'#ffb91a',{p:[d*.15,.23,0],r:[0,0,d*.35],s:[1.2,.85,1.5]}));tny(B,'#ffe45c',.2,.3,0,.95)}
  return [join(B),join(T)]}
function daduGeo(){
  const K=[box(1,1,1,.16,'#fffdf6',[0,0,0])],e=.505,g=.26,P={1:[[0,0]],2:[[-g,-g],[g,g]],3:[[-g,-g],[0,0],[g,g]],4:[[-g,-g],[g,g],[-g,g],[g,-g]],5:[[-g,-g],[g,g],[-g,g],[g,-g],[0,0]],6:[[-g,-g],[g,g],[-g,g],[g,-g],[-g,0],[g,0]]};
  const S={1:(a,b)=>[a,e,b],6:(a,b)=>[a,-e,b],2:(a,b)=>[a,b,e],5:(a,b)=>[a,b,-e],3:(a,b)=>[e,a,b],4:(a,b)=>[-e,a,b]};
  for(const n in P)for(const [a,b] of P[n]){const q=S[n](a,b);K.push(ball(n==1?.13:.095,n==1?'#e02020':'#17131a',q,q.map(v=>Math.abs(v)===e?.22:1),12))}
  return join(K)}
const ATAS={1:[0,0,0],6:[PI,0,0],2:[-PI/2,0,0],5:[PI/2,0,0],3:[0,0,PI/2],4:[0,0,-PI/2]};

// ---------- hiasan meja: kucing tidur, lentera, kopi, tanaman ----------
function kucingGeo(){const o='#f08a2c',d='#d96c14',w='#fff6ea';return join([
  part(new THREE.SphereGeometry(1,30,22),o,{p:[0,.52,0],s:[1.35,.62,.95]}),...[-.7,-.3,.1,.5].map((x,i)=>part(new THREE.TorusGeometry(Math.sqrt(1-(x/1.35)**2)+.01,.05,8,24,PI),d,{p:[x,.52,0],r:[0,PI/2,0],s:[.955,.63,1]})),
  part(new THREE.SphereGeometry(.56,26,20),o,{p:[1.05,.52,.5],s:[1.08,.86,.95]}),part(new THREE.SphereGeometry(.4,20,16),w,{p:[1.12,.4,.75],s:[1,.75,.85]}),
  ...[-1,1].flatMap(k=>[part(new THREE.ConeGeometry(.2,.36,4),o,{p:[1.05+k*.33,1.02,.42],r:[-.1,.78,-k*.25]}),part(new THREE.ConeGeometry(.11,.24,4),'#ff9fa0',{p:[1.05+k*.33,1.0,.5],r:[-.1,.78,-k*.25]}),donut(.1,.022,'#3a1b10',[1.1+k*.21,.6,.98],[-.35,k*.25,PI],PI,10),part(new THREE.SphereGeometry(.17,14,10),w,{p:[1.1+k*.3,.14,1.0],s:[1,.7,1.3]})]),
  ball(.05,'#ff7f8a',[1.12,.5,1.1],1,10),part(new THREE.TorusGeometry(1.2,.17,12,30,PI*.95),d,{p:[-.1,.18,.1],r:[-PI/2,0,PI*1.02],s:[1.05,.85,1]}),ball(.18,w,[1.1,.18,.18],1,12)])}
function lenteraGeo(){const k='#2c1c14';return [join([lathe([[0,0],[.72,0],[.76,.08],[.7,.16],[.55,.24],[0,.24]],k,0,6),...[0,1,2,3,4,5].map(i=>{const a=i*PI/3;return pill(.05,1.35,k,[Math.sin(a)*.53,1,Math.cos(a)*.53],0,1,8)}),lathe([[.6,1.72],[.8,1.75],[.82,1.82],[.35,2.18],[.22,2.22],[.2,2.34],[0,2.36]],k,0,6),donut(.24,.045,k,[0,2.55,0])]),part(new THREE.CylinderGeometry(.47,.47,1.45,6),'#fff',{p:[0,.98,0]})]}
function tanamanGeo(){const L=[lathe([[0,0],[.62,0],[.7,.1],[.92,1.15],[.98,1.2],[.95,1.3],[.82,1.3],[.8,1.1],[0,1.1]],'#efe9df')];let s=7;const R=()=>(s=(s*16807)%2147483647)/2147483647;
  for(let i=0;i<22;i++){const a=i*2.4,e=.25+R()*.95,l=1.2+R()*.9;const g=new THREE.SphereGeometry(1,12,8),p=g.attributes.position;for(let j=0;j<p.count;j++){const x=p.getX(j);p.setXYZ(j,p.getZ(j)*.34*(1-.35*x),p.getY(j)*.05-.28*(x*.5+.5)**2,(x*.5+.5)*l)}g.computeVertexNormals();L.push(part(g,['#3f9a2e','#57b53a','#2f7f2a','#74c74a'][i&3],{r:[-e,0,0]}));L[L.length-1].rotateY(a);L[L.length-1].translate(0,1.15,0)}
  return join(L)}

export function createUlar(host,{pic,gambar,onFail,font}){
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=.86;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const el=renderer.domElement;host.append(el);const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,1,120);scene.background=new THREE.Color('#1a120c');
  const sun=new THREE.DirectionalLight('#ffdcae',3.3);sun.position.set(-8,12.5,-3.2);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-10,right:10,top:9,bottom:-9,near:2,far:32});sun.shadow.radius=4;sun.shadow.bias=-.0005;sun.shadow.normalBias=.02;scene.add(sun);
  const gloss=o=>new THREE.MeshPhysicalMaterial({vertexColors:true,roughness:.36,clearcoat:1,clearcoatRoughness:.12,...o}),GL=gloss(),KAYU=gloss({roughness:.5,clearcoat:.6});
  const mesh=(g,m=GL,o={})=>{const x=new THREE.Mesh(g,m);x.castShadow=x.receiveShadow=true;Object.assign(x,o);return x};
  const cnv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x};

  // ---------- papan: 100 petak timbul, satu tekstur ----------
  const pos=n=>{const r=(n-1)/10|0,k=(n-1)%10;return V((r&1?9-k:k)-4.5,.14,4.5-r)};
  const ptex=cnv(2048,2048,()=>{}),px=204.8;
  function gambarPapan(){const c=ptex.image.getContext('2d');
    for(let n=1;n<=100;n++){const p=pos(n),x=(p.x+4.5)*px,y=(p.z+4.5)*px,bi=((p.x+4.5)+(p.z+4.5))&1;c.fillStyle=n===100?'#d8202a':n===1?'#27a33a':bi?'#2f62c4':'#f6e6cb';c.fillRect(x,y,px,px);
      c.textAlign='center';c.textBaseline='middle';
      if(n===100){c.font='92px '+font;c.fillStyle='#ffd93b';c.beginPath();const s=(a,b)=>[x+px/2+a,y+72+b];c.moveTo(...s(-34,-40));c.lineTo(...s(34,-40));c.quadraticCurveTo(...s(34,14),...s(8,20));c.lineTo(...s(8,34));c.lineTo(...s(24,42));c.lineTo(...s(-24,42));c.lineTo(...s(-8,34));c.lineTo(...s(-8,20));c.quadraticCurveTo(...s(-34,14),...s(-34,-40));c.fill();c.strokeStyle='#ffd93b';c.lineWidth=9;for(const d of [-1,1]){c.beginPath();c.arc(x+px/2+d*36,y+52,16,0,7);c.stroke()}c.fillStyle='#fff';c.font='76px '+font;c.fillText('100',x+px/2,y+156)}
      else if(n===1){c.fillStyle='#fff';c.font='96px '+font;c.fillText('1',x+px/2,y+84);c.font='44px '+font;c.fillText('MULAI',x+px/2,y+158)}
      else{c.fillStyle=bi?'#fff':'#20336e';c.font='100px '+font;c.fillText(n,x+px/2,y+px/2+6)}}
    ptex.needsUpdate=true}
  {const G=[];for(let n=1;n<=100;n++){const g=new RoundedBoxGeometry(.965,.2,.965,2,.055),p=pos(n);g.translate(p.x,.04,p.z);const q=g.attributes.position,uv=g.attributes.uv;for(let i=0;i<q.count;i++)uv.setXY(i,(clamp(q.getX(i),p.x-.46,p.x+.46)+5)/10,1-(clamp(q.getZ(i),p.z-.46,p.z+.46)+5)/10);G.push(g)}
    const m=new THREE.Mesh(mergeGeometries(G),new THREE.MeshPhysicalMaterial({map:ptex,roughness:.4,clearcoat:.8,clearcoatRoughness:.14}));m.receiveShadow=true;m.castShadow=false;scene.add(m)}
  const alas=new THREE.Mesh(new RoundedBoxGeometry(10.3,.3,10.3,2,.05),new THREE.MeshPhysicalMaterial({color:'#4a2611',roughness:.7}));alas.position.y=-.17;alas.receiveShadow=true;scene.add(alas);
  for(const [w,d,x,z] of [[11.1,.5,0,5.32],[11.1,.5,0,-5.32],[.5,10.2,5.32,0],[.5,10.2,-5.32,0]]){const f=new THREE.Mesh(new RoundedBoxGeometry(w,.56,d,3,.1),varnish('frame'));f.position.set(x,-.06,z);f.castShadow=f.receiveShadow=true;scene.add(f)}
  // meja & sekitar
  const Y0=-.35,TR=12.4,table=new THREE.Mesh(new THREE.CircleGeometry(TR,96),varnish('table',{clearcoat:.6,clearcoatRoughness:.25,roughness:.55}));table.rotation.x=-PI/2;table.position.y=Y0;table.receiveShadow=true;scene.add(table);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(TR,.28,14,120),new THREE.MeshPhysicalMaterial({color:'#4a2611',roughness:.4,clearcoat:1}));rim.rotation.x=-PI/2;rim.position.y=Y0-.12;scene.add(rim);
  const lantai=new THREE.Mesh(new THREE.PlaneGeometry(110,110),new THREE.MeshBasicMaterial({map:cnv(512,512,(c)=>{const g=c.createRadialGradient(256,256,50,256,256,256);g.addColorStop(0,'#33491f');g.addColorStop(.45,'#1c2c18');g.addColorStop(1,'#0a120c');c.fillStyle=g;c.fillRect(0,0,512,512);let s=5;const R=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<420;i++){c.save();c.translate(R()*512,R()*512);c.rotate(R()*7);c.globalAlpha=.1+R()*.2;c.fillStyle=['#5d8a35','#2d4d22','#83a83f'][i%3];c.beginPath();c.ellipse(0,0,4+R()*9,2+R()*2.5,0,0,7);c.fill();c.restore()}})}));lantai.rotation.x=-PI/2;lantai.position.y=-7;scene.add(lantai);
  const kucing=mesh(kucingGeo(),gloss({clearcoat:.15,roughness:.75}));kucing.position.set(-8.3,Y0,-3.6);kucing.rotation.y=.25;kucing.scale.setScalar(1.05);scene.add(kucing);
  const [lb,lk]=lenteraGeo(),lentera=new THREE.Group();lentera.add(mesh(lb,KAYU),new THREE.Mesh(lk,new THREE.MeshBasicMaterial({color:'#ffc46a',toneMapped:false})));lentera.position.set(8.1,Y0,-5.9);scene.add(lentera);
  const nyala=new THREE.PointLight('#ffa040',38,13,1.8);nyala.position.set(8,1.9,-5.2);scene.add(nyala);
  const glow=new THREE.Mesh(new THREE.PlaneGeometry(8,8),new THREE.MeshBasicMaterial({map:cnv(128,128,c=>{const g=c.createRadialGradient(64,64,4,64,64,64);g.addColorStop(0,'rgba(255,190,90,.75)');g.addColorStop(.4,'rgba(255,150,50,.22)');g.addColorStop(1,'rgba(255,140,40,0)');c.fillStyle=g;c.fillRect(0,0,128,128)}),transparent:true,depthWrite:false,depthTest:false,blending:THREE.AdditiveBlending,toneMapped:false}));glow.position.set(8.1,1.2,-5.4);scene.add(glow);
  const kopi=mesh(join([lathe([[0,.03],[.45,.03],[.82,.12],[.88,.16],[.8,.17],[.42,.09],[0,.09]],'#f4efe6'),lathe([[0,.1],[.3,.1],[.42,.25],[.5,.62],[.46,.62],[.4,.5],[0,.5]],'#fbf7ef'),lathe([[0,.53],[.44,.53]],'#1c0b05'),donut(.17,.05,'#fbf7ef',[.6,.38,0])]));kopi.position.set(7.4,Y0,-1.6);kopi.material=gloss({side:THREE.DoubleSide});kopi.scale.setScalar(1.1);scene.add(kopi);
  const tn=tanamanGeo(),tan=[];for(const [x,z,s] of [[-9.9,5.4,1],[-13.5,-8,2],[13.5,-9.5,2],[14,7,1.7]]){const t=mesh(tn,KAYU);t.position.set(x,Math.hypot(x,z)>12?-4:Y0,z);t.scale.setScalar(s);t.rotation.y=x;scene.add(t);tan.push(t)}
  const TL=new THREE.TextureLoader(),texC=new Map(),tex=u=>{if(!texC.has(u))texC.set(u,TL.loadAsync(u).then(x=>{x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x}).catch(()=>null));return texC.get(u)};
  const papanNama=new THREE.Mesh(new THREE.PlaneGeometry(4.5,4.5*525/760),new THREE.MeshBasicMaterial({transparent:true,toneMapped:false}));papanNama.position.set(-8.6,.75,.6);papanNama.rotation.set(-.75,.12,.06);papanNama.visible=false;scene.add(papanNama);tex(gambar+'logo.webp').then(x=>{if(x){papanNama.material.map=x;papanNama.material.needsUpdate=true;papanNama.visible=true}});
  // orang: gambar rebah di meja, sama seperti di catur
  const S=8.6,org=[1,-1,-1,-1].map(d=>{const h=new THREE.Group();h.position.set(0,.12,d*5.35);h.rotation.y=d>0?PI:0;h.rotation.order='YXZ';h.rotation.x=d>0?.0:.42;const b=new THREE.Mesh(new THREE.PlaneGeometry(S,S),new THREE.MeshBasicMaterial({transparent:true,depthWrite:false,toneMapped:false}));b.rotation.x=-PI/2;b.position.z=-S/2+.12;b.renderOrder=2;b.visible=false;h.add(b);scene.add(h);return {h,b,k:null}});
  // org[0] = pemain di HP ini, selalu di bawah. Lawan duduk mengelilingi papan searah giliran: kiri, seberang, kanan. Ukurannya sama semua. kursi[p] = orang milik pemain p
  let kursi=[],ramai=false;
  function dudukkan(chars,near){const n=chars.length,A=n===2?[0]:n===3?[-1,1]:[-1,0,1];ramai=n>2;kursi=[];kursi[near]=org[0];org[0].sisi=2;sit(org[0],chars[near]);
    for(let i=0;i<3;i++){const o=org[i+1];if(i>=A.length){sit(o,null);continue}const a=A[i],p=(near+1+i)%n;o.sisi=a;o.h.position.set(a*5.3,.12,a?.2:-5.35);o.h.rotation.y=-a*PI/2;o.h.rotation.x=a?.12:.42;kursi[p]=o;sit(o,chars[p])}
    kucing.position.set(ramai?-9.1:-8.3,Y0,ramai?-6.1:-3.6);kopi.position.set(ramai?9:7.4,Y0,ramai?5.6:-1.6);papanNama.position.x=ramai?-60:-8.6;tan[0].position.x=ramai?-10.6:-9.9;tan[0].position.z=ramai?6.6:5.4}
  function sit(o,k){if(o.k===k)return;o.k=k;if(!k){o.b.visible=false;return}tex(pic(k)).then(x=>{if(o.k!==k||!x)return;o.b.material.map=x;o.b.material.needsUpdate=true;o.b.visible=true})}

  // ---------- isi papan ----------
  const isi=new THREE.Group();scene.add(isi);const uT={value:0},ULM=gloss();
  ULM.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float uT;').replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.x+=sin(uT*2.1+position.z*2.3+position.x*.6)*.032;transformed.y+=(sin(uT*1.7+position.x*3.1+position.z)*.5+.5)*.022;')};
  const KG=[0,1,2].map(kotakGeo),PG={};let ular={},tangga={},kotak=new Map(),pion=[],giliran=-1,S0=null;
  const geser=(p,n)=>{ // dua pion di petak yang sama berdiri bersebelahan
    const L=S0?S0.pos.map((_,i)=>i).filter(i=>S0.pos[i]===n&&!S0.keluar[i]):[],i=L.indexOf(p),m=L.length;if(i<0||m<2)return pos(n).add(V(0,0,.12));
    return pos(n).add(m===2?V(i?.23:-.23,0,.12):V(i&1?.23:-.23,0,i<2?-.12:.28))};
  const cincin=new THREE.Mesh(new THREE.RingGeometry(.4,.52,40),new THREE.MeshBasicMaterial({color:'#ffd21a',transparent:true,opacity:.95,toneMapped:false,depthWrite:false}));cincin.rotation.x=-PI/2;cincin.visible=false;cincin.renderOrder=1;scene.add(cincin);
  function taruhKotak(n,muncul){const k=(n*7)%3,g=new THREE.Group(),b=mesh(KG[k][0]),t=mesh(KG[k][1]);t.position.y=k===1?.36:.4;g.add(b,t);g.position.copy(pos(n));g.userData={t,n,f:n*1.7};isi.add(g);kotak.set(n,g);if(muncul){g.scale.setScalar(.01);run(g,.5,u=>g.scale.setScalar(Math.max(.01,1.02*out(u)+.25*Math.sin(u*PI))))}}
  function pasang(st,{pions,chars,near}){dekatSisi=near;S0=st;anims=[];
    isi.traverse(o=>{if(o.isMesh&&o.userData.sendiri)o.geometry.dispose()});isi.clear();ular={};tangga={};kotak.clear();fx.clear();dadu.visible=false;
    let i=st.seedWarna||0;for(const h in st.ular){const a=pos(+h),b=pos(st.ular[h]);a.y=b.y=0;const {g,cv}=ularGeo(a,b,WARNA[i%6],i);const m=mesh(g,ULM);m.userData.sendiri=1;isi.add(m);ular[h]={m,cv};i++}
    const T=[];for(const l in st.tangga){const a=pos(+l),b=pos(st.tangga[l]);a.y=b.y=0;T.push(tanggaGeo(a,b))}if(T.length){const m=mesh(join(T),KAYU);m.userData.sendiri=1;isi.add(m)}
    for(const n of st.kotak)taruhKotak(n);
    cat.length=0;pion.forEach(p=>p&&scene.remove(p));pion=pions.map((k,p)=>{const m=mesh(PG[k]=PG[k]||pionGeo(k));m.scale.setScalar(1.25);m.position.copy(geser(p,st.pos[p]));scene.add(m);m.visible=!st.keluar[p];if(st.lewat[p]&&m.visible)tidur(p,true,m);return m});
    dudukkan(chars,near);wake()}

  // ---------- animasi ----------
  let anims=[],raf=0,last=0,alive=false,ready=false,W=0,H=0,VH=0,cap=2,slow=0,zoom=1,panX=0,panY=0,lalu=0;
  const run=(m,d,f)=>new Promise(ok=>{anims.push({m,d,f,ok,t:0});wake()});
  const jeda=s=>new Promise(r=>setTimeout(r,s*1000));
  const fx=new THREE.Group();scene.add(fx);
  function sprite(nama,s,p,bag){const m=new THREE.SpriteMaterial({transparent:true,depthTest:false,toneMapped:false,opacity:0}),o=new THREE.Sprite(m);o.scale.set(s,s,1);o.position.copy(p);o.renderOrder=9;fx.add(o);tex(gambar+nama+'.webp').then(x=>{if(!x)return;if(bag!=null){x=x.clone();x.repeat.set(1/4,1);x.offset.set(bag/4,0);x.needsUpdate=true}m.map=x;m.opacity=1;m.needsUpdate=true});o.lepas=()=>{fx.remove(o);m.dispose()};return o}
  const kilau=(p,w='#ffe27a',n=18,q=1)=>{for(let i=0;i<n;i++){const m=new THREE.Mesh(BINT,new THREE.MeshBasicMaterial({color:i%3?w:'#fff',toneMapped:false,transparent:true})),a=i/n*PI*2,v=(1.1+Math.random()*1.5)*q;fx.add(m);const s=.05+Math.random()*.06;run(m,.6+Math.random()*.35,t=>{m.position.set(p.x+Math.cos(a)*v*out(t),p.y+.35+Math.sin(t*PI)*(.7+v*.35),p.z+Math.sin(a)*v*out(t));m.scale.setScalar(s*(1-t*.8));m.rotation.set(t*7,t*5,0);m.material.opacity=1-t*t}).then(()=>{fx.remove(m);m.material.dispose()})}};
  const BINT=new THREE.OctahedronGeometry(1);
  const dadu=mesh(daduGeo());dadu.visible=false;scene.add(dadu);
  async function lempar(n,p){ // dadu dilempar dari sisi pemain, memantul dua kali, berhenti di angka n
    const Y=V(0,1,0),sd=kursi[p]?kursi[p].sisi:2,arah=sd===2?0:sd===0?PI:sd*PI/2,A=V(2.6,1.2,8.2).applyAxisAngle(Y,arah),B=V((Math.random()-.5)*2.4,.72,.4+Math.random()*1.2).applyAxisAngle(Y,arah),qf=new THREE.Quaternion().setFromAxisAngle(V(0,1,0),(Math.random()-.5)*.9).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(...ATAS[n]))),ax=V(1,.25,.45).normalize().applyAxisAngle(Y,arah),q=new THREE.Quaternion();
    dadu.visible=true;dadu.scale.setScalar(1.15);
    await run(dadu,1.05,t=>{const e=1-Math.pow(1-t,2);dadu.position.lerpVectors(A,B,e);const k=t<.5?t/.5:t<.8?(t-.5)/.3:(t-.8)/.2,h=t<.5?2.6:t<.8?.9:.25;dadu.position.y=.72+(t<.5?(1-k)*.6:0)+Math.sin(PI*k)*h;dadu.quaternion.copy(q.setFromAxisAngle(ax,-Math.pow(1-t,1.6)*13)).multiply(qf)});
    await jeda(.6)}
  const simpanDadu=()=>run(dadu,.25,t=>{dadu.scale.setScalar(1.15*(1-t)+.001);if(t>=1)dadu.visible=false});
  let dekatSisi=0;
  const lompat=(m,a,b,d,h,putar=0)=>run(m,d,t=>{m.position.lerpVectors(a,b,t);m.position.y=THREE.MathUtils.lerp(a.y,b.y,t)+Math.sin(PI*t)*h;if(putar)m.rotation.y=putar*t;const s=1.25*(1+(t>.85?-.1*Math.sin((t-.85)/.15*PI):0));m.scale.set(1.25,s,1.25)}).then(()=>{m.rotation.set(0,0,0)});
  async function jalan(p,jejak,tok){const m=pion[p];for(let i=0;i<jejak.length;i++){const b=i===jejak.length-1?geser(p,jejak[i]):pos(jejak[i]).add(V(0,0,.12));await lompat(m,m.position.clone(),b,.23,.42);tok&&tok()}rapat()}
  function rapat(){pion.forEach((m,p)=>{if(!m||!S0)return;const b=geser(p,S0.pos[p]);if(m.position.distanceTo(b)>.02&&m.position.distanceTo(b)<.6&&!anims.some(a=>a.m===m)){const a=m.position.clone();run(m,.18,t=>m.position.lerpVectors(a,b,t))}})}
  async function naik(p,a,b){const m=pion[p],A=m.position.clone(),B=geser(p,b),n=Math.max(3,Math.round(A.distanceTo(B)/.6));let o=A;for(let i=1;i<=n;i++){const c=A.clone().lerp(B,i/n);c.y=i<n?.42:B.y;await lompat(m,o,c,.15,.13);o=c}kilau(B,'#ffd85a');rapat()}
  async function turun(p,a,b){const m=pion[p],u=ular[a],B=geser(p,b),A=m.position.clone(),h=u.cv.getPointAt(0).setY(.6);
    await run(m,.28,t=>{m.position.lerpVectors(A,h,t);m.position.y+=Math.sin(PI*t)*.5;m.scale.setScalar(1.25-.25*t)});
    const L=u.cv.getLength();await run(m,.55+L*.17,t=>{const e=ease(t),q=u.cv.getPointAt(Math.min(1,e));m.position.set(q.x,.55-.3*e,q.z);m.rotation.y=e*PI*2*Math.round(1+L/3);m.rotation.z=.35*Math.sin(e*PI*4)});
    const C=m.position.clone();m.rotation.set(0,0,0);await run(m,.2,t=>{m.position.lerpVectors(C,B,t);m.scale.setScalar(1+.25*t)});rapat()}
  async function bukaKotak(n){const g=kotak.get(n);if(!g)return;kotak.delete(n);const {t}=g.userData,y=t.position.y;
    await run(g,.4,u=>{g.rotation.z=Math.sin(u*PI*6)*.12;g.scale.setScalar(1+.15*u)});kilau(pos(n),'#ffe27a',26,1.3);
    run(t,.7,u=>{t.position.set(u*.7,y+Math.sin(u*PI)*1.7+u*.3,-u*.9);t.rotation.set(-u*7,0,u*4)});await run(g,.75,u=>g.scale.setScalar(1.15*(1-ease(Math.max(0,(u-.35)/.65)))+.001));isi.remove(g)}
  async function portal(p,a,b){const m=pion[p],A=m.position.clone(),B=geser(p,b),s1=sprite('portal',.1,A.clone().add(V(0,.75,-.1))),s2=sprite('portal',.1,B.clone().add(V(0,.75,-.1)));
    await run(s1,.35,t=>s1.scale.setScalar(.1+1.9*out(t)));await run(m,.5,t=>{m.scale.setScalar(1.25*(1-t)+.001);m.rotation.y=t*9;m.position.y=A.y+t*.6});
    kilau(A,'#5fd4ff');m.position.copy(B);run(s1,.3,t=>s1.scale.setScalar(2*(1-t)+.001)).then(()=>s1.lepas());await run(s2,.35,t=>s2.scale.setScalar(.1+1.9*out(t)));kilau(B,'#5fd4ff');
    await run(m,.5,t=>{m.scale.setScalar(1.12*out(t)+.001);m.rotation.y=(1-t)*9;m.position.y=B.y+(1-t)*.6});m.rotation.set(0,0,0);await run(s2,.25,t=>s2.scale.setScalar(2*(1-t)+.001));s2.lepas();rapat()}
  async function roket(p,jejak){const m=pion[p],o=m.position.clone(),r=sprite('roket',.1,o.clone().add(V(0,.6,0)));await run(r,.3,t=>{r.scale.setScalar(.1+1.6*out(t));m.position.y=o.y+.5*t});
    const P=[o.clone().setY(.75),...jejak.map((n,i)=>(i===jejak.length-1?geser(p,n):pos(n)).setY(1.1))],cv=new THREE.CatmullRomCurve3(P,false,'centripetal');let l=o.x;
    await run(m,1.25,t=>{const e=ease(t),q=cv.getPoint(e),T=cv.getTangent(clamp(e,.01,.99));m.position.set(q.x,q.y,q.z);r.position.set(q.x-.02,q.y+.25,q.z);r.material.rotation=Math.atan2(-T.z,T.x)-.72;m.rotation.z=-T.x*.25;l=q.x});
    const A=m.position.clone(),B=geser(p,jejak[jejak.length-1]);m.rotation.set(0,0,0);run(r,.3,t=>r.scale.setScalar(1.7*(1-t)+.001)).then(()=>r.lepas());await run(m,.3,t=>{m.position.lerpVectors(A,B,t*t)});kilau(B,'#ffb03a',14);rapat()}
  async function pisang(p,jejak){const m=pion[p],o=m.position.clone(),b=sprite('pisang',.1,o.clone().add(V(.1,.35,.25)));await run(b,.3,t=>b.scale.setScalar(.1+1.0*out(t)));
    const P=[o,...jejak.map((n,i)=>i===jejak.length-1?geser(p,n):pos(n))],cv=new THREE.CatmullRomCurve3(P,false,'centripetal');run(b,.6,t=>{b.position.x=o.x+.1+t*.9;b.position.y=o.y+.35+Math.sin(t*PI)*.9;b.material.rotation=-t*6}).then(()=>b.lepas());
    await run(m,.85,t=>{const e=out(t),q=cv.getPoint(e);m.position.set(q.x,q.y+Math.sin(PI*Math.min(1,t*1.2))*.55,q.z);m.rotation.set(-Math.sin(e*PI)*1.3,e*PI*4,0)});m.rotation.set(0,0,0);rapat()}
  let perS=null;
  async function per(p){lepasPer();const m=pion[p],o=m.position.clone();perS=[0,1,2,3].map(i=>{const s=sprite('per',1,o.clone().add(V(0,.42,.05)),i);s.scale.set(1.9,1.2,1);s.visible=i===0;return s});await run(m,.3,t=>m.position.y=o.y+.85*out(t))}
  const lepasPer=()=>{if(perS)perS.forEach(s=>s.lepas());perS=null};
  async function mental(p,b,arah){const m=pion[p],B=geser(p,b);if(!perS)await per(p);const P=perS,show=i=>P.forEach((s,j)=>s.visible=i===j),A=m.position.clone(),kanan=arah==='kiri'?3:2;show(1);await run(m,.28,t=>m.position.y=A.y-.4*out(t));show(kanan);
    const C1=m.position.clone();await run(m,.85,t=>{m.position.lerpVectors(C1,B,t);m.position.y=THREE.MathUtils.lerp(C1.y,B.y,t)+Math.sin(PI*t)*2.6;m.rotation.x=t*PI*2*(arah==='bawah'?-1:1);m.rotation.y=t*PI*2;const k=1.25*(1+.25*Math.sin(PI*t));m.scale.setScalar(k);if(t>.45&&P[0].visible===false&&perS)lepasPer()});m.rotation.set(0,0,0);m.scale.setScalar(1.25);lepasPer();kilau(B,'#9fd0ff',12);rapat()}
  const cat=[];
  function tidur(p,on,m=pion[p]){if(cat[p]){const c=cat[p];cat[p]=null;run(c,.25,t=>c.scale.setScalar(1.15*(1-t)+.001)).then(()=>c.lepas())}if(on){const c=cat[p]=sprite('kucing',.1,m.position.clone().add(V(.42,.42,.3)));c.ikut=p;run(c,.4,t=>c.scale.setScalar(.1+1.05*out(t)))}}
  async function menang(p){const m=pion[p],B=m.position.clone();for(let i=0;i<4;i++){kilau(B,['#ffe27a','#ff7a55','#7ad6ff','#9be85a'][i],22,1.5);await run(m,.42,t=>{m.position.y=B.y+Math.sin(PI*t)*1.1;m.rotation.y=t*PI*2})}m.rotation.set(0,0,0)}

  async function pergi(p){const m=pion[p],o=kursi[p];tidur(p,false);kilau(m.position,'#cfd6e6',14);await run(m,.6,t=>{m.scale.setScalar(1.25*(1-ease(t))+.001);m.rotation.y=t*8});m.visible=false;m.rotation.set(0,0,0);if(o)sit(o,null);rapat()}
  // titik layar (piksel) di atas orang milik pemain p, untuk emote
  function titik(p){const o=kursi[p];if(!o||!W)return null;kamera();const s=Math.abs(o.sisi)===1,tegak=W<VH;o.h.updateMatrixWorld(true);const v=o.h.localToWorld(V(0,.3,s&&tegak?-.7:-3.4)).project(cam),tepi=s&&tegak?22:50;return {sisi:o.sisi,kecil:s&&tegak,x:clamp((v.x+1)/2*W,tepi,W-tepi),y:clamp((1-v.y)/2*H,120,VH-120)}}

  // ---------- kamera, gambar ----------
  function kamera(){const lebar=W/VH,l=lebar>1,e=l?.93:1.1,d0=V(0,Math.sin(e),Math.cos(e)),look=V(0,0,0),pts=[];
    for(const x of [-1,1])for(const z of [-5.6,5.6])pts.push(V(x*(l?5.75:ramai?6.3:5.42),0,z));if(l)pts.push(V(0,0,-9.4),V(0,0,6.9),V(-9.6,0,0),V(9.6,0,0));else pts.push(V(0,0,-10.5),V(0,0,9.8));
    const t=V(0,0,0);let lo=10,hi=110,sh=0;const cek=d=>{cam.position.copy(look).addScaledVector(d0,d);cam.lookAt(look);cam.updateMatrixWorld();let a=9,b=-9,c=0;for(const p of pts){t.copy(p).project(cam);a=Math.min(a,t.y);b=Math.max(b,t.y);c=Math.max(c,Math.abs(t.x))}sh=(a+b)/2;return Math.max((b-a)/2,c)};
    cam.clearViewOffset();cam.updateProjectionMatrix();for(let i=0;i<22;i++){const d=(lo+hi)/2;if(cek(d)>.985)lo=d;else hi=d}cek(hi);
    const w=W/zoom,h=VH/zoom;panX=clamp(panX,-(W-w)/2,(W-w)/2);panY=clamp(panY,-(VH-h)/2,(VH-h)/2);cam.setViewOffset(W,VH,(W-w)/2+panX,(VH-h)/2+panY-sh*VH/2,w,H/zoom);cam.updateMatrixWorld();glow.quaternion.copy(cam.quaternion)}
  function render(){if(!W||!ready)return;kamera();renderer.render(scene,cam)}
  const wake=()=>{if(!raf&&alive&&ready)raf=requestAnimationFrame(tick)};
  function tick(now){raf=0;if(!alive)return;const sibuk=anims.length>0;
    if(!sibuk&&now-lalu<31){wake();return} // sedang diam: 30 gambar per detik saja, hemat baterai
    if(sibuk&&now-last>55&&now-last<400&&++slow>8&&cap>1){cap-=.5;slow=0;size()}
    const dt=Math.min(.05,(now-last)/1000||.016);last=lalu=now;uT.value+=dt;const T=uT.value;
    const jalanin=anims;anims=[];for(const a of jalanin){a.t=Math.min(1,a.t+dt/a.d);a.f(a.t);if(a.t>=1)a.ok();else anims.push(a)}
    for(const g of kotak.values()){const s=Math.sin(T*2.2+g.userData.f);g.position.y=.17+.05*(s+1);g.rotation.y=Math.sin(T*.9+g.userData.f)*.28}
    if(giliran>=0&&pion[giliran]){const m=pion[giliran];cincin.visible=true;cincin.position.set(m.position.x,.152,m.position.z);cincin.scale.setScalar(1.05+.1*Math.sin(T*5));if(!anims.some(a=>a.m===m)&&!perS)m.position.y=.14+Math.abs(Math.sin(T*3))*.09}else cincin.visible=false;
    pion.forEach((m,p)=>{if(m&&p!==giliran&&!anims.some(a=>a.m===m)&&!perS)m.position.y=.14;if(cat[p]&&m)cat[p].position.set(m.position.x+.42,.56+.03*Math.sin(T*2),m.position.z+.3)});
    nyala.intensity=36+4*Math.sin(T*7)+3*Math.sin(T*11.3);kucing.scale.y=1.05*(1+.022*Math.sin(T*1.6));
    render();wake()}
  function size(){const r=host.getBoundingClientRect();if(!r.width||!r.height)return;W=Math.round(r.width);H=Math.round(r.height);VH=Math.max(200,Math.min(H,Math.round(innerHeight-r.top)));renderer.setPixelRatio(Math.min(devicePixelRatio||1,cap));renderer.setSize(W,H);cam.aspect=W/VH;cam.updateProjectionMatrix();if(ready&&alive)render()}
  const ro=new ResizeObserver(size);ro.observe(host);addEventListener('resize',size);
  // dua jari / roda mouse: perbesar; satu jari: geser saat diperbesar
  const pts=new Map();let dn=null,pin=null;el.style.touchAction='none';const zoomAt=(z,x,y)=>{const r=el.getBoundingClientRect(),mx=x-r.left-W/2,my=y-r.top-VH/2;z=clamp(z,1,2.6);panX+=mx/zoom-mx/z;panY+=my/zoom-my/z;zoom=z};
  el.addEventListener('pointerdown',e=>{pts.set(e.pointerId,[e.clientX,e.clientY]);if(pts.size===1)dn={x:e.clientX,y:e.clientY,panX,panY};else{dn=null;const [a,b]=[...pts.values()];pin={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:zoom,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}}});
  addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);if(pin&&pts.size>1){const [a,b]=[...pts.values()],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;panX-=(x-pin.x)/zoom;panY-=(y-pin.y)/zoom;pin.x=x;pin.y=y;zoomAt(pin.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pin.d,x,y)}else if(dn&&zoom>1){panX=dn.panX-(e.clientX-dn.x)/zoom;panY=dn.panY-(e.clientY-dn.y)/zoom}});
  for(const n of ['pointerup','pointercancel'])addEventListener(n,e=>{pts.delete(e.pointerId);if(pts.size<2)pin=null;dn=null});
  el.addEventListener('wheel',e=>{e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY*.0016),e.clientX,e.clientY)},{passive:false});
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();alive=false;onFail&&onFail()});
  const go=Promise.all([new EXRLoader().loadAsync(HDRI),document.fonts?document.fonts.load('100px '+font,'0123MULAI').catch(()=>{}):0]).then(([t])=>{t.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(renderer);scene.environment=p.fromEquirectangular(t).texture;t.dispose();p.dispose();scene.environmentIntensity=.42;scene.environmentRotation.y=1.55;gambarPapan();ready=true;size()});
  return {go,pasang,lempar,simpanDadu,jalan,naik,turun,bukaKotak,kotakBaru:n=>taruhKotak(n,true),portal,roket,pisang,per,mental,tidur,menang,jeda,
    pergi,titik,giliran(p){giliran=p;wake()},hidup(on){alive=on;if(on){last=0;size();wake()}},
    buang(){alive=false;ro.disconnect();removeEventListener('resize',size);renderer.dispose();el.remove()},
    renderer,scene,cam,render,diam:()=>ready&&!anims.length,pionGeo,_:{pos,mesh,dadu}}}
