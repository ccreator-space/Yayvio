export type CashflowMonth = { month: string; TRY: { income: number; expense: number }; USD: { income: number; expense: number } };
export function cashflowTotal(months: CashflowMonth[], currency: 'TRY' | 'USD', usdTry: number | null) {
  const total: CashflowMonth = { month: '', TRY: { income: 0, expense: 0 }, USD: { income: 0, expense: 0 } };
  for (const month of months) for (const code of ['TRY', 'USD'] as const) {
    total[code].income += month[code].income;
    total[code].expense += month[code].expense;
  }
  // Round the period once, just like the summary cards, not the sum of rounded months.
  return cashflowInCurrency([total], currency, usdTry)[0]!;
}
export function cashflowInCurrency(months: CashflowMonth[], currency: 'TRY' | 'USD', usdTry: number | null) {
  return months.map(month => {
    const convert = (key: 'income' | 'expense') => !usdTry ? month[currency][key]
      : currency === 'TRY' ? month.TRY[key] + Math.round(month.USD[key] * usdTry)
      : month.USD[key] + Math.round(month.TRY[key] / usdTry);
    return { month: month.month, income: convert('income'), expense: convert('expense') };
  });
}
