const S={me:null,tab:'home',lab:{sort:null,min:0},reg:false};
const TABS={siswa:[['home','Dasbor','home'],['kelas','Kelas Saya','book'],['aktif','Aktivitas','activity'],['proyek','Proyek','folder'],['nilai','Nilaiku','award'],['akun','Akun','user']],
 guru:[['dasbor','Dasbor','grid'],['kelas','Kelas','book'],['lab','Lab Data','flask'],['info','Pengumuman','megaphone'],['akun','Akun','user']]};
async function init(){try{S.me=await api('GET','/auth/me');S.tab=firstTab()}catch{S.me=null}render()}
function nav(){const m=S.me;document.body.classList.toggle('auth',!m);if(!m){$('#nav').innerHTML='';return}
 const T=TABS[m.role];$('#nav').innerHTML=T.map(([k,l,i])=>`<button class="${S.tab===k?'on':''}" data-t="${k}">${ic(i)}<span>${l}</span></button>`).join('');
 $('#ttl').textContent=(T.find(x=>x[0]===S.tab)||[])[1]||'';
 $('#who').innerHTML=`<span class="badge">${m.role==='guru'?'Guru / Admin':'Siswa'}</span><span class="av">${esc(initials(m.nama))}</span><span class="wn">${esc(m.nama)}</span>`}
async function render(){nav();const a=$('#app');
 if(!S.me){a.innerHTML=authView();return}
 try{a.innerHTML=await VIEWS[S.tab]()}catch(e){if(e.status===401){S.me=null;return render()}a.innerHTML=`<div class="card err">${esc(e.message)}</div>`}}
function authView(){const r=S.reg;
 return`<div class="authw"><section class="aleft"><div class="abrand">📊 DataLab</div><h1>Belajar, Berkembang, dan Berhasil</h1><p>Kelas digital Informatika Fase E: materi, tugas, dan kuis dalam satu tempat, lengkap dengan grafik keaktifan belajarmu.</p></section>
 <section class="aright"><div class="atop"><span class="mu">${r?'Sudah punya akun?':'Belum punya akun?'}</span> <button type="button" class="btn sec sm" data-a="swap">${r?'Masuk':'Daftar'}</button></div>
 <form class="aform" data-f="${r?'reg':'login'}"><h2>${r?'Buat Akun Siswa':'Masuk ke Akun Anda'}</h2><p class="mu">${r?'Isi data berikut untuk mulai belajar.':'Akses dasbor dan lanjutkan perjalanan belajarmu.'}</p>
 ${r?'<input name="nama" placeholder="Nama lengkap" required><input name="kelas" placeholder="Kelas, mis. X-3" required>':''}
 <input name="username" placeholder="Username" autocomplete="username" required><div class="pw"><input name="password" type="password" placeholder="Password" autocomplete="${r?'new-password':'current-password'}" required><button type="button" class="eye" data-eye aria-label="Tampilkan password">${ic('eye')}</button></div>
 <div class="err" id="err"></div><button class="btn grad block">${r?'Daftar':'Masuk'}</button>
 ${r?'':'<div class="note"><b>Akun demo</b><br>Guru: <code>guru</code> / <code>guru123</code><br>Siswa: <code>siswa1</code> / <code>demo1234</code><br>Kode kelas: <code>DEMO01</code></div>'}</form></section></div>`}
