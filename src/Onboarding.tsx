import { useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, CardContent, Input } from "poyraz-ui/atoms";
import { ArrowLeft, ArrowRight, AtSign, Building2, CalendarPlus, Check, History, Instagram, Linkedin, Music2, Plus, Trash2, Youtube } from "lucide-react";

import { Field } from './Accounts';
import logo from '../assets/brand/v1/logo/horizontal-color.svg';
import mascot from '../assets/brand/v1/mascot/optic-neutral-512.png';

const FORMAT_LABELS:Record<string,string>={long:'Uzun video',short:'Short',reel:'Reel',tiktok:'Video',carousel:'Karusel',teaser:'Duyuru',tip:'İpucu',post:'Gönderi'};
const STEP_HELP=['Günlerini ve kanallarını seç','İş birliği yaptığın markalar','İçerik ve ödeme geçmişin','Kontrol et ve başla'];

type Currency = "TRY" | "USD";
type Platform = "YouTube" | "Instagram" | "TikTok" | "LinkedIn" | "X";
type SlotDraft = { client_id: string; weekday: number; platform: Platform; format: string; label: string; time?:string };
type SponsorDraft = { client_id: string; name: string; website_url: string; logo_url: string; notes: string };
type PublicationDraft = { client_id: string; sponsor_ref: string; title: string; platform: Platform; format: string; planned_date: string; published_date: string; status: "planned" | "published"; url: string; fee: string; currency: Currency; notes: string };
type TransactionDraft = { client_id: string; sponsor_ref: string; kind: "income" | "expense" | "credit"; amount: string; currency: Currency; occurred_on: string; note: string };

export type OnboardingStatus = { completed: boolean; workspaceName: string; slotCount: number; sponsorCount: number };

const DAYS = [
  { value: 1, label: "Pazartesi" }, { value: 2, label: "Salı" }, { value: 3, label: "Çarşamba" },
  { value: 4, label: "Perşembe" }, { value: 5, label: "Cuma" }, { value: 6, label: "Cumartesi" }, { value: 0, label: "Pazar" },
];
const PLATFORMS: Array<{ value: Platform; label: string }> = [
  { value: "YouTube", label: "YouTube" }, { value: "Instagram", label: "Instagram" }, { value: "TikTok", label: "TikTok" },
  { value: "LinkedIn", label: "LinkedIn" }, { value: "X", label: "X" },
];
const FORMATS: Record<Platform, string[]> = {
  YouTube: ["long", "short"], Instagram: ["reel", "carousel"], TikTok: ["tiktok", "carousel"], LinkedIn: ["teaser", "carousel", "tip", "post"], X: ["tip", "post"],
};
const TEMPLATE: Omit<SlotDraft, "client_id">[] = [
  { weekday: 1, platform: "YouTube", format: "long", label: "Haftanın uzun videosu" },
  { weekday: 2, platform: "Instagram", format: "reel", label: "Reel" },
  { weekday: 2, platform: "TikTok", format: "tiktok", label: "TikTok videosu" },
  { weekday: 3, platform: "LinkedIn", format: "post", label: "LinkedIn paylaşımı" },
  { weekday: 5, platform: "YouTube", format: "long", label: "Haftanın ikinci videosu" },
  { weekday: 6, platform: "YouTube", format: "short", label: "Uzun videodan Short" },
  { weekday: 6, platform: "Instagram", format: "reel", label: "Hafta sonu Reeli" },
  { weekday: 0, platform: "X", format: "post", label: "Haftalık not" },
];
const uid = () => crypto.randomUUID();
const today = () => {
  const date = new Date();
  date.setMinutes(date.getMinutes() - date.getTimezoneOffset());
  return date.toISOString().slice(0, 10);
};
const parseMinor = (value: string) => Math.round(Number(value.replace(",", ".")) * 100);

function PlatformIcon({ platform, size = 19 }: { platform: Platform; size?: number }) {
  if (platform === "YouTube") return <Youtube size={size} />;
  if (platform === "Instagram") return <Instagram size={size} />;
  if (platform === "TikTok") return <Music2 size={size} />;
  if (platform === "LinkedIn") return <Linkedin size={size} />;
  return <AtSign size={size} />;
}

