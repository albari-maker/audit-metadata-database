/* Editor Database Audit v3.23 - hanya pratinjau di browser + ekspor file untuk GitHub Pages. */
(() => {
  'use strict';
  const core=window.AuditDatabaseCore;
  if(!core?.editor)return;
  const data=window.AUDIT_DATA;
  const $=(id)=>document.getElementById(id);
  const escapeHtml=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const clone=o=>JSON.parse(JSON.stringify(o));
  const options=(arr,current='')=>arr.map(x=>`<option value="${escapeHtml(x.id)}"${x.id===current?' selected':''}>${escapeHtml(x.label)}</option>`).join('');
  const profiles=()=>data.profiles;
  const clauses=()=>data.clauses;
  const auditList=()=>profiles().map(p=>({id:p.id,label:p.name}));
  const clauseList=id=>clauses().filter(c=>c.audit===id).map(c=>({id:c.id,label:`${c.code} · ${c.title}`}));
  const roles=['Tidak langsung','Pendukung','Utama'];
  const roleOptions=roles.map(r=>`<option value="${r}">${r==='Tidak langsung'?r:'HC '+r}</option>`).join('');
  const validSlug=s=>/^[a-z][a-z0-9_-]{1,49}$/.test(s);
  const validUrl=u=>!u||(/^https:\/\//i.test(u)&&!/[\s<>"']/.test(u));
  function field(k,l,type='text',wide=false,attr=''){
    const input=type==='textarea'?`<textarea name="${k}" rows="3" ${attr}></textarea>`:
      type==='select-role'?`<select name="${k}">${roleOptions}</select>`:
      type==='color'?`<input type="color" name="${k}" value="#0D6DB7" ${attr}/>`:
      `<input type="${type}" name="${k}" ${attr}/>`;
    return `<label class="${wide?'audit-db-wide':''}">${escapeHtml(l)}${input}</label>`;
  }
  let tab='audit';
  const dialog=document.createElement('dialog');dialog.className='audit-db-dialog';dialog.setAttribute('aria-label','Editor Database Audit');
  dialog.innerHTML=`
    <div class="audit-db-head"><div><h2>Editor Database Audit</h2><p>Tambah jenis audit, klausul, dan elemen tanpa mengubah kode.</p></div><button type="button" class="audit-db-close" id="adb-close" aria-label="Tutup">×</button></div>
    <div class="audit-db-inside">
      <div class="audit-db-tabs" role="tablist">
        <button type="button" data-adb-tab="audit" aria-selected="true">Jenis Audit</button>
        <button type="button" data-adb-tab="clause" aria-selected="false">Klausul / Sub-proses</button>
        <button type="button" data-adb-tab="element" aria-selected="false">Elemen Rinci</button>
      </div>
      <div id="adb-audit" class="audit-db-panel">
        <h3>Tambah atau edit jenis audit</h3>
        <p class="audit-db-help">Contoh: Audit ISO 27001. Jenis audit baru otomatis muncul di sidebar, dropdown, katalog, dan hasil pencarian setelah pratinjau diperbarui.</p>
        <label class="audit-db-choose">Pilih jenis audit yang akan diedit<select id="adb-profile-select"></select></label>
        <form id="adb-profile-form" class="audit-db-fields">
          ${field('id','Kode unik audit (huruf kecil, tanpa spasi)','text',false,'required pattern="[a-z][a-z0-9_-]{1,49}"')}
          ${field('name','Nama audit','text',false,'required maxlength="150"')}
          ${field('label','Kategori / topik singkat')}
          ${field('version','Nomor standar / dasar')}
          ${field('short','Penjelasan singkat','textarea',true)}
          ${field('purpose','Tujuan audit','textarea',true)}
          ${field('audience','PIC atau fungsi terkait','text',true)}
          ${field('confidence','Keterangan acuan')}
          ${field('color','Warna menu','color')}
          ${field('source','URL sumber (opsional, HTTPS)','url',true)}
          ${field('warning','Catatan tambahan (opsional)','textarea',true)}
          <div class="audit-db-actions audit-db-wide"><button type="submit" class="audit-db-save">Simpan jenis audit</button><button type="button" id="adb-audit-new">+ Jenis audit baru</button><button type="button" id="adb-audit-delete" class="audit-db-danger">Hapus jenis audit</button></div>
        </form>
      </div>
      <div id="adb-clause" class="audit-db-panel" hidden>
        <h3>Tambah atau edit klausul / sub-proses</h3>
        <p class="audit-db-help">Klausul baru dapat dicari berdasarkan judul, kode, kata kunci, PIC, dan bukti. Isi satu evidence per baris.</p>
        <label class="audit-db-choose">Pilih jenis audit<select id="adb-clause-audit"></select></label>
        <label class="audit-db-choose">Pilih klausul yang akan diedit<select id="adb-clause-select"></select></label>
        <form id="adb-clause-form" class="audit-db-fields">
          ${field('code','Kode klausul, misalnya 7.2','text',false,'required maxlength="50"')}
          ${field('title','Nama klausul / sub-proses','text',false,'required maxlength="220"')}
          ${field('group','Kelompok / proses induk','text',true,'required maxlength="200"')}
          ${field('description','Penjelasan sederhana','textarea',true)}
          ${field('question','Pertanyaan pemeriksaan umum','textarea',true)}
          ${field('evidence','Bukti (Evidence), satu per baris','textarea',true)}
          ${field('pic','PIC / pemilik proses')}
          ${field('hc','Peran HC','select-role')}
          ${field('metadata','Kata kunci tambahan (pisahkan koma)','textarea',true)}
          ${field('referenceText','Dasar / sumber klausul','textarea',true)}
          <div class="audit-db-actions audit-db-wide"><button type="submit" class="audit-db-save">Simpan klausul</button><button type="button" id="adb-clause-new">+ Klausul baru</button><button type="button" id="adb-clause-delete" class="audit-db-danger">Hapus klausul</button></div>
        </form>
      </div>
      <div id="adb-element" class="audit-db-panel" hidden>
        <h3>Tambah atau edit elemen rinci</h3>
        <p class="audit-db-help">Elemen merupakan rincian di dalam klausul (contoh 3.7.1). Jika diberi peran HC tersendiri, elemen juga ditemukan melalui filter HC.</p>
        <label class="audit-db-choose">Jenis audit<select id="adb-element-audit"></select></label>
        <label class="audit-db-choose">Klausul induk<select id="adb-element-parent"></select></label>
        <label class="audit-db-choose">Pilih elemen<select id="adb-element-select"></select></label>
        <form id="adb-element-form" class="audit-db-fields">
          ${field('code','Nomor elemen, misalnya 3.7.1','text',false,'required maxlength="50"')}
          ${field('title','Judul elemen','text',false,'required maxlength="220"')}
          ${field('expectation','Ekspektasi','textarea',true)}
          ${field('questions','Pertanyaan auditor, satu per baris','textarea',true)}
          ${field('evidence','Bukti (Evidence), satu per baris','textarea',true)}
          <label>Peran HC elemen<select name="hc"><option value="">Ikuti klasifikasi induk</option>${roleOptions}</select></label>
          <div class="audit-db-actions audit-db-wide"><button type="submit" class="audit-db-save">Simpan elemen</button><button type="button" id="adb-element-new">+ Elemen baru</button><button type="button" id="adb-element-delete" class="audit-db-danger">Hapus elemen</button></div>
        </form>
      </div>
      <div class="audit-db-foot"><strong>Publikasikan perubahan</strong><p class="audit-db-help">Klik Simpan untuk menampilkan perubahan di browser ini. Selanjutnya unduh file dan unggah <code>audit-custom-data.js</code> ke repository GitHub. Pengunjung tidak mempunyai akses penyuntingan repository.</p><div class="audit-db-actions"><button type="button" id="adb-export" class="audit-db-publish">↓ Unduh File Database Audit</button><button type="button" id="adb-clear">Hapus pratinjau lokal</button></div><p class="audit-db-status" id="adb-status" role="status">Perubahan hanya tersimpan pada browser sampai file hasil edit diunggah ke GitHub.</p></div>
    </div>`;
  document.body.appendChild(dialog);
  const launch=document.createElement('button');launch.type='button';launch.className='audit-db-launch';launch.textContent='✎ Editor Database Audit';launch.addEventListener('click',()=>{renderSelections();dialog.showModal();});document.body.appendChild(launch);
  $('adb-close').addEventListener('click',()=>dialog.close());
  dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
  const msg=s=>$('adb-status').textContent=s;
  const formObj=id=>Object.fromEntries(new FormData($(id)).entries());
  const fill=(form,obj)=>{for(const e of $(form).elements)if(e.name)e.value=String(obj?.[e.name]??'');};
  const lines=s=>String(s??'').split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
  const rowText=a=>(Array.isArray(a)?a:[]).join('\n');
  const profileDefault=()=>({id:'',name:'',label:'',short:'',purpose:'',audience:'',version:'',confidence:'Panduan umum',icon:'file',color:'#0D6DB7',source:'',warning:''});
  const clauseDefault=()=>({code:'',title:'',group:'',description:'',question:'',evidence:[],pic:'',hc:'Tidak langsung',metadata:[],referenceText:''});
  const elementDefault=()=>({code:'',title:'',expectation:'',questions:[],evidence:[],hc:''});
  let editProfile=null,editClause=null,editElement=null;
  function fillProfile(id){
    const p=profiles().find(x=>x.id===id);
    editProfile=p?.id||null;
    fill('adb-profile-form',p||profileDefault());
    $('adb-profile-form').elements.namedItem('id').readOnly=Boolean(p);
    $('adb-audit-delete').disabled=!p;
  }
  function populateClauseSelect(){
    const audit=$('adb-clause-audit').value;
    $('adb-clause-select').innerHTML='<option value="">+ Klausul baru</option>'+options(clauseList(audit));
    fillClause('');
  }
  function fillClause(id){
    const c=clauses().find(x=>x.id===id);
    editClause=c?.id||null;
    fill('adb-clause-form',c?{...c,evidence:rowText(c.evidence),metadata:(c.metadata||[]).join(', ')}:clauseDefault());
    $('adb-clause-delete').disabled=!c;
  }
  function populateElementParents(){
    const audit=$('adb-element-audit').value;
    $('adb-element-parent').innerHTML='<option value="">Pilih klausul induk</option>'+options(clauseList(audit));
    populateElementSelect();
  }
  function selectedParent(){return clauses().find(c=>c.id===$('adb-element-parent').value);}
  function populateElementSelect(){
    const parent=selectedParent();
    $('adb-element-select').innerHTML='<option value="">+ Elemen baru</option>'+
      options((parent?.auditorDetail||[]).map(x=>({id:x.code,label:`${x.code} · ${x.title}`})));
    fillElement('');
  }
  function fillElement(code){
    const el=(selectedParent()?.auditorDetail||[]).find(x=>x.code===code);
    editElement=el?.code||null;
    fill('adb-element-form',el?{...el,questions:rowText(el.questions),evidence:rowText(el.evidence)}:elementDefault());
    $('adb-element-delete').disabled=!el;
  }
  function renderSelections(){
    const p=$('adb-profile-select').value,ca=$('adb-clause-audit').value,ea=$('adb-element-audit').value;
    $('adb-profile-select').innerHTML='<option value="">+ Jenis audit baru</option>'+options(auditList());
    $('adb-profile-select').value=profiles().some(x=>x.id===p)?p:'';
    fillProfile($('adb-profile-select').value);
    $('adb-clause-audit').innerHTML=options(auditList());
    $('adb-element-audit').innerHTML=options(auditList());
    if(ca&&profiles().some(x=>x.id===ca))$('adb-clause-audit').value=ca;
    if(ea&&profiles().some(x=>x.id===ea))$('adb-element-audit').value=ea;
    populateClauseSelect();populateElementParents();
  }
  function modify(category,value){
    const drafts=core.drafts;
    const map=new Map(drafts[category].map(x=>[x.id,x]));map.set(value.id,value);
    drafts[category]=[...map.values()];
    const removed=category==='profiles'?'removedProfiles':'removedClauses';
    drafts[removed]=drafts[removed].filter(id=>id!==value.id);
    persist();
  }
  function remove(category,id){
    const drafts=core.drafts;
    drafts[category]=drafts[category].filter(x=>x.id!==id);
    drafts[category==='profiles'?'removedProfiles':'removedClauses'].push(id);
    persist();
  }
  function persist(){
    try{localStorage.setItem(core.storage,JSON.stringify(core.drafts));msg('Tersimpan sebagai pratinjau. Halaman akan dimuat ulang untuk memperbarui pencarian dan menu.');setTimeout(()=>location.reload(),120);}catch(_){msg('Penyimpanan browser tidak tersedia. Ekspor file terlebih dahulu.');}
  }
  dialog.querySelectorAll('[data-adb-tab]').forEach(b=>b.addEventListener('click',()=>{
    tab=b.dataset.adbTab;
    dialog.querySelectorAll('[data-adb-tab]').forEach(x=>x.setAttribute('aria-selected',String(x===b)));
    dialog.querySelectorAll('.audit-db-panel').forEach(p=>p.hidden=p.id!=='adb-'+tab);
  }));
  $('adb-profile-select').addEventListener('change',e=>fillProfile(e.target.value));
  $('adb-clause-audit').addEventListener('change',populateClauseSelect);
  $('adb-clause-select').addEventListener('change',e=>fillClause(e.target.value));
  $('adb-element-audit').addEventListener('change',populateElementParents);
  $('adb-element-parent').addEventListener('change',populateElementSelect);
  $('adb-element-select').addEventListener('change',e=>fillElement(e.target.value));
  $('adb-audit-new').addEventListener('click',()=>{$('adb-profile-select').value='';fillProfile('');});
  $('adb-clause-new').addEventListener('click',()=>{$('adb-clause-select').value='';fillClause('');});
  $('adb-element-new').addEventListener('click',()=>{$('adb-element-select').value='';fillElement('');});
  $('adb-profile-form').addEventListener('submit',e=>{
    e.preventDefault();const v=formObj('adb-profile-form');
    v.id=v.id.trim().toLowerCase();v.name=v.name.trim();
    if(!validSlug(v.id)||!v.name){msg('Kode audit harus memakai huruf kecil tanpa spasi, dan nama wajib diisi.');return;}
    if(!editProfile&&profiles().some(p=>p.id===v.id)){msg('Kode audit sudah digunakan. Pilih audit pada dropdown untuk mengedit.');return;}
    if(!validUrl(v.source)){msg('URL harus memakai HTTPS atau dikosongkan.');return;}
    modify('profiles',{...(profiles().find(p=>p.id===v.id)||profileDefault()),...v});
  });
  $('adb-clause-form').addEventListener('submit',e=>{
    e.preventDefault();const audit=$('adb-clause-audit').value,v=formObj('adb-clause-form');
    v.code=v.code.trim();v.title=v.title.trim();v.group=v.group.trim();
    if(!audit||!v.code||!v.title||!v.group){msg('Pilih jenis audit dan isi kode, nama, serta kelompok klausul.');return;}
    const existing=clauses().find(c=>c.id===editClause);
    if(!existing&&clauses().some(c=>c.audit===audit&&c.code===v.code)){msg('Kode klausul sudah tersedia dalam jenis audit ini. Pilih klausul tersebut untuk mengedit.');return;}
    const id=existing?.id||`custom-${audit}-${v.code.toLowerCase().replace(/[^a-z0-9]+/g,'-')}`;
    v.evidence=lines(v.evidence);v.metadata=v.metadata.split(',').map(s=>s.trim()).filter(Boolean);
    modify('clauses',{...clauseDefault(),...(existing||{}),...v,id,audit,sourceType:existing?.sourceType||'custom-audit',origin:existing?.origin||'Editor Database Audit',status:existing?.status||'Dalam proses',source:existing?.source||''});
  });
  $('adb-element-form').addEventListener('submit',e=>{
    e.preventDefault();const parent=selectedParent(),v=formObj('adb-element-form');
    if(!parent){msg('Pilih klausul induk terlebih dahulu.');return;}
    v.code=v.code.trim();v.title=v.title.trim();
    if(!v.code||!v.title){msg('Isi nomor dan judul elemen.');return;}
    if(!editElement&&(parent.auditorDetail||[]).some(el=>el.code===v.code)){msg('Nomor elemen sudah digunakan. Pilih elemen untuk mengedit.');return;}
    v.questions=lines(v.questions);v.evidence=lines(v.evidence);
    if(!v.hc)delete v.hc;
    const entries=clone(parent.auditorDetail||[]);
    const index=entries.findIndex(x=>x.code===editElement);
    if(index>=0)entries[index]={...entries[index],...v};else entries.push(v);
    modify('clauses',{...clone(parent),auditorDetail:entries});
  });
  const confirmAction=message=>window.confirm(message);
  $('adb-audit-delete').addEventListener('click',()=>{
    if(!editProfile||!confirmAction('Hapus jenis audit ini dan seluruh klausulnya dari pratinjau/website setelah dipublikasikan?'))return;
    remove('profiles',editProfile);
  });
  $('adb-clause-delete').addEventListener('click',()=>{
    if(!editClause||!confirmAction('Hapus klausul ini dan semua elemen rincinya?'))return;
    remove('clauses',editClause);
  });
  $('adb-element-delete').addEventListener('click',()=>{
    if(!editElement)return;
    const parent=selectedParent();if(!parent||!confirmAction('Hapus elemen '+editElement+'?'))return;
    modify('clauses',{...clone(parent),auditorDetail:(parent.auditorDetail||[]).filter(x=>x.code!==editElement)});
  });
  $('adb-export').addEventListener('click',()=>{
    // Combine all published changes with local drafts into one portable file.
    const merged=core.merge(core.published,core.drafts);
    const json=JSON.stringify(merged,null,2).replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
    const content='/* Audit Database - dibuat melalui Editor Database Audit v3.23 */\nwindow.AUDIT_CUSTOM_DATA = '+json+';\n';
    const blob=new Blob([content],{type:'text/javascript;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.download='audit-custom-data.js';a.href=url;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
    msg('File audit-custom-data.js berhasil dibuat. Unggah file ini ke folder utama repository GitHub agar data diterbitkan.');
  });
  $('adb-clear').addEventListener('click',()=>{
    if(!confirmAction('Hapus seluruh perubahan yang belum dipublikasikan di browser ini?'))return;
    localStorage.removeItem(core.storage);location.reload();
  });
})();
