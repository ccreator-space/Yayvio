import test from 'node:test';
import assert from 'node:assert/strict';
import { calendarEntries, calendarTime } from '../src/calendar-view.js';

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
