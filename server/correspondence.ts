import type { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';
import { validDate } from './schedule.js';

type App = Hono<{ Variables: { user: { id: string; email: string } } }>;
type ObjectValue = Record<string, unknown>;
const statuses = ['needs_reply', 'waiting', 'scheduled', 'closed'];
const kinds = ['incoming', 'outgoing', 'draft', 'note'];
function object(value: unknown): ObjectValue {
  if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error('Geçerli bir kayıt girin.');
  return value as ObjectValue;
}
function text(value: unknown, max: number, required = false): string {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string' || value.length > max || (required && !value.trim())) throw new Error(`Metin alanlarını kontrol edin (en fazla ${max} karakter).`);
  return value.trim();
}
function url(value: unknown): string {
  const result = text(value, 2000);
  if (result) { let parsed: URL; try { parsed = new URL(result); } catch { throw new Error('Geçerli kaynak bağlantısı girin.'); }
    if (!['https:', 'http:'].includes(parsed.protocol)) throw new Error('Bağlantı HTTP veya HTTPS olmalı.'); }
  return result;
}
function email(value: unknown): string { const result = text(value, 254); if (result && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result)) throw new Error('E-posta adresini kontrol edin.'); return result; }
function threadData(value: unknown, db: Db) {
  const b = object(value), status = text(b.status, 30) || 'needs_reply', priority = text(b.priority, 10) || 'normal';
  if (!statuses.includes(status) || !['normal', 'high'].includes(priority)) throw new Error('Yazışma durumu veya önceliği geçersiz.');
  const follow = text(b.follow_up_on, 10) || null;
  if (follow && !validDate(follow)) throw new Error('Takip tarihi geçersiz.');
  const sponsor = text(b.sponsor_id, 100) || null;
  if (sponsor && !db.prepare('SELECT 1 FROM sponsors WHERE id=?').get(sponsor)) throw new Error('Sponsor bulunamadı.');
  return { subject: text(b.subject, 240, true), contact_name: text(b.contact_name, 160), contact_email: email(b.contact_email), company: text(b.company, 160), sponsor_id: sponsor, status, priority, follow_up_on: follow, next_action: text(b.next_action, 1000), summary: text(b.summary, 10000), notes: text(b.notes, 20000), source_url: url(b.source_url) };
}
function messageData(value: unknown) {
  const b = object(value), kind = text(b.kind, 20);
  if (!kinds.includes(kind)) throw new Error('Mesaj türü geçersiz.');
  const date = text(b.occurred_at, 40) || null;
  if (date && (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/.test(date) || !Number.isFinite(Date.parse(date)))) throw new Error('Mesaj zamanı saat dilimiyle ISO 8601 biçiminde olmalı.');
  if (['incoming', 'outgoing'].includes(kind) && !date) throw new Error('Alınan veya gönderilen mesajın tarihini girin.');
  return { kind, author: text(b.author, 254), recipient: text(b.recipient, 1000), body: text(b.body, 100000, true), occurred_at: date ? new Date(date).toISOString() : null, external_id: text(b.external_id, 200) || null };
}
export function correspondenceRoutes(app: App, db: Db) {
  app.use('/api/correspondence/*', bodyLimit({ maxSize: 2_000_000 }));
  app.use('/api/correspondence', bodyLimit({ maxSize: 2_000_000 }));
  const exists = (id: string) => db.prepare('SELECT 1 FROM mail_threads WHERE id=?').get(id);
  const audit = (id: string, action: string, user: string) => db.prepare('INSERT INTO activity_log(id,user_id,entity,entity_id,action) VALUES(?,?,\'correspondence\',?,?)').run(randomUUID(), user, id, action);
  const insertThread = db.prepare(`INSERT INTO mail_threads(id,external_id,subject,contact_name,contact_email,company,sponsor_id,status,priority,follow_up_on,next_action,summary,notes,source_url)
    VALUES(@id,@external_id,@subject,@contact_name,@contact_email,@company,@sponsor_id,@status,@priority,@follow_up_on,@next_action,@summary,@notes,@source_url)`);
  const insertMessage = db.prepare(`INSERT INTO mail_messages(id,thread_id,kind,author,recipient,body,occurred_at,external_id) VALUES(@id,@thread_id,@kind,@author,@recipient,@body,@occurred_at,@external_id)`);
  const detail = (id: string) => ({ thread: db.prepare('SELECT t.*, s.name AS sponsor_name FROM mail_threads t LEFT JOIN sponsors s ON s.id=t.sponsor_id WHERE t.id=?').get(id), messages: db.prepare('SELECT * FROM mail_messages WHERE thread_id=? ORDER BY datetime(COALESCE(occurred_at,created_at)),created_at,id').all(id) });
  app.get('/api/correspondence', c => {
    const q = (c.req.query('q') || '').slice(0, 500).toLocaleLowerCase('tr');
    const rows = db.prepare(`SELECT t.*,s.name AS sponsor_name,
      (SELECT COUNT(*) FROM mail_messages m WHERE m.thread_id=t.id AND m.deleted_at IS NULL) AS message_count,
      (SELECT COUNT(*) FROM mail_messages m WHERE m.thread_id=t.id AND m.kind='draft' AND m.deleted_at IS NULL) AS draft_count,
      (SELECT GROUP_CONCAT(body,' ') FROM mail_messages m WHERE m.thread_id=t.id AND m.deleted_at IS NULL) AS search_body
      FROM mail_threads t LEFT JOIN sponsors s ON s.id=t.sponsor_id ORDER BY t.updated_at DESC,t.id`).all() as ObjectValue[];
    return c.json({ threads: rows.filter(r => !q || [r.subject,r.contact_name,r.contact_email,r.company,r.summary,r.notes,r.next_action,r.search_body].join(' ').toLocaleLowerCase('tr').includes(q)).map(({ search_body: _, ...r }) => r) });
  });
  app.get('/api/correspondence/export', c => c.json({ version: 1, exported_at: new Date().toISOString(), threads: (db.prepare('SELECT id FROM mail_threads ORDER BY created_at,id').all() as { id: string }[]).map(t => { const d=detail(t.id); return { ...d, messages:(d.messages as ObjectValue[]).map(m=>({...m,external_id:m.external_id||m.id})) }; }) }));
  app.post('/api/correspondence/import', async c => {
    try {
      const b = object(await c.req.json());
      if (b.version !== 1 || !Array.isArray(b.threads) || b.threads.length > 100) throw new Error('version: 1 ve en fazla 100 yazışma içeren threads dizisi gerekli.');
      const items = b.threads.map(raw => {
        const item = object(raw), thread = object(item.thread);
        if (!Array.isArray(item.messages) || item.messages.length > 200) throw new Error('Her yazışmada en fazla 200 mesaj olabilir.');
        const external = text(thread.external_id || thread.id, 200, true);
        return { data: threadData(thread, db), external, archived: thread.archived === 1 || thread.archived === true ? 1 : 0, messages: item.messages.map(rawMessage => {
          const m = object(rawMessage); return { data: messageData(m), deleted_at: m.deleted_at ? new Date().toISOString() : null };
        }) };
      });
      const result = db.transaction(() => {
        let created = 0, messages = 0, skipped = 0;
        for (const item of items) {
          let existing = db.prepare('SELECT id FROM mail_threads WHERE external_id=? OR id=?').get(item.external,item.external) as { id: string } | undefined;
          const id = existing?.id || randomUUID();
          if (!existing) { insertThread.run({ ...item.data,id,external_id:item.external }); db.prepare('UPDATE mail_threads SET archived=? WHERE id=?').run(item.archived,id); created++; }
          else skipped++;
          for (const m of item.messages) {
            if (!m.data.external_id) throw new Error('İçe aktarılan her mesaj için kalıcı external_id gerekli.');
            if (db.prepare('SELECT 1 FROM mail_messages WHERE thread_id=? AND (external_id=? OR id=?)').get(id,m.data.external_id,m.data.external_id)) { skipped++; continue; }
            const messageId=randomUUID();insertMessage.run({ ...m.data,id:messageId,thread_id:id });
            if(m.deleted_at)db.prepare('UPDATE mail_messages SET deleted_at=? WHERE id=?').run(m.deleted_at,messageId);
            messages++;
          }
          audit(id,'import',c.get('user').id);
          db.prepare('UPDATE mail_threads SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);
        }
        return { created, messages, skipped };
      })();
      return c.json(result);
    } catch (e) { return c.json({ error: e instanceof SyntaxError ? 'JSON dosyası okunamadı.' : (e as Error).message },400); }
  });
  app.get('/api/correspondence/:id', c => exists(c.req.param('id')) ? c.json(detail(c.req.param('id'))) : c.json({ error:'Yazışma bulunamadı.' },404));
  app.post('/api/correspondence', async c => {
    try { const data=threadData(await c.req.json(),db),id=randomUUID();db.transaction(()=>{insertThread.run({...data,id,external_id:null});audit(id,'create',c.get('user').id);})();return c.json({id},201); }
    catch(e){return c.json({error:(e as Error).message},400);}
  });
  app.patch('/api/correspondence/:id', async c => {
    const id=c.req.param('id');if(!exists(id))return c.json({error:'Yazışma bulunamadı.'},404);
    try {const data=threadData(await c.req.json(),db);db.transaction(()=>{db.prepare(`UPDATE mail_threads SET subject=@subject,contact_name=@contact_name,contact_email=@contact_email,company=@company,sponsor_id=@sponsor_id,status=@status,priority=@priority,follow_up_on=@follow_up_on,next_action=@next_action,summary=@summary,notes=@notes,source_url=@source_url,updated_at=CURRENT_TIMESTAMP WHERE id=@id`).run({...data,id});audit(id,'update',c.get('user').id);})();return c.json({ok:true});}
    catch(e){return c.json({error:(e as Error).message},400);}
  });
  app.patch('/api/correspondence/:id/archive', async c => {
    const id=c.req.param('id');if(!exists(id))return c.json({error:'Yazışma bulunamadı.'},404);
    const b=await c.req.json().catch(()=>({}));if(typeof b.archived!=='boolean')return c.json({error:'Arşiv durumu geçersiz.'},400);
    db.transaction(()=>{db.prepare('UPDATE mail_threads SET archived=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(b.archived?1:0,id);audit(id,b.archived?'archive':'restore',c.get('user').id);})();return c.json({ok:true});
  });
  app.post('/api/correspondence/:id/messages', async c => {
    const id=c.req.param('id');if(!exists(id))return c.json({error:'Yazışma bulunamadı.'},404);
    try {const data=messageData(await c.req.json()),mid=randomUUID();db.transaction(()=>{insertMessage.run({...data,id:mid,thread_id:id});db.prepare('UPDATE mail_threads SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);audit(id,'message_create',c.get('user').id);})();return c.json({id:mid},201);}
    catch(e){return c.json({error:(e as Error).message},400);}
  });
  app.patch('/api/correspondence/:id/messages/:mid', async c => {
    const id=c.req.param('id'),mid=c.req.param('mid');
    if(!db.prepare('SELECT 1 FROM mail_messages WHERE id=? AND thread_id=? AND deleted_at IS NULL').get(mid,id))return c.json({error:'Mesaj bulunamadı.'},404);
    try {const data=messageData(await c.req.json());db.transaction(()=>{db.prepare('UPDATE mail_messages SET kind=@kind,author=@author,recipient=@recipient,body=@body,occurred_at=@occurred_at,updated_at=CURRENT_TIMESTAMP WHERE id=@id').run({...data,id:mid});db.prepare('UPDATE mail_threads SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);audit(id,'message_update',c.get('user').id);})();return c.json({ok:true});}
    catch(e){return c.json({error:(e as Error).message},400);}
  });
  app.patch('/api/correspondence/:id/messages/:mid/visibility',async c=>{
    const id=c.req.param('id'),mid=c.req.param('mid'),b=await c.req.json().catch(()=>({}));
    if(typeof b.hidden!=='boolean')return c.json({error:'Kaldırma durumu geçersiz.'},400);
    if(!db.prepare('SELECT 1 FROM mail_messages WHERE id=? AND thread_id=?').get(mid,id))return c.json({error:'Mesaj bulunamadı.'},404);
    db.transaction(()=>{db.prepare('UPDATE mail_messages SET deleted_at=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(b.hidden?new Date().toISOString():null,mid);db.prepare('UPDATE mail_threads SET updated_at=CURRENT_TIMESTAMP WHERE id=?').run(id);audit(id,b.hidden?'message_hide':'message_restore',c.get('user').id);})();return c.json({ok:true});
  });
}
