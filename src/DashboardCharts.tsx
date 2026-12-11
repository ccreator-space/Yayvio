import { PlatformIcon } from './ScheduleEditor';
import { cashflowInCurrency, cashflowTotal, type CashflowMonth } from './chart-data';
export type { CashflowMonth } from './chart-data';

type Publication = { planned_date: string; platform: string; status: string };
type Props = {
  cashflow: CashflowMonth[];
  schedule: { monday: string; publications: Publication[] } | null;
  currency: 'TRY' | 'USD';
  rate: { usdTry: number } | null;
  profileName: string;
};
const channels = ['YouTube','Instagram','TikTok','LinkedIn','X','Substack','Reddit'];
const money = (amount: number, currency: 'TRY' | 'USD') => new Intl.NumberFormat('tr-TR', { style:'currency', currency, maximumFractionDigits:2 }).format(amount/100);
const monthLabel = (month: string) => new Date(`${month}-01T12:00:00Z`).toLocaleDateString('tr-TR',{month:'short',timeZone:'UTC'});
const dayLabel = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString('tr-TR',{day:'numeric',month:'short',timeZone:'UTC'});

export function DashboardCharts({cashflow,schedule,currency,rate,profileName}:Props) {
  const flow = cashflowInCurrency(cashflow,currency,rate?.usdTry || null);
  const {income: totalIncome, expense: totalExpense} = cashflowTotal(cashflow,currency,rate?.usdTry || null);
  const max = Math.max(100,...flow.flatMap(m=>[m.income,m.expense]));
  const x = (i:number) => 58+i*(474/Math.max(1,flow.length-1));
  const y = (value:number) => 187-value/max*142;
  const line = (key:'income'|'expense') => flow.map((m,i)=>`${i?'L':'M'}${x(i)},${y(m[key])}`).join(' ');
  const publications = schedule?.publications.filter(p=>p.status==='planned'||p.status==='published') || [];
  const days = Array.from({length:7},(_,i)=>{
    const date = new Date(`${schedule?.monday || '2000-01-03'}T12:00:00Z`);date.setUTCDate(date.getUTCDate()+i);
    const day=date.toISOString().slice(0,10);
    return {day,planned:publications.filter(p=>p.planned_date===day&&p.status==='planned').length,published:publications.filter(p=>p.planned_date===day&&p.status==='published').length};
  });
  const dayMax = Math.max(1,...days.map(d=>d.planned+d.published));
  const published = publications.filter(p=>p.status==='published').length;
  return <div className="dashboard-charts">
    <section className="analytics-card cashflow-chart" aria-labelledby="cashflow-heading">
      <div className="analytics-heading"><div><h2 id="cashflow-heading">Tahsilat ve gider</h2><p>Tüm profiller · Son 6 ay</p></div><span className="chart-unit">{currency==='TRY'?'TL':'USD'}</span></div>
      <div className="chart-totals"><div><span><i className="chart-dot income"/>Brüt tahsilat</span><strong>{money(totalIncome,currency)}</strong></div><div><span><i className="chart-dot expense"/>Gider</span><strong>{money(totalExpense,currency)}</strong></div></div>
      {flow.length ? <svg className="cashflow-svg" viewBox="0 0 560 230" role="img" aria-label="Son altı ayın brüt tahsilat ve gider grafiği. Ayrıntılı tutarlar aşağıdaki tabloda.">
        <defs><linearGradient id="income-area" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#245bff" stopOpacity=".16"/><stop offset="1" stopColor="#245bff" stopOpacity="0"/></linearGradient></defs>
        {[0,.25,.5,.75,1].map(r=><g key={r}><line x1="58" x2="532" y1={y(max*r)} y2={y(max*r)} stroke="#e9edf5" strokeDasharray="3 5"/><text x="47" y={y(max*r)+3} textAnchor="end" className="axis-label">{new Intl.NumberFormat('tr-TR',{notation:'compact',maximumFractionDigits:1}).format(max*r/100)}</text></g>)}
        <path d={`${line('income')} L${x(flow.length-1)},187 L58,187 Z`} fill="url(#income-area)"/>
        <path d={line('income')} stroke="#245bff" strokeWidth="2.5" fill="none" strokeLinejoin="round"/>
        <path d={line('expense')} stroke="#f59a60" strokeWidth="2" fill="none" strokeDasharray="5 4"/>
        {flow.map((m,i)=><g key={m.month}><text x={x(i)} y="216" textAnchor="middle" className="axis-label">{monthLabel(m.month)}</text>{(['income','expense'] as const).map(kind=><circle key={kind} cx={x(i)} cy={y(m[kind])} r="4" stroke="white" strokeWidth="2" fill={kind==='income'?'#245bff':'#f59a60'} tabIndex={0} aria-label={`${m.month} ${kind==='income'?'Tahsilat':'Gider'}: ${money(m[kind],currency)}`}><title>{m.month} · {kind==='income'?'Tahsilat':'Gider'}: {money(m[kind],currency)}</title></circle>)}</g>)}
      </svg>:<div className="chart-loading">Finans verileri yükleniyor…</div>}
      {flow.length>0 && totalIncome===0 && totalExpense===0 && <p className="chart-empty-note">Bu dönemde seçili para biriminde hareket bulunmuyor.</p>}
      <div className="chart-caption">{rate?'Döviz tutarları güncel referans kuruyla çevrilir.':'Kur alınamadı; yalnız seçili para birimi gösterilir.'} Platform kredileri dahil değildir.</div>
      <details className="chart-details"><summary>Aylık tutarları göster</summary><table><caption>Son 6 ay · {currency}</caption><thead><tr><th scope="col">Ay</th><th scope="col">Brüt tahsilat</th><th scope="col">Gider</th></tr></thead><tbody>{flow.map(m=><tr key={m.month}><th scope="row">{m.month}</th><td>{money(m.income,currency)}</td><td>{money(m.expense,currency)}</td></tr>)}</tbody></table></details>
    </section>
    <section className="analytics-card weekly-chart" aria-labelledby="weekly-heading">
      <div className="analytics-heading"><div><h2 id="weekly-heading">Haftalık yayınlar</h2><p>{profileName}{schedule?` · ${dayLabel(schedule.monday)}`:''}</p></div></div>
      <div className="weekly-total"><strong>{publications.length}</strong><span>içerik <small>{published} yayında · {publications.length-published} planlı</small></span></div>
      <div className="week-bars" role="list" aria-label="Planlanan tarihe göre günlük içerik sayıları">{days.map((d,i)=><div className="week-bar-column" key={d.day} role="listitem" aria-label={`${d.day}: ${d.published} yayında, ${d.planned} planlı`}><span className="week-bar-count">{d.planned+d.published}</span><div className="week-bar-track"><div className="week-bar planned" style={{height:`${d.planned/dayMax*100}%`}}/><div className="week-bar published" style={{height:`${d.published/dayMax*100}%`}}/></div><span>{['Pzt','Sal','Çar','Per','Cum','Cmt','Paz'][i]}</span></div>)}</div>
      <div className="chart-legend"><span><i className="chart-dot income"/>Yayında</span><span><i className="chart-dot planned"/>Planlı</span></div><p className="chart-caption">Planlanan tarihe göre. Boş yayın yuvaları sayılmaz.</p>
    </section>
    <section className="analytics-card channel-chart" aria-labelledby="channel-heading"><div className="analytics-heading"><div><h2 id="channel-heading">Kanal dağılımı</h2><p>{profileName} · Bu haftanın içerikleri</p></div></div><div className="channel-metrics">{channels.map(channel=>{const count=publications.filter(p=>p.platform===channel).length;const percent=publications.length?Math.round(count/publications.length*100):0;return <div className={`channel-metric ${channel.toLowerCase()}`} key={channel}><div><PlatformIcon platform={channel}/><span>{channel}</span><strong>{count}</strong></div><div className="channel-meter" role="meter" aria-label={`${channel} içerik payı`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100}><span style={{width:`${percent}%`}}/></div><small>%{percent} pay</small></div>;})}</div></section>
  </div>;
}
