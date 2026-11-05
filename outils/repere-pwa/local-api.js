// Repère — version iPhone (web app).
// Remplace le serveur du carnet terrain : chaque appel /api/... est traité
// directement dans le téléphone, avec le même code que le serveur (api.js),
// et les ajouts sont rangés dans la mémoire de l'appareil (IndexedDB).
'use strict';
(function(){
  const DB_NAME='repere-carnet',STORE='objets';
  let dbPromise;
  function db(){
    if(!dbPromise)dbPromise=new Promise((ok,ko)=>{
      const r=indexedDB.open(DB_NAME,1);
      r.onupgradeneeded=()=>r.result.createObjectStore(STORE);
      r.onsuccess=()=>ok(r.result);
      r.onerror=()=>ko(r.error||Error('Mémoire de l’appareil indisponible.'));
    });
    return dbPromise;
  }
  function tx(mode,fn){
    return db().then(d=>new Promise((ok,ko)=>{
      const t=d.transaction(STORE,mode),s=t.objectStore(STORE);let out;
      Promise.resolve(fn(s,v=>{out=v;})).catch(ko);
      t.oncomplete=()=>ok(out);t.onerror=()=>ko(t.error);t.onabort=()=>ko(t.error||Error('Opération annulée.'));
    }));
  }
  const req=r=>new Promise((ok,ko)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>ko(r.error);});
  const newEtag=()=>Date.now().toString(36)+Math.random().toString(36).slice(2);

  // Imitation locale du stockage R2 utilisé par le serveur (get / put / list).
  const BUCKET={
    get:k=>tx('readonly',async(s,set)=>{const x=await req(s.get(k));set(x?{etag:x.etag,json:async()=>JSON.parse(x.body)}:null);}),
    put:(k,body,o={})=>tx('readwrite',async(s,set)=>{
      const old=await req(s.get(k)),c=o.onlyIf;
      if(c&&c.etagMatches&&(!old||old.etag!==c.etagMatches)){set(null);return;}
      if(c&&c.etagDoesNotMatch==='*'&&old){set(null);return;}
      const item={body:String(body),etag:newEtag()};await req(s.put(item,k));set({etag:item.etag});
    }),
    list:({prefix})=>tx('readonly',async(s,set)=>{
      const keys=await req(s.getAllKeys());
      set({objects:keys.filter(k=>typeof k==='string'&&k.startsWith(prefix)).sort().map(key=>({key})),truncated:false});
    })
  };

  let apiModule;
  const loadApi=()=>apiModule||(apiModule=import('./api.js'));
  const realFetch=window.fetch.bind(window);
  window.fetch=async function(input,init={}){
    const raw=typeof input==='string'?input:(input&&input.url)||'';
    if(!/^\/api\//.test(raw)&&!/\/api\//.test(new URL(raw,location.href).pathname))return realFetch(input,init);
    const path=new URL(raw,location.href).pathname.replace(/^.*?(\/api\/)/,'$1');
    const headers=new Headers(init.headers||{});headers.set('oai-authenticated-user-id','iphone');headers.delete('Origin');
    const method=(init.method||'GET').toUpperCase();
    const request=new Request(location.origin+path,{method,headers,body:['GET','HEAD'].includes(method)?undefined:init.body});
    const {api}=await loadApi();
    return api(request,{BUCKET});
  };

  // Demande à l'iPhone de ne pas effacer ces données.
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch(e){}
})();
