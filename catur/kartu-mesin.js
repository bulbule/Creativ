// ===== Mesin Kartu Ronda untuk main lawan komputer. Aturan yang sama dijaga server (fungsi kartu_*) saat online.
// Kode kartu: warna*13+nilai (warna 0 merah 1 kuning 2 hijau 3 biru; nilai 0-9, 10 lewat, 11 balik, 12 ambil 2), 52 pilih warna, 53 ambil 4. =====
const KartuMesin=(()=>{
  const nilai=c=>c>=52?c:c%13,warna=c=>c>=52?-1:c/13|0;
  const cocok=(c,atas,w,h)=>h>0?c===53||(c<52&&c%13===12&&atas<52):c>=52||warna(c)===w||(atas<52&&c%13===atas%13);
  const kocok=(a,R)=>{for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
  function buat(n,R=Math.random){
    const d=[];for(let w=0;w<4;w++)for(let v=0;v<13;v++){d.push(w*13+v);if(v)d.push(w*13+v)}for(let i=0;i<4;i++)d.push(52,53);kocok(d,R);
    const S={dek:d,tangan:[],buang:[],giliran:R()*n|0,arah:1,warna:0,hukuman:0,ambil:null,rawan:null,ronda:Array(n).fill(false),pergi:Array(n).fill(false),juara:[],menang:null,n:0,ev:[]};
    for(let p=0;p<n;p++)S.tangan.push(d.splice(0,7));const i=d.findIndex(c=>c<52&&c%13<10);S.buang.push(d.splice(i,1)[0]);S.warna=warna(S.buang[0]);return S}
  const catat=(S,e)=>{S.n++;S.ev.push({...e,n:S.n});if(S.ev.length>22)S.ev.shift()},atas=S=>S.buang[S.buang.length-1];
  const lanjut=(S,p,k)=>{const n=S.tangan.length;for(let i=0;i<k;){p=(p+S.arah+n)%n;if(!S.pergi[p]&&!S.juara.includes(p))i++}return p},aktif=S=>S.tangan.map((_,i)=>i).filter(i=>!S.pergi[i]&&!S.juara.includes(i));
  // selesai kalau yang masih main tinggal satu; menang = juara 1
  function usai(S){const a=aktif(S);if(a.length>1)return false;if(!S.juara.length&&a.length){S.juara.push(a[0]);catat(S,{k:'juara',p:a[0],r:1})}S.menang=S.juara[0];S.ambil=S.rawan=null;S.hukuman=0;catat(S,{k:'selesai',p:S.menang});return true}
  function tarik(S,p,j,R){const o=[];while(j-->0){if(!S.dek.length){if(S.buang.length<2)break;S.dek=kocok(S.buang.splice(0,S.buang.length-1),R);catat(S,{k:'kocok'})}o.push(S.dek.shift())}S.tangan[p].push(...o);S.ronda[p]=false;return o}
  // aksi: {a:'main',c,w} | {a:'ambil'} | {a:'lewati'} | {a:'ronda'} | {a:'tangkap'}. Hasil: true kalau sah
  function aksi(S,p,x,R=Math.random){
    if(S.menang!=null||S.pergi[p]||S.juara.includes(p))return false;const T=S.tangan[p];
    if(x.a==='ronda'){if(S.ronda[p]||T.length>2||(S.giliran!==p&&S.rawan!==p))return false;S.ronda[p]=true;if(S.rawan===p)S.rawan=null;catat(S,{k:'ronda',p});return true}
    if(x.a==='tangkap'){const q=S.rawan;if(q==null||q===p)return false;catat(S,{k:'tangkap',p:q,q:p});const o=tarik(S,q,2,R);catat(S,{k:'ambil',p:q,j:o.length});S.rawan=null;return true}
    if(S.giliran!==p)return false;
    if(x.a==='main'){const i=T.indexOf(x.c);if(i<0||S.ambil!=null&&S.ambil!==x.c||!cocok(x.c,atas(S),S.warna,S.hukuman)||x.c>=52&&!(x.w>=0&&x.w<4))return false;
      T.splice(i,1);const v=nilai(x.c),orang=aktif(S).length;S.buang.push(x.c);S.warna=x.c>=52?x.w:warna(x.c);S.ambil=null;S.rawan=T.length===1&&!S.ronda[p]?p:null;S.hukuman+=v===12?2:v===53?4:0;if(v===11)S.arah=-S.arah;
      catat(S,{k:'main',p,c:x.c,w:S.warna});if(!T.length){S.juara.push(p);catat(S,{k:'juara',p,r:S.juara.length});if(usai(S))return true}
      let q=lanjut(S,p,1);if(v===10||v===11&&orang===2){catat(S,{k:'lewat',p:q});q=lanjut(S,q,1)}S.giliran=q;return true}
    if(x.a==='ambil'&&S.ambil==null){const h=S.hukuman,o=tarik(S,p,Math.max(1,h),R);catat(S,{k:'ambil',p,j:o.length,hukum:h>0});const boleh=!h&&o.length===1&&cocok(o[0],atas(S),S.warna,0);S.hukuman=0;S.rawan=null;S.ambil=boleh?o[0]:null;if(!boleh)S.giliran=lanjut(S,p,1);return true}
    if(x.a==='lewati'&&S.ambil!=null){S.ambil=null;S.giliran=lanjut(S,p,1);catat(S,{k:'lewati',p});return true}
    return false}
  // komputer: simpan kartu hitam, serang kalau orang berikutnya hampir habis
  function pikir(S,p){const T=S.tangan[p],b=(S.ambil!=null?[S.ambil]:T).filter(c=>cocok(c,atas(S),S.warna,S.hukuman));if(!b.length)return {a:S.ambil!=null?'lewati':'ambil'};
    const q=T.length&&S.tangan[lanjut(S,p,1)].length,isi=w=>T.filter(c=>warna(c)===w).length,skor=c=>{const v=nilai(c);return (c>=52?-6:isi(warna(c)))+(v===53?(q<=2?14:-3):v===52?0:v>=10?(q<=3?7:1.5):v*.1)+Math.random()*1.5};
    const c=b.reduce((a,x)=>skor(x)>skor(a)?x:a),w=[0,1,2,3].reduce((a,x)=>isi(x)>isi(a)?x:a,Math.random()*4|0);return {a:'main',c,w}}
  // yang boleh dilihat pemain s (bentuknya sama dengan kiriman server)
  const lihat=(S,s)=>({side:s,n:S.n,ev:S.ev,sisa:S.dek.length,buang:S.buang.slice(-5),giliran:S.giliran,arah:S.arah,warna:S.warna,hukuman:S.hukuman,ambil:S.giliran===s?S.ambil:null,rawan:S.rawan,menang:S.menang,juara:[...S.juara],tangan:[...S.tangan[s]],jml:S.tangan.map(t=>t.length),ronda:[...S.ronda],pergi:[...S.pergi]});
  return {buat,aksi,pikir,lihat,cocok,nilai,warna}})();
if(typeof module!=='undefined')module.exports=KartuMesin;
