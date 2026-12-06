import test from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from './db.js';
import { monthlyCashflow } from './dashboard.js';
import { cashflowInCurrency, cashflowTotal } from '../src/chart-data.js';

test('monthly cashflow includes more than 300 transactions, keeps currencies apart and excludes credits/out-of-window records', () => {
  const db = openDb(':memory:');
  try {
    const insert = db.prepare('INSERT INTO transactions(id,kind,amount_minor,currency,occurred_on) VALUES(?,?,?,?,?)');
    for(let i=0;i<305;i++) insert.run(`income-${i}`,'income',100,'USD','2026-07-01');
    insert.run('tl','income',90000,'TRY','2026-12-06');
    insert.run('expense','expense',200,'USD','2026-12-06');
    insert.run('credit','credit',999999,'TRY','2026-12-06');
    insert.run('future','income',999999,'TRY','2026-12-07');
    insert.run('older','income',999999,'TRY','2026-06-30');
    const months = monthlyCashflow(db,'2026-12-06');
    assert.deepEqual(months.map(m=>m.month),['2026-07','2026-08','2026-09','2026-10','2026-11','2026-12']);
    assert.equal(months[0]!.USD.income,30500);
    assert.deepEqual(months[5]!.TRY,{income:90000,expense:0});
    assert.deepEqual(months[5]!.USD,{income:0,expense:200});
    assert.equal(months[1]!.TRY.income,0);
    assert.equal(monthlyCashflow(db,'2027-02-01')[0]!.month,'2026-09');
  } finally { db.close(); }
});

test('cashflow chart converts minor units with the display rate; missing rate shows only selected currency', () => {
  const months=[{month:'2026-12',TRY:{income:10000,expense:5000},USD:{income:200,expense:100}}];
  assert.deepEqual(cashflowInCurrency(months,'TRY',50),[{month:'2026-12',income:20000,expense:10000}]);
  assert.deepEqual(cashflowInCurrency(months,'USD',50),[{month:'2026-12',income:400,expense:200}]);
  assert.deepEqual(cashflowInCurrency(months,'TRY',null),[{month:'2026-12',income:10000,expense:5000}]);
  assert.deepEqual(cashflowInCurrency(months,'USD',null),[{month:'2026-12',income:200,expense:100}]);
  assert.equal(months[0]!.TRY.income,10000);
});

test('period totals round after aggregating source currencies, matching summary cards', () => {
  const months = [1,2,3].map(i=>({month:`2026-0${i}`,TRY:{income:1,expense:1},USD:{income:0,expense:0}}));
  assert.equal(cashflowInCurrency(months,'USD',3).reduce((sum,m)=>sum+m.income,0),0);
  assert.equal(cashflowTotal(months,'USD',3).income,1);
  assert.equal(cashflowTotal(months,'USD',3).expense,1);
});