export function Onboarding({ initialName, onComplete }: { initialName: string; onComplete: (status: OnboardingStatus) => void }) {
  const [step, setStep] = useState(0);
  const [historyTab,setHistoryTab]=useState<'content'|'finance'>('content');
  const titleRef=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{titleRef.current?.focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'});},[step]);
  const [workspaceName, setWorkspaceName] = useState((initialName === "Spawn" ? "İçerik Stüdyom" : initialName) || "İçerik Stüdyom");
  const [slots, setSlots] = useState<SlotDraft[]>([]);
  const [sponsors, setSponsors] = useState<SponsorDraft[]>([]);
  const [publications, setPublications] = useState<PublicationDraft[]>([]);
  const [transactions, setTransactions] = useState<TransactionDraft[]>([]);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [slotDay, setSlotDay] = useState(1); const [slotPlatform, setSlotPlatform] = useState<Platform>("YouTube");
  const [slotTime,setSlotTime]=useState('');
  const [slotFormat, setSlotFormat] = useState("long"); const [slotLabel, setSlotLabel] = useState("");
  const [sponsorForm, setSponsorForm] = useState({ name: "", website_url: "", logo_url: "", notes: "" });
  const [publicationForm, setPublicationForm] = useState<Omit<PublicationDraft, "client_id">>({ sponsor_ref: "", title: "", platform: "YouTube", format: "long", planned_date: today(), published_date: today(), status: "published", url: "", fee: "0", currency: "TRY", notes: "" });
  const [transactionForm, setTransactionForm] = useState<Omit<TransactionDraft, "client_id">>({ sponsor_ref: "", kind: "income", amount: "", currency: "TRY", occurred_on: today(), note: "" });

  const groupedSlots = useMemo(() => DAYS.map((day) => ({ ...day, slots: slots.filter((slot) => slot.weekday === day.value) })), [slots]);
  const steps = ["Takvim", "Sponsorlar", "Geçmiş kayıtlar", "Tamamla"];
  const goNext = () => {
    setError("");
    if (step === 0 && !workspaceName.trim()) return setError("Çalışma alanına bir ad ver.");
    if (step === 0 && slots.length === 0) return setError("Takvime en az bir yayın yuvası ekle.");
    setStep((value) => Math.min(3, value + 1));
  };
  const addSlot = () => {
    if (slots.some((slot) => slot.weekday === slotDay && slot.platform === slotPlatform && slot.format === slotFormat && (slot.time||'') === slotTime)) return setError("Bu gün, saat, platform ve format için zaten bir yuva var.");
    const label = slotLabel.trim() || `${slotPlatform} ${FORMAT_LABELS[slotFormat]||slotFormat}`;
    setSlots((items) => [...items, { client_id: uid(), weekday: slotDay, platform: slotPlatform, format: slotFormat, label, time:slotTime }]);
    setSlotLabel(""); setError("");
  };
  const addSponsor = () => {
    if (!sponsorForm.name.trim()) return setError("Sponsor adını gir.");
    const clientId = uid();
    setSponsors((items) => [...items, { client_id: clientId, ...sponsorForm, name: sponsorForm.name.trim() }]);
    setSponsorForm({ name: "", website_url: "", logo_url: "", notes: "" });
    if (!publicationForm.sponsor_ref) setPublicationForm((form) => ({ ...form, sponsor_ref: clientId }));
    if (!transactionForm.sponsor_ref) setTransactionForm((form) => ({ ...form, sponsor_ref: clientId }));
    setError("");
  };
  const addPublication = () => {
    if (!publicationForm.title.trim()) return setError("İçerik başlığını gir.");
    if (publicationForm.status === "published" && !publicationForm.url.trim()) return setError("Yayımlanmış içeriğin bağlantısını gir.");
    if (!Number.isFinite(parseMinor(publicationForm.fee)) || parseMinor(publicationForm.fee) < 0) return setError("Geçerli bir içerik ücreti gir.");
    setPublications((items) => [...items, { client_id: uid(), ...publicationForm, title: publicationForm.title.trim() }]);
    setPublicationForm((form) => ({ ...form, title: "", url: "", fee: "0", notes: "" })); setError("");
  };
  const addTransaction = () => {
    if ((transactionForm.kind === "income" || transactionForm.kind === "credit") && !transactionForm.sponsor_ref) return setError("Tahsilat veya kredi için sponsor seç.");
    if (!Number.isFinite(parseMinor(transactionForm.amount)) || parseMinor(transactionForm.amount) <= 0) return setError("Geçerli bir tutar gir.");
    setTransactions((items) => [...items, { client_id: uid(), ...transactionForm }]);
    setTransactionForm((form) => ({ ...form, amount: "", note: "" })); setError("");
  };
  const finish = async () => {
    if(busy)return;
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/onboarding", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({
        workspace_name: workspaceName.trim(), slots: slots.map(({ client_id: _clientId, ...slot }) => slot), sponsors,
        publications: publications.map(({ client_id: _clientId, fee, ...item }) => ({ ...item, fee_minor: item.sponsor_ref ? parseMinor(fee) : 0, published_date: item.status === "published" ? item.published_date : null, url: item.url || null })),
        transactions: transactions.map(({ client_id: _clientId, amount, ...item }) => ({ ...item, amount_minor: parseMinor(amount) })),
      }) });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(body.error || "Kurulum tamamlanamadı.");
      onComplete({ completed: true, workspaceName: body.workspaceName, slotCount: body.counts.slots, sponsorCount: body.counts.sponsors });
    } catch (caught) { setError((caught as Error).message); } finally { setBusy(false); }
  };

  const removeSponsor=(id:string)=>{
    if(publications.some(p=>p.sponsor_ref===id)||transactions.some(t=>t.sponsor_ref===id)){setError('Bu marka başlangıç kayıtlarında kullanılıyor. Önce ilgili içerik ve finans kayıtlarını kaldır.');return;}
    setSponsors(items=>items.filter(item=>item.client_id!==id));
    if(publicationForm.sponsor_ref===id)setPublicationForm(form=>({...form,sponsor_ref:''}));
    if(transactionForm.sponsor_ref===id)setTransactionForm(form=>({...form,sponsor_ref:''}));
    setError('');
  };
  return <main className="onboarding-page"><div className="onboarding-shell">
    <header className="setup-topbar"><img src={logo} alt="Yayvio"/><span>Çalışma alanı kurulumu <b>{step+1} / 4</b></span></header>
    <div className="setup-layout"><aside className="setup-sidebar"><nav aria-label="Kurulum adımları" className="setup-steps">{steps.map((label,index)=><button type="button" key={label} disabled={busy||index>step} aria-current={index===step?'step':undefined} className={index===step?'current':index<step?'complete':''} onClick={()=>{setStep(index);setError('');}}><span className="setup-step-number">{index<step?<Check size={15}/>:String(index+1).padStart(2,'0')}</span><span><strong>{label}</strong><small>{STEP_HELP[index]}</small></span></button>)}</nav><div className="setup-aside-note"><img src={mascot} alt=""/><strong>Senin düzenin, senin alanın.</strong><p>Takvimini ve markalarını daha sonra da düzenleyebilirsin.</p><span>{slots.length} yayın yuvası · {sponsors.length} sponsor</span></div></aside><div className="setup-content">
    <Card className="onboarding-card"><CardContent>
      {step === 0 && <div className="onboarding-step"><div className="step-title"><CalendarPlus size={24} /><div><h1 ref={titleRef} tabIndex={-1}>Haftalık içerik düzenini kur</h1><p>Hangi gün, hangi platformda, hangi formatı paylaştığını yerleştir.</p></div></div>
        <Field label="Çalışma alanı adı"><Input value={workspaceName} onChange={(event) => setWorkspaceName(event.target.value)} placeholder="Örn. Deniz'in İçerik Stüdyosu" /></Field>
        <div className="platform-picker">{PLATFORMS.map(({ value, label }) => <button type="button" key={value} aria-pressed={slotPlatform===value} className={`${value.toLowerCase()} ${slotPlatform === value ? "active" : ""}`} onClick={() => { setSlotPlatform(value); setSlotFormat(FORMATS[value][0]!); }}><PlatformIcon platform={value} /><span>{label}</span></button>)}</div>
        <div className="slot-builder"><Field label="Gün"><select value={slotDay} onChange={(event) => setSlotDay(Number(event.target.value))}>{DAYS.map((day) => <option key={day.value} value={day.value}>{day.label}</option>)}</select></Field><Field label="Format"><select value={slotFormat} onChange={(event) => setSlotFormat(event.target.value)}>{FORMATS[slotPlatform].map((format) => <option key={format} value={format}>{FORMAT_LABELS[format]||format}</option>)}</select></Field><Field label="Saat (Türkiye)"><Input type="time" value={slotTime} onInput={e=>setSlotTime(e.currentTarget.value)} onChange={e=>setSlotTime(e.target.value)}/></Field><div className="field grow"><label htmlFor="setup-slot-name">Takvimde görünecek ad</label><Input id="setup-slot-name" value={slotLabel} onChange={(event) => setSlotLabel(event.target.value)} placeholder="Örn. Haftalık uzun video" /></div><Button type="button" onClick={addSlot}><Plus size={16} /> Ekle</Button></div>
        <div className="template-actions"><Button type="button" variant="outline" size="sm" onClick={() => {if(!slots.length||window.confirm("Mevcut taslak takvim örnek planla değiştirilsin mi?")){setSlots(TEMPLATE.map(slot=>({...slot,client_id:uid()})));setError("");}}}>Örnek planı kullan</Button>{slots.length > 0 && <button type="button" onClick={() => {if(window.confirm("Taslak takvimdeki tüm yuvalar kaldırılsın mı?"))setSlots([]);}}>Takvimi temizle</button>}</div>
        <div className="week-preview">{groupedSlots.map((day) => <div className="preview-day" key={day.value}><strong>{day.label}</strong><div>{day.slots.length ? day.slots.map((slot) => <span className={`preview-slot ${slot.platform.toLowerCase()}`} key={slot.client_id}><PlatformIcon platform={slot.platform} size={15} /><span>{slot.label}<small>{slot.platform} · {FORMAT_LABELS[slot.format]||slot.format}{slot.time && ` · ${slot.time}`}</small></span><button type="button" aria-label={`${day.label} ${slot.label} yuvasını kaldır`} onClick={() => setSlots((items) => items.filter((item) => item.client_id !== slot.client_id))}><Trash2 size={14} /></button></span>) : <em>Yayın planı yok</em>}</div></div>)}</div>
      </div>}

      {step === 1 && <div className="onboarding-step"><div className="step-title"><Building2 size={24} /><div><h1 ref={titleRef} tabIndex={-1}>Sponsorlarını ekle</h1><p>Marka adı, sitesi ve logosu sponsor kartlarında kullanılır. Bu adım isteğe bağlıdır.</p></div></div>
        <div className="onboarding-form-grid"><Field label="Marka adı"><Input value={sponsorForm.name} onChange={(event) => setSponsorForm({ ...sponsorForm, name: event.target.value })} placeholder="Örn. Acme" /></Field><Field label="Web sitesi"><Input type="url" value={sponsorForm.website_url} onChange={(event) => setSponsorForm({ ...sponsorForm, website_url: event.target.value })} placeholder="https://" /></Field><Field label="Logo bağlantısı"><Input type="url" value={sponsorForm.logo_url} onChange={(event) => setSponsorForm({ ...sponsorForm, logo_url: event.target.value })} placeholder="https://.../logo.png" /></Field><Field label="Not"><Input value={sponsorForm.notes} onChange={(event) => setSponsorForm({ ...sponsorForm, notes: event.target.value })} placeholder="İletişim veya anlaşma notu" /></Field></div>
        <Button type="button" onClick={addSponsor}><Plus size={16} /> Sponsoru listeye ekle</Button>
        <div className="onboarding-list">{sponsors.map((sponsor) => <div key={sponsor.client_id} className="onboarding-list-row">{sponsor.logo_url ? <img src={sponsor.logo_url} alt="" /> : <span>{sponsor.name.slice(0, 2).toUpperCase()}</span>}<div><strong>{sponsor.name}</strong><small>{sponsor.website_url || "Web sitesi eklenmedi"}</small></div><button type="button" aria-label={`${sponsor.name} sponsorunu kaldır`} onClick={()=>removeSponsor(sponsor.client_id)}><Trash2 size={16} /></button></div>)}{!sponsors.length && <div className="onboarding-empty">Sponsorları daha sonra da ekleyebilirsin.</div>}</div>
      </div>}

      {step === 2 && <div className="onboarding-step"><div className="step-title"><History size={24} /><div><h1 ref={titleRef} tabIndex={-1}>Başlangıç kayıtlarını ekle</h1><p>Yayımlanmış veya planlanmış içeriklerini ve finans hareketlerini başlangıçta ekleyebilirsin.</p></div></div>
        <div className="setup-history-tabs" role="group" aria-label="Başlangıç kaydı türü"><button type="button" aria-pressed={historyTab==='content'} onClick={()=>setHistoryTab('content')}>İçerikler <span>{publications.length}</span></button><button type="button" aria-pressed={historyTab==='finance'} onClick={()=>setHistoryTab('finance')}>Finans hareketleri <span>{transactions.length}</span></button></div>
        <section className="history-section" hidden={historyTab!=='content'}><h2>İçerik ekle</h2><div className="onboarding-form-grid"><div className="wide"><Field label="Başlık"><Input value={publicationForm.title} onChange={(event) => setPublicationForm({ ...publicationForm, title: event.target.value })} /></Field></div><Field label="Sponsor"><select value={publicationForm.sponsor_ref} onChange={(event) => setPublicationForm({ ...publicationForm, sponsor_ref: event.target.value })}><option value="">Organik içerik</option>{sponsors.map((sponsor) => <option key={sponsor.client_id} value={sponsor.client_id}>{sponsor.name}</option>)}</select></Field><Field label="Platform"><select value={publicationForm.platform} onChange={(event) => { const platform = event.target.value as Platform; setPublicationForm({ ...publicationForm, platform, format: FORMATS[platform][0]! }); }}>{PLATFORMS.map((platform) => <option key={platform.value}>{platform.value}</option>)}</select></Field><Field label="Format"><select value={publicationForm.format} onChange={(event) => setPublicationForm({ ...publicationForm, format: event.target.value })}>{FORMATS[publicationForm.platform].map((format) => <option key={format} value={format}>{FORMAT_LABELS[format]||format}</option>)}</select></Field><Field label="Takvim tarihi"><Input type="date" value={publicationForm.planned_date} onChange={(event) => setPublicationForm({ ...publicationForm, planned_date: event.target.value })} /></Field><Field label="Durum"><select value={publicationForm.status} onChange={(event) => setPublicationForm({ ...publicationForm, status: event.target.value as PublicationDraft["status"] })}><option value="published">Yayında</option><option value="planned">Planlandı</option></select></Field>{publicationForm.status === "published" && <Field label="Gerçek yayın tarihi"><Input type="date" value={publicationForm.published_date} onChange={(event) => setPublicationForm({ ...publicationForm, published_date: event.target.value })} /></Field>}<Field label="Bağlantı"><Input type="url" value={publicationForm.url} onChange={(event) => setPublicationForm({ ...publicationForm, url: event.target.value })} placeholder="https://" /></Field><Field label="Ücret"><Input inputMode="decimal" value={publicationForm.fee} onChange={(event) => setPublicationForm({ ...publicationForm, fee: event.target.value })} /></Field><Field label="Para birimi"><select value={publicationForm.currency} onChange={(event) => setPublicationForm({ ...publicationForm, currency: event.target.value as Currency })}><option value="TRY">TL</option><option value="USD">USD</option></select></Field></div><Button type="button" variant="outline" onClick={addPublication}><Plus size={16} /> İçeriği ekle</Button>
          {publications.map((item) => <div className="compact-entry" key={item.client_id}><PlatformIcon platform={item.platform} size={16} /><span><strong>{item.title}</strong><small>{item.planned_date} · {item.status === "published" ? "Yayında" : "Planlı"}</small></span><button type="button" aria-label={`${item.title} içeriğini kaldır`} onClick={() => setPublications((items) => items.filter((entry) => entry.client_id !== item.client_id))}><Trash2 size={15} /></button></div>)}</section>
        <section className="history-section" hidden={historyTab!=='finance'}><h2>Finans hareketi ekle</h2><div className="onboarding-form-grid"><Field label="Tür"><select value={transactionForm.kind} onChange={(event) => setTransactionForm({ ...transactionForm, kind: event.target.value as TransactionDraft["kind"] })}><option value="income">Tahsilat</option><option value="credit">Platform kredisi</option><option value="expense">Gider</option></select></Field><Field label="Sponsor"><select value={transactionForm.sponsor_ref} onChange={(event) => setTransactionForm({ ...transactionForm, sponsor_ref: event.target.value })}><option value="">{transactionForm.kind === "expense" ? "Genel gider" : "Sponsor seç"}</option>{sponsors.map((sponsor) => <option key={sponsor.client_id} value={sponsor.client_id}>{sponsor.name}</option>)}</select></Field><Field label="Tutar"><Input inputMode="decimal" value={transactionForm.amount} onChange={(event) => setTransactionForm({ ...transactionForm, amount: event.target.value })} /></Field><Field label="Para birimi"><select value={transactionForm.currency} onChange={(event) => setTransactionForm({ ...transactionForm, currency: event.target.value as Currency })}><option value="TRY">TL</option><option value="USD">USD</option></select></Field><Field label="Tarih"><Input type="date" value={transactionForm.occurred_on} onChange={(event) => setTransactionForm({ ...transactionForm, occurred_on: event.target.value })} /></Field><div className="wide"><Field label="Açıklama"><Input value={transactionForm.note} onChange={(event) => setTransactionForm({ ...transactionForm, note: event.target.value })} /></Field></div></div><Button type="button" variant="outline" onClick={addTransaction}><Plus size={16} /> Finans hareketini ekle</Button>
          {transactions.map((item) => <div className="compact-entry" key={item.client_id}><span className="entry-kind">{item.kind === "income" ? "↓" : item.kind === "credit" ? "◆" : "↑"}</span><span><strong>{item.note || (item.kind === "income" ? "Tahsilat" : item.kind === "credit" ? "Platform kredisi" : "Gider")}</strong><small>{item.amount} {item.currency} · {item.occurred_on}</small></span><button type="button" aria-label={`${item.note || item.amount} işlemini kaldır`} onClick={() => setTransactions((items) => items.filter((entry) => entry.client_id !== item.client_id))}><Trash2 size={15} /></button></div>)}</section>
      </div>}

      {step === 3 && <div className="onboarding-step final-step"><div className="finish-icon"><Check size={30} /></div><h1 ref={titleRef} tabIndex={-1}>Son bir kontrol.</h1><p><strong>{workspaceName}</strong> için aşağıdaki kayıtlar oluşturulacak.</p><div className="setup-summary">{[[slots.length,'Haftalık yuva',0],[sponsors.length,'Sponsor',1],[publications.length,'İçerik',2],[transactions.length,'Finans hareketi',2]].map(([count,label,index])=><button type="button" key={label} disabled={busy} onClick={()=>{setStep(Number(index));setHistoryTab(label==='Finans hareketi'?'finance':'content');}}><strong>{count}</strong><span>{label}</span><small>Düzenle <ArrowRight size={12}/></small></button>)}</div><div className="setup-review-plan">{groupedSlots.filter(day=>day.slots.length).map(day=><div key={day.value}><strong>{day.label}</strong><span>{day.slots.map(slot=>`${slot.platform} · ${FORMAT_LABELS[slot.format]||slot.format}${slot.time?' '+slot.time:''}`).join(' / ')}</span></div>)}</div><Button type="button" disabled={busy} onClick={() => void finish()}>{busy ? "Kuruluyor…" : "Çalışma alanını oluştur"}</Button></div>}
      {error && <div className="form-error onboarding-error" role="alert">{error}</div>}
      <div className="onboarding-nav">{step > 0 ? <Button type="button" variant="outline" disabled={busy} onClick={() => { setStep((value) => value - 1); setError(""); }}><ArrowLeft size={16} /> Geri</Button> : <span />}{step < 3 && <Button type="button" onClick={goNext}>{step===1&&!sponsors.length?"Şimdilik geç":step===2?"Özeti gör":"Devam et"} <ArrowRight size={16} /></Button>}</div>
    </CardContent></Card>
  </div></div></div></main>;
}
