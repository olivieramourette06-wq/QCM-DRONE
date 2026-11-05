import {CATALOG} from './catalog.js';
const json=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const validId=id=>typeof id==='string'&&/^[a-zA-Z0-9_-]{1,100}$/.test(id);
function valid(n){
 if(!n||typeof n!=='object'||Array.isArray(n)||!validId(n.id)||!['reponse','objection','situation'].includes(n.type))return false;
 if(typeof n.words!=='string'||!n.words.trim()||n.words.length>30000||typeof n.reply!=='string'||n.reply.length>30000||typeof n.node!=='string'||!n.node||n.node.length>160)return false;
 if(n.archiveText!==undefined&&(typeof n.archiveText!=='string'||n.archiveText.length>1000000))return false;
 if(n.profile!==undefined&&(typeof n.profile!=='string'||n.profile.length>60))return false;
 if(n.target==='archive')return !n.next&&!n.signal;
 const node=Object.hasOwn(CATALOG,n.target)&&Object.hasOwn(CATALOG[n.target],n.node)?CATALOG[n.target][n.node]:null;if(!Array.isArray(node))return false;
 return !n.next?!n.signal:node.some(c=>c.next===n.next&&(c.signal||'')===(n.signal||''));
}
const same=(a,b)=>['target','profile','node','type','words','reply','next','signal','archiveText','deletedAt'].every(k=>(a[k]??'')===(b[k]??''));
const hash=async s=>[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)))].map(b=>b.toString(16).padStart(2,'0')).join('');
export async function api(request,env){
 const url=new URL(request.url),user=request.headers.get('oai-authenticated-user-id');
 if(!user)return json({error:'Connectez-vous à votre espace privé pour accéder aux ajouts.'},401);
 if(!env.BUCKET)return json({error:'Le stockage distant est indisponible.'},503);
 if(request.method!=='GET'){const origin=request.headers.get('Origin');if(origin&&origin!==url.origin)return json({error:'Origine refusée.'},403);}
 const owner=await hash(user),prefix='repere/v2/'+owner+'/',hp='repere/history/'+owner+'/',bucket=env.BUCKET;
 const read=async id=>{const o=await bucket.get(prefix+id+'.json');return o?{item:await o.json(),etag:o.etag}:null;};
 const list=async pre=>{let cursor,rows=[];do{const r=await bucket.list({prefix:pre,cursor,limit:500});for(const o of r.objects){const v=await bucket.get(o.key);if(!v)throw Error('Lecture interrompue');rows.push(await v.json());}cursor=r.truncated?r.cursor:undefined;}while(cursor);return rows;};
 const put=async(id,n,etag)=>bucket.put(prefix+id+'.json',JSON.stringify(n),{httpMetadata:{contentType:'application/json'},onlyIf:etag?{etagMatches:etag}:{etagDoesNotMatch:'*'}});
 const history=async n=>{const body=JSON.stringify(n);await bucket.put(hp+n.id+'/'+await hash(body)+'.json',body,{httpMetadata:{contentType:'application/json'}});};
 const clean=n=>{const now=new Date().toISOString();return {id:n.id,target:n.target,...(n.profile?{profile:n.profile}:{}),node:n.node,type:n.type,words:n.words.trim(),reply:n.reply,next:n.next||'',signal:n.signal||'',...(n.archiveText!==undefined?{archiveText:n.archiveText}:{}),createdAt:typeof n.createdAt==='string'&&!isNaN(Date.parse(n.createdAt))?n.createdAt:now,updatedAt:typeof n.updatedAt==='string'&&!isNaN(Date.parse(n.updatedAt))?n.updatedAt:now,revision:Number.isSafeInteger(n.revision)&&n.revision>=0?n.revision:0,deletedAt:typeof n.deletedAt==='string'&&!isNaN(Date.parse(n.deletedAt))?n.deletedAt:null};};
 try{
  if(request.method==='GET'&&url.pathname==='/api/notes'){const all=await list(prefix);all.sort((a,b)=>(a.createdAt||'').localeCompare(b.createdAt||''));return json({notes:all.filter(n=>!n.deletedAt),trash:all.filter(n=>n.deletedAt)});}
  if(request.method==='GET'&&url.pathname==='/api/backup')return json({version:3,exportedAt:new Date().toISOString(),notes:await list(prefix),history:await list(hp)});
  const match=url.pathname.match(/^\/api\/notes\/([a-zA-Z0-9_-]{1,100})(?:\/(history|restore))?$/);
  if(match&&match[2]==='history'&&request.method==='GET'){const versions=await list(hp+match[1]+'/');versions.sort((a,b)=>(b.revision||0)-(a.revision||0));return json({versions});}
  if(!['POST','PUT','DELETE'].includes(request.method))return json({error:'Route inconnue.'},404);
  if(Number(request.headers.get('content-length'))>12000000)return json({error:'Fichier supérieur à 12 Mo.'},413);
  const raw=await request.text();if(raw.length>12000000)return json({error:'Fichier supérieur à 12 Mo.'},413);let n;try{n=JSON.parse(raw);}catch{return json({error:'JSON invalide.'},400);}
  if(url.pathname==='/api/import'&&request.method==='POST'){
   if(!n||!Array.isArray(n.notes)||!Array.isArray(n.history)||n.notes.length>5000||n.history.length>20000||!n.notes.every(valid)||!n.history.every(valid)||new Set(n.notes.map(x=>x.id)).size!==n.notes.length)return json({error:'Sauvegarde invalide : vérifiez les textes, les cibles, les questions et les branches. Aucun ajout importé.'},400);
   const result={added:0,identical:0,conflicts:[],failed:[],history:0};
   for(const row of n.notes){try{const old=await read(row.id),item=clean(row);if(old){if(same(old.item,item))result.identical++;else result.conflicts.push({id:row.id,words:row.words});}else if(await put(row.id,item)){result.added++;}else result.conflicts.push({id:row.id,words:row.words});}catch{result.failed.push({id:row.id,error:'Stockage non confirmé. Réimportez le fichier.'});}}
   for(const row of n.history){try{await history(clean(row));result.history++;}catch{result.failed.push({id:row.id,error:'Version historique non confirmée.'});}}
   return json(result);
  }
  if(url.pathname==='/api/notes'&&request.method==='POST'){
   if(!valid(n))return json({error:'Vérifiez les textes, la cible, la question et la branche.'},400);const old=await read(n.id);
   if(old)return same(old.item,clean(n))?json({entry:old.item}):json({error:'Cet identifiant existe déjà avec un contenu différent. Actualisez les ajouts.'},409);
   const entry={...clean(n),revision:0};if(!await put(n.id,entry))return json({error:'Ajout déjà modifié. Actualisez les ajouts.'},409);return json({entry},201);
  }
  if(match){const old=await read(match[1]);if(!old)return json({error:'Ajout introuvable.'},404);
   if(n.expectedRevision!==(old.item.revision||0))return json({error:'Cet ajout a changé depuis son ouverture. Actualisez avant de le modifier ; votre brouillon est conservé.'},409);
   let entry;
   if(request.method==='PUT'&&!match[2]){if(n.id!==match[1]||!valid(n))return json({error:'Cible, question ou contenu invalide.'},400);entry={...clean(n),createdAt:old.item.createdAt};}
   else if(request.method==='DELETE'&&!match[2])entry={...old.item,deletedAt:new Date().toISOString()};
   else if(request.method==='POST'&&match[2]==='restore')entry={...old.item,deletedAt:null};
   else return json({error:'Route inconnue.'},404);
   entry={...entry,updatedAt:new Date().toISOString(),revision:(old.item.revision||0)+1};await history(old.item);
   if(!await put(entry.id,entry,old.etag))return json({error:'Modification concurrente. Actualisez avant de réessayer ; votre brouillon est conservé.'},409);
   return json({entry});
  }
  return json({error:'Route inconnue.'},404);
 }catch{return json({error:'Le stockage n’a pas confirmé cette opération. Votre brouillon est conservé ; réessayez.'},503);}
}
