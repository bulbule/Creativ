// ===== Ular Tangga. Memakai bersama dari index.html: $, cfg, t, ORANG, KUNCI, pic, people, sfx, say, hush, rpc, music, tv, celebrate, emote. =====
const Ular=(()=>{
const M=UlarMesin,PION=['bunga','labu','brokoli','paus','hantu'],gbr=n=>'gambar/ular/'+n+'.webp',ARAH={atas:[50,27],kanan:[79,52],bawah:[50,80],kiri:[21,52]};
const T={id:{judul:'Ular Tangga',load:'Menyiapkan papan 3D…',no3:'HP ini tidak bisa menampilkan papan 3D, jadi ular tangga belum bisa dimainkan di sini.',lempar:'Lempar Dadu',tekan:'Tekan per!',tunggu:'Tunggu…',pionmu:'Pionmu',pionfoe:'Pion lawan',dipakai:'Dipakai',aipion:'Komputer otomatis memakai pion yang lain.',
  start:'Mulai',next:'Lanjut',back:'Kembali',pick:'Pilih karaktermu',who:'Lawan & pion',siap:'Siap!',batalsiap:'Batal siap',belum:'Lagi milih pion',sudah:'Sudah siap',kosong:'Kursi kosong',tuan:'Tuan rumah',kamu:'kamu',mulaiN:n=>'Mulai ('+n+' orang)',tungguMasuk:'Tunggu teman masuk',tungguSiap:'Tunggu semua siap',tungguTuan:'Menunggu tuan rumah mulai…',netinfo:'Main dari HP masing-masing, bisa 2 sampai 4 orang. Tinggal kirim ID ke temanmu.',keluarN:n=>n+' keluar dari permainan',sudahKeluar:'Keluar',E:{ROOM_FULL:'Mejanya sudah penuh, 4 orang.',ROOM_JALAN:'Permainan dengan ID itu sudah mulai.'},lobi:'Ruang tunggu',kirim:'Kirim ID ini ke teman-temanmu:',rebut:'Pion itu baru saja diambil lawan. Pilih yang lain.',pergi:'Lawan keluar dari ruang tunggu.',
  petak:n=>'Petak '+n,go1:'Giliranmu',go2:'Giliran jalan',mikir:'Lagi ngocok dadu…',putus:'Sambungan putus, dicoba lagi…',hilang:'tidak tersambung',tidur:'Tidur 1 giliran',menang:'Menang!',juara:(n,r)=>n+' juara '+r+'!',juaraKe:r=>'Juara '+r,buncit:'Buncit',hasil:'Hasil akhir',
  dadu:n=>'Dapat '+n+'!',lagi:'Dapat 6, lempar lagi!',naik:n=>'Naik tangga ke '+n+'!',turun:n=>'Digigit ular, turun ke '+n+'!',lewat:n=>n+' masih tidur, giliran dilewati',tigaenam:'',
  ISI:{portal:['Portal!','Pindah ke petak acak'],per:['Per mental!','Siap-siap mental'],kucing:['Kucing tidur','Lewat 1 giliran'],pisang:['Kepeleset!','Mundur 3 kotak'],roket:['Roket!','Maju 5 langkah']},
  tekanper:'Ketuk untuk mental!',tungguper:n=>n+' mau mental…',MENTAL:{atas:'Mental ke depan!',bawah:'Mental ke belakang!',kiri:'Mental ke samping!',kanan:'Mental ke samping!'},
  wins:n=>n+' menang!',gave:(a,b)=>a+' menyerah. '+b+' menang.',again:'Main lagi',ganti:'Ganti lawan',leave:'Keluar dari permainan',sureleave:'Permainan belum selesai. Kalau keluar, kamu tidak bisa masuk lagi ke permainan ini. Keluar?',
  baru:'Permainan baru',home:'Layar awal',aturan:'Aturan main',share:'Ayo main ular tangga lawan aku! ID: ',voice:'Sebut hasil dadu',
  ATUR:['Siapa duluan sampai petak 100, juara 1. Yang lain lanjut sampai tinggal satu orang. Harus pas, kalau kelebihan mundur lagi.','Dapat 6 boleh lempar lagi.','Letak ular, tangga, dan kotak misteri selalu beda tiap main.','Kotak misteri: portal (petak acak), per mental (arah acak), kucing tidur (lewat 1 giliran), pisang (mundur 3), roket (maju 5).','Online bisa 2 sampai 4 orang. Kalau diam 40 detik, dadunya dilempar otomatis.']},
 en:{judul:'Snakes & Ladders',load:'Setting up the 3D board…',no3:'This phone cannot show the 3D board, so this game cannot be played here.',lempar:'Roll the dice',tekan:'Hit the spring!',tunggu:'Wait…',pionmu:'Your pawn',pionfoe:"Opponent's pawn",dipakai:'Taken',aipion:'The computer picks a different pawn.',
  start:'Start',next:'Next',back:'Back',pick:'Pick your character',who:'Opponent & pawn',siap:'Ready!',batalsiap:'Not ready',belum:'Picking a pawn',sudah:'Ready',kosong:'Empty seat',tuan:'Host',kamu:'you',mulaiN:n=>'Start ('+n+' players)',tungguMasuk:'Waiting for friends',tungguSiap:'Waiting for everyone',tungguTuan:'Waiting for the host to start…',netinfo:'Each on your own phone, 2 to 4 players. Just send your friends the ID.',keluarN:n=>n+' left the game',sudahKeluar:'Left',E:{ROOM_FULL:'That table is full, 4 players.',ROOM_JALAN:'That game has already started.'},lobi:'Waiting room',kirim:'Send this ID to your friends:',rebut:'Your opponent just took that pawn. Pick another.',pergi:'Your opponent left the room.',
  petak:n=>'Square '+n,go1:'Your turn',go2:'To roll',mikir:'Shaking the dice…',putus:'Connection lost, trying again…',hilang:'not connected',tidur:'Asleep 1 turn',menang:'Winner!',juara:(n,r)=>n+' is number '+r+'!',juaraKe:r=>'Number '+r,buncit:'Last',hasil:'Final result',
  dadu:n=>'Rolled '+n+'!',lagi:'A 6! Roll again!',naik:n=>'Up the ladder to '+n+'!',turun:n=>'Down the snake to '+n+'!',lewat:n=>n+' is asleep, turn skipped',
  ISI:{portal:['Portal!','To a random square'],per:['Spring!','Get ready to fly'],kucing:['Sleepy cat','Skip 1 turn'],pisang:['Slipped!','Back 3 squares'],roket:['Rocket!','Forward 5 squares']},
  tekanper:'Tap to launch!',tungguper:n=>n+' is about to launch…',MENTAL:{atas:'Launched forward!',bawah:'Launched backward!',kiri:'Launched sideways!',kanan:'Launched sideways!'},
  wins:n=>n+' wins!',gave:(a,b)=>a+' resigned. '+b+' wins.',again:'Play again',ganti:'Change opponent',leave:'Leave',sureleave:'This game is not over. If you leave you cannot rejoin it. Leave?',
  baru:'New game',home:'Title screen',aturan:'Rules',share:'Play snakes and ladders with me! ID: ',voice:'Say the rolls',
  ATUR:['First to land exactly on 100 is number 1. The rest play on until one is left. Overshoot and you bounce back.','Roll a 6 to roll again.','Snakes, ladders and mystery boxes move every game.','Mystery box: portal (random square), spring (random direction), cat (skip a turn), banana (back 3), rocket (forward 5).','Online is for 2 to 4 players. After 40 idle seconds the dice roll by themselves.']}};
const w=()=>T[cfg.lang],tidurDulu=s=>new Promise(r=>setTimeout(r,s*1000)),acak=()=>crypto.getRandomValues(new Uint32Array(1))[0]&2147483647;
const DADU='<svg viewBox="0 0 40 40" aria-hidden="true"><rect x="4" y="4" width="32" height="32" rx="8" fill="#fff" stroke="#0d1233" stroke-width="3"/><g fill="#0d1233"><circle cx="13" cy="13" r="3.200"/><circle cx="27" cy="13" r="3.200"/><circle cx="20" cy="20" r="3.200"/><circle cx="13" cy="27" r="3.200"/><circle cx="27" cy="27" r="3.200"/></g></svg>';
cfg.pion=PION.includes(cfg.pion)?cfg.pion:'bunga';cfg.pionfoe=PION.includes(cfg.pionfoe)&&cfg.pionfoe!==cfg.pion?cfg.pionfoe:PION.find(p=>p!==cfg.pion);cfg.umode=cfg.umode===0?0:1;

// ---------- kerangka halaman ----------
$('ular').innerHTML=`<div id="ustage"><p></p></div>
<button id="umenub" class="ic tl"><svg viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16"/></svg></button>
<div id="ulawan"></div>
<div id="upn" class="plate pn"><i class="face"></i><span><b></b><small></small></span><em hidden></em></div>
<div id="ucall" class="n pergi" role="status"></div>
<button id="lempar">${DADU}<span></span></button>
<div id="ukartu" hidden><img alt=""><b></b><span></span></div>
<button id="uper" hidden><b></b><i></i><span></span></button>
<div id="uend" hidden><div class="isihasil"></div><button id="uagain" class="tbl"></button><button id="uganti" class="plain full"></button></div>`;
const kotak=document.createElement('div');kotak.innerHTML=`<dialog id="usetup"><h2></h2><button class="x" type="button" data-u>×</button>
<div class="isi" id="us1"><div class="orang" id="uorang"></div><button class="tbl full" id="ulanjut" style="margin-top:14px"></button></div>
<form class="isi" id="us2" hidden><img class="ulogo" src="${gbr('logo')}" alt="">
<fieldset class="pilih"><label><input type="radio" name="lawan" value="ai"><span data-c="vsai"></span></label><label><input type="radio" name="lawan" value="dua"><span data-c="vstwo"></span></label><label><input type="radio" name="lawan" value="net"><span data-c="vsnet"></span></label></fieldset>
<span class="lab" data-w="pionmu"></span><div class="pions" id="upion"></div>
<div id="udua"><span class="lab" data-c="foe"></span><div class="baris" id="ufoes"></div><span class="lab" data-w="pionfoe" style="margin-top:8px"></span><div class="pions" id="upionfoe"></div></div>
<p id="uinfo" style="margin:0"></p>
<div class="aksi"><button type="button" class="plain" id="ubalik" data-w="back"></button><button class="tbl" data-w="start"></button></div></form></dialog>
<dialog id="unet"><h2></h2><button class="x" type="button" data-u>×</button><div class="isi">
<div id="unmasuk"><label class="lab" for="uname" data-c="myname"></label><input id="uname" class="txt" maxlength="20" autocomplete="nickname"><hr class="garis">
<label class="lab" for="uid" data-c="have"></label><form id="ujoin" class="gabung"><input id="uid" class="txt big" maxlength="12" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC234"><button class="tbl" data-c="join"></button></form><hr class="garis">
<button id="ubuat" class="tbl full" data-c="make"></button></div>
<div id="unlobi" hidden><div class="duel">${[0,1,2,3].map(i=>`<div id="uduel${i}"><i class="muka"></i><img alt=""><b></b><small></small></div>`).join('')}</div>
<div id="ushare"><p style="margin:0" data-w="kirim"></p><output id="ucode"></output><div class="aksi" style="grid-template-columns:1fr 1fr;margin:0 0 14px"><button id="ucopy" class="tbl" data-c="copy"></button><button id="usend" class="tbl" data-c="send"></button></div></div>
<span class="lab" data-w="pionmu"></span><div class="pions" id="upionnet"></div><button id="usiap" class="tbl full"></button></div>
<p class="err" id="uerr" role="alert" hidden></p></div></dialog>
<dialog id="umenu"><h2 data-c="menu"></h2><button class="x" type="button" data-u>×</button><div class="isi" style="padding-top:4px">
<button id="ubaru" data-w="baru"></button><button id="uhome" data-w="home"></button><button id="uleave" data-w="leave"></button>
<details><summary data-w="aturan"></summary><ul id="uatur"></ul></details>
<label class="cek"><span data-w="voice"></span><input type="checkbox" id="uvoice"></label><label class="cek"><span data-c="fx"></span><input type="checkbox" id="ufx"></label><label class="cek"><span data-c="music"></span><input type="checkbox" id="umusic"></label></div></dialog>`;
while(kotak.firstChild)document.body.append(kotak.firstChild);
const DLG=['usetup','unet','umenu'].map($),hp=matchMedia('(hover:none)').matches;
DLG.forEach(d=>{const buka=d.showModal;d.showModal=()=>{if(!d.open)buka.call(d);if(hp&&d.contains(document.activeElement))document.activeElement.blur()};
  const tutup=()=>d.id==='unet'&&N&&!N.st.mulai?keluarLobi():d.close();d.querySelector('[data-u]').onclick=tutup;d.addEventListener('cancel',e=>{if(d.id==='unet'&&N&&!N.st.mulai){e.preventDefault();keluarLobi()}});
  d.addEventListener('click',e=>{if(e.target!==d||d.id==='unet')return;const r=d.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)tutup()})});

// ---------- keadaan ----------
let G=null,N=null,V3=null,muat=null,gagal=0; // G = permainan, N = online, V3 = papan 3D
const main=()=>!$('ular').hidden,selesai=()=>!!G&&G.S.menang>=0,ramai=()=>G.siapa.length>2;
const nama=p=>G.siapa[p].nama||ORANG[G.siapa[p].char]||'?',milikku=p=>G.mode==='dua'||p===G.near;
const bisa=()=>!!G&&!!V3&&main()&&!G.sibuk&&!selesai()&&milikku(G.S.giliran)&&!(N&&N.kirim);
function simpan(){if(!G||N)return;try{localStorage.setItem('ular',JSON.stringify({seed:G.seed,log:G.log,mode:G.mode,siapa:G.siapa}))}catch(e){}}
const simpanan=()=>{try{const o=JSON.parse(localStorage.getItem('ular'));return o&&o.siapa&&o.siapa.length===2&&Array.isArray(o.log)?o:null}catch(e){return null}};
function putarUlang(seed,log,n){const S=M.buat(seed,n);S.seedWarna=seed%6;for(const [p,r] of log)M.aksi(S,p,r);return S}

function siapkan3(){if(muat)return muat;$('ustage').firstElementChild.hidden=false;$('ustage').firstElementChild.textContent=w().load;
  muat=lib3().then(()=>{const v=Papan3D.createUlar($('ustage'),{pic,gambar:'gambar/ular/',font:'Lilita',onFail:()=>{v.buang();V3=null;muat=null;if(++gagal<4&&main())buka(G)}});return v.go.then(()=>{V3=v;$('ustage').firstElementChild.hidden=true})})
   .catch(()=>{muat=null;$('ustage').firstElementChild.textContent=w().no3;throw 0});return muat}
function pasang(){const o=G.S;V3.pasang(o,{pions:G.siapa.map(s=>s.pion),chars:G.siapa.map((s,p)=>o.keluar[p]?null:s.char),near:G.near});V3.hidup(true);V3.giliran(selesai()?-1:o.giliran);if(o.tunggu==='per'){V3.per(o.giliran);bukaPer(o.giliran)}}
function buka(g){ // tampilkan meja dan mulai / lanjutkan permainan g
  tutupOpening();G=g;g.q=[];g.sibuk=true;g.lihat=[...g.S.pos];g.medali=g.siapa.map((_,p)=>lambang(g.S.juara,p,g.S.menang>=0,g.S.keluar[p]));cfg.last='ular';store();simpan();clearEmot();endParty();diamMenang();hush();ticking(0);DLG.forEach(d=>d.open&&d.close());if($('setup').open)$('setup').close();
  $('home').classList.add('turun');$('home').hidden=true;$('game').hidden=true;$('ular').hidden=false;$('ular').append($('emot'));$('emot').hidden=false;document.documentElement.dataset.layar='ular';
  papanNama();$('uend').hidden=true;$('ukartu').hidden=true;tutupPer();$('ucall').classList.add('pergi');tv();if(lagu)music();for(const n of ['dadu','dadu2','tangga','ular','kotak','portal','per','roket','pisang','langkah','kucing','ngorok','ngorok2','menang-ular'])if(ac)load(n);
  hud();siapkan3().then(()=>{if(G!==g||!main())return;pasang();g.sibuk=false;hud();if(selesai())akhir(true);else lanjut()}).catch(()=>{})}
const orang=(char,pion,nm)=>({char,pion,nama:nm||''});
function mulai(o){buka({mode:o.mode,seed:o.seed,log:o.log||[],S:putarUlang(o.seed,o.log||[],o.siapa.length),siapa:o.siapa,near:o.near||0})}
function papanNama(){ // satu papan nama per lawan, urut giliran
  const g=G,n=g.siapa.length,b=$('ulawan');b.className=n>2?'ramai':'';b.style.setProperty('--n',n-1);b.replaceChildren();g.papan=[[$('upn'),g.near]];
  for(let i=1;i<n;i++){const e=document.createElement('div');e.className=n>2?'plate mini':'plate pf';e.innerHTML='<i class="face"></i><span><b></b><small></small></span><em hidden></em>';b.append(e);g.papan.push([e,(g.near+i)%n])}}
function baru(){const ai=cfg.umode>0,sisa=PION.filter(p=>p!==cfg.pion);let foe=cfg.foe===cfg.me?randomFoe():cfg.foe;if(ai)foe=randomFoe();
  mulai({mode:ai?'ai':'dua',seed:acak(),siapa:[orang(cfg.me,cfg.pion),orang(foe,ai?sisa[Math.random()*sisa.length|0]:cfg.pionfoe)]})}
function pulang(){ // ke layar awal
  if(V3)V3.hidup(false);G=null;clearEmot();hush();endParty();diamMenang();$('ular').hidden=true;$('game').append($('emot'));showHome()}

// ---------- giliran ----------
function aksi(p,r){const g=G;g.log.push([p,r]);const ev=M.aksi(g.S,p,r);simpan();g.q.push(...ev);putar()}
async function putar(){const g=G;if(g.sibuk||!V3)return;g.sibuk=true;hud();
  while(g.q.length&&G===g){try{await tampil(g.q.shift())}catch(e){console.error(e);g.q=[];if(G===g&&V3)pasang()}}
  if(G!==g)return;g.sibuk=false;g.gerak=null;g.lihat=[...g.S.pos];if(N)N.sejak=Date.now();if(V3)V3.giliran(selesai()?-1:g.S.giliran);hud();lanjut()}
function lanjut(){const g=G;if(!g||g.sibuk||selesai()||g.mode!=='ai'||g.S.giliran===g.near)return;
  setTimeout(()=>{if(G===g&&main()&&!g.sibuk&&!selesai()&&g.S.giliran!==g.near)aksi(1,acak())},g.S.tunggu?1300:850)}
function lempar(){if(!bisa())return;const p=G.S.giliran;if(!N){aksi(p,acak());return}
  const n=N,a={p_round:n.st.round,p_ply:n.st.log.length,p_untuk:null};n.kirim=true;hud();kirimAksi(n,a)}
function kirimAksi(n,a){panggil('ular4_aksi',a).then(st=>{n.kirim=false;terima(st);hud()}).catch(()=>{if(N!==n)return;n.putus=true;hud();setTimeout(()=>{if(N===n)kirimAksi(n,a)},1800)})} // p_ply sama, jadi kirim ulang tidak mungkin dobel
$('lempar').onclick=lempar;$('uper').onclick=lempar;
addEventListener('keydown',e=>{if(e.key===' '&&main()&&!document.querySelector('dialog[open]')&&!e.target.closest('button')){e.preventDefault();lempar()}});

// ---------- mahkota & medali (dipakai juga oleh Kartu Ronda) ----------
const MEDALI=['👑','🥈','🥉'],lambang=(juara,p,usai,pergi)=>{const i=juara.indexOf(p);return i>=0?MEDALI[i]||'':usai&&!pergi?'💩':''};
// HP miring: ikon di tengah digeser supaya tidak menutupi meja
function pasangMedali(host,L){let b=host.querySelector('.medali');if(!b){b=document.createElement('div');b.className='medali';host.append(b)}const ada=new Set;for(const {p,e,x,y,kecil} of L){if(!e||x==null)continue;ada.add(p+e);let s=[...b.children].find(q=>q.dataset.k===p+e);if(!s){s=document.createElement('span');s.dataset.k=p+e;s.textContent=e;b.append(s)}const H=innerHeight,sempit=H<500&&Math.abs(x-innerWidth/2)<innerWidth*.15;s.classList.toggle('kecil',!!kecil);s.style.left=x+'px';s.style.top=(sempit?y<H/2?96:Math.min(H-6,y+46):y)+'px'}for(const s of [...b.children])if(!ada.has(s.dataset.k))s.remove()}
// papan hasil: urutan juara, lalu yang paling buncit
function isiHasil(e,judul,juara,n,pergi,nm){const sisa=[...Array(n).keys()].filter(p=>!juara.includes(p)),L=[...juara,...sisa.filter(p=>!pergi[p]),...sisa.filter(p=>pergi[p])],h=document.createElement('p');h.textContent=judul;const o=document.createElement('ol');o.className='hasil';for(const p of L){const l=document.createElement('li'),a=document.createElement('span'),b=document.createElement('b');a.textContent=lambang(juara,p,true,pergi[p]&&!juara.includes(p))||'🚪';b.textContent=nm(p);l.append(a,b);o.append(l)}e.replaceChildren(h,o)}
function medaliU(){const g=G;pasangMedali($('ular'),g&&V3&&main()?g.siapa.map((_,p)=>({p,...(V3.titik(p)||{})})).map(o=>({...o,e:innerHeight<500&&o.sisi===0?'':g.medali[o.p]||''})):[])}
setInterval(()=>{if(main()&&G&&G.medali.some(Boolean))medaliU()},300);
let balonU=0;
function kata(s,p,suara=s,polos=false){if(!G)return;if(!polos&&ramai()&&p!==G.near){s=nama(p)+': '+s;if(suara)suara=nama(p)+', '+suara}const e=$('ucall');e.textContent=s;e.className=p===G.near?'n':'f';void e.offsetWidth;e.classList.add('pop');clearTimeout(balonU);balonU=setTimeout(()=>e.classList.add('pergi'),2400);if(suara){if('speechSynthesis' in window)speechSynthesis.cancel();say(suara)}}
const kataPolos=(s,p,suara=s)=>kata(s,p,suara,true); // kalimatnya sudah menyebut nama
// efek utama cuma satu dalam satu waktu; musik mengecil selama efek, dan efek sedikit lebih pelan kalau suara penyebut nyala
let efekS=null,redamT=0;
const PANJANG={tangga:.9,ular:2.9,kotak:1.1,portal:2.2,per:2.3,roket:1.3,pisang:.8,kucing:1,ngorok:1.7,ngorok2:1.9,dadu:1.5};
function efek(n,d,v){if(efekS)efekS.stop();efekS=sfx(n,d,v*(cfg.voice&&n!=='dadu'?.8:1));
  redam(PANJANG[n])}
let redamAkhir=0; // musik mengecil selama efek atau emote; yang paling lama yang menentukan
function redam(d){const kini=Date.now();redamAkhir=Math.max(redamAkhir,kini+d*1000);
  if(cfg.fx&&laguG&&!party&&kini>menangSampai){const c=ac.currentTime;laguG.gain.cancelScheduledValues(c);laguG.gain.setTargetAtTime(.045,c,.12);clearTimeout(redamT);redamT=setTimeout(()=>{redamAkhir=0;if(lagu)music()},redamAkhir-kini)}}
async function kartu(k){const [a,b]=w().ISI[k],e=$('ukartu');e.hidden=true;void e.offsetWidth;e.querySelector('img').src=gbr(k==='per'?'panah':k);e.querySelector('b').textContent=a;e.querySelector('span').textContent=b;e.hidden=false;if('speechSynthesis' in window)speechSynthesis.cancel();say(a+' '+b);await tidurDulu(k==='per'?.01:1.45);e.hidden=true}
let perT=0,perI=0;
function sorot(k){const [x,y]=ARAH[k],i=$('uper').querySelector('i');i.style.setProperty('--x',x+'%');i.style.setProperty('--y',y+'%')}
function bukaPer(p){const e=$('uper'),ku=milikku(p);e.querySelector('b').textContent=w().ISI.per[0];e.querySelector('span').textContent=ku?w().tekanper:w().tungguper(nama(p));e.disabled=!ku;e.hidden=false;clearInterval(perT);const K=Object.keys(ARAH);sorot(K[0]);perT=setInterval(()=>sorot(K[++perI%4]),130)}
function tutupPer(){clearInterval(perT);$('uper').hidden=true}
async function tampil(e){const p=e.p;if(G.gerak!==p){G.gerak=p;hud()}const v=V3,tok=()=>sfx('langkah',0,.55);
  if(e.k==='dadu'){v.giliran(p);efek('dadu',0,.95);sfx('dadu2',.62,.8);await v.lempar(e.n,p);kata(w().dadu(e.n),p,String(e.n));await tidurDulu(.25);v.simpanDadu()}
  else if(e.k==='jalan')await v.jalan(p,e.jejak,tok);
  else if(e.k==='tangga'){kata(w().naik(e.ke),p);efek('tangga',.05,.9);await v.naik(p,e.dari,e.ke)}
  else if(e.k==='ular'){kata(w().turun(e.ke),p);efek('ular',0,.8);await v.turun(p,e.dari,e.ke)}
  else if(e.k==='kotak'){efek('kotak',.3,.9);await v.bukaKotak(e.c);if(e.isi==='kucing')efek('kucing',.1,.85);await kartu(e.isi)}
  else if(e.k==='baru')v.kotakBaru(e.c);
  else if(e.k==='portal'){efek('portal',.25,.8);sfx('portal',1.2,.4);await v.portal(p,e.dari,e.ke)}
  else if(e.k==='roket'){efek('roket',.25,.9);await v.roket(p,e.jejak)}
  else if(e.k==='pisang'){efek('pisang',.3,.9);await v.pisang(p,e.jejak)}
  else if(e.k==='per'){await v.per(p);bukaPer(p)}
  else if(e.k==='lompat'){if($('uper').hidden)await v.per(p);clearInterval(perT);sorot(e.arah);sfx('kayu2',0,.6);await tidurDulu(.5);tutupPer();kata(w().MENTAL[e.arah],p);efek('per',.27,.8);await v.mental(p,e.ke,e.arah)}
  else if(e.k==='tidur'){efek('ngorok',.15,1.6);v.tidur(p,true);await tidurDulu(.7)}
  else if(e.k==='lewat'){kataPolos(w().lewat(nama(p)),p);efek('ngorok2',.1,1.5);await tidurDulu(1.5);v.tidur(p,false)}
  else if(e.k==='keluar'){kataPolos(w().keluarN(nama(p)),p);if(G.S.tunggu==null)tutupPer();v.pergi(p);await tidurDulu(1.3)}
  else if(e.k==='lagi'){kata(w().lagi,p);await tidurDulu(.6)}
  else if(e.k==='juara'){if(efekS)efekS.stop();clearTimeout(redamT);v.giliran(-1);G.medali[p]=lambang(G.S.juara,p);hud();const s=w().juara(nama(p),e.r);if(e.r===1)celebrate(s+' 👑',true);else{kataPolos(s+' '+MEDALI[e.r-1],p,s);bunyiMenang()}if(e.r===1)say(s);await v.menang(p);if(e.r===1&&!(G&&G.S.menang>=0&&!G.q.some(x=>x.k!=='selesai')))await tidurDulu(1)}
  else if(e.k==='selesai'){v.giliran(-1);akhir()}
  if(!G)return;if(e.jejak)G.lihat[p]=e.jejak[e.jejak.length-1];else if(e.ke)G.lihat[p]=e.ke;hud()}

function hud(){const g=G;if(!g)return;const o=w(),S=g.S,sls=selesai(),giliran=g.sibuk&&g.q.length?-1:S.giliran;
  for(const [e,p] of g.papan){const aku=milikku(p),on=!sls&&(g.sibuk&&g.gerak!=null?g.gerak:S.giliran)===p;let sub=o.petak(g.lihat[p]);
    const md=g.medali[p];if(S.keluar[p]&&!md)sub=o.sudahKeluar;else if(md)sub=(innerWidth<500&&p!==g.near?'':md+' ')+(md==='💩'?o.buncit:o.juaraKe(MEDALI.indexOf(md)+1));else if(N&&p===g.near&&N.putus)sub=o.putus;else if(N&&p!==g.near&&N.st.pemain[p]&&N.st.pemain[p].off>45)sub=o.hilang;else if(S.lewat[p]&&!g.sibuk)sub=o.tidur;else if(on&&!g.sibuk&&!(ramai()&&p!==g.near))sub=(aku?(g.mode==='dua'?o.go2:o.go1):N?o.go2:o.mikir)+' · '+S.pos[p];e.classList.toggle('pergi3',!!S.keluar[p]);
    e.querySelector('.face').style.backgroundImage=`url(${pic(g.siapa[p].char)})`;e.querySelector('b').textContent=nama(p);e.querySelector('small').textContent=sub;e.classList.toggle('on',on)}
  medaliU();const b=$('lempar');b.disabled=!bisa();b.lastElementChild.textContent=b.disabled?(sls?o.lempar:o.tunggu):S.tunggu?o.tekan:o.lempar;
  $('ubaru').hidden=$('uhome').hidden=!!N;$('uleave').hidden=!N}
function akhir(langsung){const g=G;if(g.sudah)return;g.sudah=true;tutupPer();g.medali=g.siapa.map((_,p)=>lambang(g.S.juara,p,true,g.S.keluar[p]));hud();if(!N)try{localStorage.removeItem('ular')}catch(e){}
  setTimeout(()=>{if(G===g){g.usai=true;papanAkhir()}},langsung?300:g.siapa.length>2?2600:4300)}
function papanAkhir(){const g=G;if(!g||!g.usai)return;const e=$('uend');isiHasil(e.querySelector('.isihasil'),w().hasil,g.S.juara,g.siapa.length,g.S.keluar,nama);$('uagain').textContent=w().again;$('uagain').disabled=false;$('uganti').textContent=N?w().leave:w().ganti;e.hidden=false}
$('uagain').onclick=()=>{if(N)panggil('ular4_lobi',{p_round:N.st.round}).then(terima).catch(()=>{if(N)N.putus=true;hud()});else if(G)mulai({mode:G.mode,seed:acak(),siapa:G.siapa})};
$('uganti').onclick=()=>N?keluar():aturUlang();

// ---------- pilih karakter, pion, lawan ----------
const F=$('us2');
function barisPion(box,get,set,terkunci){const b=$(box);if(!b.children.length)for(const k of PION){const x=document.createElement('button'),i=new Image();x.type='button';x.dataset.k=k;i.src=gbr('pion-'+k);i.alt=k;x.append(i,document.createElement('small'));b.append(x)}
  for(const x of b.children){const k=x.dataset.k,q=[].concat(terkunci());x.onclick=()=>{sfx('kayu2',0,.7);set(k)};x.setAttribute('aria-pressed',k===get());x.disabled=q.includes(k);x.lastChild.hidden=!q.includes(k);x.lastChild.textContent=w().dipakai}}
function pionku(k){cfg.pion=k;if(cfg.pionfoe===k)cfg.pionfoe=PION.find(p=>p!==k);form2()}
function form2(){const v=F.lawan.value;$('udua').hidden=v!=='dua';$('uinfo').textContent=v==='ai'?w().aipion:v==='net'?w().netinfo:'';$('uinfo').hidden=v==='dua';
  barisPion('upion',()=>cfg.pion,pionku,()=>null);barisPion('upionfoe',()=>cfg.pionfoe,k=>{cfg.pionfoe=k;form2()},()=>cfg.pion);people($('ufoes'),()=>cfg.foe,k=>cfg.foe=k)}
function langkah(n){$('us1').hidden=n!==1;$('us2').hidden=n!==2;$('usetup').querySelector('h2').textContent=n===1?w().pick:w().judul;if(n===1)people($('uorang'),()=>cfg.me,pickMe,true);else{if(cfg.foe===cfg.me)cfg.foe=randomFoe();form2()}$('usetup').scrollTop=0}
function aturUlang(){F.lawan.value=cfg.umode?'ai':'dua';if($('umenu').open)$('umenu').close();bahasa();langkah(1);$('usetup').showModal()}
F.onchange=form2;$('ulanjut').onclick=()=>langkah(2);$('ubalik').onclick=()=>langkah(1);
F.onsubmit=e=>{e.preventDefault();const v=F.lawan.value;$('usetup').close();if(v==='net'){store();bukaNet();return}cfg.umode=v==='dua'?0:1;store();baru()};
$('playular').onclick=()=>{aturUlang();siapkan3().catch(()=>{})};
$('umenub').onclick=()=>{$('uvoice').checked=cfg.voice;$('ufx').checked=cfg.fx;$('umusic').checked=cfg.music;$('umenu').showModal()};
$('ubaru').onclick=aturUlang;$('uhome').onclick=()=>{$('umenu').close();pulang()};$('uleave').onclick=()=>{$('umenu').close();keluar()};
$('uvoice').onchange=()=>{$('voice').checked=cfg.voice=$('uvoice').checked;hush();store()};$('ufx').onchange=()=>{$('fx').checked=$('ufx').checked;$('fx').onchange()};$('umusic').onchange=()=>{$('music').checked=$('umusic').checked;$('music').onchange()};

// ---------- online ----------
const panggil=(fn,a)=>{const n=N;return rpc(fn,{p_code:n.code,p_token:n.token,...a}).then(st=>{if(N!==n)throw Object.assign(new Error('old'),{code:'OLD'});n.putus=false;return st})};
const urai=x=>{const [p,r]=x.split(':');return [+p,r==='x'?-1:+r]},galat=c=>w().E[c]||t().E[c]||t().E.NET;
function bukaNet(err,code){bahasa();const l=!!N;$('unmasuk').hidden=l;$('unlobi').hidden=!l;$('unet').querySelector('h2').textContent=l?w().lobi:w().judul+' · '+t().vsnet;$('uname').value=cfg.name||'';$('uname').placeholder=ORANG[cfg.me];$('uerr').hidden=!err;$('uerr').textContent=err||'';if(code)$('uid').value=code;if(l)lobi();$('unet').showModal()}
async function masuk(btn,fn,a){btn.disabled=true;$('uerr').hidden=true;cfg.name=$('uname').value.trim();store();
  try{const st=await rpc(fn,{p_name:cfg.name||ORANG[cfg.me],p_char:cfg.me,p_pion:cfg.pion,...a});gabung(st,st.token);history.replaceState(null,'',location.pathname)}catch(e){$('uerr').textContent=galat(e.code);$('uerr').hidden=false}btn.disabled=false}
$('ubuat').onclick=e=>masuk(e.target,'ular4_create',{});
$('ujoin').onsubmit=e=>{e.preventDefault();const m=$('uid').value.toUpperCase().replace(/[^A-Z0-9]/g,'');$('uid').value=m;if(!m){$('uid').focus();return}masuk(e.target.querySelector('button'),'ular4_join',{p_code:m})};
$('ucopy').onclick=e=>copyText(N.code,e.target,t().copied);
$('usend').onclick=e=>{const x=w().share+N.code,u=location.href.split(/[?#]/)[0]+'?ular='+N.code;if(navigator.share)navigator.share({text:x,url:u}).catch(()=>{});else copyText(x+'\n'+u,e.target,t().linked)};
function gabung(st,token){tutupNet();N={code:st.code,token,st,at:Date.now(),sejak:Date.now(),kirim:false,putus:false,emot:{}};catatEmot(st);try{localStorage.setItem('ular-net',JSON.stringify({code:st.code,token}))}catch(e){}
  siapkan3().catch(()=>{});if(st.mulai)mulaiNet();else bukaNet();soket()}
function tutupNet(){if(N&&N.ws){const x=N.ws;N.ws=null;x.onclose=null;x.close()}N=null}
function bubar(){tutupNet();try{localStorage.removeItem('ular-net')}catch(e){}}
const catatEmot=st=>st.pemain.forEach(p=>N.emot[p.seat]=p.emot||'');
function keluarLobi(){panggil('ular4_keluar',{}).catch(()=>{});bubar();$('unet').close()}
function keluar(){if(N){if(!selesai()&&!confirm(w().sureleave))return;panggil('ular4_keluar',{}).catch(()=>{});bubar()}pulang()}
const HILANG=60,charOk=k=>ORANG[k]?k:'rt';
function lobi(){const st=N.st,P=st.pemain,aku=P.find(p=>p.seat===st.side),tuan=st.side===st.host,o=w();
  for(let i=0;i<4;i++){const e=$('uduel'+i),p=P[i];e.className=!p?'kosong':p.siap||p.seat===st.host?'siap':'';e.querySelector('.muka').style.backgroundImage=p?`url(${pic(charOk(p.char))})`:'none';const im=e.querySelector('img');im.hidden=!p;if(p)im.src=gbr('pion-'+p.pion);
    e.querySelector('b').textContent=p?p.name+(p===aku?' ('+o.kamu+')':''):'';e.querySelector('small').textContent=!p?o.kosong:p!==aku&&p.off>HILANG?o.hilang:p.seat===st.host?o.tuan:p.siap?o.sudah:o.belum}
  $('ushare').hidden=P.length>3;$('ucode').textContent=N.code;
  barisPion('upionnet',()=>aku.pion,k=>pilihNet(k,false),()=>P.filter(p=>p!==aku).map(p=>p.pion));
  const lain=P.filter(p=>p!==aku),siap=lain.filter(p=>p.siap),b=$('usiap');
  if(tuan){b.disabled=!siap.length||lain.some(p=>!p.siap&&p.off<=HILANG);b.textContent=!lain.length?o.tungguMasuk:b.disabled?o.tungguSiap:o.mulaiN(siap.length+1)}
  else{b.disabled=false;b.textContent=aku.siap?o.batalsiap:o.siap}}
function pilihNet(k,siap){panggil('ular4_pion',{p_pion:k,p_siap:siap}).then(st=>{$('uerr').hidden=!st.bentrok;if(st.bentrok)$('uerr').textContent=w().rebut;else cfg.pion=k;store();terima(st)}).catch(e=>{if(e.code==='OLD')return;$('uerr').textContent=galat(e.code);$('uerr').hidden=false})}
$('usiap').onclick=()=>{const st=N.st,aku=st.pemain.find(p=>p.seat===st.side);if(st.side!==st.host){pilihNet(aku.pion,!aku.siap);return}
  $('usiap').disabled=true;panggil('ular4_mulai',{}).then(terima).catch(e=>{if(e.code==='OLD')return;$('uerr').textContent=galat(e.code);$('uerr').hidden=false;lobi()})};
function mulaiNet(){const st=N.st;N.main=st.round;catatEmot(st);if($('unet').open)$('unet').close();sfx('buka');
  mulai({mode:'net',seed:st.seed,log:st.log.map(urai),near:st.side,siapa:st.pemain.map(p=>orang(charOk(p.char),p.pion,p.name))})}
function terima(st){const o=N.st;if(!st||!st.log||st.round<o.round||st.round===o.round&&(st.log.length<o.log.length||o.mulai&&!st.mulai))return; // jawaban lama
  N.at=Date.now();N.st=st;
  if(!st.mulai){catatEmot(st);if(main())pulang();if(st.pemain.length>o.pemain.length&&!o.mulai)sfx('buka');bukaNet($('uerr').hidden?'':$('uerr').textContent);return} // ruang tunggu (juga sesudah "main lagi")
  if(N.main!==st.round||!G){mulaiNet();return}
  for(const p of st.pemain){const em=p.emot||'';if(em!==N.emot[p.seat]){N.emot[p.seat]=em;if(em&&p.seat!==st.side&&main())showEmot(em.split(':')[0],tempatEmot(p.seat))}}
  const L=st.log.map(urai),kurang=L.length-G.log.length;
  if(kurang>4){const g=G;mulai({mode:'net',seed:st.seed,log:L,near:g.near,siapa:g.siapa})} // lama ditinggal: langsung ke keadaan terakhir
  else for(const [p,r] of L.slice(G.log.length))aksi(p,r);
  hud();papanAkhir()}
const tempatEmot=p=>p===G.near?true:ramai()&&V3?{dekat:false,id:'f'+p,...V3.titik(p)}:false;
function tarik(){const n=N;if(!n||n.tarik)return;n.tarik=true;n.at=Date.now();panggil('ular4_state',{}).then(st=>{n.tarik=false;terima(st);if(n.lagi){n.lagi=false;tarik()}}).catch(e=>{n.tarik=false;if(N!==n)return;if(e.code==='ROOM_GONE'){bubar();if(main())pulang();bukaNet(t().E.ROOM_GONE)}else{n.putus=true;hud()}})}
function soket(){const n=N;if(!n||n.ws)return;let ws,denyut;try{ws=new WebSocket(SB.replace('http','ws')+'/realtime/v1/websocket?apikey='+KEY+'&vsn=1.0.0')}catch(e){return}
  n.ws=ws;n.hidup=false;let ref=0;const tp='realtime:ular:'+n.code,kirim=(topic,event,payload)=>ws.readyState===1&&ws.send(JSON.stringify({topic,event,payload,ref:String(++ref),join_ref:'1'}));
  ws.onopen=()=>{kirim(tp,'phx_join',{config:{broadcast:{ack:false,self:false},presence:{key:''},postgres_changes:[],private:false}});denyut=setInterval(()=>kirim('phoenix','heartbeat',{}),25000)};
  ws.onmessage=e=>{let d;try{d=JSON.parse(e.data)}catch(_){return}if(d.topic!==tp)return;if(d.event==='phx_reply'&&d.payload.status==='ok'){n.hidup=true;tarik()}else if(d.event==='broadcast'){if(n.tarik)n.lagi=true;else tarik()}};
  ws.onclose=()=>{clearInterval(denyut);n.hidup=false;if(N===n){n.ws=null;setTimeout(()=>N===n&&soket(),4000)}}}
setInterval(()=>{const n=N;if(!n||document.hidden)return;if(!n.kirim&&Date.now()-n.at>(n.hidup?12000:n.st.mulai?2500:1800))tarik();
  // lawan / kita diam terlalu lama: hitung mundur, lalu dadunya dilempar otomatis
  const g=G,aktif=g&&n.st.mulai&&!g.sibuk&&!selesai(),lewat=(Date.now()-n.at)/1000,q=aktif&&n.st.pemain[g.S.giliran],sisa=q?(q.off+lewat>HILANG&&g.S.giliran!==g.near?7:41)-n.st.idle-lewat:99;
  if(g)for(const [x,p] of g.papan){const e=x.querySelector('em');e.hidden=!(q&&p===g.S.giliran&&sisa<=15);if(!e.hidden){e.textContent=Math.max(0,Math.ceil(sisa));e.classList.toggle('hurry',sisa<=6)}}
  if(q&&sisa<-1-.4*g.near&&g.S.giliran!==g.near&&!n.auto){n.auto=true;panggil('ular4_aksi',{p_round:n.st.round,p_ply:n.st.log.length,p_untuk:g.S.giliran}).then(terima).catch(()=>{}).finally(()=>setTimeout(()=>n.auto=false,1500))}},300);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&N)tarik()});

function bahasa(){const o=w(),c=t();for(const r of [...DLG]){r.querySelectorAll('[data-w]').forEach(e=>e.textContent=o[e.dataset.w]);r.querySelectorAll('[data-c]').forEach(e=>e.textContent=c[e.dataset.c]);r.querySelector('[data-u]').setAttribute('aria-label',cfg.lang==='id'?'Tutup':'Close')}
  $('ulanjut').textContent=o.next;$('umenub').setAttribute('aria-label',c.menu);$('uatur').replaceChildren(...o.ATUR.map(x=>{const l=document.createElement('li');l.textContent=x;return l}));hud()}
const lanjutUlar=()=>{const o=simpanan(),catur=game.length&&!over;return o&&(cfg.last==='ular'||!catur)?o:null};
bahasa();
const api={bahasa,main,redam,MEDALI,lambang,pasangMedali,isiHasil,awal(){if(simpanan())$('resume').hidden=false},
  lanjut(){const o=lanjutUlar();if(!o)return false;try{mulai({mode:o.mode,seed:o.seed,log:o.log,siapa:o.siapa})}catch(e){localStorage.removeItem('ular');return false}return true},
  emot(k){const p=G.mode==='dua'?G.S.giliran:G.near;showEmot(k,tempatEmot(p));if(N)panggil('ular4_emot',{p_emot:k}).then(terima).catch(()=>{})},
  _:()=>({G,N,V3,aksi,bisa,mulai,selesai})};
api.awal();
{let n=null;try{n=JSON.parse(localStorage.getItem('ular-net'))}catch(e){}const inv=(new URLSearchParams(location.search).get('ular')||'').toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,12),catur=(localStorage.getItem('catur-net')||/[?&]kartu=/.test(location.search))&&!inv;
  if(n&&!catur&&(!inv||inv===n.code))rpc('ular4_state',{p_code:n.code,p_token:n.token}).then(st=>{tutupOpening();gabung(st,n.token)}).catch(e=>{if(e.code==='ROOM_GONE'){try{localStorage.removeItem('ular-net')}catch(_){}if(inv){tutupOpening();bukaNet('',inv)}}});
  else if(inv){tutupOpening();bukaNet('',inv)}}
return api})();
