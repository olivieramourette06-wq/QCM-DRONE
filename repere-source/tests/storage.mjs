import assert from 'node:assert/strict';import {api} from '../worker/api.js';
function storage(){let map=new Map(),seq=0;return {map,put:async(k,v,o={})=>{const old=map.get(k),c=o.onlyIf;if(c?.etagMatches&&old?.etag!==c.etagMatches)return null;if(c?.etagDoesNotMatch==='*'&&old)return null;const item={body:v,etag:String(++seq)};map.set(k,item);return item;},get:async k=>{const x=map.get(k);return x?{etag:x.etag,json:async()=>JSON.parse(x.body)}:null;},list:async({prefix})=>({objects:[...map.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false})};}
let env={BUCKET:storage()};const call=async(path='/api/notes',method='GET',body,user='owner',origin='https://repere.test')=>{const r=await api(new Request('https://repere.test'+path,{method,headers:{...(user?{'oai-authenticated-user-id':user}:{}),Origin:origin},...(body?{body:JSON.stringify(body)}:{})}),env);return {status:r.status,data:await r.json()};};
assert.equal((await call('/api/notes','GET',null,null)).status,401);
const n={id:'a',target:'cooperative',node:'suiviObstacle',type:'reponse',words:'Les photos ne sont pas repérées.',reply:'Quels repères vous seraient utiles ?',next:'suiviRythme',signal:'suivi'};
assert.equal((await call('/api/notes','POST',{...n,node:'missing'})).status,400);
assert.equal((await call('/api/notes','POST',n)).status,201);assert.equal((await call('/api/notes','POST',n)).status,200);
assert.equal((await call('/api/notes','GET',null,'other')).data.notes.length,0);
assert.equal((await call('/api/notes','POST',n,'owner','https://evil.test')).status,403);
let r=await call('/api/notes/a','PUT',{...n,words:'Texte corrigé',expectedRevision:0});assert.equal(r.status,200);assert.equal(r.data.entry.revision,1);
assert.equal((await call('/api/notes/a','PUT',{...n,expectedRevision:0})).status,409);
assert.equal((await call('/api/notes/a','DELETE',{expectedRevision:1})).status,200);
r=await call();assert.equal(r.data.notes.length,0);assert.equal(r.data.trash.length,1);
assert.equal((await call('/api/notes/a/restore','POST',{expectedRevision:2})).status,200);
assert.equal((await call('/api/notes/a/history')).data.versions.length,3);
const large={id:'old',target:'archive',node:'Ancienne fiche',type:'situation',words:'Archive',reply:'Fiche intégrale',next:'',signal:'',archiveText:'x'.repeat(12000)};
assert.equal((await call('/api/notes','POST',large)).status,201);
const backup=(await call('/api/backup')).data;assert.equal(backup.notes.length,2);assert.equal(backup.history.length,3);
env={BUCKET:storage()};r=await call('/api/import','POST',{notes:[...backup.notes,{...n,id:'bad',node:'inconnu'}],history:[]});assert.equal(r.status,400);assert.equal(env.BUCKET.map.size,0);
r=await call('/api/import','POST',backup);assert.equal(r.status,200);assert.equal(r.data.added,2);assert.equal(r.data.history,3);
r=await call('/api/import','POST',backup);assert.equal(r.data.identical,2);assert.equal(r.data.added,0);
const restored=(await call('/api/backup')).data;assert.equal(restored.notes.find(n=>n.id==='old').archiveText.length,12000);assert.deepEqual(restored.history,backup.history.map(n=>({...n,updatedAt:n.updatedAt||n.createdAt,revision:n.revision||0,deletedAt:n.deletedAt||null})));
r=await call('/api/import','POST',{notes:[n],history:[]});assert.equal(r.data.conflicts.length,1);assert.equal((await call()).data.notes.find(n=>n.id==='a').words,'Texte corrigé');
// A read failure must not produce a partial, apparently successful backup.
const normal=env.BUCKET.get;env.BUCKET.get=async()=>{throw Error('offline');};assert.equal((await call('/api/backup')).status,503);env.BUCKET.get=normal;
console.log('PASS: identity isolation, validation, conditional revisions, trash, history, complete backup/restore, conflict reporting, untruncated archive, failed backup.');