const upItem=x=>`<button class="up" data-go="${x.kelas_id}:${x.id}"><span class="fi ${x.tipe==='tugas'?'tug':'kui'}">${ic(x.tipe==='tugas'?'clipboard':'quiz',20)}</span><span><b>${esc(x.judul)}</b><small>${esc(x.kelas)} · ${x.tenggat?sisaTxt(x.tenggat):(x.tipe==='kuis'?'Kuis':'Tanpa tenggat')}</small></span></button>`;
const VIEWS={
 async home(){const[a,i,kl,mk]=await Promise.all([api('GET','/saya/aktivitas'),api('GET','/info'),api('GET','/kelas'),api('GET','/saya/mendatang')]);
  const tot=a.total+a.kuis,sel=a.selesai+a.kuisSelesai,pct=tot?Math.round(sel/tot*100):0,first=S.me.nama.split(' ')[0];
  const bad=[['🔥','Streak 3 Hari','Aktif 3 hari berturut-turut',a.streak>=3],['🏆','Kuis Sempurna','Raih skor 100 pada kuis',a.kuisNilai.some(x=>x.nilai===100)],['⏱️','Tepat Waktu','Kumpulkan tugas sebelum tenggat',a.tepat>0],['⭐','Rajin Belajar','Aktif 7 hari dalam 2 minggu',a.hariAktif>=7]];
  return`<div class="cols"><div><div class="hero"><div><small>${tglPanjang()}</small><h1>Selamat datang kembali, ${esc(first)}!</h1><p>Kamu sudah menyelesaikan <b>${pct}%</b> tugas dan kuis. ${a.streak?`Streak ${a.streak} hari 🔥`:''}</p></div><div class="hero-art">🎓</div></div>
  ${i.teks?`<div class="note">📢 ${esc(i.teks)}</div>`:''}
  <h3 class="sec">Kelas Saya</h3><div class="cgrid">${kl.map(k=>classCard(k,false)).join('')||'<div class="card">Belum punya kelas. Buka menu <b>Kelas Saya</b> dan masukkan kode dari gurumu.</div>'}</div>
  <h3 class="sec">Pencapaian</h3><div class="agrid">${bad.map(b=>`<div class="ach ${b[3]?'':'off'}"><span>${b[0]}</span><div><b>${b[1]}</b><small>${b[2]}</small></div></div>`).join('')}</div></div>
  <aside><div class="card"><h3>Jadwal</h3>${calendar(mk.map(x=>x.tenggat))}</div><div class="card"><h3>Tugas Mendatang</h3>${mk.slice(0,6).map(upItem).join('')||'<p class="mu">Semua tugas dan kuis sudah selesai 🎉</p>'}</div></aside></div>`},
 async lab(){if(S.me.role!=='guru')return'<div class="card">Halaman ini khusus guru.</div>';
  const{siswa}=await api('GET','/guru/siswa');let r=siswa.filter(x=>x.rata>=S.lab.min);if(S.lab.sort)r=[...r].sort((a,b)=>S.lab.sort===1?b.rata-a.rata:b.selesai-a.selesai);
  const av=r.length?(r.reduce((t,x)=>t+x.rata,0)/r.length).toFixed(1):0;
  const isi=!siswa.length?'<p class="mu">Belum ada data siswa. Tabel dan grafik akan terisi otomatis setelah siswa mendaftar dan mengerjakan kuis.</p>':
   `<div class="row"><button class="btn sec sm" data-s="1">Urutkan rata-rata ↓</button><button class="btn sec sm" data-s="2">Urutkan kuis dikerjakan ↓</button><button class="btn sec sm" data-f="75">Filter rata-rata ≥ 75</button><button class="btn sec sm" data-f="0">Reset</button></div>
   <div class="tbl"><table><tr><th>Nama</th><th>Kelas</th><th>Kuis dikerjakan</th><th>Rata-rata kuis</th></tr>${r.map(x=>`<tr><td>${esc(x.nama)}</td><td>${esc(x.kelas)}</td><td>${x.selesai}</td><td>${x.rata}</td></tr>`).join('')}</table></div>
   <p><b>COUNT</b> = ${r.length} · <b>AVERAGE</b> (rata-rata kuis) = ${av}</p>
   ${r.length?`<svg viewBox="0 0 300 ${r.length*24+8}" width="100%" style="max-width:620px" role="img" aria-label="Diagram batang rata-rata kuis per siswa">${r.map((x,i)=>`<text x="0" y="${i*24+16}" font-size="11" fill="currentColor">${esc(x.nama.slice(0,8))}</text><rect x="62" y="${i*24+4}" width="${x.rata*2.1}" height="14" rx="3" fill="var(--pr)"/><text x="${66+x.rata*2.1}" y="${i*24+16}" font-size="11" fill="currentColor">${x.rata}</text>`).join('')}</svg>`:''}`;
  return`<div class="card"><h2>Data siswa terdaftar</h2>${isi}</div><div class="card"><h2>CODAP – Analisis Data Visual</h2><p class="mu">Alat analisis data gratis berbasis web untuk dataset yang lebih besar.</p><a class="btn" href="https://codap.concord.org" target="_blank" rel="noopener">Buka CODAP ↗</a></div>`},
 async proyek(){const p=await api('GET','/proyek');
  return`<form class="card" data-f="proyek"><h2>Proyek Kelompok</h2><p class="mu">Analisis dataset otentik (BPS/BMKG) bersama kelompokmu.</p>${[['pertanyaan','Pertanyaan penelitian'],['data','Sumber data & langkah pengolahan'],['temuan','Temuan utama'],['kesimpulan','Kesimpulan & keterbatasan data']].map(([k,l])=>`<label>${l}</label><textarea name="${k}">${esc(p[k])}</textarea>`).join('')}<label>Anggota kelompok</label><input name="anggota" value="${esc(p.anggota)}"><div class="err" id="err"></div><button class="btn grad">Simpan Proyek</button>${p.updated_at?` <span class="mu">Tersimpan ${esc(p.updated_at)} UTC</span>`:''}</form>`},
 async nilai(){const d=await api('GET','/saya/nilai');
  return`<div class="card tbl"><h2>Tugas</h2><table><tr><th>Kelas</th><th>Tugas</th><th>Nilai</th><th>Umpan balik</th></tr>${d.tugas.map(x=>`<tr><td>${esc(x.kelas)}</td><td>${esc(x.judul)}</td><td>${x.nilai==null?'<span class="pill p-lt">menunggu</span>':nilaiChip(x.nilai)}</td><td>${esc(x.umpan)}</td></tr>`).join('')||'<tr><td colspan="4" class="mu">Belum ada tugas dikumpulkan.</td></tr>'}</table></div><div class="card tbl"><h2>Kuis</h2><table><tr><th>Kelas</th><th>Kuis</th><th>Skor terakhir</th><th>Percobaan</th></tr>${d.kuis.map(x=>`<tr><td>${esc(x.kelas)}</td><td>${esc(x.judul)}</td><td>${nilaiChip(x.skor)}</td><td>${x.percobaan}</td></tr>`).join('')||'<tr><td colspan="4" class="mu">Belum ada kuis dikerjakan.</td></tr>'}</table></div>`},
 akun(){return`<form class="card" data-f="pw" style="max-width:460px"><h2>Akun</h2><p class="mu">${esc(S.me.nama)} (${esc(S.me.username)})</p><label>Password lama</label><input name="lama" type="password" required><label>Password baru</label><input name="baru" type="password" minlength="6" required><div class="err" id="err"></div><button class="btn grad">Ganti Password</button> <button type="button" class="btn sec" data-a="logout">Keluar</button></form>`},
 async dasbor(){const[{siswa,totalKuis},rs]=await Promise.all([api('GET','/guru/siswa'),api('GET','/guru/ringkasan')]),ak=siswa.filter(x=>x.selesai>0),tuntas=ak.filter(x=>x.rata>=70).length;
  return`<div class="kpis">${kpi('Siswa terdaftar',siswa.length,'users')}${kpi('Kelas',rs.kelas,'book')}${kpi('Rata-rata kuis',avg(ak.map(x=>x.rata)),'activity')}${kpi('Proyek terkumpul',siswa.filter(x=>x.proyek).length,'folder')}</div>
  <div class="g2"><div class="card"><h3>Distribusi Skor Kuis</h3>${hist(ak.map(x=>x.rata))}</div><div class="card"><h3>Rata-rata Skor vs Maks (per kuis)</h3>${barMax(rs.kuis.filter(x=>x.n).map(x=>({k:x.judul,v:x.rata})))}</div>
  <div class="card"><h3>Tuntas / Belum (KKM 70)</h3>${donut(tuntas,ak.length-tuntas,'Tuntas','Belum')}</div><div class="card"><h3>Peringkat Skor Siswa</h3>${rank(ak.map(x=>x.rata))}</div></div>
  <div class="card tbl"><div class="row between"><h3 style="margin:0">Daftar Siswa</h3><a class="btn sec sm" href="/api/guru/rekap.csv">⬇ Rekap CSV</a></div><table><tr><th>Nama</th><th>Kelas</th><th>Kuis</th><th>Rata-rata</th><th>Aksi</th></tr>${siswa.map(x=>`<tr><td><span class="avs">${esc(initials(x.nama))}</span>${esc(x.nama)}<br><small>${esc(x.username)}</small></td><td>${esc(x.kelas)}</td><td>${x.selesai}/${totalKuis}</td><td>${x.selesai?nilaiChip(x.rata):'<span class="pill">—</span>'}</td><td>${x.proyek?`<button class="btn sm sec" data-pv="${x.id}">Proyek</button> `:''}<button class="btn sm sec" data-rs="${x.id}">Reset PW</button> <button class="btn sm bad" data-del="${x.id}">Hapus</button></td></tr>`).join('')||'<tr><td colspan="5" class="mu">Belum ada siswa terdaftar.</td></tr>'}</table></div><div id="pv"></div>`},
 async info(){const i=await api('GET','/info');return`<form class="card" data-f="info"><h2>Pengumuman</h2><label>Pesan untuk siswa</label><textarea name="teks">${esc(i.teks)}</textarea><div class="err" id="err"></div><button class="btn grad">Publikasikan</button></form>`}};
