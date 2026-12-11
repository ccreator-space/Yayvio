import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { createSession } from './auth.js';
import { addDays, mondayOf } from './schedule.js';

test('Reddit works in onboarding, profiles and the existing calendar without changing other platforms', async () => {
  const db = openDb(':memory:');
  try {
    db.prepare("INSERT INTO users(id,email,password_hash) VALUES('u','test@example.com','hash')").run();
    const app=createApp(db), cookie=`session=${createSession(db,'u')}`;
    const req=(path:string,body?:unknown,method=body?'POST':'GET')=>app.request('/api'+path,{method,headers:{cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined});
    const week=mondayOf(new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Istanbul'}).format(new Date()));
    const oldSlot={id:'existing-linkedin',weekday:1,platform:'LinkedIn',format:'post',label:'LinkedIn paylaşımı',time:'09:00'};
    assert.equal((await req('/onboarding',{workspace_name:'Test',slots:[oldSlot],sponsors:[],transactions:[],publications:[{title:'Reddit geçmişi',url:'https://www.reddit.com/r/example/comments/history/',platform:'Reddit',format:'post',planned_date:week,status:'published',currency:'TRY',fee_minor:0}]})).status,201);
    const initial=db.prepare('SELECT * FROM publications').all();
    const saved=await(await req(`/schedule-template?date=${week}`)).json();
    const redditSlot={id:'reddit-post',weekday:2,platform:'Reddit',format:'post',label:'Proje paylaşımı',time:'19:30'};
    assert.equal((await req('/schedule-template',{effective_from:week,enabled:true,slots:[...saved.slots,redditSlot]},'PUT')).status,200);
    assert.deepEqual(db.prepare('SELECT * FROM publications').all(),initial);
    const slots=(await(await req(`/schedule-template?date=${week}`)).json()).slots;
    assert.deepEqual(slots.filter((s:{platform:string})=>s.platform==='LinkedIn'),saved.slots);
    const data={title:'Projem için geri bildirim',platform:'Reddit',format:'post',slot_id:redditSlot.id,planned_date:addDays(week,1),status:'planned',currency:'TRY',fee_minor:0,notes:'r/IndieDev · Topluluk kurallarını kontrol et'};
    const created=await req('/publications',data);assert.equal(created.status,201);const {id}=await created.json();
    assert.equal((db.prepare('SELECT planned_time FROM publications WHERE id=?').get(id) as {planned_time:string}).planned_time,'19:30');
    assert.equal((await req(`/publications/${id}`,{...data,status:'published',published_date:addDays(week,1),published_time:'19:35',url:'https://www.reddit.com/r/example/comments/example/'},'PATCH')).status,200);
    const calendar=await(await req(`/schedule?week=${week}`)).json();assert.equal(calendar.publications.filter((p:{platform:string})=>p.platform==='Reddit').length,2);
    const profile={name:'Kişisel',accounts:[{platform:'Reddit',label:'Kişisel Reddit',language:'Türkçe',url:''}]};
    const added=await req('/profiles',profile);assert.equal(added.status,201);const pid=(await added.json()).id;
    assert.equal((await req(`/profiles/${pid}`,profile,'PATCH')).status,200);
    assert.equal(db.pragma('user_version',{simple:true}),9);
    assert.equal(db.pragma('integrity_check',{simple:true}),'ok');
  } finally { db.close(); }
});
