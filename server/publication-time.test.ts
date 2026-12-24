import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { createSession } from './auth.js';
import { mondayOf } from './schedule.js';
const week=mondayOf(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date()));

test('timed slots distinguish morning/evening posts, preserve actual times, and pause without deleting content',async()=>{
 const db=openDb(':memory:');
 try {
 db.prepare("INSERT INTO users(id,email,password_hash) VALUES('u','u@example.com','hash')").run();
 const app=createApp(db), cookie=`session=${createSession(db,'u')}`;
 const req=(path:string,body?:unknown,method='POST')=>app.request('/api'+path,{method:body?method:'GET',headers:{cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
 const slots=[{id:'am',weekday:1,platform:'LinkedIn',format:'post',label:'Morning',time:'09:00'},{id:'pm',weekday:1,platform:'LinkedIn',format:'post',label:'Evening',time:'18:30'}];
 const save=(s=slots,enabled=true)=>req('/schedule-template',{effective_from:week,slots:s,enabled},'PUT');
 assert.equal((await save()).status,200);
 for (const time of ['24:00','20:60','9:00',123,'12:00Z']) assert.equal((await req('/schedule-template',{effective_from:week,slots:[{...slots[0],time}]},'PUT')).status,400);
 const video={title:'Post',planned_date:week,platform:'LinkedIn',format:'post',status:'planned',fee_minor:0,currency:'USD'};
 const first=await req('/publications',{...video,slot_id:'am'});assert.equal(first.status,201);const firstId=(await first.json()).id;
 const second=await req('/publications',{...video,planned_time:'18:30'});assert.equal(second.status,201);const secondId=(await second.json()).id;
 const read=(id:string)=>db.prepare('SELECT * FROM publications WHERE id=?').get(id) as Record<string,unknown>;
 assert.equal(read(firstId).planned_time,'09:00');assert.equal(read(secondId).slot_id,'pm');
 assert.equal((await req('/publications',{...video,planned_time:'18:30'})).status,409);
 const extra={...video,planned_time:'18:30',allow_extra:true,title:'Another post'};
 const additional=await req('/publications',extra);
 assert.equal(additional.status,201);
 const extraId=(await additional.json()).id;
 assert.equal(read(extraId).slot_id,null);
 assert.equal((await req('/publications',{...extra,slot_id:'pm'})).status,409);
 assert.equal((await req('/publications/'+extraId,{...extra,title:'Edited'},'PATCH')).status,200);
 assert.equal(read(secondId).title,'Post');
 assert.equal((await app.request('/api/publications/'+extraId,{headers:{cookie},method:'DELETE'})).status,200);
 assert.ok(read(extraId).deleted_at);
 assert.equal(read(secondId).deleted_at,null);
 const unspecified=await req('/publications',video);assert.equal(unspecified.status,201);const unspecifiedId=(await unspecified.json()).id;
 assert.equal(read(unspecifiedId).slot_id,null);assert.equal(read(unspecifiedId).planned_time,null);
 assert.equal((await req('/publications',{...video,planned_time:'25:00'})).status,400);
 assert.equal((await req('/publications',{...video,published_time:'now'})).status,400);
 const published={...video,slot_id:'am',planned_time:'09:00',status:'published',published_date:week,published_time:'09:12'};
 assert.equal((await req('/publications/'+firstId,published,'PATCH')).status,200);
 assert.equal(read(firstId).published_time,'09:12');
 assert.equal((await req('/publications/'+firstId,{...video,slot_id:'am',status:'published'},'PATCH')).status,200);
 assert.equal(read(firstId).published_time,'09:12');assert.equal(read(firstId).planned_time,'09:00');
 const before=read(firstId);
 assert.equal((await save([{...slots[0]!,time:'10:00'},slots[1]!])).status,200);assert.deepEqual(read(firstId),before);
 assert.equal((await save(slots,false)).status,200);
 const paused=await(await req(`/schedule?week=${week}`)).json();assert.equal(paused.enabled,false);assert.equal(paused.slots.length,0);assert.equal(paused.publications.length,3);
 assert.equal((await(await req('/available?platform=LinkedIn&format=post')).json()).slots.length,0);
 const draft=await(await req(`/schedule-template?date=${week}`)).json();assert.equal(draft.enabled,false);assert.equal(draft.slots[1].time,'18:30');
 assert.equal((await save()).status,200);assert.equal((await(await req(`/schedule?week=${week}`)).json()).slots.length,2);
 assert.equal((await req('/publications/'+firstId,{...published,planned_time:null,published_time:null},'PATCH')).status,200);
 assert.equal(read(firstId).published_time,null);assert.equal(read(firstId).planned_time,null);
 } finally { db.close(); }
});

test('schema 7 upgrade preserves all existing records, adds unknown times, and is safe to reopen',t=>{
 const dir=mkdtempSync(join(tmpdir(),'spawn-time-upgrade-'));t.after(()=>rmSync(dir,{recursive:true,force:true}));const file=join(dir,'db.sqlite');
 const db=openDb(file);
 db.prepare("INSERT INTO publications(id,title,platform,format,planned_date,status,currency,fee_minor) VALUES('p','Original','YouTube','long',?,'published','USD',25000)").run(week);
 db.prepare("INSERT INTO transactions(id,kind,amount_minor,currency,occurred_on) VALUES('t','income',25000,'USD',?)").run(week);
 db.prepare("INSERT INTO schedule_revisions(id,effective_from,slots_json) VALUES('r',?,'[]')").run(week);
 db.exec('ALTER TABLE publications DROP COLUMN planned_time; ALTER TABLE publications DROP COLUMN published_time; ALTER TABLE schedule_slots DROP COLUMN time; ALTER TABLE content_profiles DROP COLUMN schedule_enabled; PRAGMA user_version=7');
 const originals=db.prepare('SELECT * FROM publications').all(),money=db.prepare('SELECT * FROM transactions').all(),revisions=db.prepare('SELECT * FROM schedule_revisions').all();db.close();
 for(let i=0;i<2;i++){
  const upgraded=openDb(file);assert.equal(upgraded.pragma('user_version',{simple:true}),9);
  const p=upgraded.prepare('SELECT * FROM publications').get() as Record<string,unknown>;
  assert.equal(p.planned_time,null);assert.equal(p.published_time,null);delete p.planned_time;delete p.published_time;assert.deepEqual(p,originals[0]);
  assert.deepEqual(upgraded.prepare('SELECT * FROM transactions').all(),money);assert.deepEqual(upgraded.prepare('SELECT * FROM schedule_revisions').all(),revisions);
  assert.equal(upgraded.pragma('integrity_check',{simple:true}),'ok');assert.deepEqual(upgraded.pragma('foreign_key_check'),[]);upgraded.close();
 }
});
