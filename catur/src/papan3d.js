// Papan catur 3D. Dibundel jadi ../lib/papan3d.js (lihat README di folder ini).
import * as THREE from 'three';
import {EXRLoader} from 'three/addons/loaders/EXRLoader.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import HDRI from 'hdri';
import KUDA from './kuda.json';

const V2=(x,y)=>new THREE.Vector2(x,y);
// ---------- kayu: serat dihitung di shader, jadi tembus mengikuti bentuk bidak ----------
const WOOD=`
float h31(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(h31(i),h31(i+vec3(1,0,0)),f.x),mix(h31(i+vec3(0,1,0)),h31(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h31(i+vec3(0,0,1)),h31(i+vec3(1,0,1)),f.x),mix(h31(i+vec3(0,1,1)),h31(i+vec3(1,1,1)),f.x),f.y),f.z);}
// p.y = arah serat. Hasil: x = lingkar tahun, y = urat halus, z = belang besar
vec3 grain(vec3 p){
 vec3 q=p+vec3(vn(p*vec3(1.6,.55,1.6)),0.,vn(p*vec3(1.6,.55,1.6)+7.7))*.55;
 float r=length(q.xz)*7.5+vn(p*vec3(3.,.8,3.))*1.2;
 float a=fwidth(r);float s=fract(r);float ring=smoothstep(0.,.72,s)*(1.-smoothstep(.86,1.,s));
 ring=mix(ring,.45,smoothstep(.35,1.1,a));
 vec3 fp=p*vec3(70.,2.6,70.);float fa=clamp(1.6-length(fwidth(fp.xz))*.9,0.,1.);
 float fib=mix(.5,vn(fp)*.65+vn(fp*2.1)*.35,fa);
 return vec3(ring,fib,vn(p*vec3(1.1,.35,1.1)+3.3));}
vec3 brownWood(vec3 p){vec3 g=grain(p);
 vec3 c=mix(vec3(.30,.105,.032),vec3(.105,.030,.010),g.x*.85);
 c=mix(c,vec3(.42,.17,.055),g.z*.38);return c*(.72+.5*g.y);}
vec3 whiteWood(vec3 p){vec3 g=grain(p);
 vec3 c=mix(vec3(.86,.80,.70),vec3(.74,.655,.53),g.x*.42);
 return c*(.93+.11*g.y)*(.96+.06*g.z);}
`;
export function varnish(kind,extra={}){
  const m=new THREE.MeshPhysicalMaterial({roughness:kind==='white'?.42:.38,metalness:0,clearcoat:1,clearcoatRoughness:.07,...extra});
  m.onBeforeCompile=s=>{
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;'+WOOD)
      .replace('#include <clearcoat_normal_fragment_begin>',`#include <clearcoat_normal_fragment_begin>
{vec3 V=normalize(vViewPosition);float nv=dot(normal,V);if(nv<.12){normal=normalize(normal+V*(.12-nv));clearcoatNormal=normal;}}`)
      .replace('#include <color_fragment>',{white:'diffuseColor.rgb=whiteWood(vO+vec3(.35,0.,.2));',brown:'diffuseColor.rgb=brownWood(vO+vec3(.35,0.,.2))*.70;',
        frame:'{vec3 a=abs(vO);vec3 p=a.x>a.z?vO.xzy:vO.zxy;diffuseColor.rgb=brownWood(p*vec3(1.,.5,1.)+vec3(2.1,.0,.6))*.62;}',
        table:'{vec3 p=vec3(vO.x*.55+floor(vO.x/2.6)*3.7,vO.y*.28+floor(vO.x/2.6)*1.9,.8);float e=abs(fract(vO.x/2.6)-.5);diffuseColor.rgb=brownWood(p)*vec3(.13,.12,.12)*(1.-.75*smoothstep(.494,.499,e));}'}[kind])};
  m.customProgramCacheKey=()=>kind;return m}

// ---------- bentuk bidak (1 petak = 1 satuan) ----------
function lathe(pts,seg=72,div=5){ // titik [r,y] atau [r,y,1] untuk sudut tajam
  const out=[];let run=[];
  const flush=()=>{if(run.length>1){const c=new THREE.CatmullRomCurve3(run.map(p=>new THREE.Vector3(p[0],p[1],0)),false,'centripetal');
    c.getPoints((run.length-1)*div).forEach((p,i)=>{if(i||!out.length)out.push(V2(Math.max(0,p.x),p.y))})}};
  for(const p of pts){run.push(p);if(p[2]){flush();run=[p]}}flush();
  return new THREE.LatheGeometry(out,seg)}
