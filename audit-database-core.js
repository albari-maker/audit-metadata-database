/* Audit v3.23: terapkan data tambahan SEBELUM aplikasi utama mengindeks audit. */
(() => {
  'use strict';
  const base=window.AUDIT_DATA;
  if(!base) return;
  const editor=new URLSearchParams(location.search).get('editor')==='1';
  const storage='audit-database-draft-v323';
  const clean=(o)=>o&&typeof o==='object'&&!Array.isArray(o)?o:{};
  const normalize=(o)=>{
    o=clean(o);
    return {profiles:Array.isArray(o.profiles)?o.profiles:[],clauses:Array.isArray(o.clauses)?o.clauses:[],removedProfiles:Array.isArray(o.removedProfiles)?o.removedProfiles:[],removedClauses:Array.isArray(o.removedClauses)?o.removedClauses:[]};
  };
  const published=normalize(window.AUDIT_CUSTOM_DATA);
  let drafts=normalize({});
  if(editor){try{drafts=normalize(JSON.parse(localStorage.getItem(storage)||'{}'));}catch(_){}}
  function merge(a,b){
    const out=normalize(a),next=normalize(b);
    for(const name of ['profiles','clauses']){
      const map=new Map(out[name].filter(r=>r&&typeof r.id==='string').map(r=>[r.id,r]));
      for(const r of next[name]) if(r&&typeof r.id==='string')map.set(r.id,r);
      out[name]=[...map.values()];
    }
    for(const name of ['removedProfiles','removedClauses'])out[name]=[...new Set([...out[name],...next[name]])];
    // A newer local edit cancels a published removal; an explicit local deletion wins.
    out.removedProfiles=out.removedProfiles.filter(id=>!next.profiles.some(p=>p.id===id)||next.removedProfiles.includes(id));
    out.removedClauses=out.removedClauses.filter(id=>!next.clauses.some(c=>c.id===id)||next.removedClauses.includes(id));
    return out;
  }
  const combined=editor?merge(published,drafts):published;
  function apply(data,overlay){
    const removedP=new Set(overlay.removedProfiles),removedC=new Set(overlay.removedClauses);
    for(const collection of ['profiles','clauses']){
      const removed=collection==='profiles'?removedP:removedC;
      const updated=Array.isArray(overlay[collection])?overlay[collection]:[];
      const patchById=new Map(updated.filter(v=>v&&typeof v.id==='string').map(v=>[v.id,v]));
      data[collection]=data[collection].filter(v=>!removed.has(v.id))
        .map(v=>patchById.has(v.id)?patchById.get(v.id):v);
      for(const v of updated)if(v&&typeof v.id==='string'&&!data[collection].some(x=>x.id===v.id))data[collection].push(v);
    }
    data.clauses=data.clauses.filter(c=>!removedP.has(c.audit)&&data.profiles.some(p=>p.id===c.audit));
    if(Array.isArray(data.framework))data.framework=data.framework.filter(f=>!removedP.has(f.audit));
    if(Array.isArray(data.references))data.references=data.references.filter(r=>!removedP.has((data.profiles.find(p=>p.name===r.title)||{}).id));
  }
  apply(base,combined);
  window.AuditDatabaseCore={editor,storage,normalize,merge,published,drafts,combined,originalData:base};
})();
