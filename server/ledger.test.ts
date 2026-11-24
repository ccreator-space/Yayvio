import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from './db.js';
import { accounts, ledgerOverview, saveAccount, saveMovement, removeMovement } from './ledger.js';
import { publicationPayment } from './finance.js';
function setup(){const db=openDb(':memory:');db.prepare('INSERT INTO sponsors(id,slug,name) VALUES(?,?,?)').run('brand','brand','Brand');return db;}
function account(db:ReturnType<typeof openDb>,id:string,tax=0,currency='USD'){saveAccount(db,{name:id,kind:'bank',currency,opening_minor:0,opening_on:'2026-01-01',tax_bps:tax,tax_from:tax?'2026-10-01':null},id);}
test('multi-step payout preserves gross revenue, fees, tax and all account balances',()=>{
 const db=setup();account(db,'creator');account(db,'wallet');account(db,'processor');account(db,'bank',1500);
 saveMovement(db,{kind:'receipt',to_account_id:'creator',sponsor_id:'brand',amount_minor:367500,occurred_on:'2026-10-01'});
 saveMovement(db,{kind:'transfer',from_account_id:'creator',to_account_id:'wallet',amount_minor:302500,occurred_on:'2026-10-02'});
 saveMovement(db,{kind:'transfer',from_account_id:'wallet',to_account_id:'processor',amount_minor:150000,received_minor:148662,occurred_on:'2026-10-20'});
 const id=saveMovement(db,{kind:'transfer',from_account_id:'processor',to_account_id:'bank',amount_minor:148662,received_minor:143689,occurred_on:'2026-10-21'});
 assert.deepEqual(Object.fromEntries(accounts(db).map(a=>[a.id,a.balance_minor])),{creator:65000,wallet:152500,processor:0,bank:122136});
 const summary=ledgerOverview(db);assert.equal(summary.totals.USD!.fees,6311);assert.equal(summary.totals.USD!.tax,21553);
 assert.equal((db.prepare('SELECT SUM(amount_minor) AS n FROM transactions').get() as {n:number}).n,367500,'transfers do not inflate revenue');
 removeMovement(db,id);assert.equal(accounts(db).find(a=>a.id==='processor')!.balance_minor,148662);
 assert.equal(ledgerOverview(db).totals.USD!.tax,0);db.close();
});
test('gross payment closes a video despite fees and tax; editing and removal roll back safely',()=>{
 const db=setup();account(db,'bank',1500);account(db,'cash');
 db.prepare("INSERT INTO publications(id,sponsor_id,platform,format,title,planned_date,status,fee_minor,currency) VALUES('video','brand','YouTube','long','Video','2026-10-01','published',10000,'USD')").run();
 const body={kind:'receipt',to_account_id:'bank',sponsor_id:'brand',publication_id:'video',amount_minor:10000,received_minor:9000,occurred_on:'2026-10-02'};
 const id=saveMovement(db,body);assert.equal(accounts(db)[0]!.balance_minor,7650);
 const pub={id:'video',fee_minor:10000,currency:'USD',status:'published'};
 assert.equal(publicationPayment(pub,db.prepare('SELECT * FROM transactions').all() as any).payment_status,'paid');
 saveMovement(db,{kind:'transfer',from_account_id:'bank',to_account_id:'cash',amount_minor:7650,occurred_on:'2026-10-03'});
 assert.throws(()=>saveMovement(db,{...body,amount_minor:5000,received_minor:5000},id),/yeterli bakiye/);
 assert.throws(()=>removeMovement(db,id),/başka bir işlemde/);
 assert.equal((db.prepare('SELECT amount_minor FROM transactions').get() as {amount_minor:number}).amount_minor,10000);
 assert.equal(accounts(db).find(a=>a.id==='bank')!.balance_minor,0);db.close();
});
test('tax start date, explicit tax override and owner withdrawals',()=>{
 const db=setup();account(db,'bank',1500);
 saveMovement(db,{kind:'deposit',to_account_id:'bank',amount_minor:10000,occurred_on:'2026-09-30'});
 saveMovement(db,{kind:'deposit',to_account_id:'bank',amount_minor:10000,occurred_on:'2026-10-01',tax_minor:1499});
 saveMovement(db,{kind:'withdrawal',from_account_id:'bank',amount_minor:8500,occurred_on:'2026-10-02',note:'Equipment purchase from personal funds'});
 assert.equal(accounts(db)[0]!.balance_minor,10001);assert.equal(ledgerOverview(db).totals.USD!.withdrawals,8500);
 assert.equal((db.prepare('SELECT COUNT(*) AS n FROM transactions').get() as {n:number}).n,0);
 assert.throws(()=>saveMovement(db,{kind:'transfer',from_account_id:'bank',to_account_id:'bank',amount_minor:100,occurred_on:'2026-10-02'}),/aynı olamaz/);
 assert.throws(()=>saveMovement(db,{kind:'deposit',to_account_id:'bank',amount_minor:100,received_minor:101,occurred_on:'2026-10-02'}),/fazla olamaz/);
 assert.throws(()=>saveMovement(db,{kind:'deposit',to_account_id:'bank',amount_minor:100,tax_minor:101,occurred_on:'2026-10-02'}),/büyük olamaz/);db.close();
});
test('cross-currency transfer keeps actual received amount and explicit source fee',()=>{
 const db=setup();account(db,'usd');account(db,'try',1500,'TRY');
 saveMovement(db,{kind:'deposit',to_account_id:'usd',amount_minor:10000,occurred_on:'2026-10-01'});
 saveMovement(db,{kind:'transfer',from_account_id:'usd',to_account_id:'try',amount_minor:10000,received_minor:490000,fee_minor:200,occurred_on:'2026-10-02'});
 assert.equal(accounts(db).find(a=>a.id==='try')!.balance_minor,416500);assert.equal(ledgerOverview(db).totals.USD!.fees,200);assert.equal(ledgerOverview(db).totals.TRY!.tax,73500);db.close();
});

test('HTTP receipts use the account currency and linked edits route through the ledger',async()=>{
 const {createApp}=await import('./app.js');const {createSession}=await import('./auth.js');const db=setup();account(db,'bank',1500);
 db.prepare("INSERT INTO users(id,email,password_hash) VALUES('u','u@example.com','hash')").run();const app=createApp(db);const cookie=`session=${createSession(db,'u')}`;const headers={cookie,'content-type':'application/json'};
 const request={sponsor_id:'brand',account_id:'bank',kind:'income',amount_minor:10000,currency:'TRY',occurred_on:'2026-10-02',note:'Receipt'};
 assert.equal((await app.request('/api/transactions',{method:'POST',headers,body:JSON.stringify(request)})).status,400);
 request.currency='USD';const res=await app.request('/api/transactions',{method:'POST',headers,body:JSON.stringify(request)});assert.equal(res.status,201);
 const movements=await(await app.request('/api/ledger',{headers})).json();assert.equal(movements.accounts[0].balance_minor,8500);
 const movementId=movements.movements[0].id;const txId=movements.movements[0].transaction_id;
 const txs=await(await app.request('/api/transactions',{headers})).json();assert.equal(txs.transactions[0].movement_id,movementId);
 assert.equal((await app.request(`/api/transactions/${txId}`,{method:'DELETE',headers})).status,409);
 assert.equal((await app.request(`/api/movements/${movementId}`,{method:'DELETE',headers})).status,200);
 assert.equal(accounts(db)[0]!.balance_minor,0);assert.equal((db.prepare('SELECT COUNT(*) AS n FROM transactions').get() as {n:number}).n,0);db.close();
});
