import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { createSession } from './auth.js';

function setup() {
 const db=openDb(':memory:');db.prepare("INSERT INTO users(id,email,password_hash) VALUES('u','test@example.com','hash')").run();
 const app=createApp(db),cookie=`session=${createSession(db,'u')}`;
 const request=(path:string,body?:unknown,method=body?'POST':'GET')=>app.request('/api/correspondence'+path,{method,headers:{cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 return {db,app,request};
}
test('correspondence authenticates, stores drafts separately, searches text and archives/restores without deleting',async()=>{
 const {db,app,request:r}=setup();try{
 assert.equal((await app.request('/api/correspondence')).status,401);
 assert.deepEqual((await(await r('')).json()).threads,[]);
 const t={subject:'Video iş birliği',contact_email:'sponsor@example.com',status:'needs_reply',follow_up_on:'2026-12-12',summary:'İlk görüşme'};
 const create=await r('',t);assert.equal(create.status,201);const {id}=await create.json();
 const draft=await r(`/${id}/messages`,{kind:'draft',body:'Yanıt taslağı – fiyat teklifimiz'});assert.equal(draft.status,201);const mid=(await draft.json()).id;
 const incoming=await r(`/${id}/messages`,{kind:'incoming',body:'E-posta geçmişi',occurred_at:'2026-12-10T15:00:00+03:00'});assert.equal(incoming.status,201);
 let d=await(await r('/'+id)).json();assert.equal(d.messages.find((m:{kind:string})=>m.kind==='incoming').occurred_at,'2026-12-10T12:00:00.000Z');
 assert.equal((await(await r('?q='+encodeURIComponent('fiyat'))).json()).threads.length,1);
 assert.equal((await(await r('')).json()).threads[0].draft_count,1);
 assert.equal((await r(`/${id}/messages/${mid}`,{kind:'outgoing',body:'Gönderildi'},'PATCH')).status,400);
 assert.equal((await r(`/${id}/messages/${mid}`,{kind:'outgoing',body:'Gönderildi',occurred_at:'2026-12-10T16:00:00+03:00'},'PATCH')).status,200);
 assert.equal((await(await r('')).json()).threads[0].draft_count,0);
 const second=(await(await r('',{subject:'Başka konuşma'})).json()).id;
 assert.equal((await r(`/${second}/messages/${mid}`,{kind:'draft',body:'Yanlış konuşma'},'PATCH')).status,404);
 assert.equal((await r(`/${id}/messages/${mid}/visibility`,{hidden:true},'PATCH')).status,200);
 d=await(await r('/'+id)).json();assert.ok(d.messages.find((m:{id:string})=>m.id===mid).deleted_at);
 assert.equal((await r(`/${id}/messages/${mid}/visibility`,{hidden:false},'PATCH')).status,200);
 assert.equal((await r(`/${id}/archive`,{archived:true},'PATCH')).status,200);
 assert.equal((await(await r('/'+id)).json()).thread.archived,1);
 assert.equal((await r(`/${id}/archive`,{archived:false},'PATCH')).status,200);
 assert.equal((await r('/'+id,{...t,status:'waiting',source_url:'javascript:alert(1)'},'PATCH')).status,400);
 assert.equal((await r('/'+id,{...t,status:'waiting'},'PATCH')).status,200);
 assert.equal((await(await r('/'+id)).json()).thread.status,'waiting');
 }finally{db.close();}
});
test('Mailpipe import is atomic, additive and idempotent, including export round trips',async()=>{
 const {db,request:r}=setup();try{
 const payload={version:1,threads:[{thread:{external_id:'gmail:thread-1',subject:'Mailpipe',summary:'Özet'},messages:[{external_id:'gmail:msg-1',kind:'incoming',body:'hello <script>alert(1)</script>',occurred_at:'2026-12-10T09:00:00Z'}]}]};
 assert.deepEqual(await(await r('/import',payload)).json(),{created:1,messages:1,skipped:0});
 assert.deepEqual(await(await r('/import',payload)).json(),{created:0,messages:0,skipped:2});
 const id=(await(await r('')).json()).threads[0].id;
 await r('/'+id,{subject:'Kullanıcının düzenlediği konu',summary:'Elle güncellenmiş özet'},'PATCH');
 await r(`/${id}/messages`,{kind:'draft',body:'Manuel taslak'});
 const exported=await(await r('/export')).json();
 assert.equal((await r('/import',exported)).status,200);
 assert.equal((await(await r('/'+id)).json()).messages.length,2);
 assert.equal((await(await r('/'+id)).json()).thread.summary,'Elle güncellenmiş özet');
 const invalid={version:1,threads:[{thread:{external_id:'new-1',subject:'Geçerli'},messages:[]},{thread:{external_id:'new-2',subject:'Geçersiz'},messages:[{kind:'draft',body:'external_id eksik'}]}]};
 assert.equal((await r('/import',invalid)).status,400);
 assert.equal((await(await r('')).json()).threads.length,1);
 const other=setup();try{assert.equal((await other.request('/import',exported)).status,200);assert.equal((await(await other.request('')).json()).threads.length,1);}finally{other.db.close();}
 }finally{db.close();}
});
test('schema 8 upgrade adds an empty mail area and preserves business records on reopen',t=>{
 const dir=mkdtempSync(join(tmpdir(),'yayvio-mail-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const file=join(dir,'test.db');
 const db=openDb(file);db.prepare("INSERT INTO users(id,email,password_hash) VALUES('u','test@example.com','hash')").run();
 db.prepare("INSERT INTO sponsors(id,slug,name) VALUES('s','s','Existing sponsor')").run();
 db.prepare("INSERT INTO publications(id,title,platform,format,planned_date,status,currency,fee_minor,sponsor_id) VALUES('p','Existing video','YouTube','long','2026-12-10','published','USD',10000,'s')").run();
 db.prepare("INSERT INTO transactions(id,sponsor_id,kind,amount_minor,currency,occurred_on) VALUES('t','s','income',10000,'USD','2026-12-10')").run();
 db.prepare("INSERT INTO schedule_revisions(id,profile_id,effective_from,slots_json) VALUES('r','default','2026-12-07','[]')").run();
 const tables=['users','sponsors','publications','transactions','content_profiles','schedule_revisions','workspace_settings'];
 const before=Object.fromEntries(tables.map(table=>[table,db.prepare(`SELECT * FROM ${table}`).all()]));
 db.exec('DROP TABLE mail_messages; DROP TABLE mail_threads; PRAGMA user_version=8');db.close();
 for(let i=0;i<2;i++){const upgraded=openDb(file);assert.equal(upgraded.pragma('user_version',{simple:true}),9);for(const table of tables)assert.deepEqual(upgraded.prepare(`SELECT * FROM ${table}`).all(),before[table]);assert.equal((upgraded.prepare('SELECT COUNT(*) AS n FROM mail_threads').get() as {n:number}).n,0);assert.equal(upgraded.pragma('integrity_check',{simple:true}),'ok');assert.deepEqual(upgraded.pragma('foreign_key_check'),[]);upgraded.close();}
});
