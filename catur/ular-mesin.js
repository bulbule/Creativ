// ===== Mesin ular tangga: murni aturan, tanpa tampilan. Papan & semua kejadian ditentukan angka acak,
// jadi dua HP yang memutar catatan yang sama pasti melihat permainan yang sama. (Hanya + - * /, supaya hasilnya persis sama di semua browser.) =====
const UlarMesin=(()=>{
  const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
  const kolom=n=>{const r=(n-1)/10|0,k=(n-1)%10;return r&1?9-k:k},baris=n=>(n-1)/10|0,petak=(c,r)=>r*10+(r&1?9-c:c)+1;
  const ISI=['portal','per','kucing','pisang','roket'],BOX=8;
  const titik=(a,b)=>{const x=kolom(a),y=baris(a),X=kolom(b),Y=baris(b),o=[];for(let i=0;i<=12;i++)o.push([x+(X-x)*i/12,y+(Y-y)*i/12]);return o};
  const dekat=(P,Q)=>{let m=99;for(const p of P)for(const q of Q){const x=p[0]-q[0],y=p[1]-q[1],d=x*x+y*y;if(d<m)m=d}return m};
  function buat(seed,n=2){ // n = jumlah pemain (2-4)
    const R=rng(seed),S={ular:{},tangga:{},kotak:[],pos:Array(n).fill(1),lewat:Array(n).fill(0),keluar:Array(n).fill(0),giliran:seed%n,tunggu:null,enam:false,buka:0,juara:[],menang:-1},garis=[],ujung=new Set([1,100]);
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
    for(let j=0;j<2;j++){const C=salin(S);let h=0;while(C.menang<0&&h++<900)aksi(C,C.giliran,R()*2147483647|0);if(C.menang<0)return buat(seed+1,n)}
    return S}
  function bebas(S,n){return n>2&&n<98&&!S.ular[n]&&!S.tangga[n]&&!S.kotak.includes(n)&&!S.pos.includes(n)&&!Object.values(S.ular).includes(n)&&!Object.values(S.tangga).includes(n)}
  function kotakBaru(S,R){
    for(let i=0;i<300;i++){const n=3+(R()*95|0);if(!bebas(S,n))continue;const p=[[kolom(n),baris(n)]];
      if(i<200&&(S.garis.some(g=>dekat(g,p)<.42)||S.kotak.some(k=>dekat([[kolom(k),baris(k)]],p)<2.5)))continue;S.kotak.push(n);return n}
    return 0}
  // satu aksi pemain p dengan angka acak r. Hasil: daftar kejadian untuk ditampilkan
  function aksi(S,p,r){
    if(S.menang>=0||S.keluar[p]||!(p in S.pos))return [];
    if(r===-1){ // keluar dari permainan; kalau tinggal satu orang, dia menang
      S.keluar[p]=1;const L=[{k:'keluar',p}];if(!usai(S,L)&&S.giliran===p){S.tunggu=null;S.enam=false;gilir(S,p,L)}return L}
    if(p!==S.giliran)return [];
    const R=rng(r),E=[],add=(k,o)=>E.push({k,p,...o});
    const jalan=(n,k)=>{const jejak=[];let c=S.pos[p],d=n<0?-1:1;for(let i=0;i<Math.abs(n);i++){if(c===100)d=-1;if(c===1&&d<0)break;c+=d;jejak.push(c)}if(jejak.length)add(k,{dari:S.pos[p],jejak});S.pos[p]=c};
    const pindah=(k,b,o)=>{add(k,{dari:S.pos[p],ke:b,...o});S.pos[p]=b};
    let berhenti=false;
    if(S.tunggu==='per'){S.tunggu=null;const c=kolom(S.pos[p]),b=baris(S.pos[p]),ada=[];
      for(const [arah,x,y] of [['atas',0,1],['kanan',1,0],['bawah',0,-1],['kiri',-1,0]])for(let j=1;j<4;j++){const X=c+x*j,Y=b+y*j;if(X>=0&&X<10&&Y>=0&&Y<10&&petak(X,Y)<100)(ada[arah]=ada[arah]||[]).push(petak(X,Y))}
      const A=Object.keys(ada),arah=A[R()*A.length|0];pindah('lompat',ada[arah][R()*ada[arah].length|0],{arah})}
    else{const n=1+(R()*6|0);S.enam=n===6;S.buka=0;add('dadu',{n});jalan(n,'jalan')}
    for(let i=0;i<20;i++){const c=S.pos[p];
      if(c===100){S.juara.push(p);S.enam=false;add('juara',{r:S.juara.length});if(!usai(S,E))gilir(S,p,E);return E} // yang lain lanjut sampai tinggal satu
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
    gilir(S,p,E);return E}
  // selesai kalau yang masih main tinggal satu; menang = juara 1
  function usai(S,E){const a=S.pos.map((_,i)=>i).filter(i=>!S.keluar[i]&&!S.juara.includes(i));if(a.length>1)return false;if(!S.juara.length&&a.length){S.juara.push(a[0]);E.push({k:'juara',p:a[0],r:1})}S.tunggu=null;S.menang=S.juara[0];E.push({k:'selesai',p:S.menang});return true}
  function gilir(S,p,E){ // cari pemain berikutnya; yang tidur dilewati sekali
    const n=S.pos.length;for(let q=(p+1)%n,i=0;i<n*3;i++,q=(q+1)%n){if(S.keluar[q]||S.juara.includes(q))continue;if(S.lewat[q]){S.lewat[q]=0;E.push({k:'lewat',p:q});continue}S.giliran=q;return}}
  const salin=S=>JSON.parse(JSON.stringify(S));
  return {buat,aksi,salin,kolom,baris,petak,ISI}})();
if(typeof module!=='undefined')module.exports=UlarMesin;
