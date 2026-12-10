import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { createSession } from './auth.js';
import { mondayOf } from './schedule.js';

test('Substack and LinkedIn articles/newsletters retain independent timed slots and existing records', async () => {
  const db = openDb(':memory:');
  try {
    db.prepare("INSERT INTO users(id,email,password_hash) VALUES('u','u@example.com','hash')").run();
    const app = createApp(db), cookie = `session=${createSession(db, 'u')}`;
    const req = (path: string, body?: unknown, method = 'POST') => app.request(`/api${path}`, {
      method: body ? method : 'GET', headers: { cookie, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined,
    });
    const week = mondayOf(new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Istanbul' }).format(new Date()));
    const date = (offset: number) => { const d = new Date(`${week}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + offset); return d.toISOString().slice(0, 10); };
    const slots = ['LinkedIn', 'Substack'].flatMap(platform => [
      { id: `${platform}-article`, weekday: 3, platform, format: 'article', label: 'Kişisel blog', time: '15:00' },
      { id: `${platform}-newsletter`, weekday: 0, platform, format: 'newsletter', label: 'Yazılım bülteni', time: '18:00' },
    ]);
    db.prepare("INSERT INTO publications(id,title,platform,format,planned_date,status,currency,fee_minor) VALUES('old','Existing video','YouTube','long',?,'published','USD',0)").run(week);
    const original = db.prepare("SELECT * FROM publications WHERE id='old'").get();
    assert.equal((await req('/profiles', { name: 'Writing', accounts: [{ platform: 'Substack', label: 'Personal', language: 'Türkçe', url: '' }] })).status, 201);
    assert.equal((await req('/schedule-template', { effective_from: week, slots, enabled: true }, 'PUT')).status, 200);
    assert.deepEqual(db.prepare("SELECT * FROM publications WHERE id='old'").get(), original);
    const template = await (await req(`/schedule-template?date=${week}`)).json();
    assert.equal(template.slots.length, 4);
    for (const slot of slots) {
      const publication = { title: slot.label, platform: slot.platform, format: slot.format, planned_date: date(slot.weekday === 0 ? 6 : 2), slot_id: slot.id, status: 'planned', fee_minor: 0, currency: 'USD' };
      const result = await req('/publications', publication);
      assert.equal(result.status, 201);
      const { id } = await result.json();
      const row = db.prepare('SELECT planned_time,slot_id FROM publications WHERE id=?').get(id) as { planned_time: string; slot_id: string };
      assert.equal(row.planned_time, slot.time);
      assert.equal(row.slot_id, slot.id);
      assert.equal((await req(`/publications/${id}`, { ...publication, status: 'published', published_date: publication.planned_date, published_time: slot.time }, 'PATCH')).status, 200);
    }
    const calendar = await (await req(`/schedule?week=${week}`)).json();
    assert.equal(calendar.publications.length, 5);
    assert.equal(calendar.publications.filter((p: { platform: string }) => p.platform === 'Substack').length, 2);
    assert.equal((await req('/schedule-template', { effective_from: week, slots: [{ ...slots[0], platform: 'Unknown' }] }, 'PUT')).status, 400);
    assert.equal(db.pragma('integrity_check', { simple: true }), 'ok');
  } finally { db.close(); }
});
