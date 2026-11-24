import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';
import { accounts, ledgerOverview, saveAccount, saveMovement } from './ledger.js';
import { validDate } from './schedule.js';
export type Reconciliation = {
 id:string; note:string; as_of:string; expected_counts:{sponsors:number;publications:number;transactions:number};
 accounts:Array<Record<string,unknown>&{id:string}>;
 publications:Array<{id:string;sponsor_id:string;title:string;planned_date:string;published_date:string;fee_minor:number;currency:string;notes:string}>;
 updates:Array<{id:string;expected_title:string;title?:string;review_status?:string;status?:string;published_date?:string}>;
 bindings:Array<{id:string;transaction_id:string;account_id:string;received_minor:number;tax_minor:number;occurred_on:string;note:string}>;
 movements:Array<Record<string,unknown>&{id:string}>;
 expected_balances:Record<string,number>;
};
export function reconcile(db:Db, m:Reconciliation) {
 if(!m.id||!m.note||!validDate(m.as_of))throw new Error('Reconciliation identifier and source note are required');
 if(db.prepare("SELECT 1 FROM activity_log WHERE entity='reconciliation' AND entity_id=?").get(m.id))return {already_applied:true};
 return db.transaction(()=>{
  const count=(table:string,filter='')=>(db.prepare(`SELECT COUNT(*) AS n FROM ${table} ${filter}`).get() as {n:number}).n;
  const actual={sponsors:count('sponsors','WHERE deleted_at IS NULL'),publications:count('publications','WHERE deleted_at IS NULL'),transactions:count('transactions')};
  if(Object.entries(actual).some(([key,value])=>value!==m.expected_counts[key as keyof typeof actual]))throw new Error('Live records changed since review. Refresh reconciliation first.');
  if(count('money_accounts')!==0)throw new Error('Account ledger is already initialized. Use account movements to reconcile further changes.');
  for(const a of m.accounts)saveAccount(db,{...a,archived:0},a.id);
  for(const p of m.publications){
   if(!p.title||!validDate(p.planned_date)||!validDate(p.published_date)||!Number.isSafeInteger(p.fee_minor)||p.fee_minor<0||!['USD','TRY'].includes(p.currency))throw new Error('Invalid historical publication');
   db.prepare(`INSERT INTO publications(id,sponsor_id,platform,format,title,planned_date,published_date,status,fee_minor,currency,notes,review_status) VALUES(?,?,'YouTube','long',?,?,?,'published',?,?,?,'approved')`).run(p.id,p.sponsor_id,p.title,p.planned_date,p.published_date,p.fee_minor,p.currency,p.notes);
  }
  for(const u of m.updates){
   const old=db.prepare('SELECT * FROM publications WHERE id=? AND deleted_at IS NULL').get(u.id) as {title:string;review_status:string;status:string;published_date:string|null}|undefined;
   if(!old||old.title!==u.expected_title)throw new Error(`Publication changed: ${u.id}`);
   if(u.review_status&&!['none','review','upcoming','approved'].includes(u.review_status))throw new Error('Invalid review status');
   if(u.status&&!['published','planned','cancelled'].includes(u.status))throw new Error('Invalid publication status');
   if(u.published_date&&!validDate(u.published_date))throw new Error('Invalid publication date');
   db.prepare('UPDATE publications SET title=?,review_status=?,status=?,published_date=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(u.title||old.title,u.review_status||old.review_status,u.status||old.status,u.published_date||old.published_date,u.id);
  }
  for(const b of m.bindings){
   const t=db.prepare('SELECT * FROM transactions WHERE id=? AND kind=\'income\'').get(b.transaction_id) as {amount_minor:number;currency:string}|undefined;
   const a=accounts(db).find(a=>a.id===b.account_id);
   if(!t||!a||t.currency!==a.currency)throw new Error(`Invalid receipt binding: ${b.transaction_id}`);
   saveMovement(db,{kind:'deposit',to_account_id:b.account_id,amount_minor:t.amount_minor,received_minor:b.received_minor,tax_minor:b.tax_minor,occurred_on:b.occurred_on,note:b.note},b.id);
   db.prepare("UPDATE money_movements SET kind='receipt',transaction_id=? WHERE id=?").run(b.transaction_id,b.id);
  }
  for(const row of m.movements)saveMovement(db,row,row.id);
  for(const a of m.accounts)if(a.archived)db.prepare('UPDATE money_accounts SET archived=1 WHERE id=?').run(a.id);
  for(const [id,balance] of Object.entries(m.expected_balances)){
   const a=accounts(db).find(a=>a.id===id);if(!a||a.balance_minor!==balance)throw new Error(`Balance mismatch for ${id}: ${a?.balance_minor} != ${balance}`);
   db.prepare('INSERT INTO balance_checks(id,account_id,occurred_on,actual_minor,expected_minor,note) VALUES(?,?,?,?,?,?)').run(randomUUID(),id,m.as_of,balance,balance,m.note);
  }
  if((db.pragma('foreign_key_check') as unknown[]).length)throw new Error('Foreign key check failed');
  if(db.pragma('integrity_check',{simple:true})!=='ok')throw new Error('Integrity check failed');
  db.prepare("INSERT INTO activity_log(id,entity,entity_id,action,detail) VALUES(?,'reconciliation',?,'apply',?)").run(randomUUID(),m.id,JSON.stringify(m));
  return {already_applied:false,totals:ledgerOverview(db).totals,balances:accounts(db).map(a=>({name:a.name,balance_minor:a.balance_minor})),counts:{publications:count('publications','WHERE deleted_at IS NULL'),transactions:count('transactions')}};
 })();
}
