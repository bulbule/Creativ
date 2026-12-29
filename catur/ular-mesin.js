// ===== Mesin ular tangga: murni aturan, tanpa tampilan. Papan & semua kejadian ditentukan angka acak,
// jadi dua HP yang memutar catatan yang sama pasti melihat permainan yang sama. (Hanya + - * /, supaya hasilnya persis sama di semua browser.) =====
const UlarMesin=(()=>{
  const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
  const kolom=n=>{const r=(n-1)/10|0,k=(n-1)%10;return r&1?9-k:k},baris=n=>(n-1)/10|0,petak=(c,r)=>r*10+(r&1?9-c:c)+1;
  const ISI=['portal','per','kucing','pisang','roket'],BOX=8;
  const titik=(a,b)=>{const x=kolom(a),y=baris(a),X=kolom(b),Y=baris(b),o=[];for(let i=0;i<=12;i++)o.push([x+(X-x)*i/12,y+(Y-y)*i/12]);return o};
  const dekat=(P,Q)=>{let m=99;for(const p of P)for(const q of Q){const x=p[0]-q[0],y=p[1]-q[1],d=x*x+y*y;if(d<m)m=d}return m};
  function buat(seed){
    const R=rng(seed),S={ular:{},tangga:{},kotak:[],pos:[1,1],lewat:[0,0],giliran:seed&1,tunggu:null,enam:false,buka:0,menang:-1},garis=[],ujung=new Set([1,100]);
    // panjang (dalam baris) dicampur supaya selalu ada yang panjang dan pendek
    const mau=[['u',5],['t',4],['u',4],['t',3],['u',3],['t',3],['u',2],['t',2],['u',2],['t',1],['u',1],['t',2]];
    for(const [k,h] of mau)for(let coba=0;coba<500;coba++){
      const r=R()*(10-h)|0,c=R()*10|0,geser=(R()*7|0)-3,C=c+geser;if(C<0||C>9)continue;
      const lo=petak(c,r),hi=petak(C,r+h);if(ujung.has(lo)||ujung.has(hi))continue;
      if(k==='u'&&hi>98&&coba<400)continue;
      const T=titik(lo,hi),min=coba<250?.95:coba<400?.6:.3;if(garis.some(g=>dekat(g,T)<min))continue;
      garis.push(T);ujung.add(lo);ujung.add(hi);if(k==='u')S.ular[hi]=lo;else S.tangga[lo]=hi;break}
    S.garis=garis;for(let i=0;i<BOX;i++)kotakBaru(S,R);
    // jaga-jaga: papan yang susah tamat tidak dipakai
    for(let j=0;j<2;j++){const C=salin(S);let n=0;while(C.menang<0&&n++<500)aksi(C,C.giliran,R()*2147483647|0);if(C.menang<0)return buat(seed+1|0)}
    return S}
  function bebas(S,n){return n>2&&n<98&&!S.ular[n]&&!S.tangga[n]&&!S.kotak.includes(n)&&!S.pos.includes(n)&&!Object.values(S.ular).includes(n)&&!Object.values(S.tangga).includes(n)}
  function kotakBaru(S,R){
    for(let i=0;i<300;i++){const n=3+(R()*95|0);if(!bebas(S,n))continue;const p=[[kolom(n),baris(n)]];
      if(i<200&&(S.garis.some(g=>dekat(g,p)<.42)||S.kotak.some(k=>dekat([[kolom(k),baris(k)]],p)<2.5)))continue;S.kotak.push(n);return n}
    return 0}
  // satu aksi pemain p dengan angka acak r. Hasil: daftar kejadian untuk ditampilkan
  function aksi(S,p,r){
    if(S.menang>=0||p!==S.giliran)return [];
    const R=rng(r),E=[],add=(k,o)=>E.push({k,p,...o});
    const jalan=(n,k)=>{const jejak=[];let c=S.pos[p],d=n<0?-1:1;for(let i=0;i<Math.abs(n);i++){if(c===100)d=-1;if(c===1&&d<0)break;c+=d;jejak.push(c)}if(jejak.length)add(k,{dari:S.pos[p],jejak});S.pos[p]=c};
    const pindah=(k,b,o)=>{add(k,{dari:S.pos[p],ke:b,...o});S.pos[p]=b};
    let berhenti=false;
    if(S.tunggu==='per'){S.tunggu=null;const c=kolom(S.pos[p]),b=baris(S.pos[p]),ada=[];
      for(const [arah,x,y] of [['atas',0,1],['kanan',1,0],['bawah',0,-1],['kiri',-1,0]])for(let j=1;j<4;j++){const X=c+x*j,Y=b+y*j;if(X>=0&&X<10&&Y>=0&&Y<10&&petak(X,Y)<100)(ada[arah]=ada[arah]||[]).push(petak(X,Y))}
      const A=Object.keys(ada),arah=A[R()*A.length|0];pindah('lompat',ada[arah][R()*ada[arah].length|0],{arah})}
    else{const n=1+(R()*6|0);S.enam=n===6;S.buka=0;add('dadu',{n});jalan(n,'jalan')}
    for(let i=0;i<20;i++){const c=S.pos[p];
      if(c===100){S.menang=p;add('menang',{});return E}
      if(S.tangga[c]){pindah('tangga',S.tangga[c]);continue}
      if(S.ular[c]){pindah('ular',S.ular[c]);continue}
      if(S.kotak.includes(c)&&S.buka<4){S.buka++;S.kotak=S.kotak.filter(k=>k!==c);const isi=ISI[R()*5|0];add('kotak',{c,isi});
        const baru=kotakBaru(S,R);if(baru)add('baru',{c:baru});
        if(isi==='portal'){let t=0;for(let j=0;j<400;j++){t=2+(R()*96|0);if(bebas(S,t))break}pindah('portal',t);continue}
        if(isi==='per'){S.tunggu='per';add('per',{});return E}
        if(isi==='pisang'){jalan(-3,'pisang');continue}
        if(isi==='roket'){jalan(5,'roket');continue}
        S.lewat[p]=1;S.enam=false;add('tidur',{});berhenti=true}
      break}
    if(S.enam&&!berhenti){S.enam=false;add('lagi',{});return E}
    S.giliran=1-p;if(S.lewat[1-p]){S.lewat[1-p]=0;E.push({k:'lewat',p:1-p});S.giliran=p}
    return E}
  const salin=S=>JSON.parse(JSON.stringify(S));
  // komputer: mudah = dadunya sial, sedang = adil, sulit = dadunya sering hoki (dipilih dari dua lemparan)
  function komputer(S,p,level,acak){const a=acak(),b=acak();if(level===2||(acak()&1023)>300)return a; // kadang-kadang saja, supaya tetap seru
    const nilai=r=>{const s=salin(S);aksi(s,p,r);return s.menang===p?999:s.pos[p]-(s.lewat[p]?4:0)+(s.giliran===p?3:0)},x=nilai(a),y=nilai(b);return (level===3?x>=y:x<=y)?a:b}
  return {buat,aksi,salin,komputer,kolom,baris,petak,ISI}})();
if(typeof module!=='undefined')module.exports=UlarMesin;