const base=(r,h=1)=>[[0,0,1],[r*.95,0,1],[r,.03],[r,.085],[r*.96,.115,1],[r*.90,.12,1],[r*.905,.15],[r*.84,.20],[r*.68,.245*h]];
const strip=g=>{const o=g.index?g:mergeVertices(g);for(const k of Object.keys(o.attributes))if(k!=='position'&&k!=='normal')o.deleteAttribute(k);return o};
const join=(...g)=>mergeGeometries(g.map(strip));
const ball=(r,y,x=0,z=0)=>new THREE.SphereGeometry(r,28,20).translate(x,y,z);
const collar=(r,y,h=.03)=>new THREE.TorusGeometry(r-h,h,14,64).rotateX(Math.PI/2).scale(1,.8,1).translate(0,y,0);
function shapes(){
  const G=[];
  G[1]=join(lathe([...base(.31),[.145,.33],[.108,.46],[.098,.60],[.12,.66,1],[.185,.675],[.19,.695],[.12,.725,1],[.09,.74]]),ball(.172,.86));
  const k=KUDA,buf=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer,q=new Int16Array(buf(k.p)),pos=new Float32Array(q.length);q.forEach((v,i)=>pos[i]=v/k.s);
  const kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.BufferAttribute(pos,3));kg.setIndex(new THREE.BufferAttribute(new Uint16Array(buf(k.i)),1));kg.computeVertexNormals();
  G[2]=join(lathe([[0,0,1],[.342,0,1],[.36,.03],[.36,.085],[.345,.115,1],[.325,.12,1],[.326,.15],[.31,.19],[.285,.215,1],[0,.225]]),kg);
  // gajah: kepala berbelah
  const head=new THREE.SphereGeometry(1,96,96),hp=head.attributes.position;
  for(let i=0;i<hp.count;i++){let x=hp.getX(i),y=hp.getY(i),z=hp.getZ(i);const t=(y+1)/2,r=.178*(1-.34*t*t);
    let X=x*r,Y=1.155+y*.215,Z=z*r;const s=(Y-1.20)-(X-.03)*1.25,cut=X>-.02?Math.exp(-Math.pow(s/.022,4)):0,c=1-.42*cut;hp.setXYZ(i,X*c,Y,Z*c)}
  head.computeVertexNormals();
  G[3]=join(lathe([...base(.345),[.17,.36],[.118,.52],[.098,.74],[.105,.84],[.13,.87,1],[.10,.95]]),collar(.20,.875),collar(.155,.93,.022),head,ball(.048,1.40));
  // benteng
  const rook=[lathe([...base(.355),[.215,.35],[.185,.52],[.180,.68],[.205,.77,1],[.255,.80],[.268,.83],[.268,.93,1],[.175,.93,1],[.17,.88,1],[0,.88]])];
  for(let i=0;i<6;i++){const a=i*Math.PI/3,w=.36,s=new THREE.Shape();s.absarc(0,0,.258,a-w,a+w,false);s.absarc(0,0,.185,a+w,a-w,true);
    rook.push(new THREE.ExtrudeGeometry(s,{depth:.10,bevelSize:.010,bevelThickness:.012,bevelSegments:3,curveSegments:14}).rotateX(-Math.PI/2).translate(0,.925,0))}
  G[4]=join(...rook);
  // menteri: mahkota bergelombang
  const crown=lathe([[.105,1.08],[.13,1.17],[.175,1.30],[.225,1.40,1],[.205,1.415,1],[.15,1.36],[.09,1.40],[0,1.425]],108,8),cp=crown.attributes.position;
  for(let i=0;i<cp.count;i++){const x=cp.getX(i),y=cp.getY(i),z=cp.getZ(i),r=Math.hypot(x,z);if(r>.14&&y>1.2){const a=Math.atan2(z,x),k=Math.min(1,(r-.14)/.075);cp.setY(i,y+k*.036*(Math.abs(Math.cos(a*4.5))*2-1.2))}}
  crown.computeVertexNormals();
  G[5]=join(lathe([...base(.375),[.20,.37],[.140,.54],[.112,.80],[.115,.96],[.14,1.0,1],[.10,1.09]]),collar(.225,1.0),collar(.17,1.06,.024),crown,ball(.058,1.465));
  // raja: mahkota + salib
  const cs=new THREE.Shape(),W=.026,T=.052,R=.092;
  [[-T,-R],[T,-R],[W,-W],[R,-T],[R,T],[W,W],[T,R],[-T,R],[-W,W],[-R,T],[-R,-T],[-W,-W]].forEach((p,i)=>i?cs.lineTo(...p):cs.moveTo(...p));
  const cross=new THREE.ExtrudeGeometry(cs,{depth:.030,bevelSize:.012,bevelThickness:.014,bevelSegments:4}).translate(0,1.71,-.015);
  G[6]=join(lathe([...base(.385),[.21,.38],[.150,.56],[.120,.84],[.122,1.02],[.15,1.06,1],[.105,1.15]]),collar(.235,1.06),collar(.18,1.12,.025),
    lathe([[.11,1.13],[.135,1.23],[.180,1.39],[.200,1.455],[.195,1.475,1],[.165,1.487],[.12,1.525],[.055,1.555],[.04,1.60],[0,1.61]]),cross);
  G.forEach(g=>{g.scale(1,.88,1);g.computeBoundingSphere()});
  return G}

