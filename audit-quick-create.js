/* Audit v3.24 - Alur cepat membuat audit baru, klausul, dan evidence. */
(() => {
  'use strict';
  const core=window.AuditDatabaseCore;
  if(!core?.editor)return;
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const $=(id)=>document.getElementById(id);
  const lines=s=>String(s??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const idOk=s=>/^[a-z][a-z0-9_-]{1,49}$/.test(s);
  const urlOk=s=>{if(!s)return true;try{return new URL(s).protocol==='https:';}catch(_){return false;}};
  const state={step:0,clauses:[],saved:false};
  const dlg=document.createElement('dialog');dlg.className='audit-qc-dialog';dlg.setAttribute('aria-label','Tambah audit baru');
  dlg.innerHTML=`<header class="audit-qc-head"><div><small>EDITOR DATABASE • ALUR CEPAT</small><h2>Tambah Audit Baru</h2><p>Identitas audit → Klausul & evidence → Simpan dan publikasikan</p></div><button id="aq-close" type="button" aria-label="Tutup">×</button></header>
  <div class="audit-qc-body"><div class="audit-qc-steps" aria-label="Tahapan"><span data-step="0">1. Jenis audit</span><span data-step="1">2. Klausul & evidence</span><span data-step="2">3. Tinjau & ekspor</span></div>
  <section id="aq-stage0" class="audit-qc-stage"><p>Lengkapi identitas audit. Semua informasi dapat diedit kembali melalui Editor Database Audit.</p><div class="audit-qc-grid">
    <label>Kode unik audit * <input id="aq-id" required pattern="[a-z][a-z0-9_-]{1,49}" placeholder="contoh: iso27001"></label>
    <label>Nama jenis audit * <input id="aq-name" required maxlength="150" placeholder="Contoh: Audit ISO 27001"></label>
    <label>Nomor standar / dasar <input id="aq-version" maxlength="160" placeholder="Contoh: ISO/IEC 27001:2022"></label>
    <label>PIC / pemilik proses <input id="aq-pic" maxlength="160" placeholder="Contoh: IT Security, HC"></label>
    <label class="wide">Deskripsi singkat <textarea id="aq-short" rows="2" placeholder="Jelaskan audit dalam bahasa sederhana"></textarea></label>
    <label class="wide">Tujuan audit <textarea id="aq-purpose" rows="2" placeholder="Tujuan pelaksanaan audit"></textarea></label>
    <label>Warna kategori <input id="aq-color" type="color" value="#0D6DB7"></label>
    <label>Sumber acuan (HTTPS, opsional) <input id="aq-source" type="url" placeholder="https://..."></label>
  </div></section>
  <section id="aq-stage1" class="audit-qc-stage" hidden><p>Tambahkan beberapa klausul sekaligus. Isi <strong>satu evidence per baris</strong>. Untuk menautkan folder, gunakan format <code>Nama dokumen | https://...</code>.</p>
    <div id="aq-clause-list"></div><button id="aq-add-clause" type="button" class="audit-qc-outline">＋ Tambah klausul / sub-proses</button>
  </section>
  <section id="aq-stage2" class="audit-qc-stage" hidden><div id="aq-preview"></div><p class="audit-qc-note">Simpan hanya membuat pratinjau pada browser ini. Agar tersedia untuk pengunjung, unggah file hasil ekspor ke GitHub. Link dokumen tetap mengikuti izin folder masing-masing.</p><div id="aq-exports" hidden>
    <button id="aq-export-data" type="button" class="audit-qc-primary">↓ Unduh audit-custom-data.js</button>
    <button id="aq-export-links" type="button" class="audit-qc-outline">↓ Unduh audit-evidence-links.js</button>
    <button id="aq-reload" type="button" class="audit-qc-outline">Lihat pratinjau website ↗</button>
  </div></section>
  <p id="aq-error" class="audit-qc-error" role="alert"></p>
  <footer class="audit-qc-nav"><button id="aq-back" type="button" class="audit-qc-outline">← Kembali</button><button id="aq-next" type="button" class="audit-qc-primary">Lanjut →</button></footer></div>`;
  document.body.appendChild(dlg);
  const launcher=document.createElement('button');launcher.className='audit-qc-launch';launcher.type='button';launcher.textContent='＋ Tambah Audit Baru';launcher.setAttribute('aria-label','Wizard tambah audit, klausul, dan evidence');document.body.appendChild(launcher);
  const plain={};
  const getInputs=()=>({id:$('aq-id').value.trim().toLowerCase(),name:$('aq-name').value.trim(),version:$('aq-version').value.trim(),pic:$('aq-pic').value.trim(),short:$('aq-short').value.trim(),purpose:$('aq-purpose').value.trim(),color:$('aq-color').value,source:$('aq-source').value.trim()});
  const newClause=()=>({code:'',title:'',group:'',description:'',hc:'Tidak langsung',pic:'',evidence:''});
  const evidenceParse=s=>lines(s).map(row=>{const m=row.match(/^(.*?)\s*\|\s*(https:\/\/\S+)\s*$/i);return m?{text:m[1].trim(),url:m[2]}:{text:row,url:''};});
  function clauseCard(cl,index){return `<article class="audit-qc-clause" data-clause="${index}"><div class="audit-qc-clause-head"><strong>Klausul ${index+1}</strong><button type="button" data-remove="${index}" aria-label="Hapus klausul ${index+1}">Hapus</button></div><div class="audit-qc-grid">
    <label>Nomor klausul * <input data-key="code" value="${esc(cl.code)}" maxlength="50" placeholder="Contoh: 7.2"></label>
    <label>Judul klausul * <input data-key="title" value="${esc(cl.title)}" maxlength="220" placeholder="Contoh: Kompetensi"></label>
    <label class="wide">Kelompok / proses induk * <input data-key="group" value="${esc(cl.group)}" maxlength="200" placeholder="Contoh: Dukungan"></label>
    <label class="wide">Penjelasan klausul <textarea data-key="description" rows="2">${esc(cl.description)}</textarea></label>
    <label>Peran HC <select data-key="hc"><option ${cl.hc==='Tidak langsung'?'selected':''}>Tidak langsung</option><option ${cl.hc==='Pendukung'?'selected':''}>Pendukung</option><option ${cl.hc==='Utama'?'selected':''}>Utama</option></select></label>
    <label>PIC klausul <input data-key="pic" value="${esc(cl.pic)}" placeholder="Pemilik proses"></label>
    <label class="wide">Evidence / dokumen pendukung (satu per baris) <textarea data-key="evidence" rows="4" placeholder="Daftar hadir pelatihan\nMatriks kompetensi | https://drive.google.com/..."><\/textarea></label>
  </div></article>`;}
  // Avoid broken closing tag when composing text as a JavaScript template.
  function renderClauses(){
    $('aq-clause-list').innerHTML=state.clauses.map(clauseCard).join('').replaceAll('<\\/textarea>','</textarea>');
    $('aq-clause-list').querySelectorAll('article').forEach(card=>{
      const i=Number(card.dataset.clause);
      card.querySelectorAll('[data-key]').forEach(input=>input.addEventListener('input',()=>{state.clauses[i][input.dataset.key]=input.value;}));
      card.querySelector('[data-remove]').addEventListener('click',()=>{state.clauses.splice(i,1);renderClauses();});
    });
  }
  function fail(msg){$('aq-error').textContent=msg;return false;}
  function validateStep0(){const v=getInputs();if(!idOk(v.id))return fail('Kode unik harus diawali huruf kecil, tanpa spasi (minimal 2 karakter).');if(!v.name)return fail('Nama jenis audit wajib diisi.');if(window.AUDIT_DATA.profiles.some(x=>x.id===v.id))return fail('Kode audit sudah terpakai. Gunakan Editor Database Audit untuk mengedit audit yang ada.');if(!urlOk(v.source))return fail('Sumber acuan harus berupa alamat HTTPS yang valid.');return true;}
  function validateStep1(){
    if(!state.clauses.length)return fail('Tambahkan minimal satu klausul.');
    const seen=new Set();
    for(let i=0;i<state.clauses.length;i++){
      const c=state.clauses[i];
      if(!c.code.trim()||!c.title.trim()||!c.group.trim())return fail(`Isi nomor, judul, dan kelompok pada Klausul ${i+1}.`);
      if(seen.has(c.code.trim()))return fail(`Kode klausul ${c.code} digunakan lebih dari sekali.`);seen.add(c.code.trim());
      for(const ev of evidenceParse(c.evidence))if(ev.url&&!urlOk(ev.url))return fail(`URL evidence di Klausul ${i+1} tidak valid.`);
    }
    return true;
  }
  function renderReview(){const v=getInputs(),count=state.clauses.reduce((n,c)=>n+evidenceParse(c.evidence).length,0);
    $('aq-preview').innerHTML=`<h3>Tinjau audit sebelum disimpan</h3><div class="audit-qc-review"><strong>${esc(v.name)}</strong><span>Kode: ${esc(v.id)} · ${state.clauses.length} klausul · ${count} evidence</span></div><ol>${state.clauses.map(c=>`<li><strong>${esc(c.code)} — ${esc(c.title)}</strong><small>${evidenceParse(c.evidence).length} evidence · HC ${esc(c.hc)}</small></li>`).join('')}</ol>`;
  }
  function setStep(n){state.step=n;$('aq-error').textContent='';dlg.querySelectorAll('.audit-qc-stage').forEach((e,i)=>e.hidden=i!==n);dlg.querySelectorAll('.audit-qc-steps span').forEach((e,i)=>e.classList.toggle('active',i===n));$('aq-back').hidden=n===0;$('aq-next').textContent=n===2?'Simpan audit & evidence':'Lanjut →';if(n===1)renderClauses();if(n===2)renderReview();}
  function download(name,text){const u=URL.createObjectURL(new Blob([text],{type:'text/javascript;charset=utf-8'}));const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);}
  function mergedOutput(){return core.merge(core.published,core.drafts);}
  function mergedLinks(){
    let local={};try{local=JSON.parse(localStorage.getItem('audit-evidence-draft-v319')||'{}')||{};}catch(_){}
    return {...(window.AUDIT_EVIDENCE_LINKS||{}),...local};
  }
  function saveAll(){
    const v=getInputs();const drafts=core.drafts;
    const profile={id:v.id,name:v.name,label:'Audit baru',short:v.short,purpose:v.purpose,version:v.version,audience:v.pic,confidence:'Data pengguna',icon:'file',color:v.color,source:v.source,warning:'',steps:[]};
    const update=new Map(drafts.profiles.map(p=>[p.id,p]));update.set(profile.id,profile);drafts.profiles=[...update.values()];drafts.removedProfiles=drafts.removedProfiles.filter(id=>id!==v.id);
    const links=mergedLinks(), clauses=new Map(drafts.clauses.map(c=>[c.id,c]));
    for(const c of state.clauses){
      const id=`custom-${v.id}-${c.code.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`;
      const evidence=evidenceParse(c.evidence);
      clauses.set(id,{id,audit:v.id,code:c.code.trim(),title:c.title.trim(),group:c.group.trim(),description:c.description.trim(),question:'',evidence:evidence.map(e=>e.text),pic:c.pic.trim()||v.pic,hc:c.hc,metadata:[v.name,c.code,c.title,c.group,'HC: '+c.hc],referenceText:v.version,source:v.source,sourceType:'custom-audit',origin:'Wizard Tambah Audit Baru',status:'Dalam proses',auditorDetail:[]});
      evidence.forEach((e,index)=>{if(e.url)links[`${id}::general::${index}`]={text:e.text,url:e.url};});
    }
    drafts.clauses=[...clauses.values()];drafts.removedClauses=drafts.removedClauses.filter(id=>!clauses.has(id));
    try{localStorage.setItem(core.storage,JSON.stringify(drafts));localStorage.setItem('audit-evidence-draft-v319',JSON.stringify(links));}catch(_){return fail('Penyimpanan browser penuh atau tidak tersedia. Coba kurangi isi evidence.');}
    state.saved=true;$('aq-exports').hidden=false;$('aq-next').hidden=true;$('aq-back').hidden=true;$('aq-error').textContent='Audit berhasil disimpan sebagai pratinjau. Unduh kedua file, lalu unggah ke GitHub.';return true;
  }
  launcher.addEventListener('click',()=>{if(state.saved){state.saved=false;$('aq-exports').hidden=true;$('aq-next').hidden=false;$('aq-back').hidden=false;}if(!state.clauses.length)state.clauses=[newClause()];setStep(0);dlg.showModal();});
  $('aq-close').addEventListener('click',()=>dlg.close());
  dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close();});
  $('aq-add-clause').addEventListener('click',()=>{state.clauses.push(newClause());renderClauses();});
  $('aq-next').addEventListener('click',()=>{if(state.step===0&&validateStep0())setStep(1);else if(state.step===1&&validateStep1())setStep(2);else if(state.step===2)saveAll();});
  $('aq-back').addEventListener('click',()=>{if(state.step>0)setStep(state.step-1);});
  $('aq-export-data').addEventListener('click',()=>download('audit-custom-data.js','/* Audit - data tambahan hasil wizard v3.24 */\nwindow.AUDIT_CUSTOM_DATA = '+JSON.stringify(mergedOutput(),null,2).replace(/</g,'\\u003c')+';\n'));
  $('aq-export-links').addEventListener('click',()=>download('audit-evidence-links.js','/* Audit - tautan evidence hasil wizard v3.24 */\nwindow.AUDIT_EVIDENCE_LINKS = '+JSON.stringify(mergedLinks(),null,2).replace(/</g,'\\u003c')+';\n'));
  $('aq-reload').addEventListener('click',()=>location.reload());
})();
