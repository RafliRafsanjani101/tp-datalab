// "Server mini" di dalam browser: database = localStorage, file = IndexedDB. Mengikuti endpoint versi Node.js
// sehingga tampilan (app.js, kelas.js) sama persis. CATATAN: data hanya ada di browser ini (tidak dibagikan antar perangkat).
(()=>{
const DBK='datalab.static.v1',SESK='datalab.static.sesi';let D=null;
const E=(s,m)=>Object.assign(new Error(m),{status:s});
const save=()=>localStorage.setItem(DBK,JSON.stringify(D)),nid=k=>(D.seq[k]=(D.seq[k]||0)+1);
const ts=(d=0)=>new Date(Date.now()-d*864e5).toISOString().slice(0,19).replace('T',' '),hari=()=>ts().slice(0,10);
const hex=u8=>[...u8].map(x=>x.toString(16).padStart(2,'0')).join(''),rnd=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const mkHash=async(salt,pw)=>hex(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(salt+':'+pw))));
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('datalab-files',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const fx=async(mode,fn)=>{const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('f',mode),r=fn(t.objectStore('f'));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
const fput=(id,v)=>fx('readwrite',s=>s.put(v,id)),fget=id=>fx('readonly',s=>s.get(id)),fdel=id=>fx('readwrite',s=>s.delete(id)).catch(()=>{});
const pub=u=>({id:u.id,username:u.username,nama:u.nama,kelas:u.kelas,role:u.role});
async function mkUser(username,nama,kelas,role,pw){const salt=rnd(8),u={id:nid('u'),username,nama,kelas,role,salt,hash:await mkHash(salt,pw)};D.users.push(u);return u}
async function seed(){
 D={seq:{},users:[],kelas:[],anggota:[],post:[],lampiran:[],kuis_soal:[],kuis_hasil:[],pengumpulan:[],aktivitas:[],proyek:{},info:''};
 const guru=await mkUser('guru','Guru / Admin',null,'guru','guru123'),sw=[];
 for(const [u,n] of [['siswa1','Ani Lestari'],['siswa2','Budi Santoso'],['siswa3','Citra Dewi'],['siswa4','Dimas Pratama'],['siswa5','Eka Putri']])sw.push(await mkUser(u,n,'X-1','siswa','demo1234'));
 const kid=nid('kelas');D.kelas.push({id:kid,nama:'Informatika X-1 (Demo)',kode:'DEMO01',guru_id:guru.id,terbuka:1});sw.forEach(s=>D.anggota.push({kelas_id:kid,user_id:s.id}));
 const P=(tipe,judul,isi,tenggat,tautan)=>{const id=nid('post');D.post.push({id,kelas_id:kid,tipe,judul,isi,tenggat,tautan,created_at:ts()});return id};
 const m=P('materi','Pengantar Pengolahan dan Pemrosesan Data','Pelajari tahapan: pengumpulan, pembersihan, pengolahan, dan penyajian data. Latihan visual memakai CODAP.',null,'https://codap.concord.org');
 const t=P('tugas','Tugas 1: Bersihkan dan olah data nilai','Gunakan spreadsheet: hapus data duplikat, hitung rata-rata, lalu buat grafik batang. Kumpulkan ringkasan temuanmu.',new Date(Date.now()+30*864e5).toISOString().slice(0,10),null);
 const z=P('kuis','Kuis 1: Tahapan Pengolahan Data','Pilih jawaban yang paling tepat.',null,null);
 [['Fungsi untuk menghitung rata-rata adalah…',['SUM','COUNT','AVERAGE','SORT'],2],['Menghapus baris yang sama persis termasuk tahap…',['Pengumpulan','Pembersihan','Penyajian','Distribusi'],1],['Grafik paling tepat untuk tren suhu tiap bulan adalah…',['Garis','Lingkaran','Tabel','Peta'],0]].forEach(s=>D.kuis_soal.push({id:nid('soal'),post_id:z,pertanyaan:s[0],opsi:s[1],kunci:s[2]}));
 [[100,1],[67,2],[100,1],[33,3]].forEach((h,i)=>D.kuis_hasil.push({post_id:z,user_id:sw[i].id,skor:h[0],percobaan:h[1],updated_at:ts()}));
 [[0,90],[0,80],[0,null],[1,70]].forEach((g,i)=>D.pengumpulan.push({id:nid('kumpul'),post_id:t,user_id:sw[i].id,teks:'Ringkasan temuan: data sudah dibersihkan dan rata-rata dihitung.',file_nama:null,fid:null,terlambat:g[0],nilai:g[1],umpan:g[1]>=80?'Bagus, lanjutkan!':g[1]?'Perhatikan langkah pembersihan data.':null,created_at:ts()}));
 sw.forEach((s,i)=>{for(let d=0;d<14;d++)if((d*(i+1)+i)%3!==0||(d===0&&i<3))D.aktivitas.push({user_id:s.id,tipe:d%2?'baca':'kuis',ref:d%2?m:z,created_at:ts(d)})});
 save()}
const ready=(async()=>{try{D=JSON.parse(localStorage.getItem(DBK))}catch{D=null}if(!D||!D.users)await seed()})();
const cur=()=>D.users.find(u=>u.id===+localStorage.getItem(SESK));
const R=[],on=(m,p,role,fn)=>R.push({m,role,fn,re:new RegExp('^'+p.replace(/:(\w+)/g,'(?<$1>[^/]+)')+'$')});
const memb=kid=>D.anggota.filter(a=>a.kelas_id===kid).map(a=>D.users.find(u=>u.id===a.user_id)).filter(Boolean).sort((a,b)=>a.nama.localeCompare(b.nama));
const kelasBoleh=(u,id)=>{const k=D.kelas.find(x=>x.id===+id);if(!k||(u.role==='guru'?k.guru_id!==u.id:!D.anggota.some(a=>a.kelas_id===k.id&&a.user_id===u.id)))throw E(404,'Kelas tidak ditemukan');return k};
const postBoleh=(u,id)=>{const p=D.post.find(x=>x.id===+id);if(!p)throw E(404,'Tidak ditemukan');kelasBoleh(u,p.kelas_id);return p};
const kuisPost=(u,id)=>{const p=postBoleh(u,id);if(p.tipe!=='kuis')throw E(400,'Bukan kuis');return p};
const log=(uid,tipe,ref)=>D.aktivitas.push({user_id:uid,tipe,ref,created_at:ts()});
const mean=a=>a.length?Math.round(a.reduce((s,x)=>s+x,0)/a.length):0;
const kode6=()=>{for(;;){const c=rnd(3).toUpperCase();if(!D.kelas.some(k=>k.kode===c))return c}};
const aktif=ids=>{const m={};D.aktivitas.filter(a=>ids.includes(a.user_id)).forEach(a=>{const d=a.created_at.slice(0,10);m[d]=(m[d]||0)+1});return Array.from({length:14},(_,i)=>{const d=ts(13-i).slice(0,10);return{k:d.slice(8)+'/'+d.slice(5,7),v:m[d]||0}})};
const stat=(uid,kid)=>{const ks=kid?[kid]:D.anggota.filter(a=>a.user_id===uid).map(a=>a.kelas_id),ps=D.post.filter(p=>ks.includes(p.kelas_id)),tg=ps.filter(p=>p.tipe==='tugas'),kz=ps.filter(p=>p.tipe==='kuis');
 const sub=D.pengumpulan.filter(x=>x.user_id===uid&&tg.some(p=>p.id===x.post_id)),kh=D.kuis_hasil.filter(x=>x.user_id===uid&&kz.some(p=>p.id===x.post_id));
 return{total:tg.length,selesai:sub.length,tepat:sub.filter(x=>!x.terlambat).length,rata:mean(sub.filter(x=>x.nilai!=null).map(x=>x.nilai)),kuis:kz.length,kuisSelesai:kh.length,kuisRata:mean(kh.map(x=>x.skor))}};
async function simpanF(f){if(!f)return{};if(!f.nama||!f.data)throw E(400,'File tidak valid');
 if(!/\.(pdf|docx?|pptx?|xlsx?|odt|ods|odp|rtf|csv|txt|md|png|jpe?g|gif|webp|mp3|mp4|zip)$/i.test(f.nama))throw E(400,'Tipe file tidak diizinkan (pdf, doc/docx, ppt/pptx, xls/xlsx, odt/ods/odp, rtf, csv, txt, md, gambar, mp3, mp4, zip)');
 let bin;try{bin=atob(f.data)}catch{throw E(400,'File tidak valid')}if(!bin.length||bin.length>10*1024*1024)throw E(400,'Ukuran file harus 1 byte–10 MB');
 const fid='f'+nid('file');await fput(fid,new Blob([Uint8Array.from(bin,c=>c.charCodeAt(0))]));return{nama:String(f.nama).split(/[\\/]/).pop().slice(0,100),fid}}
const hapusUser=id=>{D.pengumpulan.filter(x=>x.user_id===id&&x.fid).forEach(x=>fdel(x.fid));D.users=D.users.filter(u=>u.id!==id);['anggota','kuis_hasil','pengumpulan','aktivitas'].forEach(t=>D[t]=D[t].filter(x=>x.user_id!==id));delete D.proyek[id]};
const rekap=()=>D.users.filter(u=>u.role==='siswa').map(u=>{const h=D.kuis_hasil.filter(x=>x.user_id===u.id),p=D.proyek[u.id];return{id:u.id,username:u.username,nama:u.nama,kelas:u.kelas,selesai:h.length,rata:mean(h.map(x=>x.skor)),proyek:p&&String(p.kesimpulan||'').trim()?1:0}}).sort((a,b)=>(a.kelas||'').localeCompare(b.kelas||'')||a.nama.localeCompare(b.nama));
const totalKuis=()=>D.post.filter(p=>p.tipe==='kuis').length;
// ---- auth
on('POST','/auth/login',null,async(P,b)=>{const u=D.users.find(x=>x.username===String(b.username??'').trim().toLowerCase());if(!u||await mkHash(u.salt,String(b.password??''))!==u.hash)throw E(401,'Username atau password salah');localStorage.setItem(SESK,u.id);return pub(u)});
on('POST','/auth/register',null,async(P,b)=>{const un=String(b.username??'').trim().toLowerCase(),nama=String(b.nama??'').trim().slice(0,80),kelas=String(b.kelas??'').trim().slice(0,20),pw=String(b.password??'');
 if(!/^[a-z0-9_]{3,20}$/.test(un))throw E(400,'Username 3–20 karakter: huruf kecil, angka, garis bawah');if(!nama||!kelas)throw E(400,'Nama dan kelas wajib diisi');if(pw.length<6)throw E(400,'Password minimal 6 karakter');
 if(D.users.some(x=>x.username===un))throw E(409,'Username sudah dipakai');const u=await mkUser(un,nama,kelas,'siswa',pw);localStorage.setItem(SESK,u.id);return pub(u)});
on('POST','/auth/logout',null,()=>{localStorage.removeItem(SESK)});
on('GET','/auth/me','any',(P,b,u)=>pub(u));
on('PUT','/auth/password','any',async(P,b,u)=>{if(await mkHash(u.salt,String(b.lama??''))!==u.hash)throw E(400,'Password lama salah');if(String(b.baru??'').length<6)throw E(400,'Password baru minimal 6 karakter');u.hash=await mkHash(u.salt,String(b.baru))});
// ---- umum
on('GET','/info','any',()=>({teks:D.info||''}));
on('PUT','/guru/info','guru',(P,b)=>{D.info=String(b.teks??'').slice(0,1000)});
on('GET','/proyek','any',(P,b,u)=>D.proyek[u.id]||{});
on('PUT','/proyek','any',(P,b,u)=>{const o={updated_at:ts()};['pertanyaan','data','temuan','kesimpulan','anggota'].forEach(k=>o[k]=String(b[k]??'').slice(0,4000));D.proyek[u.id]=o});
// ---- guru: siswa
on('GET','/guru/siswa','guru',()=>({siswa:rekap(),totalKuis:totalKuis()}));
on('DELETE','/guru/siswa/:id','guru',(P)=>{const u=D.users.find(x=>x.id===+P.id&&x.role==='siswa');if(u)hapusUser(u.id)});
on('POST','/guru/siswa/:id/reset','guru',async(P,b)=>{const u=D.users.find(x=>x.id===+P.id&&x.role==='siswa'),n=String(b.password??'');if(n.length<6)throw E(400,'Password minimal 6 karakter');if(u)u.hash=await mkHash(u.salt,n)});
on('GET','/guru/siswa/:id/proyek','guru',(P)=>{const p=D.proyek[+P.id],u=D.users.find(x=>x.id===+P.id);return p&&u?{...p,nama:u.nama}:{}});
// ---- kelas
on('GET','/kelas','any',(P,b,u)=>u.role==='guru'?D.kelas.filter(k=>k.guru_id===u.id).sort((a,c)=>c.id-a.id).map(k=>({...k,siswa:D.anggota.filter(a=>a.kelas_id===k.id).length})):D.anggota.filter(a=>a.user_id===u.id).map(a=>D.kelas.find(k=>k.id===a.kelas_id)).filter(Boolean).sort((a,c)=>c.id-a.id).map(k=>{const s=stat(u.id,k.id),tot=s.total+s.kuis,sel=s.selesai+s.kuisSelesai;return{id:k.id,nama:k.nama,guru:(D.users.find(x=>x.id===k.guru_id)||{}).nama||'Guru',pct:tot?Math.round(sel/tot*100):0,sisa:tot-sel}}));
on('POST','/kelas','guru',(P,b,u)=>{const n=String(b.nama??'').trim().slice(0,80);if(!n)throw E(400,'Nama kelas wajib diisi');const k={id:nid('kelas'),nama:n,kode:kode6(),guru_id:u.id,terbuka:1};D.kelas.push(k);return{id:k.id,kode:k.kode}});
on('POST','/kelas/gabung','siswa',(P,b,u)=>{const k=D.kelas.find(x=>x.kode===String(b.kode??'').trim().toUpperCase());if(!k)throw E(404,'Kode kelas tidak ditemukan');if(k.terbuka===0)throw E(403,'Pendaftaran kelas ini sedang ditutup guru');
 if(!D.anggota.some(a=>a.kelas_id===k.id&&a.user_id===u.id))D.anggota.push({kelas_id:k.id,user_id:u.id});return{id:k.id}});
on('GET','/kelas/:id','any',(P,b,u)=>{const k=kelasBoleh(u,P.id),g=u.role==='guru';
 const posts=D.post.filter(p=>p.kelas_id===k.id).sort((a,c)=>c.id-a.id).map(p=>{const o={id:p.id,tipe:p.tipe,judul:p.judul,isi:p.isi,tenggat:p.tenggat,tautan:p.tautan,created_at:p.created_at,lampiran:D.lampiran.filter(l=>l.post_id===p.id).map(l=>({id:l.id,nama:l.nama}))};
  if(p.tipe==='kuis'){o.jumlahSoal=D.kuis_soal.filter(s=>s.post_id===p.id).length;if(!g)o.hasil=(x=>x?{skor:x.skor,percobaan:x.percobaan}:null)(D.kuis_hasil.find(h=>h.post_id===p.id&&h.user_id===u.id))}
  if(!g&&p.tipe==='materi')o.dibaca=D.aktivitas.some(a=>a.user_id===u.id&&a.tipe==='baca'&&a.ref===p.id);
  if(!g&&p.tipe==='tugas')o.kumpul=(x=>x?{id:x.id,teks:x.teks,file_nama:x.file_nama,nilai:x.nilai,umpan:x.umpan,terlambat:x.terlambat,created_at:x.created_at}:null)(D.pengumpulan.find(s=>s.post_id===p.id&&s.user_id===u.id));return o});
 return{id:k.id,nama:k.nama,guru:(D.users.find(x=>x.id===k.guru_id)||{}).nama,kode:g?k.kode:undefined,terbuka:g?k.terbuka!==0:undefined,posts}});
on('POST','/kelas/:id/kode','guru',(P,b,u)=>{const k=kelasBoleh(u,P.id);k.kode=kode6();return{kode:k.kode}});
on('PUT','/kelas/:id/terbuka','guru',(P,b,u)=>{const k=kelasBoleh(u,P.id);k.terbuka=b.terbuka?1:0;return{terbuka:!!b.terbuka}});
on('GET','/kelas/:id/anggota','guru',(P,b,u)=>memb(kelasBoleh(u,P.id).id).map(x=>({id:x.id,nama:x.nama,username:x.username,kelas:x.kelas})));
on('DELETE','/kelas/:id/anggota/:uid','guru',(P,b,u)=>{const k=kelasBoleh(u,P.id);D.anggota=D.anggota.filter(a=>!(a.kelas_id===k.id&&a.user_id===+P.uid))});
on('DELETE','/kelas/:id/keluar','siswa',(P,b,u)=>{const k=kelasBoleh(u,P.id);D.anggota=D.anggota.filter(a=>!(a.kelas_id===k.id&&a.user_id===u.id))});
// ---- materi / tugas / kuis
on('POST','/kelas/:id/post','guru',(P,b,u)=>{const k=kelasBoleh(u,P.id),judul=String(b.judul??'').trim().slice(0,150),tautan=String(b.tautan??'').trim();if(!judul)throw E(400,'Judul wajib diisi');
 if(tautan&&!/^https:\/\/[^\s]{3,480}$/.test(tautan))throw E(400,'Tautan harus diawali https://');
 const p={id:nid('post'),kelas_id:k.id,tipe:['tugas','kuis'].includes(b.tipe)?b.tipe:'materi',judul,isi:String(b.isi??'').slice(0,5000),tenggat:/^\d{4}-\d{2}-\d{2}$/.test(b.tenggat)?b.tenggat:null,tautan:tautan||null,created_at:ts()};D.post.push(p);return{id:p.id}});
on('DELETE','/post/:id','guru',(P,b,u)=>{const p=postBoleh(u,P.id);D.lampiran.filter(l=>l.post_id===p.id).forEach(l=>fdel(l.fid));D.pengumpulan.filter(x=>x.post_id===p.id&&x.fid).forEach(x=>fdel(x.fid));
 D.post=D.post.filter(x=>x.id!==p.id);['lampiran','pengumpulan','kuis_soal','kuis_hasil'].forEach(t=>D[t]=D[t].filter(x=>x.post_id!==p.id))});
on('POST','/post/:id/lampiran','guru',async(P,b,u)=>{const p=postBoleh(u,P.id);if(D.lampiran.filter(l=>l.post_id===p.id).length>=10)throw E(400,'Maksimal 10 lampiran per postingan');
 const f=await simpanF(b.file);if(!f.fid)throw E(400,'File tidak ada');const l={id:nid('lamp'),post_id:p.id,nama:f.nama,fid:f.fid};D.lampiran.push(l);return{id:l.id}});
on('DELETE','/lampiran/:id','guru',(P,b,u)=>{const l=D.lampiran.find(x=>x.id===+P.id);if(!l)throw E(404,'Tidak ditemukan');postBoleh(u,l.post_id);fdel(l.fid);D.lampiran=D.lampiran.filter(x=>x!==l)});
on('POST','/post/:id/buka','siswa',(P,b,u)=>{const p=postBoleh(u,P.id);if(!D.aktivitas.some(a=>a.user_id===u.id&&a.tipe==='baca'&&a.ref===p.id&&a.created_at.slice(0,10)===hari()))log(u.id,'baca',p.id)});
on('POST','/post/:id/kumpul','siswa',async(P,b,u)=>{const p=postBoleh(u,P.id);if(p.tipe!=='tugas')throw E(400,'Bukan tugas');
 const o=D.pengumpulan.find(x=>x.post_id===p.id&&x.user_id===u.id);if(o&&o.nilai!=null)throw E(400,'Tugas sudah dinilai, tidak bisa diubah');
 const teks=String(b.teks??'').slice(0,5000),f=await simpanF(b.file);if(!teks.trim()&&!f.fid&&!(o&&o.fid))throw E(400,'Isi jawaban atau lampirkan file');
 const late=p.tenggat&&hari()>p.tenggat?1:0;
 if(o){if(f.fid){if(o.fid)fdel(o.fid);o.fid=f.fid;o.file_nama=f.nama}o.teks=teks;o.terlambat=late;o.created_at=ts()}
 else D.pengumpulan.push({id:nid('kumpul'),post_id:p.id,user_id:u.id,teks,file_nama:f.nama||null,fid:f.fid||null,terlambat:late,nilai:null,umpan:null,created_at:ts()});
 log(u.id,'kumpul',p.id);return{ok:true,terlambat:!!late}});
on('GET','/post/:id/kumpul','guru',(P,b,u)=>{const p=postBoleh(u,P.id);return memb(p.kelas_id).map(m=>{const x=D.pengumpulan.find(s=>s.post_id===p.id&&s.user_id===m.id);return{uid:m.id,nama:m.nama,id:x?x.id:null,teks:x?x.teks:null,file_nama:x?x.file_nama:null,nilai:x?x.nilai:null,umpan:x?x.umpan:null,terlambat:x?x.terlambat:null,created_at:x?x.created_at:null}})});
on('PUT','/kumpul/:id/nilai','guru',(P,b,u)=>{const x=D.pengumpulan.find(s=>s.id===+P.id);if(!x)throw E(404,'Tidak ditemukan');postBoleh(u,x.post_id);const n=Number(b.nilai);if(b.nilai===''||b.nilai==null||!Number.isFinite(n)||n<0||n>100)throw E(400,'Nilai harus 0–100');x.nilai=Math.round(n);x.umpan=String(b.umpan??'').slice(0,1000)});
// kuis
on('GET','/post/:id/soal','guru',(P,b,u)=>D.kuis_soal.filter(s=>s.post_id===kuisPost(u,P.id).id));
on('POST','/post/:id/soal','guru',(P,b,u)=>{const p=kuisPost(u,P.id),raw=(Array.isArray(b.opsi)?b.opsi:[]).map(x=>String(x??'').trim()),k=Number(b.kunci),t=String(b.pertanyaan??'').trim();
 if(!t||raw.filter(Boolean).length<2||!Number.isInteger(k)||!raw[k])throw E(400,'Isi pertanyaan, minimal 2 opsi, dan pilih kunci pada opsi yang terisi');
 D.kuis_soal.push({id:nid('soal'),post_id:p.id,pertanyaan:t.slice(0,500),opsi:raw.filter(Boolean).slice(0,6).map(x=>x.slice(0,200)),kunci:raw.slice(0,k).filter(Boolean).length})});
on('DELETE','/kuis-soal/:id','guru',(P,b,u)=>{const x=D.kuis_soal.find(s=>s.id===+P.id);if(!x)throw E(404,'Tidak ditemukan');kuisPost(u,x.post_id);D.kuis_soal=D.kuis_soal.filter(s=>s!==x)});
on('GET','/post/:id/kuis','siswa',(P,b,u)=>{const p=kuisPost(u,P.id);return{judul:p.judul,isi:p.isi,soal:D.kuis_soal.filter(s=>s.post_id===p.id).map(s=>({id:s.id,pertanyaan:s.pertanyaan,opsi:s.opsi}))}});
on('POST','/post/:id/kuis/jawab','siswa',(P,b,u)=>{const p=kuisPost(u,P.id),soal=D.kuis_soal.filter(s=>s.post_id===p.id),j=b.jawaban||{};
 if(!soal.length)throw E(400,'Kuis belum punya soal');if(soal.some(x=>!Number.isInteger(j[x.id])))throw E(400,'Jawab semua soal dulu');
 const benar=soal.map(x=>j[x.id]===x.kunci),skor=Math.round(benar.filter(Boolean).length/soal.length*100),h=D.kuis_hasil.find(x=>x.post_id===p.id&&x.user_id===u.id);
 if(h){h.skor=skor;h.percobaan++;h.updated_at=ts()}else D.kuis_hasil.push({post_id:p.id,user_id:u.id,skor,percobaan:1,updated_at:ts()});
 log(u.id,'kuis',p.id);return{skor,benar:Object.fromEntries(soal.map((x,i)=>[x.id,benar[i]])),kunci:Object.fromEntries(soal.map(x=>[x.id,x.kunci]))}});
on('GET','/post/:id/kuis/hasil','guru',(P,b,u)=>{const p=kuisPost(u,P.id);return memb(p.kelas_id).map(m=>{const h=D.kuis_hasil.find(x=>x.post_id===p.id&&x.user_id===m.id);return{nama:m.nama,skor:h?h.skor:null,percobaan:h?h.percobaan:null}})});
// ---- progres & aktivitas
on('GET','/kelas/:id/progres','guru',(P,b,u)=>{const k=kelasBoleh(u,P.id),m=memb(k.id);
 return{kelas:aktif(m.map(x=>x.id)),siswa:m.map(x=>({id:x.id,nama:x.nama,username:x.username,...stat(x.id,k.id),aktif:aktif([x.id]),terakhir:D.aktivitas.filter(a=>a.user_id===x.id).map(a=>a.created_at).sort().pop()||null}))}});
on('GET','/saya/aktivitas','siswa',(P,b,u)=>{const harian=aktif([u.id]);let i=harian[13].v?13:12,streak=0;while(i>=0&&harian[i].v>0){streak++;i--}
 const pj=id=>D.post.find(p=>p.id===id).judul,
  nilai=D.pengumpulan.filter(x=>x.user_id===u.id&&x.nilai!=null).sort((a,c)=>c.id-a.id).slice(0,10).reverse().map(x=>({judul:pj(x.post_id),nilai:x.nilai})),
  kuisNilai=D.kuis_hasil.filter(x=>x.user_id===u.id).sort((a,c)=>c.updated_at.localeCompare(a.updated_at)).slice(0,10).reverse().map(x=>({judul:pj(x.post_id),nilai:x.skor}));
 return{kuisNilai,harian,hariAktif:harian.filter(x=>x.v>0).length,streak,...stat(u.id,null),nilai}});
on('GET','/saya/nilai','siswa',(P,b,u)=>{const info=id=>{const p=D.post.find(x=>x.id===id);return{judul:p.judul,kelas:D.kelas.find(k=>k.id===p.kelas_id).nama}};
 return{tugas:D.pengumpulan.filter(x=>x.user_id===u.id).sort((a,c)=>c.id-a.id).map(x=>({...info(x.post_id),nilai:x.nilai,umpan:x.umpan})),
  kuis:D.kuis_hasil.filter(x=>x.user_id===u.id).sort((a,c)=>c.updated_at.localeCompare(a.updated_at)).map(x=>({...info(x.post_id),skor:x.skor,percobaan:x.percobaan}))}});
on('GET','/saya/mendatang','siswa',(P,b,u)=>{const ks=D.anggota.filter(a=>a.user_id===u.id).map(a=>a.kelas_id),out=[];
 D.post.filter(p=>ks.includes(p.kelas_id)).forEach(p=>{const k=D.kelas.find(x=>x.id===p.kelas_id).nama,o={id:p.id,kelas_id:p.kelas_id,tipe:p.tipe,judul:p.judul,kelas:k,tenggat:p.tenggat};
  if(p.tipe==='tugas'&&!D.pengumpulan.some(x=>x.post_id===p.id&&x.user_id===u.id))out.push(o);
  if(p.tipe==='kuis'&&!D.kuis_hasil.some(x=>x.post_id===p.id&&x.user_id===u.id))out.push(o)});
 return out.sort((a,c)=>(a.tenggat||'9999').localeCompare(c.tenggat||'9999'))});
on('GET','/guru/ringkasan','guru',(P,b,u)=>{const ks=D.kelas.filter(k=>k.guru_id===u.id).map(k=>k.id),ps=D.post.filter(p=>ks.includes(p.kelas_id));
 return{kelas:ks.length,kuis:ps.filter(p=>p.tipe==='kuis').map(p=>{const h=D.kuis_hasil.filter(x=>x.post_id===p.id);return{judul:p.judul,rata:mean(h.map(x=>x.skor)),n:h.length}}),
  tugas:ps.filter(p=>p.tipe==='tugas').map(p=>{const s=D.pengumpulan.filter(x=>x.post_id===p.id&&x.nilai!=null);return{judul:p.judul,rata:mean(s.map(x=>x.nilai)),n:s.length}})}});
window.local=async(m,url,b)=>{await ready;const p=url.split('?')[0],r=R.find(x=>x.m===m&&x.re.test(p));if(!r)throw E(404,'Endpoint tidak ada');
 let u=null;if(r.role){u=cur();if(!u)throw E(401,'Silakan login');if(r.role!=='any'&&u.role!==r.role)throw E(403,r.role==='guru'?'Khusus guru':'Khusus siswa')}
 const out=await r.fn(r.re.exec(p).groups||{},b||{},u);save();return JSON.parse(JSON.stringify(out??{ok:true}))};
// ---- unduhan file & CSV (tautan /api/... dicegat karena tidak ada server)
async function download(href){await ready;const u=cur();if(!u)throw E(401,'Silakan login');let nama,blob;
 if(href==='/api/guru/rekap.csv'){if(u.role!=='guru')throw E(403,'Khusus guru');const c=v=>{v=String(v??'');if(/^[=+\-@\t\r]/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},tm=totalKuis();
  nama='rekap-datalab.csv';blob=new Blob(['\ufeff'+['Username,Nama,Kelas,Kuis dikerjakan,Rata-rata kuis,Proyek',...rekap().map(x=>[x.username,x.nama,x.kelas,x.selesai+'/'+tm,x.rata,x.proyek?'Terkumpul':'Belum'].map(c).join(','))].join('\r\n')],{type:'text/csv;charset=utf-8'})}
 else{const m=href.match(/^\/api\/file\/(lampiran|kumpul)\/(\d+)$/);if(!m)throw E(404,'Tidak ada file');let rec;
  if(m[1]==='lampiran'){rec=D.lampiran.find(x=>x.id===+m[2]);if(!rec)throw E(404,'Tidak ada file');postBoleh(u,rec.post_id);nama=rec.nama}
  else{rec=D.pengumpulan.find(x=>x.id===+m[2]);if(!rec||!rec.fid)throw E(404,'Tidak ada file');if(u.role==='siswa'){if(rec.user_id!==u.id)throw E(403,'Akses ditolak')}else postBoleh(u,rec.post_id);nama=rec.file_nama}
  blob=await fget(rec.fid);if(!blob)throw E(404,'File tidak ditemukan di browser ini')}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=nama;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="/api/"]');if(a){e.preventDefault();download(a.getAttribute('href')).catch(x=>alert(x.message))}
 if(e.target.id==='resetdemo'){e.preventDefault();if(confirm('Hapus semua data di browser ini dan kembalikan ke data demo?')){localStorage.removeItem(DBK);localStorage.removeItem(SESK);indexedDB.deleteDatabase('datalab-files');setTimeout(()=>location.reload(),300)}}});
})();
