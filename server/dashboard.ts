import type { Db } from './db.js';

// Aggregate the ledger directly: the transaction-list endpoint is capped at 300 rows.
export function monthlyCashflow(db: Db, today: string) {
  const months = Array.from({ length: 6 }, (_, i) => {
    const date = new Date(`${today.slice(0, 7)}-01T12:00:00Z`);
    date.setUTCMonth(date.getUTCMonth() - 5 + i);
    return { month: date.toISOString().slice(0, 7), TRY: { income: 0, expense: 0 }, USD: { income: 0, expense: 0 } };
  });
  const rows = db.prepare(`SELECT substr(occurred_on, 1, 7) AS month, currency, kind, SUM(amount_minor) AS amount
    FROM transactions WHERE occurred_on >= ? AND occurred_on <= ? AND kind IN ('income', 'expense')
    GROUP BY month, currency, kind`).all(`${months[0]!.month}-01`, today) as Array<{ month: string; currency: 'TRY' | 'USD'; kind: 'income' | 'expense'; amount: number }>;
  for (const row of rows) {
    const month = months.find(m => m.month === row.month);
    if (month && (row.currency === 'TRY' || row.currency === 'USD')) month[row.currency][row.kind] = row.amount;
  }
  return months;
}
