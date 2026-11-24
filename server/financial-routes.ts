import type { Hono } from 'hono';
import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';
import { accounts, ledgerOverview, removeMovement, saveAccount, saveMovement } from './ledger.js';
import { validDate } from './schedule.js';
export function financialRoutes(app: Hono<{Variables:{user:{id:string;email:string}}}>, db: Db) {
  const audit = (user:string,entity:string,id:string,action:string,detail:unknown) => db.prepare('INSERT INTO activity_log(id,user_id,entity,entity_id,action,detail) VALUES(?,?,?,?,?,?)').run(randomUUID(),user,entity,id,action,JSON.stringify(detail));
  app.get('/api/ledger', c=>c.json({...ledgerOverview(db), checks:db.prepare('SELECT b.*, a.name AS account_name, a.currency FROM balance_checks b JOIN money_accounts a ON a.id=b.account_id ORDER BY b.occurred_on DESC,b.created_at DESC LIMIT 100').all()}));
  app.post('/api/accounts',async c=>{try {const b=await c.req.json(); const id=db.transaction(()=>{const id=saveAccount(db,b);audit(c.get('user').id,'account',id,'create',b);return id;})();return c.json({id},201);}catch(e){return c.json({error:(e as Error).message},400);}});
  app.patch('/api/accounts/:id',async c=>{const id=c.req.param('id');const old=db.prepare('SELECT * FROM money_accounts WHERE id=?').get(id);if(!old)return c.json({error:'Hesap bulunamadı.'},404);try{const b=await c.req.json(); db.transaction(()=>{saveAccount(db,b,id);audit(c.get('user').id,'account',id,'update',old);})();return c.json({ok:true});}catch(e){return c.json({error:(e as Error).message},400);}});
  app.post('/api/movements',async c=>{try{const b=await c.req.json();const id=db.transaction(()=>{const id=saveMovement(db,b);audit(c.get('user').id,'movement',id,'create',b);return id;})();return c.json({id},201);}catch(e){return c.json({error:(e as Error).message},400);}});
  app.patch('/api/movements/:id',async c=>{const id=c.req.param('id');const old=db.prepare('SELECT * FROM money_movements WHERE id=? AND deleted_at IS NULL').get(id);if(!old)return c.json({error:'İşlem bulunamadı.'},404);try{const b=await c.req.json();db.transaction(()=>{saveMovement(db,b,id);audit(c.get('user').id,'movement',id,'update',old);})();return c.json({ok:true});}catch(e){return c.json({error:(e as Error).message},400);}});
  app.delete('/api/movements/:id',c=>{try{db.transaction(()=>{const old=removeMovement(db,c.req.param('id'));audit(c.get('user').id,'movement',c.req.param('id'),'delete',old);})();return c.json({ok:true});}catch(e){return c.json({error:(e as Error).message},400);}});
  app.post('/api/accounts/:id/check',async c=>{const a=accounts(db).find(a=>a.id===c.req.param('id'));if(!a)return c.json({error:'Hesap bulunamadı.'},404);const b=await c.req.json();if(!validDate(b.occurred_on)||b.occurred_on<a.opening_on||!Number.isSafeInteger(b.actual_minor)||typeof b.note!=='string')return c.json({error:'Tarih, bakiye veya açıklama geçersiz.'},400);
    const sum=db.prepare('SELECT COALESCE(SUM(CASE WHEN to_account_id=? THEN received_minor-tax_minor ELSE 0 END-CASE WHEN from_account_id=? THEN amount_minor ELSE 0 END),0) AS n FROM money_movements WHERE deleted_at IS NULL AND occurred_on<=?').get(a.id,a.id,b.occurred_on) as {n:number};
    const expected=a.opening_minor+sum.n;const id=randomUUID();db.prepare('INSERT INTO balance_checks(id,account_id,occurred_on,actual_minor,expected_minor,note) VALUES(?,?,?,?,?,?)').run(id,a.id,b.occurred_on,b.actual_minor,expected,b.note.slice(0,1000));return c.json({id,expected_minor:expected,difference_minor:b.actual_minor-expected},201);
  });
}