async function submitForm(f){const d=Object.fromEntries(new FormData(f)),k=f.dataset.f,err=$('#err');if(err)err.textContent='';
 try{
  if(k==='login'||k==='reg'){S.me=await api('POST','/auth/'+(k==='reg'?'register':'login'),d);S.reg=false;S.tab=firstTab();render()}
  else if(k==='proyek'){await api('PUT','/proyek',d);alert('Proyek tersimpan.');render()}
  else if(k==='pw'){await api('PUT','/auth/password',d);alert('Password diganti.');f.reset()}
  else if(k==='info'){await api('PUT','/guru/info',d);alert('Pengumuman dipublikasikan.')}
 }catch(e){if(err)err.textContent=e.message;else alert(e.message)}}
document.addEventListener('submit',e=>{e.preventDefault();submitForm(e.target)});
document.addEventListener('click',async e=>{const t=e.target.closest('button,a[data-a]');if(!t)return;const d=t.dataset;
 try{
 if(d.t){if(d.t==='kelas'){K.id=null;K.kz=null;K.op=null}S.tab=d.t;return render()}
 if('eye' in d){const i=t.parentElement.querySelector('input');i.type=i.type==='password'?'text':'password';return}
 if(d.s){S.lab.sort=+d.s;return render()}if(d.f!==undefined){S.lab.min=+d.f;S.lab.sort=null;return render()}
 if(d.a==='swap'){S.reg=!S.reg;return render()}
 if(d.a==='logout'){await api('POST','/auth/logout');S.me=null;S.reg=false;return render()}
 if(d.del&&confirm('Hapus akun siswa ini beserta datanya?')){await api('DELETE','/guru/siswa/'+d.del);return render()}
 if(d.rs){const p=prompt('Password baru (min. 6 karakter):');if(p){await api('POST',`/guru/siswa/${d.rs}/reset`,{password:p});alert('Password direset.')}return}
 if(d.pv){const p=await api('GET',`/guru/siswa/${d.pv}/proyek`);$('#pv').innerHTML=`<div class="card"><h2>Proyek: ${esc(p.nama)}</h2>${['pertanyaan','data','temuan','kesimpulan','anggota'].map(k=>`<h3>${k}</h3><p>${esc(p[k])||'—'}</p>`).join('')}</div>`}
 }catch(x){alert(x.message)}});
init();
