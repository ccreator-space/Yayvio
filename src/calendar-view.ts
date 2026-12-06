type CalendarSlot = { id: string; date: string; platform: string; format: string; label: string; time?: string | null };
type CalendarPublication = { id: string; slot_id: string | null; planned_date: string; planned_time: string | null; platform: string; format: string; title: string; status: string; sponsor_name?: string | null };
type CalendarRow<S extends CalendarSlot, P extends CalendarPublication> = { slot?: S; item?: P };
type CalendarFilter = { day: string; platform: string; status: string; query: string; showTemplates: boolean };

// A saved publication's unknown time must not inherit a subsequently edited template time.
export function calendarTime<S extends CalendarSlot, P extends CalendarPublication>({ item, slot }: CalendarRow<S, P>) {
  return item ? item.planned_time : slot?.time;
}

export function calendarEntries<S extends CalendarSlot, P extends CalendarPublication>(slots: S[], publications: P[], filter: CalendarFilter): CalendarRow<S, P>[] {
  const items = publications.filter(p => p.planned_date === filter.day && p.status !== 'cancelled');
  const rows: CalendarRow<S, P>[] = slots.filter(s => s.date === filter.day).map(slot => ({
    slot, item: items.find(p => p.slot_id === slot.id && p.platform === slot.platform && p.format === slot.format),
  }));
  const matched = new Set(rows.map(r => r.item?.id));
  rows.push(...items.filter(p => !matched.has(p.id)).map(item => ({ item })));
  return rows.filter(({ slot, item }) => {
    if (!item && (!filter.showTemplates || filter.status !== 'all')) return false;
    if (filter.platform !== 'all' && (item?.platform || slot?.platform) !== filter.platform) return false;
    if (filter.status !== 'all' && item?.status !== filter.status) return false;
    return `${item?.title || slot?.label || ''} ${item?.sponsor_name || ''}`.toLocaleLowerCase('tr').includes(filter.query.toLocaleLowerCase('tr'));
  }).sort((a, b) => (calendarTime(a) || '99:99').localeCompare(calendarTime(b) || '99:99'));
}
