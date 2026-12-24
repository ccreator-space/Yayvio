import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarEntries, calendarTime, groupDay } from '../src/calendar-view.js';

const slot = { id: 'slot', date: '2026-12-07', platform: 'YouTube', format: 'long', label: 'Uzun video', time: '17:00' };
const item = { id: 'video', slot_id: 'slot', planned_date: slot.date, planned_time: '09:00', platform: 'YouTube', format: 'long', title: 'İlk içerik', status: 'planned', sponsor_name: 'Örnek Marka' };
const filter = { day: slot.date, platform: 'all', status: 'all', query: '', showTemplates: true };

test('calendar preserves unslotted, revised-format and multiple publications while matching a template only once', () => {
  const items = [item, { ...item, id: 'second' }, { ...item, id: 'short', format: 'short' }, { ...item, id: 'extra', slot_id: null }];
  const rows = calendarEntries([slot], items, filter);
  assert.deepEqual(rows.map(r => r.item?.id), ['video', 'second', 'short', 'extra']);
  assert.equal(rows.filter(r => r.slot).length, 1);
});

test('calendar filters templates, platform, published status and Turkish case without changing records', () => {
  const items = [item, { ...item, id: 'published', platform: 'Instagram', status: 'published' }, { ...item, id: 'cancelled', status: 'cancelled' }];
  const before = structuredClone(items);
  assert.equal(calendarEntries([slot], [], { ...filter, showTemplates: false }).length, 0);
  assert.equal(calendarEntries([slot], [], { ...filter, status: 'published' }).length, 0);
  assert.deepEqual(calendarEntries([slot], items, { ...filter, platform: 'Instagram', status: 'published', query: 'İLK' }).map(r => r.item?.id), ['published']);
  assert.equal(calendarEntries([], items, { ...filter, query: 'örnek' }).length, 2);
  assert.deepEqual(items, before);
});

test('calendar keeps unknown publication times unknown and sorts them after known times', () => {
  const unknown = { ...item, planned_time: null };
  assert.equal(calendarTime({ item: unknown, slot }), null);
  assert.equal(calendarTime({ slot }), '17:00');
  const rows = calendarEntries([slot], [unknown, { ...item, id: 'early', slot_id: null }], filter);
  assert.deepEqual(rows.map(r => r.item?.id), ['early', 'video']);
});


test('social groups separate comments from posts within the filtered day and leave videos alone', () => {
  const comments = Array.from({length: 6}, (_, i) => ({
    ...item, platform: 'X', id: 'c'+i, slot_id: null, title: i ? 'Yanıt metni' : 'X yorumu: ilk yanıt',
    format: i ? 'comment' : 'other', status: i === 5 ? 'planned' : 'published',
  }));
  const posts = ['X','Reddit','LinkedIn'].flatMap(platform => ['post','post','comment'].map((format,i) => ({
    ...item, platform, format, id: platform+i, slot_id: null, title: 'Alıntı + yorum'
  })));
  const items = [...comments, ...posts, item, {...item,id:'v2'}, {...comments[0]!,id:'old',planned_date:'2026-12-06'}];
  const before = structuredClone(items);
  const slots = [slot,{...slot, platform:'Reddit',format:'post',id:'empty'}];
  const cards = groupDay(filter.day, calendarEntries(slots,items,filter));
  const counts = cards.map(c => 'rows' in c ? [c.platform,c.kind,c.rows.length] : c.item?.id);
  assert.deepEqual(counts,['video',['X','comment',7],['X','post',2],['Reddit','post',3],['Reddit','comment',1],['LinkedIn','post',2],['LinkedIn','comment',1],'v2']);
  const filtered = groupDay(filter.day,calendarEntries(slots,items,{...filter,platform:'X',status:'published'}));
  assert.equal(filtered.length,1);
  assert.ok(filtered[0] && 'rows' in filtered[0]);
  assert.equal(filtered[0].rows.length,5);
  assert.deepEqual(items,before);
});