const RAD=[0,.31,.36,.345,.355,.375,.385];
export function create(host,{onTap,onFail,pic}){
  const renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const el=renderer.domElement;host.append(el);
  const scene=new THREE.Scene(),cam=new THREE.PerspectiveCamera(28,1,.5,80);
  scene.background=new THREE.Color('#14261d');

  // cahaya utama searah jendela di HDRI + HDRI untuk isi dan pantulan
  const sun=new THREE.DirectionalLight('#ffdcb0',5.2);const SUN=new THREE.Vector3(-6.5,9,-3.6),UP=new THREE.Vector3(0,1,0);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);Object.assign(sun.shadow.camera,{left:-6.4,right:6.4,top:6.4,bottom:-6.4,near:2,far:24});
  sun.shadow.radius=5;sun.shadow.bias=-.0004;sun.shadow.normalBias=.018;scene.add(sun);

  // ---------- papan ----------
  const root=new THREE.Group();scene.add(root); // y=0 = permukaan papan
  const frame=new THREE.Mesh(new RoundedBoxGeometry(9.3,.5,9.3,5,.09),varnish('frame'));frame.position.y=-.262;frame.castShadow=frame.receiveShadow=true;root.add(frame);
  // meja bundar, lantai tegel, orang, dan kopi: ikut arah pandang, jadi komposisinya selalu sama
  const seat=new THREE.Group();root.add(seat);const R=7.3;
  const table=new THREE.Mesh(new THREE.CircleGeometry(R,96),varnish('table',{clearcoat:.6,clearcoatRoughness:.25,roughness:.55}));
  table.rotation.x=-Math.PI/2;table.position.y=-.51;table.receiveShadow=true;seat.add(table);
  const rim=new THREE.Mesh(new THREE.TorusGeometry(R,.2,18,120),new THREE.MeshPhysicalMaterial({color:'#3a1c0c',roughness:.4,clearcoat:1,clearcoatRoughness:.12}));
  rim.rotation.x=-Math.PI/2;rim.position.y=-.6;rim.castShadow=false;seat.add(rim);
  const flat=(tex,w,h,o={})=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,...o}));m.rotation.x=-Math.PI/2;return m};
  const cnv=(w,h,f)=>{const c=document.createElement('canvas');c.width=w;c.height=h;f(c.getContext('2d'),w,h);const x=new THREE.CanvasTexture(c);x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;return x};
  const tile=cnv(512,512,(c)=>{ // tegel kunci hijau
    for(let i=0;i<4;i++){const x=i%2*256,y=(i>>1)*256;c.fillStyle=(i===0||i===3)?'#2f5a45':'#2a523e';c.fillRect(x,y,256,256);
      c.save();c.translate(x+128,y+128);c.fillStyle='#c9b98a';c.globalAlpha=.2;
      for(let k=0;k<4;k++){c.rotate(Math.PI/2);c.beginPath();c.moveTo(0,-14);c.quadraticCurveTo(38,-44,0,-84);c.quadraticCurveTo(-38,-44,0,-14);c.fill();c.beginPath();c.arc(-128,-128,46,0,Math.PI/2);c.arc(-128,-128,34,Math.PI/2,0,true);c.fill()}
      c.globalAlpha=1;c.restore();c.strokeStyle='#1a3428';c.lineWidth=5;c.strokeRect(x,y,256,256)}});
  tile.wrapS=tile.wrapT=THREE.RepeatWrapping;tile.repeat.set(12,12);
  const floor=flat(tile,72,72);floor.position.y=-4.2;seat.add(floor);
  const soft=(a,b)=>cnv(256,256,c=>{const g=c.createRadialGradient(128,128,a,128,128,128);g.addColorStop(0,b);g.addColorStop(1,'rgba(6,14,10,0)');c.fillStyle=g;c.fillRect(0,0,256,256)});
  const under=flat(soft(78,'rgba(6,14,10,.8)'),25,25,{transparent:true,depthWrite:false});under.position.set(.9,-4.1,.9);seat.add(under);
  const vig=flat(cnv(256,256,c=>{const g=c.createRadialGradient(128,128,34,128,128,128);g.addColorStop(0,'rgba(6,14,10,0)');g.addColorStop(1,'rgba(6,14,10,.88)');c.fillStyle=g;c.fillRect(0,0,256,256)}),72,72,{transparent:true,depthWrite:false});vig.position.y=-4.05;seat.add(vig);
  // kopi hitam dan gorengan
  const glassM=new THREE.MeshPhysicalMaterial({color:'#fff',transparent:true,opacity:.28,roughness:.05,clearcoat:1,side:THREE.DoubleSide,depthWrite:false}),coffeeM=new THREE.MeshPhysicalMaterial({color:'#1b0a04',roughness:.12,clearcoat:1}),dishM=new THREE.MeshPhysicalMaterial({color:'#c4baa8',roughness:.3,clearcoat:1});
  const lat=(p,m,q=48)=>{const o=new THREE.Mesh(new THREE.LatheGeometry(p.map(a=>V2(...a)),q),m);o.castShadow=o.receiveShadow=true;return o};
  const solid=[];
  for(const [x,z] of [[4.35,-5.35],[-4.35,5.15]]){const g=new THREE.Group();g.position.set(x,-.5,z);
    g.add(lat([[0,.02],[.3,.02],[.56,.09],[.6,.12],[.56,.13],[.3,.06],[0,.06]],dishM));const k=lat([[0,.08],[.27,.08],[.34,.62],[0,.62]],coffeeM);g.add(k);
    const w=lat([[.29,.06],[.3,.08],[.4,.86],[.37,.86],[.28,.1]],glassM);w.castShadow=false;w.renderOrder=3;g.add(w);seat.add(g)}
  {const g=new THREE.Group();g.position.set(6.05,-.5,.7);g.add(lat([[0,.02],[.45,.02],[.82,.12],[.86,.15],[.8,.16],[.42,.06],[0,.06]],dishM));
    const fry=new THREE.MeshPhysicalMaterial({color:'#b5651d',roughness:.62,clearcoat:.35,clearcoatRoughness:.4});
    [[-.22,.2,-.1,.4],[.2,.2,.12,.9],[-.02,.2,.34,-.5],[.04,.4,.02,1.9]].forEach(([x,y,z,r])=>{const m=new THREE.Mesh(new THREE.CapsuleGeometry(.15,.5,8,18).rotateZ(Math.PI/2).scale(1,.75,1),fry);m.position.set(x,y,z);m.rotation.y=r;m.castShadow=m.receiveShadow=true;g.add(m)});seat.add(g)}
  // orang: gambar 2D rebah di meja. Karena benar-benar ada di ruang 3D, bidak bisa menutupi tangan dan sebaliknya
  const S=7.2,TL=new THREE.TextureLoader(),cache=new Map();
  const loadPic=k=>{if(!cache.has(k))cache.set(k,TL.loadAsync(pic(k)).then(x=>{x.colorSpace=THREE.SRGBColorSpace;x.anisotropy=8;
      const sh=cnv(200,200,c=>{c.shadowColor='#000';c.shadowBlur=9;c.shadowOffsetX=400;c.drawImage(x.image,-400+14,14,172,172)});return {x,sh}}).catch(()=>null));return cache.get(k)};
  const org=[1,-1].map(d=>{ // 1 = dekat (bawah layar), -1 = seberang
    const hinge=new THREE.Group(),turn=new THREE.Group();turn.rotation.y=d>0?Math.PI:0;hinge.position.set(0,.03,-4.62);hinge.rotation.x=d>0?.05:.16;turn.add(hinge);seat.add(turn);
    const b=flat(null,S,S,{transparent:true,depthWrite:false});b.position.set(0,0,-S/2+.05);b.renderOrder=2;b.visible=false;hinge.add(b);
    const sh=flat(null,S*200/172,S*200/172,{transparent:true,depthWrite:false,opacity:.5});sh.position.set(d*-.32,-.5,-4.62-S/2-.05*d);sh.renderOrder=1;sh.visible=false;turn.add(sh);
    return {d,hinge,b,sh,k:null}});
  function sit(o,k){if(o.k===k)return;o.k=k;if(!k){o.b.visible=o.sh.visible=false;wake();return}
    loadPic(k).then(r=>{if(o.k!==k||!r)return;o.b.material.map=r.x;o.sh.material.map=r.sh;o.b.material.needsUpdate=o.sh.material.needsUpdate=true;o.b.visible=o.sh.visible=true;wake()})}
  function reach(o,x,z){ // condong ke arah bidak yang dipegang
    const dx=THREE.MathUtils.clamp(x*.34,-1,1)*-o.d,dz=.35+.5*THREE.MathUtils.clamp((o.d*4-z)/8*o.d,0,1);
    run(o.hinge,.75,t=>{const s=Math.sin(Math.PI*Math.min(1,t))**.8||0;o.hinge.position.set(dx*s,.03+.1*s,-4.62+dz*s);o.sh.position.x=o.d*-.32+dx*s})}

  const mark=new Uint8Array(64*4),markTex=new THREE.DataTexture(mark,8,8);markTex.magFilter=markTex.minFilter=THREE.NearestFilter;
  const refl=new THREE.WebGLRenderTarget(512,512,{type:THREE.HalfFloatType,generateMipmaps:true,minFilter:THREE.LinearMipmapLinearFilter});
  const contact=Array.from({length:64},()=>0),uni={uMark:{value:markTex},uRefl:{value:refl.texture},uRM:{value:new THREE.Matrix4()},uCon:{value:Array.from({length:33},()=>new THREE.Vector4(0,0,0,0))}};
  const top=new THREE.MeshPhysicalMaterial({roughness:.4,clearcoat:1,clearcoatRoughness:.05});
  top.onBeforeCompile=s=>{Object.assign(s.uniforms,uni);
    s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vO;varying vec4 vR;uniform mat4 uRM;').replace('#include <begin_vertex>','#include <begin_vertex>\nvO=position;vR=uRM*modelMatrix*vec4(position,1.);');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vO;varying vec4 vR;uniform sampler2D uMark,uRefl;uniform vec4 uCon[33];'+WOOD)
     .replace('#include <color_fragment>',`
      vec2 g=vO.xy+4.;vec2 c=floor(clamp(g,0.,7.999));vec2 u=g-c-.5;
      float drk=1.-mod(c.x+c.y,2.);float id=c.x*3.17+c.y*7.31;
      vec3 wp=vec3(u.y*.8+sin(id)*2.3,u.x*.8+id,.55+fract(id*.37)*1.1);
      vec3 col=drk>.5?brownWood(wp)*.95:whiteWood(wp);
      vec2 au=abs(u);float ed=max(au.x,au.y),aa=fwidth(ed);
      col*=1.-.55*smoothstep(.492-aa,.5,ed);
      vec4 mk=texture2D(uMark,(c+.5)/8.);
      float kind=floor(mk.r*255.+.5),go=mk.g;
      if(kind>.5){vec3 t=kind<1.5?vec3(.95,.56,.10):kind<2.5?vec3(1.,.50,.02):vec3(.85,.05,.02);
        float a=kind<1.5?.66:kind<2.5?.72:.62;col=mix(col,t*(.55+.45*col/max(max(col.r,col.g),col.b)),a);}
      float r=length(u);float aw=fwidth(r);
      if(go>.7){float ring=smoothstep(.40-aw,.40,r)*(1.-smoothstep(.47,.47+aw,r));col=mix(col,vec3(.75,.03,.015),ring);}
      else if(go>.2){col=mix(col,vec3(.0,.17,.075),1.-smoothstep(.155,.155+aw,r));}
      float occ=1.;for(int i=0;i<33;i++){vec4 k=uCon[i];if(k.z<=0.)continue;float d=length(vO.xy-k.xy)/k.z;occ*=1.-k.w*(1.-smoothstep(.72,1.75,d));}
      diffuseColor.rgb=col*occ;`)
     .replace('#include <opaque_fragment>',`
      {float f=.13+.87*pow(1.-saturate(dot(normalize(vViewPosition),normal)),5.);
       vec2 ru=vR.xy/vR.w;vec4 rc=textureLod(uRefl,ru,.6);
       outgoingLight=mix(outgoingLight*mix(1.,occ,.5),outgoingLight*(1.-f)+rc.rgb/max(rc.a,.001)*f,rc.a);}
      #include <opaque_fragment>`)};
  const plate=new THREE.Mesh(new THREE.PlaneGeometry(8,8),top);plate.rotation.x=-Math.PI/2;plate.position.y=0;plate.receiveShadow=true;root.add(plate);

  // garis emas tipis + huruf/angka di bingkai
  const cv=document.createElement('canvas');cv.width=cv.height=2048;const px=2048/9.3,tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=8;
  function letters(flip){const c=cv.getContext('2d');c.clearRect(0,0,2048,2048);c.save();
    c.strokeStyle='#e2b566';c.lineWidth=5;c.strokeRect(.60*px,.60*px,8.10*px,8.10*px);
    c.fillStyle='#f0cd8c';c.font='700 74px system-ui,"Segoe UI",Roboto,sans-serif';c.textAlign='center';c.textBaseline='middle';
    for(let i=0;i<8;i++)for(const far of [0,1]){
      const put=(s,x,y)=>{c.save();c.translate(x*px,y*px);if(flip)c.rotate(Math.PI);c.fillText(s,0,0);c.restore()};
      put('ABCDEFGH'[i],1.15+i,far?.31:8.99);put(i+1,far?8.99:.31,8.15-i)}
    c.restore();tex.needsUpdate=true}
  const deco=new THREE.Mesh(new THREE.PlaneGeometry(9.3,9.3),new THREE.MeshPhysicalMaterial({map:tex,transparent:true,roughness:.35,metalness:.55,clearcoat:1,clearcoatRoughness:.1,polygonOffset:true,polygonOffsetFactor:-2}));
  deco.rotation.x=-Math.PI/2;deco.position.y=-.0105;deco.receiveShadow=true;root.add(deco);

  // ---------- bidak ----------
  const GEO=shapes(),MAT=[varnish('white'),varnish('brown')],pieces=new Map(),men=new THREE.Group();root.add(men);
  const pos=s=>new THREE.Vector3((s&15)-3.5,0,3.5-(s>>4));
  const face=(m,code,s)=>{m.rotation.y=(code&7)===2?(code>>3?-1:1)*Math.PI/2+((s&15)<4?-.62:.62)*(code>>3?-1:1):(code&7)===3?(code>>3?Math.PI:0)+.5:(code&7)===6?0:(s*2.4)%6.28;};
  function mesh(code,s){const m=new THREE.Mesh(GEO[code&7],MAT[code>>3]);m.castShadow=m.receiveShadow=true;m.userData.code=code;
    // kuda menyerong supaya profilnya kelihatan; bidak lain diputar acak supaya seratnya beda-beda
    face(m,code,s);
    m.position.copy(pos(s));men.add(m);return m}

  // ---------- kamera ----------
  const elv=1.15;let az=0,azT=0,flip=false,W=0,H=0,V=0,zoom=1,panX=0,panY=0;
  const look=new THREE.Vector3();
  function frameCam(){
    // lampu dan HDRI ikut arah pandang, seperti memutar papan di bawah lampu yang sama
    scene.environmentRotation.y=api.rot+az;sun.position.copy(SUN).applyAxisAngle(UP,az);seat.rotation.y=az;
    const e=elv,dir=new THREE.Vector3(Math.sin(az)*Math.cos(e),Math.sin(e),Math.cos(az)*Math.cos(e));
    const pts=[],c0=Math.cos(az),s0=Math.sin(az),add=(x,y,z)=>pts.push(new THREE.Vector3(x*c0+z*s0,y,z*c0-x*s0));
    for(const x of [-4.8,4.8])for(const z of [-4.68,4.68])add(x,-.1,z);add(0,0,-10.9);add(0,0,10.6);
    look.set(0,.2,0);let lo=8,hi=70;const t=new THREE.Vector3();
    const box=d=>{cam.position.copy(look).addScaledVector(dir,d);cam.lookAt(look);cam.updateMatrixWorld();let a=9,b=-9,c=0;for(const p of pts){t.copy(p).project(cam);a=Math.min(a,t.y);b=Math.max(b,t.y);c=Math.max(c,Math.abs(t.x))}return [a,b,c]};
    cam.clearViewOffset();let sh=0;
    for(let i=0;i<22;i++){const d=(lo+hi)/2,[a,b,c]=box(d);if(Math.max((b-a)/2,c)>.985)lo=d;else hi=d;sh=(a+b)/2}
    box(hi);const [a,b]=box(hi);sh=(a+b)/2;const w=W/zoom,h=V/zoom;panX=THREE.MathUtils.clamp(panX,-(W-w)/2,(W-w)/2);panY=THREE.MathUtils.clamp(panY,-(V-h)/2,(V-h)/2);
    cam.setViewOffset(W,V,(W-w)/2+panX,(V-h)/2+panY-sh*V/2,w,H/zoom);cam.updateMatrixWorld()}

  // pantulan papan: kamera dicerminkan ke bawah permukaan
  const mc=new THREE.PerspectiveCamera(),clip=[new THREE.Plane(new THREE.Vector3(0,1,0),.0)];
  function reflect(){
    const M=new THREE.Matrix4().makeScale(1,-1,1);
    mc.matrixAutoUpdate=false;mc.projectionMatrix.copy(cam.projectionMatrix);mc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);
    // cermin y pada dunia: render dunia yang dibalik dengan kamera asli
    men.scale.y=-1;men.updateMatrixWorld(true);
    const bg=scene.background,fog=scene.fog,vis=[frame,seat,plate,deco];scene.background=null;vis.forEach(o=>o.visible=false);
    const auto=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
    renderer.setRenderTarget(refl);renderer.setClearColor(0,0);renderer.clear();renderer.render(scene,cam);renderer.setRenderTarget(null);
    renderer.shadowMap.autoUpdate=auto;scene.background=bg;vis.forEach(o=>o.visible=true);men.scale.y=1;men.updateMatrixWorld(true);
    uni.uRM.value.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse)}

  // ---------- gambar hanya saat ada perubahan (hemat baterai) ----------
  let cap=2,slow=0,raf=0,last=0,anims=[],alive=true,ready=false;const still=matchMedia('(prefers-reduced-motion:reduce)');
  const wake=()=>{if(!raf&&alive&&ready)raf=requestAnimationFrame(tick)};
  function render(){if(!W)return;frameCam();
    let i=0;for(const m of men.children){const h=m.position.y,k=uni.uCon.value[i++];if(!k)break;const r=RAD[m.userData.code&7];k.set(m.position.x,-m.position.z,r*(1+h*.6),.62*m.scale.x*Math.max(0,1-h*1.3))}
    for(;i<33;i++)uni.uCon.value[i].z=0;
    reflect();renderer.render(scene,cam)}
  function tick(now){raf=0;
    // HP lemot: turunkan ketajaman sedikit demi sedikit supaya animasi tetap mulus
    if(now-last>55&&now-last<400&&++slow>8&&cap>1){cap-=.5;slow=0;size()}
    const dt=Math.min(.05,(now-last)/1000||.016);last=now;let busy=false;
    const k=still.matches?1:1-Math.exp(-dt*9);
    if(Math.abs(azT-az)>.0008){az+=(azT-az)*k;busy=true}else az=azT;
    anims=anims.filter(a=>{a.t=still.matches?1:Math.min(1,a.t+dt/a.d);a.f(a.t);if(a.t>=1){a.end&&a.end();return false}return true});
    if(!busy&&!anims.length)rapi();
    render();if(busy||anims.length)wake()}
  // jaring pengaman: begitu semua animasi selesai, pastikan yang tampil persis sama dengan isi papan
  function rapi(){const ada=new Set(pieces.values());for(const m of [...men.children])if(!ada.has(m))men.remove(m);
    for(const [s,m] of pieces){if(m.parent!==men)men.add(m);m.scale.setScalar(1);m.geometry=GEO[m.userData.code&7];if(m!==fallen){const p=pos(s);m.position.set(p.x,m===lifted?.22:0,p.z)}}}
  const run=(m,d,f,end)=>{anims=anims.filter(a=>{if(a.m===m){a.f(1);a.end&&a.end();return false}return true});anims.push({m,d,f,end,t:0})};
  const ease=t=>t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;

  let lifted=null,fallen=null,later=0;
  function sync(b,o){
    if(o.flip!==flip||!sync.did){const d=o.flip?Math.PI:0;azT=d;if(!sync.did)az=d;flip=o.flip;letters(flip)}
    sit(org[0],o.near);sit(org[1],o.far);
    const gone=[],came=[];
    for(let s=0;s<120;s++){if(s&0x88)continue;const m=pieces.get(s),w=b[s];if(m&&m.userData.code!==w){gone.push([s,m]);pieces.delete(s)}if(w&&(!m||m.userData.code!==w))came.push([s,w])}
    const jump=!sync.did||came.length>4;sync.did=true;
    for(const [s,w] of came){
      let i=gone.findIndex(g=>g[1].userData.code===w),pro=0;
      if(i<0&&!jump){ // promosi (atau dibatalkan)
        // harus benar-benar promosi: pion di baris sebelum akhir <-> perwira di baris akhir, kolom sama atau sebelah
        const ujung=w>>3?0:7,dekat=w>>3?1:6;
        i=gone.findIndex(([q,g])=>{const c=g.userData.code;if(c>>3!==w>>3||Math.abs((q&15)-(s&15))>1)return false;
          return (c&7)===1&&(w&7)!==1?q>>4===dekat&&s>>4===ujung:(w&7)===1&&(c&7)!==1&&s>>4===dekat&&q>>4===ujung});pro=i>=0}
      const to=pos(s);let m;
      if(i>=0){m=gone.splice(i,1)[0][1];const from=m.position.clone(),far=from.distanceTo(to),hop=(w&7)===2?1.25:.28;
        run(m,jump?.5:.38+far*.035,t=>{const e=ease(t);m.position.lerpVectors(from,to,e);m.position.y+=Math.sin(Math.PI*e)*hop},pro?()=>{m.geometry=GEO[w&7];face(m,w,s);wake()}:null);if(pro)m.userData.code=w // bidaknya tetap sama, bentuknya saja yang diganti
       }
      else{m=mesh(w,s);if(!jump){m.scale.setScalar(.01);run(m,.25,t=>m.scale.setScalar(Math.max(.01,ease(t))))}}
      pieces.set(s,m)}
    if(!jump&&came.length){let q=came.find(c=>(c[1]&7)!==4)||came[0];const p=pos(q[0]);reach(org[(q[1]>>3===1)===flip?0:1],flip?-p.x:p.x,flip?-p.z:p.z)}
    for(const [,m] of gone)jump?men.remove(m):run(m,.42,t=>m.scale.setScalar(Math.max(.001,1-ease(Math.max(0,(t-.35)/.65)))),()=>men.remove(m));
    // skakmat / kalah: raja yang kalah roboh
    const dead=o.fall>=0?pieces.get(o.fall):null;
    if(dead!==fallen){
      if(fallen&&fallen.parent){anims=anims.filter(a=>a.m!==fallen||a.d!==.75);fallen.rotation.set(0,0,0);fallen.position.copy(pos([...pieces].find(p=>p[1]===fallen)?.[0]??0))}
      fallen=dead;
      if(dead){const p=pos(o.fall),r=.385,f=o.fall,see=flip?-1:1;
        // roboh ke arah yang kosong; kalau terkepung, cukup miring
        const way=[[0,see],[1,0],[-1,0],[0,-see]].map(([x,z])=>{const q=f+x-z*16;return {x,z,n:q&0x88?1:b[q]?9:((q+x-z*16)&0x88)||!b[q+x-z*16]?0:2}}).sort((u,v)=>u.n-v.n)[0];
        const A=way.n>8?.24:1.66,ax=new THREE.Vector3(way.z,0,-way.x);later=setTimeout(()=>{if(fallen!==dead)return;
        run(dead,.75,t=>{const a=A*(t<.72?Math.pow(t/.72,2.4):1-.07*Math.sin((t-.72)/.28*Math.PI));dead.quaternion.setFromAxisAngle(ax,a);const g=r*(1-Math.cos(a));dead.position.set(p.x+way.x*g,r*Math.sin(a),p.z+way.z*g)});wake()},450)}}
    // bidak terpilih terangkat
    const up=o.sel>=0?pieces.get(o.sel):null;
    if(up!==lifted){for(const [m,y] of [[lifted,0],[up,.22]])if(m&&!anims.some(a=>a.m===m)&&m.parent){const y0=m.position.y;run(m,.16,t=>m.position.y=y0+(y-y0)*ease(t))}lifted=up}
    mark.fill(0);for(let s=0;s<120;s++){if(s&0x88)continue;const i=((s>>4)*8+(s&7))*4;
      mark[i]=s===o.chk?3:(s===o.sel||o.sugg.includes(s))?2:o.last.includes(s)?1:0;mark[i+1]=o.go.includes(s)?(b[s]?255:128):0;mark[i+3]=255}
    markTex.needsUpdate=true;wake()}

  // ---------- sentuhan ----------
  const ray=new THREE.Raycaster(),pt=V2();
  function pick(e){const r=el.getBoundingClientRect();pt.set((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2);ray.setFromCamera(pt,cam);
    // bidak dulu (pakai silinder ramping), lalu petak
    const o=ray.ray,hit=o.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),new THREE.Vector3());
    const m=ray.intersectObjects([...pieces.values()],false)[0];
    const sq=hit&&Math.abs(hit.x)<4&&Math.abs(hit.z)<4?Math.floor(4-hit.z)*16+Math.floor(hit.x+4):-1;
    let ps=-1;if(m)for(const [s,x] of pieces)if(x===m.object)ps=s;
    const mid=hit&&sq>=0&&Math.hypot(hit.x-pos(sq).x,hit.z-pos(sq).z)<.36;
    return {ps,sq,mid}}
  // satu jari: ketuk (atau geser kalau sedang diperbesar); dua jari / roda mouse: perbesar
  const pts=new Map();let dn=null,pin=null;el.style.touchAction='none';
  const zoomAt=(z,x,y)=>{const r=el.getBoundingClientRect(),mx=x-r.left-W/2,my=y-r.top-V/2;z=THREE.MathUtils.clamp(z,1,2.6);panX+=mx/zoom-mx/z;panY+=my/zoom-my/z;zoom=z;wake()};
  el.addEventListener('pointerdown',e=>{if(e.button)return;pts.set(e.pointerId,[e.clientX,e.clientY]);try{el.setPointerCapture(e.pointerId)}catch(_){}
    if(pts.size===1)dn={x:e.clientX,y:e.clientY,panX,panY,on:false};else{dn=null;const [a,b]=[...pts.values()];pin={d:Math.hypot(a[0]-b[0],a[1]-b[1]),z:zoom,x:(a[0]+b[0])/2,y:(a[1]+b[1])/2}}});
  el.addEventListener('pointermove',e=>{if(!pts.has(e.pointerId))return;pts.set(e.pointerId,[e.clientX,e.clientY]);
    if(pin&&pts.size>1){const [a,b]=[...pts.values()],x=(a[0]+b[0])/2,y=(a[1]+b[1])/2;panX-=(x-pin.x)/zoom;panY-=(y-pin.y)/zoom;pin.x=x;pin.y=y;zoomAt(pin.z*Math.hypot(a[0]-b[0],a[1]-b[1])/pin.d,x,y);return}
    if(!dn)return;const dx=e.clientX-dn.x,dy=e.clientY-dn.y;if(!dn.on&&Math.hypot(dx,dy)<10)return;dn.on=true;if(zoom>1){panX=dn.panX-dx/zoom;panY=dn.panY-dy/zoom;wake()}});
  const up=e=>{const d=dn;pts.delete(e.pointerId);if(pts.size<2)pin=null;dn=null;if(d&&!d.on&&e.type==='pointerup')onTap(pick(e))};
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',e=>{e.preventDefault();zoomAt(zoom*Math.exp(-e.deltaY*.0016),e.clientX,e.clientY)},{passive:false});
  el.addEventListener('webglcontextlost',e=>{e.preventDefault();onFail&&onFail()});

  function size(){const r=host.getBoundingClientRect();if(!r.width||!r.height)return;W=Math.round(r.width);H=Math.round(r.height);V=Math.max(200,Math.min(H,Math.round(innerHeight-r.top))); // V = tinggi yang benar-benar terlihat; sisanya di balik toolbar
    
    const dpr=Math.min(devicePixelRatio||1,cap);renderer.setPixelRatio(dpr);renderer.setSize(W,H);const k=Math.min(1,1024/(W*dpr));refl.setSize(Math.round(W*dpr*k),Math.round(H*dpr*k));cam.aspect=W/V;cam.updateProjectionMatrix();if(ready)render()}
  new ResizeObserver(size).observe(host);addEventListener('resize',size);

  const go=new EXRLoader().loadAsync(HDRI).then(t=>{t.mapping=THREE.EquirectangularReflectionMapping;const p=new THREE.PMREMGenerator(renderer);
    scene.environment=p.fromEquirectangular(t).texture;t.dispose();p.dispose();scene.environmentIntensity=api.env;ready=true;wake()});
  const api={env:.30,rot:1.55,go,sync,scene,sun,renderer,cam,render,
    zoom:()=>zoom,
    where(s,y=0){const v=pos(s).setY(y).project(cam),r=el.getBoundingClientRect();return [r.left+(v.x+1)/2*r.width,r.top+(1-v.y)/2*r.height]},
    settled:()=>ready&&!raf&&!anims.length};
  return api}
