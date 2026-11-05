// Repère — version iPhone : sauvegarde du carnet terrain vers iCloud Drive (ou Fichiers)
// et rappel quand la dernière sauvegarde date de plus de 7 jours.
// Chargé après app.js : remplace la fonction download() et complète render().
'use strict';
(function(){
  const KEY='repere-derniere-sauvegarde',DAYS=7;
  const last=()=>{try{return Number(localStorage.getItem(KEY))||0;}catch(e){return 0;}};
  const mark=()=>{try{localStorage.setItem(KEY,String(Date.now()));}catch(e){}};
  const fmt=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});

  function blobDownload(text,name){
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type:'application/json'}));a.download=name;
    document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
  }
  // Ouvre la feuille de partage de l'iPhone (« Enregistrer dans Fichiers » → iCloud Drive).
  async function share(data,name){
    const text=JSON.stringify(data,null,2);
    const isBackup=data&&Array.isArray(data.notes)&&Array.isArray(data.history);
    try{
      const file=new File([text],name,{type:'application/json'});
      if(navigator.canShare&&navigator.canShare({files:[file]})){
        await navigator.share({files:[file],title:name});
        if(isBackup)mark();return true;
      }
    }catch(e){if(e&&e.name==='AbortError')return false;}
    blobDownload(text,name);if(isBackup)mark();return true;
  }
  window.download=(data,name)=>{share(data,name).then(()=>{if(typeof render==='function')render();});};
  try{download=window.download;}catch(e){}

  function banner(){
    const box=document.getElementById('main');if(!box)return;
    const old=document.getElementById('rappel-sauvegarde');if(old)old.remove();
    let count=0;try{count=Array.isArray(notes)?notes.length:0;}catch(e){}
    const v=(()=>{try{return view;}catch(e){return '';}})();
    const t=last(),late=!t||Date.now()-t>DAYS*864e5;
    if(v==='notes'||(late&&count>0&&v==='home')){
      const d=document.createElement('div');d.id='rappel-sauvegarde';
      d.style.cssText='border:1px solid '+(late&&count?'#d9a441':'var(--line)')+';background:'+(late&&count?'#fff6e0':'#fffef9')+';border-radius:16px;padding:14px 16px;margin:0 0 24px';
      const p=document.createElement('p');p.style.margin='0 0 10px';
      p.textContent=(t?'Dernière sauvegarde du carnet : '+fmt(t)+'.':'Le carnet n’a encore jamais été sauvegardé.')+
        (late&&count?' Sauvegardez-le dans iCloud Drive pour ne rien perdre si vous changez ou perdez votre iPhone.':' Le carnet n’est enregistré que dans cet iPhone.');
      const b=document.createElement('button');b.type='button';b.className='btn btn-primary';b.textContent='Sauvegarder dans iCloud Drive';
      const m=document.createElement('p');m.className='muted';m.style.margin='8px 0 0';
      m.textContent='Dans la fenêtre qui s’ouvre : « Enregistrer dans Fichiers » → iCloud Drive. Pour récupérer le carnet sur un autre iPhone : Terrain → importer ce fichier.';
      // La sauvegarde est préparée à l'avance pour que l'iPhone accepte d'ouvrir la fenêtre de partage au toucher.
      let ready=null;fetch('/api/backup').then(r=>r.json()).then(x=>{ready=x;}).catch(()=>{});
      b.onclick=async()=>{
        b.disabled=true;
        try{const data=ready||await (await fetch('/api/backup')).json();
          if(!Array.isArray(data.notes))throw Error(data.error||'Sauvegarde impossible.');
          await share(data,'Repere-sauvegarde-'+new Date().toISOString().slice(0,10)+'.json');
        }catch(e){m.textContent='Aucune sauvegarde créée : '+e.message;}
        b.disabled=false;banner();
      };
      d.append(p,b,m);box.insertBefore(d,box.children[1]||null);
    }
  }
  const original=render;
  window.render=function(){const r=original.apply(this,arguments);try{banner();}catch(e){}return r;};
  try{render=window.render;}catch(e){}
  // Le carnet se charge après l'affichage : on remet le rappel à jour une fois chargé.
  const originalLoad=loadNotes;
  window.loadNotes=async function(){const r=await originalLoad.apply(this,arguments);try{banner();}catch(e){}return r;};
  try{loadNotes=window.loadNotes;}catch(e){}
  banner();
  setTimeout(()=>{try{banner();}catch(e){}},1500);
})();
