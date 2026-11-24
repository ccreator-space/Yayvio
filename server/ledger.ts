import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';
import { validDate } from './schedule.js';

export type Account = { id: string; name: string; currency: string; kind: string; opening_minor: number; opening_on: string; tax_bps: number; tax_from: string | null; archived: number; balance_minor?: number };
export type Movement = { id: string; kind: string; from_account_id: string | null; to_account_id: string | null; amount_minor: number; received_minor: number; fee_minor: number; tax_minor: number; occurred_on: string; note: string; transaction_id: string | null; deleted_at: string | null };
const integer = (n: unknown, positive = false): n is number => typeof n === 'number' && Number.isSafeInteger(n) && Math.abs(n) <= 1e12 && (!positive || n > 0);
const text = (n: unknown) => typeof n === 'string' ? n.trim() : '';
export function accounts(db: Db): Account[] {
  return db.prepare(`SELECT a.*, a.opening_minor + COALESCE((SELECT SUM(CASE WHEN m.to_account_id=a.id THEN m.received_minor-m.tax_minor ELSE 0 END - CASE WHEN m.from_account_id=a.id THEN m.amount_minor ELSE 0 END) FROM money_movements m WHERE m.deleted_at IS NULL AND (m.to_account_id=a.id OR m.from_account_id=a.id)),0) AS balance_minor FROM money_accounts a ORDER BY a.archived, a.created_at, a.name`).all() as Account[];
}
export function saveAccount(db: Db, body: Record<string, unknown>, id: string = randomUUID()) {
  const old = db.prepare('SELECT * FROM money_accounts WHERE id=?').get(id) as Account | undefined;
  const name = text(body.name).slice(0,100), currency = body.currency, kind = body.kind;
  if (!name || !['USD','TRY'].includes(String(currency)) || !['bank','wallet','platform','cash'].includes(String(kind)) || !integer(body.opening_minor) || !validDate(body.opening_on) || !integer(body.tax_bps) || body.tax_bps < 0 || body.tax_bps > 10000 || (body.tax_from && !validDate(body.tax_from))) throw new Error('Hesap adı, para birimi, açılış bakiyesi, tarih veya stopaj oranı geçersiz.');
  if (old && old.currency !== currency && db.prepare('SELECT 1 FROM money_movements WHERE from_account_id=? OR to_account_id=?').get(id,id)) throw new Error('Hareketi olan hesabın para birimi değiştirilemez.');
  if (old && (old.opening_minor !== body.opening_minor || old.opening_on !== body.opening_on) && db.prepare('SELECT 1 FROM money_movements WHERE (from_account_id=? OR to_account_id=?) AND deleted_at IS NULL').get(id,id)) throw new Error('Hareketi olan hesapta açılış bakiyesi yerine bakiye düzeltme işlemini kullan.');
  db.prepare(`INSERT INTO money_accounts(id,name,currency,kind,opening_minor,opening_on,tax_bps,tax_from,archived) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,currency=excluded.currency,kind=excluded.kind,opening_minor=excluded.opening_minor,opening_on=excluded.opening_on,tax_bps=excluded.tax_bps,tax_from=excluded.tax_from,archived=excluded.archived`).run(id,name,currency,kind,body.opening_minor,body.opening_on,body.tax_bps,body.tax_from || null,body.archived ? 1 : 0);
  return id;
}
export function saveMovement(db: Db, body: Record<string, unknown>, id: string = randomUUID()) {
  return db.transaction(() => {
    const previous = db.prepare('SELECT * FROM money_movements WHERE id=? AND deleted_at IS NULL').get(id) as Movement | undefined;
    const kind = text(body.kind), date = body.occurred_on;
    if (!['receipt','deposit','transfer','withdrawal','expense','adjustment'].includes(kind) || !validDate(date) || !integer(body.amount_minor,kind !== 'adjustment') || (kind === 'adjustment' && body.amount_minor === 0)) throw new Error('İşlem türü, tarih veya tutar geçersiz.');
    const from = body.from_account_id ? db.prepare('SELECT * FROM money_accounts WHERE id=?').get(body.from_account_id) as Account | undefined : undefined;
    const to = body.to_account_id ? db.prepare('SELECT * FROM money_accounts WHERE id=?').get(body.to_account_id) as Account | undefined : undefined;
    if (['transfer','withdrawal','expense'].includes(kind) && !from) throw new Error('Kaynak hesabı seç.');
    if (['receipt','deposit','transfer','adjustment'].includes(kind) && !to) throw new Error('Hedef hesabı seç.');
    if (kind !== 'transfer' && ((['receipt','deposit','adjustment'].includes(kind) && from) || (['withdrawal','expense'].includes(kind) && to))) throw new Error('İşlem türüne uygun hesapları seç.');
    if (from?.id === to?.id && from) throw new Error('Kaynak ve hedef hesap aynı olamaz.');
    if ((from?.archived || to?.archived) && !previous) throw new Error('Yeni işlem için arşivlenmiş hesabı önce etkinleştir.');
    if ((from && date < from.opening_on) || (to && date < to.opening_on)) throw new Error('İşlem tarihi hesap açılışından önce olamaz.');
    const amount = body.amount_minor;
    const received = kind === 'adjustment' ? amount : to ? body.received_minor ?? amount : 0;
    if (!integer(received) || (kind !== 'adjustment' && received < 0)) throw new Error('Hedef hesaba gelen brüt tutar geçersiz.');
    const sameCurrency = !from || !to || from.currency === to.currency;
    const fee = kind === 'adjustment' ? 0 : to && sameCurrency ? amount-received : Number(body.fee_minor || 0);
    if (!integer(fee) || fee < 0 || fee > amount) throw new Error('Kesinti geçersiz; aynı para biriminde gelen tutar gönderilenden fazla olamaz.');
    const taxDefault = to && kind !== 'adjustment' && (!to.tax_from || date >= to.tax_from) ? Math.round(received*to.tax_bps/10000) : 0;
    const tax = kind === 'adjustment' || !to ? 0 : body.tax_minor ?? taxDefault;
    if (!integer(tax) || tax < 0 || tax > received) throw new Error('Stopaj gelen tutardan büyük olamaz.');
    const note = text(body.note).slice(0,1000);
    if (kind === 'adjustment' && !note) throw new Error('Bakiye düzeltmesi için açıklama gerekli.');
    if (previous && previous.kind !== kind) throw new Error('İşlem türünü değiştirmek için işlemi kaldırıp yeniden ekle.');
    let transactionId = previous?.transaction_id ?? null;
    if (kind === 'receipt' || kind === 'expense') {
      const sponsorId = text(body.sponsor_id) || null, publicationId = kind === 'receipt' ? text(body.publication_id) || null : null;
      if (kind === 'receipt' && (!sponsorId || !db.prepare('SELECT 1 FROM sponsors WHERE id=?').get(sponsorId))) throw new Error('Tahsilat için sponsor seç.');
      if (sponsorId && !db.prepare('SELECT 1 FROM sponsors WHERE id=?').get(sponsorId)) throw new Error('Sponsor bulunamadı.');
      const publication = publicationId ? db.prepare('SELECT * FROM publications WHERE id=? AND deleted_at IS NULL').get(publicationId) as {sponsor_id:string;currency:string;fee_minor:number} | undefined : undefined;
      if (publicationId && (!publication || publication.sponsor_id !== sponsorId)) throw new Error('İçerik sponsorla eşleşmiyor.');
      const currency = (to || from)!.currency;
      const applied = publication ? body.applied_minor ?? (publication.currency === currency ? amount : null) : null;
      if (publication && (!integer(applied) || applied < 0)) throw new Error('Farklı para biriminde videoya işlenecek tutarı gir.');
      transactionId ||= randomUUID();
      db.prepare(`INSERT INTO transactions(id,sponsor_id,publication_id,kind,amount_minor,currency,applied_minor,applied_currency,occurred_on,note) VALUES(?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET sponsor_id=excluded.sponsor_id,publication_id=excluded.publication_id,amount_minor=excluded.amount_minor,currency=excluded.currency,applied_minor=excluded.applied_minor,applied_currency=excluded.applied_currency,occurred_on=excluded.occurred_on,note=excluded.note`).run(transactionId,sponsorId,publicationId,kind === 'receipt' ? 'income' : 'expense',amount,currency,applied,publication?.currency || null,date,note);
    }
    db.prepare(`INSERT INTO money_movements(id,kind,from_account_id,to_account_id,amount_minor,received_minor,fee_minor,tax_minor,occurred_on,note,transaction_id) VALUES(?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET from_account_id=excluded.from_account_id,to_account_id=excluded.to_account_id,amount_minor=excluded.amount_minor,received_minor=excluded.received_minor,fee_minor=excluded.fee_minor,tax_minor=excluded.tax_minor,occurred_on=excluded.occurred_on,note=excluded.note`).run(id,kind,from?.id || null,to?.id || null,amount,received,fee,tax,date,note,transactionId);
    if (accounts(db).some(a => ([from?.id,to?.id,previous?.from_account_id,previous?.to_account_id].includes(a.id)) && a.balance_minor! < 0)) throw new Error('Kaynak hesapta yeterli bakiye yok. Önce eksik tahsilatı veya açılış bakiyesini kaydet.');
    return id;
  })();
}
export function removeMovement(db: Db, id: string) {
  return db.transaction(() => {
    const row = db.prepare('SELECT * FROM money_movements WHERE id=? AND deleted_at IS NULL').get(id) as Movement | undefined;
    if (!row) throw new Error('İşlem bulunamadı.');
    db.prepare('UPDATE money_movements SET deleted_at=CURRENT_TIMESTAMP WHERE id=?').run(id);
    if (accounts(db).some(a => a.id === row.to_account_id && a.balance_minor! < 0)) throw new Error('Bu para başka bir işlemde kullanılmış. Önce sonraki transferi düzelt.');
    if (row.transaction_id) {
      db.prepare('UPDATE money_movements SET transaction_id=NULL WHERE id=?').run(id);
      db.prepare('DELETE FROM transactions WHERE id=?').run(row.transaction_id);
    }
    return row;
  })();
}
export function ledgerOverview(db: Db) {
  const list = accounts(db);
  const movements = db.prepare(`SELECT m.*, f.name AS from_name, f.currency AS from_currency, t.name AS to_name, t.currency AS to_currency, tr.sponsor_id, tr.publication_id, tr.applied_minor, p.title AS publication_title FROM money_movements m LEFT JOIN money_accounts f ON f.id=m.from_account_id LEFT JOIN money_accounts t ON t.id=m.to_account_id LEFT JOIN transactions tr ON tr.id=m.transaction_id LEFT JOIN publications p ON p.id=tr.publication_id WHERE m.deleted_at IS NULL ORDER BY m.occurred_on DESC,m.created_at DESC`).all() as Array<Movement & { from_currency: string; to_currency: string }>;
  const totals = Object.fromEntries(['USD','TRY'].map(currency => [currency, {active:list.filter(a=>a.currency===currency&&!a.archived).reduce((n,a)=>n+a.balance_minor!,0), archived:list.filter(a=>a.currency===currency&&a.archived).reduce((n,a)=>n+a.balance_minor!,0), fees:movements.filter(m=>(m.from_currency||m.to_currency)===currency).reduce((n,m)=>n+m.fee_minor,0), tax:movements.filter(m=>m.to_currency===currency).reduce((n,m)=>n+m.tax_minor,0), withdrawals:movements.filter(m=>m.kind==='withdrawal'&&m.from_currency===currency).reduce((n,m)=>n+m.amount_minor,0)}]));
  return {accounts:list,movements,totals,unassigned:db.prepare("SELECT COUNT(*) AS count FROM transactions WHERE kind='income' AND id NOT IN (SELECT transaction_id FROM money_movements WHERE transaction_id IS NOT NULL AND deleted_at IS NULL)").get()};
}
