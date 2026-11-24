import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from './db.js';
import { reconcile, type Reconciliation } from './reconciliation.js';
test('reconciliation preserves existing receipts, is atomic and cannot be applied twice',()=>{
 const db=openDb(':memory:');db.prepare("INSERT INTO sponsors(id,slug,name) VALUES('s','s','Example')").run();
 db.prepare("INSERT INTO transactions(id,sponsor_id,kind,amount_minor,currency,occurred_on,note) VALUES('old','s','income',10000,'USD','2026-10-01','Keep original')").run();
 const original=db.prepare('SELECT * FROM transactions').all();
 const m:Reconciliation={id:'test-import',as_of:'2026-11-24',note:'Test reconciliation',expected_counts:{sponsors:1,publications:0,transactions:1},accounts:[{id:'a',name:'Bank',currency:'USD',kind:'bank',opening_minor:0,opening_on:'2026-01-01',tax_bps:1500}],publications:[],updates:[],bindings:[{id:'b',transaction_id:'old',account_id:'a',received_minor:10000,tax_minor:1500,occurred_on:'2026-10-01',note:'Bank statement'}],movements:[],expected_balances:{a:9999}};
 assert.throws(()=>reconcile(db,m),/Balance mismatch/);
 assert.equal((db.prepare('SELECT COUNT(*) AS n FROM money_accounts').get() as {n:number}).n,0);
 assert.deepEqual(db.prepare('SELECT * FROM transactions').all(),original);
 m.expected_balances.a=8500;assert.equal(reconcile(db,m).already_applied,false);assert.equal(reconcile(db,m).already_applied,true);
 assert.deepEqual(db.prepare('SELECT * FROM transactions').all(),original);
 assert.equal((db.prepare('SELECT COUNT(*) AS n FROM money_movements').get() as {n:number}).n,1);db.close();
});
