import { CorrespondencePage } from "./Correspondence";
import { Auth, LoadingScreen } from "./Auth";
import { ProfileSelect, ProfileManager, type ContentProfile } from "./Profiles";
import { AccountsPage, Field, type Account } from "./Accounts";
import { ScheduleEditor, PlatformIcon } from "./ScheduleEditor";
import { useCallback, useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, Textarea } from "poyraz-ui/atoms";
import { ArrowDownLeft, ArrowUpRight, CreditCard, CalendarDays, ChevronLeft, ChevronRight, CircleDollarSign, Clapperboard, LayoutGrid, List, PencilLine, SlidersHorizontal, LogOut, Plus, Search, Trash2, X as CloseIcon } from "lucide-react";
import "poyraz-ui/preset.css";
import "./style.css";
import "./yayvio.css";
import { calendarEntries, calendarTime, groupDay, isSocialChannel, isComment, type DayGroup, type SocialSelection, type SocialKind } from "./calendar-view";
import sidebarLogo from "../assets/brand/v1/logo/horizontal-color.svg";
import compactLogo from "../assets/brand/v1/logo/mark-color.svg";
import { EditorSheet } from "./EditorSheet";
import { NavIcon } from "./NavIcon";
import { DashboardCharts, type CashflowMonth } from "./DashboardCharts";
import { Onboarding, type OnboardingStatus } from "./Onboarding";

type Currency = "TRY" | "USD";
type MoneyMetric = "contracted" | "received" | "credit" | "spent" | "outstanding";
type Money = Record<Currency, Record<MoneyMetric, number>>;
type Sponsor = { id: string; slug: string; name: string; website_url: string | null; logo_url: string | null; notes: string; published?: number; planned?: number; money?: Money };
type PaymentStatus = "paid" | "partial" | "waiting" | "not_due" | "no_fee";
type Publication = { id: string; profile_id: string; sponsor_id: string | null; sponsor_name?: string | null; platform: string; format: string; slot_id: string | null; title: string; planned_date: string; planned_time: string | null; published_date: string | null; published_time: string | null; status: "planned" | "published" | "cancelled"; url: string | null; fee_minor: number; currency: Currency; notes: string; review_status?: "none" | "upcoming" | "review" | "approved"; paid_minor?: number; outstanding_minor?: number; payment_status?: PaymentStatus };
type Transaction = { id: string; movement_id?: string | null; sponsor_id: string | null; sponsor_name?: string | null; publication_id: string | null; publication_title?: string | null; kind: "income" | "expense" | "credit"; amount_minor: number; currency: Currency; applied_minor: number | null; applied_currency: Currency | null; occurred_on: string; note: string };
type Slot = { id: string; weekday: number; platform: string; format: string; label: string; date: string; time?: string | null };
type Schedule = { enabled: boolean; monday: string; profile_id: string; slots: Slot[]; publications: Publication[] };
type Dashboard = { sponsorCount: number; publicationCount: number; publishedCount: number; plannedCount: number; money: Money; cashflow: CashflowMonth[] };
type Rate = { date: string; usdTry: number; source: string } | null;
type Page = "dashboard" | "calendar" | "sponsors" | "finance" | "accounts" | "mail";

const DAYS = ["Pazartesi", "Salı", "Çarşamba", "Perşembe", "Cuma", "Cumartesi", "Pazar"];
const PLATFORMS = ["YouTube", "Instagram", "TikTok", "LinkedIn", "X", "Substack", "Reddit"];
const emptyMoney: Money = { TRY: { contracted: 0, received: 0, credit: 0, spent: 0, outstanding: 0 }, USD: { contracted: 0, received: 0, credit: 0, spent: 0, outstanding: 0 } };
const trDate = (value: string) => new Date(`${value}T12:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const shortDate = (value: string) => new Date(`${value}T12:00:00Z`).toLocaleDateString("tr-TR", { day: "numeric", month: "short", timeZone: "UTC" });
const money = (minor: number, currency: Currency) => new Intl.NumberFormat("tr-TR", { style: "currency", currency, maximumFractionDigits: 2 }).format(minor / 100);
const todayIstanbul = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Istanbul", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
const shiftDate = (value: string, days: number) => { const d = new Date(`${value}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + days); return d.toISOString().slice(0, 10); };
const parseAmount = (value: string) => { const normalized = value.trim().replace(/\s/g, "").replace(/,/g, "."); const n = Number(normalized); return Number.isFinite(n) ? Math.round(n * 100) : NaN; };
const convertedMinor = (data: Money, key: MoneyMetric, currency: Currency, rate: Rate) => {
  if (!rate) return data[currency][key];
  return currency === "TRY"
    ? data.TRY[key] + Math.round(data.USD[key] * rate.usdTry)
    : data.USD[key] + Math.round(data.TRY[key] / rate.usdTry);
};
const sourceBreakdown = (data: Money, key: MoneyMetric) => [
  data.TRY[key] ? money(data.TRY[key], "TRY") : "",
  data.USD[key] ? money(data.USD[key], "USD") : "",
].filter(Boolean).join(" + ") || money(0, "TRY");
const transactionLabel = (kind: Transaction["kind"]) => kind === "income" ? "Tahsilat" : kind === "credit" ? "Platform kredisi" : "Gider";

async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, { credentials: "same-origin", ...options, headers: { "Content-Type": "application/json", ...options?.headers } });
  const body = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(body.error || `İstek başarısız (${response.status})`);
  return body as T;
}
const post = <T,>(path: string, data: unknown) => api<T>(path, { method: "POST", body: JSON.stringify(data) });
const patch = <T,>(path: string, data: unknown) => api<T>(path, { method: "PATCH", body: JSON.stringify(data) });
const remove = <T,>(path: string) => api<T>(path, { method: "DELETE" });

function App() {
  const [user, setUser] = useState<{ email: string } | null | undefined>(undefined);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [onboarding, setOnboarding] = useState<OnboardingStatus | null>(null);
  const [accountMovementId,setAccountMovementId] = useState<string|null>(null);
  const [profiles,setProfiles]=useState<ContentProfile[]>([]);
  const [profileId,setProfileId]=useState(()=>localStorage.getItem('spawn-content-profile')||'default');
  const [profileManager,setProfileManager]=useState<'manage'|'new'|null>(null);
  const refreshSequence=useRef(0);
  const [scheduleEditor, setScheduleEditor] = useState(false);
  const [page, setPage] = useState<Page>("dashboard");
  const [selectedSponsorId, setSelectedSponsorId] = useState<string | null>(null);
  const [sponsors, setSponsors] = useState<Sponsor[]>([]);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const [dashboard, setDashboard] = useState<Dashboard | null>(null);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [rate, setRate] = useState<Rate>(null);
  const [week, setWeek] = useState(todayIstanbul);
  const [modal, setModal] = useState<"sponsor" | "publication" | "transaction" | null>(null);
  const [editingPublication, setEditingPublication] = useState<Publication | null>(null);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [presetTransactionPublication, setPresetTransactionPublication] = useState<Publication | null>(null);
  const [socialPreset, setSocialPreset] = useState<SocialSelection>();
  const [presetSlot, setPresetSlot] = useState<Slot | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);
  const [search, setSearch] = useState("");
  const [displayCurrency, setDisplayCurrency] = useState<Currency>(() => localStorage.getItem("spawn-display-currency") === "USD" ? "USD" : "TRY");

  useEffect(() => { api<{ user: { email: string } }>("/me").then((r) => setUser(r.user)).catch(async () => {
    try { const status = await api<{ needsSetup: boolean }>("/setup-status"); setNeedsSetup(status.needsSetup); } catch { /* Login remains available if status cannot be checked. */ }
    setUser(null);
  }); }, []);
  const refresh = useCallback(async () => {
    if (!user || !onboarding?.completed) return;
    try {
      const sequence=++refreshSequence.current;
      const [s, c, d, t, p] = await Promise.all([
        api<{ sponsors: Sponsor[] }>("/sponsors"),
        api<Schedule>(`/schedule?week=${week}&profile=${encodeURIComponent(profileId)}`),
        api<Dashboard>("/dashboard"),
        api<{ transactions: Transaction[] }>("/transactions"),
        api<{profiles:ContentProfile[]}>("/profiles"),
      ]);
      if(sequence!==refreshSequence.current)return;
      setProfiles(p.profiles); setSponsors(s.sponsors); setSchedule(c); setDashboard(d); setTransactions(t.transactions);
    } catch (e) { setError((e as Error).message); }
  }, [user, week, profileId, onboarding?.completed]);
  useEffect(() => { void refresh(); return ()=>{refreshSequence.current++;}; }, [refresh]);
  useEffect(()=>{localStorage.setItem('spawn-content-profile',profileId);},[profileId]);
  useEffect(()=>{if(user)api<{profiles:ContentProfile[]}>('/profiles').then(r=>{setProfiles(r.profiles);if(!r.profiles.some(p=>p.id===profileId))setProfileId('default');}).catch(()=>{});},[user,profileId]);
  const selectProfile=(id:string)=>{refreshSequence.current++;setSchedule(null);setProfileId(id);};
  useEffect(() => { if (user) api<{ rate: Rate }>("/rate").then((r) => setRate(r.rate)).catch(() => {}); }, [user]);
  useEffect(() => { if (user) api<OnboardingStatus>("/onboarding").then(setOnboarding).catch((caught) => setError((caught as Error).message)); else setOnboarding(null); }, [user]);
  useEffect(() => { localStorage.setItem("spawn-display-currency", displayCurrency); }, [displayCurrency]);

  const openPublication: OpenPublication = (slot, item, preset) => { setSocialPreset(preset); setPresetSlot(slot || null); setEditingPublication(item || null); setError(""); setModal("publication"); };
  const openTransaction = (item?: Transaction, publication?: Publication) => { if(item?.movement_id){setAccountMovementId(item.movement_id);setPage("accounts");return;} setEditingTransaction(item || null); setPresetTransactionPublication(publication || null); setError(""); setModal("transaction"); };
  const closeModal = () => { setModal(null); setEditingPublication(null); setEditingTransaction(null); setPresetTransactionPublication(null); setPresetSlot(null); setError(""); };
  const afterSave = async () => { closeModal(); setRevision((n) => n + 1); await refresh(); };
  const deletePublication = async (item: Publication) => {
    if (!window.confirm(`“${item.title}” içeriği kaldırılsın mı? İlişkili finans hareketleri korunur.`)) return;
    setBusy(true); setError("");
    try { await remove(`/publications/${item.id}`); await afterSave(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const deleteSponsor = async (sponsor: Sponsor) => {
    if (!window.confirm(`“${sponsor.name}” sponsor listesinden kaldırılsın mı? Geçmiş içerikler ve finans hareketleri korunur.`)) return;
    setBusy(true); setError("");
    try { await remove(`/sponsors/${sponsor.id}`); setSelectedSponsorId(null); await afterSave(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };
  const deleteTransaction = async (item: Transaction) => {
    const subject = item.publication_title ? `“${item.publication_title}” için ` : "";
    if (!window.confirm(`${subject}${money(item.amount_minor, item.currency)} tutarındaki ${transactionLabel(item.kind).toLocaleLowerCase("tr")} silinsin mi? İlgili video ve finans toplamları yeniden hesaplanır.`)) return;
    setBusy(true); setError("");
    try { await remove(`/transactions/${item.id}`); await afterSave(); }
    catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  };

  if (user === undefined) return <LoadingScreen label="Yayvio yükleniyor…"/>;
  if (!user) return <Auth setup={needsSetup} onAuthenticated={setUser}/>;
  if (!onboarding) return <LoadingScreen label="Çalışma alanı hazırlanıyor…" error={error} retry={()=>{setError("");api<OnboardingStatus>("/onboarding").then(setOnboarding).catch(e=>setError(e.message));}}/>;
  if (!onboarding.completed) return <Onboarding initialName={onboarding.workspaceName} onComplete={setOnboarding} />;
  const currentSponsor = sponsors.find((s) => s.id === selectedSponsorId) || null;
  const accountName = user.email.split("@")[0] || "Yönetici";
  const accountInitials = accountName.replace(/[^a-z0-9]/gi, "").slice(0, 2).toUpperCase() || "SP";
  const headline = page === "mail" ? "Yazışmalar" : page === "dashboard" ? "Genel bakış" : page === "calendar" ? "İçerik takvimi" : page === "accounts" ? "Hesaplar" : page === "finance" ? "Finans" : currentSponsor ? currentSponsor.name : "Sponsorlar";
  const menu = [
    { key: "dashboard" as Page, label: "Genel bakış" },
    { key: "calendar" as Page, label: "İçerik takvimi" },
    { key: "sponsors" as Page, label: "Sponsorlar" },
    { key: "mail" as Page, label: "Yazışmalar" },
    { key: "finance" as Page, label: "Finans" },
    { key: "accounts" as Page, label: "Hesaplar" },
  ];

  return <div className="app-shell">
    <aside className="sidebar">
      <div className="brand-mark"><img className="sidebar-logo-full" src={sidebarLogo} alt="Yayvio" /><img className="sidebar-logo-compact" src={compactLogo} alt="Yayvio" /></div>
      
      <nav aria-label="Ana menü">{menu.map(({ key, label }) => <button key={key} aria-label={label} aria-current={page === key ? "page" : undefined} className={`nav-item ${page === key ? "active" : ""}`} onClick={() => { setPage(key); setAccountMovementId(null); setSelectedSponsorId(null); if (key === "dashboard") setWeek(todayIstanbul()); }}><NavIcon name={key} /> {label}</button>)}</nav>
      <div className="sidebar-spacer" />
      <div className="sidebar-foot"><div className="avatar">{accountInitials}</div><div className="user-meta"><strong>{accountName}</strong><small>{user.email}</small></div><button className="icon-button" title="Çıkış yap" onClick={async () => { await post("/logout", {}); setUser(null); }}><LogOut size={18} /></button></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><div className="topbar-context"><h1>{headline}</h1>{page!=="mail"&&<ProfileSelect profiles={profiles} selected={profileId} onSelect={selectProfile} onManage={()=>setProfileManager('manage')} onCreate={()=>setProfileManager('new')}/>}</div><div className="topbar-actions">{page!=="mail"&&<CurrencySwitch value={displayCurrency} onChange={setDisplayCurrency} />}<span className="today-chip">{trDate(todayIstanbul())}</span>{page!=="mail"&&<Button onClick={() => openPublication()}><Plus size={17} /> Yeni içerik</Button>}</div></header>
      {error && <div className="error-banner">{error}<button onClick={() => setError("")}><CloseIcon size={16} /></button></div>}
      {page === "dashboard" && <DashboardPage profileName={profiles.find(p=>p.id===profileId)?.name||"Ana profil"} data={dashboard} schedule={schedule} sponsors={sponsors} rate={rate} displayCurrency={displayCurrency} onCalendar={() => setPage("calendar")} onSponsor={(id) => { setSelectedSponsorId(id); setPage("sponsors"); }} onAdd={() => openPublication()} />}
      {page === "calendar" && <CalendarPage key={profileId} profile={profiles.find(p=>p.id===profileId)} schedule={schedule?.profile_id===profileId?schedule:null} onWeek={setWeek} onAdd={openPublication} editing={modal !== null} busy={busy} error={error} onDelete={deletePublication} onEditSchedule={() => setScheduleEditor(true)} />}
      {page === "sponsors" && (currentSponsor ? <SponsorDetail profileId={profileId} profiles={profiles} key={`${currentSponsor.id}-${revision}`} sponsor={currentSponsor} rate={rate} displayCurrency={displayCurrency} onBack={() => setSelectedSponsorId(null)} onEdit={() => { setError(""); setModal("sponsor"); }} onDelete={() => void deleteSponsor(currentSponsor)} onAddPublication={() => openPublication()} onAddSlotPublication={(slot) => openPublication(slot)} onAddTransaction={() => openTransaction()} onAddPayment={(publication) => openTransaction(undefined, publication)} onEditTransaction={openTransaction} onEditPublication={(item) => openPublication(undefined, item)} /> : <SponsorsPage sponsors={sponsors.filter((s) => s.name.toLocaleLowerCase("tr").includes(search.toLocaleLowerCase("tr")))} search={search} rate={rate} displayCurrency={displayCurrency} onSearch={setSearch} onSelect={setSelectedSponsorId} onAdd={() => { setError(""); setModal("sponsor"); }} />)}
      {page === "finance" && <FinancePage dashboard={dashboard} transactions={transactions} rate={rate} displayCurrency={displayCurrency} onAdd={() => openTransaction()} onEdit={openTransaction} />}
      {page === "mail" && <CorrespondencePage sponsors={sponsors}/> }
      {page === "accounts" && <AccountsPage initialMovementId={accountMovementId} sponsors={sponsors} currency={displayCurrency} rate={rate} onChanged={() => {void refresh();setRevision(n=>n+1);}} />}
    </main>
    {profileManager && <ProfileManager startNew={profileManager==='new'} profiles={profiles} close={()=>setProfileManager(null)} onSaved={async id=>{const r=await api<{profiles:ContentProfile[]}>("/profiles");setProfiles(r.profiles);selectProfile(id);setProfileManager(null);await refresh();}}/>}
    {scheduleEditor && <ScheduleEditor profileId={profileId} close={() => setScheduleEditor(false)} onSaved={async()=>{await refresh();setRevision(n=>n+1);}}/>}
    {modal && <EditorSheet key={`${modal}-${editingPublication?.id||editingTransaction?.id||currentSponsor?.id||'new'}`} busy={busy} close={closeModal} title={modal === "sponsor" ? currentSponsor ? "Sponsoru düzenle" : "Yeni sponsor" : modal === "publication" ? editingPublication ? "İçeriği düzenle" : "Yeni içerik" : editingTransaction ? "İşlemi düzenle" : "Yeni işlem"} description={modal === "publication" ? "Yayın planını, kanalını ve sponsor bilgilerini düzenle." : modal === "sponsor" ? "Marka bilgileri ve iş birliği notlarını bir arada tut." : "Tutarı, ilgili içeriği ve ödeme hesabını belirle."}>
      {error && <div className="form-error">{error}</div>}
      {modal === "sponsor" && <SponsorForm sponsor={currentSponsor} busy={busy} onSubmit={async (data) => { setBusy(true); setError(""); try { if (currentSponsor) await patch(`/sponsors/${currentSponsor.id}`, data); else await post("/sponsors", data); await afterSave(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }} />}
      {modal === "publication" && <PublicationForm preset={socialPreset} profiles={profiles} defaultProfile={profileId} sponsors={sponsors} slot={presetSlot} item={editingPublication} defaultSponsor={page === "sponsors" ? selectedSponsorId : null} busy={busy} onDelete={editingPublication ? () => void deletePublication(editingPublication) : undefined} onSubmit={async (data) => { setBusy(true); setError(""); try { if (editingPublication) await patch(`/publications/${editingPublication.id}`, data); else await post("/publications", data); await afterSave(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }} />}
      {modal === "transaction" && <TransactionForm sponsors={sponsors} item={editingTransaction} defaultSponsor={page === "sponsors" ? selectedSponsorId : null} defaultPublication={presetTransactionPublication} rate={rate} busy={busy} onDelete={editingTransaction ? () => void deleteTransaction(editingTransaction) : undefined} onSubmit={async (data) => { setBusy(true); setError(""); try { if (editingTransaction) await patch(`/transactions/${editingTransaction.id}`, data); else await post("/transactions", data); await afterSave(); } catch (e) { setError((e as Error).message); } finally { setBusy(false); } }} />}
    </EditorSheet>}
  </div>;
}

function CurrencySwitch({ value, onChange }: { value: Currency; onChange: (value: Currency) => void }) {
  return <div className="currency-switch" aria-label="Gösterim para birimi">{(["TRY", "USD"] as const).map((currency) => <button type="button" key={currency} className={value === currency ? "active" : ""} aria-pressed={value === currency} onClick={() => onChange(currency)}>{currency === "TRY" ? "TL" : "USD"}</button>)}</div>;
}

function AmountCards({ data, rate, displayCurrency }: { data: Money; rate: Rate; displayCurrency: Currency }) {
  const values = [
    { label: "Anlaşılan", key: "contracted" as const, tone: "blue" },
    { label: "Tahsil edilen (brüt)", key: "received" as const, tone: "green" },
    { label: "Platform kredisi", key: "credit" as const, tone: "purple" },
    { label: "Bekleyen alacak", key: "outstanding" as const, tone: "amber" },
    { label: "Gider", key: "spent" as const, tone: "rose" },
  ];
  return <><div className="stat-grid">{values.map(({ label, key, tone }) => <Card key={key} className={`stat-card tone-${tone}`}><CardContent><div className="stat-label">{label}</div><div className="stat-value">{money(convertedMinor(data, key, displayCurrency, rate), displayCurrency)}</div><div className="stat-secondary">Kayıtlar: {sourceBreakdown(data, key)}</div></CardContent></Card>)}</div>{rate ? <div className="rate-note">{rate.source} · {trDate(rate.date)} · 1 USD = {rate.usdTry.toLocaleString("tr-TR", { minimumFractionDigits: 4, maximumFractionDigits: 4 })} TL. Toplamlar seçili para birimine bu referans kuruyla çevrilir.</div> : <div className="rate-note rate-error">Canlı kur alınamadı. Kartlarda yalnızca seçili para birimindeki kayıtlar gösteriliyor.</div>}</>;
}

function DashboardPage({ profileName, data, schedule, sponsors, rate, displayCurrency, onCalendar, onSponsor, onAdd }: { profileName:string; data: Dashboard | null; schedule: Schedule | null; sponsors: Sponsor[]; rate: Rate; displayCurrency: Currency; onCalendar: () => void; onSponsor: (id: string) => void; onAdd: () => void }) {
  const upcoming = schedule?.publications.filter((p) => p.status === "planned").sort((a,b) => `${a.planned_date} ${a.planned_time || "99:99"}`.localeCompare(`${b.planned_date} ${b.planned_time || "99:99"}`)).slice(0, 5) || [];
  return <div className="page-stack dashboard-page">
    <AmountCards data={data?.money || emptyMoney} rate={rate} displayCurrency={displayCurrency} />
    <DashboardCharts cashflow={data?.cashflow || []} schedule={schedule} currency={displayCurrency} rate={rate} profileName={profileName}/>
    <div className="two-columns"><Card className="content-card"><CardHeader><div className="card-header-row"><div><CardTitle>{profileName} · Bu haftanın planı</CardTitle></div><Button size="sm" variant="outline" onClick={onCalendar}>Tümünü gör</Button></div></CardHeader><CardContent>{upcoming.length ? upcoming.map((item) => <div className="list-row" key={item.id}><span className={`platform-dot ${item.platform.toLowerCase()}`} /><div className="row-main"><strong>{item.title}</strong><small>{item.platform} · {item.sponsor_name || "Organik içerik"}</small></div><span className="row-date">{shortDate(item.planned_date)}{item.planned_time && ` · ${item.planned_time}`}</span></div>) : <Empty text="Henüz gerçek tarihli içerik eklenmedi." action="İçerik ekle" onAction={onAdd} />}</CardContent></Card>
      <Card className="content-card"><CardHeader><CardTitle>Sponsorların</CardTitle></CardHeader><CardContent>{sponsors.slice(0, 5).map((s) => <button className="sponsor-row" onClick={() => onSponsor(s.id)} key={s.id}><SponsorLogo sponsor={s} /><span><strong>{s.name}</strong><small>{s.published || 0} yayımlandı · {s.planned || 0} bekliyor</small></span><ChevronRight size={16} /></button>)}</CardContent></Card></div>
  </div>;
}

const FORMAT_LABELS: Record<string, string> = { long: "Uzun video", short: "Short", reel: "Reel", tiktok: "Video", carousel: "Karusel", teaser: "Duyuru", tip: "İpucu", post: "Gönderi", comment: "Yorum", article: "Blog / Makale", newsletter: "Haber bülteni", other: "Diğer" };
type SocialGroup = DayGroup<Slot, Publication>;
type OpenPublication = (slot?: Slot, item?: Publication, preset?: SocialSelection) => void;

function GroupCard({ group, open }: { group: SocialGroup; open: () => void }) {
  const { platform, kind, rows } = group;
  const saved = rows.filter(row => row.item).length;
  const published = rows.filter(row => row.item?.status === 'published').length;
  const planned = saved - published;
  const empty = rows.length - saved;
  const label = kind === 'comment' ? 'Yorumlar' : 'Gönderiler';
  return <button type="button" className={`publication-card social-card ${platform.toLowerCase()} ${saved ? '' : 'template'}`}
    aria-haspopup="dialog" onClick={open}>
    <span className="publication-card-top"><span className="channel-icon"><PlatformIcon platform={platform}/></span>{platform}<ChevronRight className="social-arrow" size={14}/></span>
    <span className="social-count"><strong>{label}</strong><b>{saved}</b></span>
    <span className="social-totals">
      {published > 0 && <span className="published">{published} yayında</span>}
      {planned > 0 && <span>{planned} planlı</span>}
      {empty > 0 && <span className="empty">{empty} boş yuva</span>}
    </span>
  </button>;
}

function SocialSheet({ group, onAdd, close, onDelete, busy, error }: {
  group: SocialGroup; onAdd: OpenPublication; close: () => void;
  onDelete: (item: Publication) => void; busy: boolean; error: string;
}) {
  const { day, platform, kind, rows } = group;
  const comments = kind === 'comment';
  const title = platform + (comments ? ' yorumları' : ' gönderileri');
  const add = (kind: SocialKind) => onAdd(undefined, undefined, { day, platform, kind });
  return <EditorSheet title={title} description={trDate(day)} icon={<PlatformIcon platform={platform} size={21}/>}
    close={close} busy={busy} guardChanges={false} showStatus={false}>
    <div className="social-actions">
      <Button size="sm" disabled={busy} onClick={() => add(kind)}><Plus size={16}/>{comments ? 'Yorum ekle' : 'Gönderi ekle'}</Button>
      <Button variant="outline" size="sm" disabled={busy} onClick={() => add(comments ? 'post' : 'comment')}><Plus size={16}/>{comments ? 'Gönderi ekle' : 'Yorum ekle'}</Button>
    </div>
    {error && <div className="form-error" role="alert">{error}</div>}
    {!rows.length && <p className="muted">Bu görünümde kayıt kalmadı.</p>}
    <ol className="social-entries">
      {rows.map(({ slot, item }) => {
        const time = item?.status === 'published' ? item.published_time : calendarTime({ item, slot });
        const format = item?.format ?? slot!.format;
        if (!item) return <li key={slot!.id} className="social-vacancy">
          <button disabled={busy} onClick={() => onAdd(slot)}><Plus size={16}/><span>{slot!.label}</span><time>{time}</time></button>
        </li>;
        return <li key={item.id}>
          <div className="social-meta">
            <span className={`card-status ${item.status}`}>{item.status === 'published' ? 'Yayında' : 'Planlı'}</span>
            <time>{item.status === 'published' && item.published_date && item.published_date !== day && shortDate(item.published_date) + ' · '}{time || 'Saat belirtilmedi'}</time>
            <span>{comments ? 'Yorum' : FORMAT_LABELS[format] || format}</span>
          </div>
          <strong>{item.title}</strong>
          {item.notes && <p>{item.notes}</p>}
          {item.sponsor_name && <small>{item.sponsor_name}</small>}
          <div className="social-tools">
            {item.url && /^https?:\/\//i.test(item.url) && <a href={item.url} target="_blank" rel="noopener noreferrer"><ArrowUpRight size={15}/>Bağlantıyı aç</a>}
            <button disabled={busy} onClick={() => onAdd(slot, item)}><PencilLine size={14}/>Düzenle</button>
            <button className="social-remove" disabled={busy} onClick={() => onDelete(item)} aria-label={item.title + ' kaydını kaldır'}><Trash2 size={15}/>Kaldır</button>
          </div>
        </li>;
      })}
    </ol>
  </EditorSheet>;
}

function CalendarPage({ profile, schedule, onWeek, onAdd, onEditSchedule, editing, busy, error, onDelete }: { profile:ContentProfile|undefined; schedule: Schedule | null; onWeek: (date: string) => void; onAdd: OpenPublication; editing: boolean; busy: boolean; error: string; onDelete: (item: Publication) => void; onEditSchedule: () => void }) {
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<SocialSelection | null>(null);
  const [showTemplates, setShowTemplates] = useState(true);
  const [view, setView] = useState<"week" | "agenda">("week");
  if (!schedule) return <div className="loading-panel">Takvim yükleniyor…</div>;
  const enabled = new Set([...(profile?.accounts.map(a=>a.platform)||[]), ...schedule.slots.map(s=>s.platform), ...schedule.publications.map(p=>p.platform)]);
  const platforms = enabled.size ? PLATFORMS.filter(p=>enabled.has(p)) : PLATFORMS;
  const days = Array.from({length:7},(_,i)=>shiftDate(schedule.monday,i));
  const publications = schedule.publications.filter(p=>p.status!=="cancelled");
  const published = publications.filter(p=>p.status==="published").length;
  const entries = (day:string) => calendarEntries(schedule.slots, publications, {day, platform, status, query, showTemplates});
  const activeGroup = selected && groupDay(selected.day, entries(selected.day)).find(
    (card): card is SocialGroup => 'rows' in card && card.platform === selected.platform && card.kind === selected.kind
  );
  return <div className="page-stack calendar-page">
    {selected && !editing && <SocialSheet group={activeGroup || { ...selected, rows: [] }} onAdd={(slot, item, preset) => {
        if (preset) setSelected(preset);
        onAdd(slot, item, preset);
      }}
      close={() => setSelected(null)} busy={busy} error={error} onDelete={onDelete}/>}
    <div className="calendar-toolbar"><div><h2>{shortDate(schedule.monday)} — {trDate(days[6])}</h2><p className="calendar-summary"><span>{publications.length} içerik</span><span className="summary-dot"/>{published} yayında<span className="summary-dot"/>{publications.length-published} planlı</p></div><div className="toolbar-buttons"><Button variant="outline" size="sm" onClick={onEditSchedule}><SlidersHorizontal size={16}/>Haftalık düzen</Button><div className="week-navigation"><button onClick={()=>onWeek(shiftDate(schedule.monday,-7))} aria-label="Önceki hafta"><ChevronLeft size={18}/></button><button onClick={()=>onWeek(todayIstanbul())}>Bu hafta</button><button onClick={()=>onWeek(shiftDate(schedule.monday,7))} aria-label="Sonraki hafta"><ChevronRight size={18}/></button></div></div></div>
    {schedule.enabled===false && <div className="date-warning">Haftalık düzen duraklatıldı. Kayıtların korunuyor; “Haftalık düzen” üzerinden yeniden etkinleştirebilirsin.</div>}
    <section className="planner" aria-label="Yayın planı">
      <div className="planner-controls"><div className="platform-filters" aria-label="Platform filtresi"><button aria-pressed={platform==="all"} onClick={()=>setPlatform("all")}>Tüm kanallar</button>{platforms.map(p=><button key={p} aria-label={p} className={p.toLowerCase()} aria-pressed={platform===p} onClick={()=>setPlatform(p)}><PlatformIcon platform={p}/><span>{p}</span></button>)}</div><div className="view-switch" aria-label="Takvim görünümü"><button aria-pressed={view==="week"} onClick={()=>setView("week")}><LayoutGrid size={15}/>Hafta</button><button aria-pressed={view==="agenda"} onClick={()=>setView("agenda")}><List size={16}/>Liste</button></div></div>
      <div className="planner-filter-row"><label className="planner-search"><Search size={16}/><input aria-label="Takvimde ara" placeholder="İçerik veya sponsor ara…" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="planner-filter-options"><select aria-label="Yayın durumu" value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Tüm durumlar</option><option value="planned">Planlı</option><option value="published">Yayında</option></select><label className="template-toggle"><input type="checkbox" checked={showTemplates} onChange={e=>setShowTemplates(e.target.checked)}/>Boş yuvalar</label></div></div>
      <div className={`planner-days ${view}`}>
        {days.map((day,index)=>{const rows=entries(day);const isToday=day===todayIstanbul();return <section className={`planner-day ${isToday?"is-today":""}`} key={day} aria-label={trDate(day)}><header className="planner-day-head"><span>{DAYS[index]}</span><div><strong>{Number(day.slice(-2))}</strong>{isToday?<span className="today-label">Bugün</span>:<small>{rows.filter(r=>r.item).length} içerik</small>}</div></header><div className="planner-day-content">{rows.length?groupDay(day, rows).map(card => {
          if ('rows' in card) return <GroupCard key={card.platform + ':' + card.kind} group={card}
            open={() => setSelected({ day, platform: card.platform, kind: card.kind })}/>;
          const {slot, item} = card;
          const channel=item?.platform||slot!.platform;return <button key={item?.id||slot!.id} className={`publication-card ${channel.toLowerCase()} ${item?.status||"template"}`} onClick={()=>onAdd(slot,item)}><span className="publication-card-top"><span className="channel-icon"><PlatformIcon platform={channel}/></span><span>{channel}</span><span className="card-time">{calendarTime({item,slot})||"—"}</span></span><span className="publication-format">{FORMAT_LABELS[item?.format||slot!.format]||item?.format||slot?.format}</span><strong>{item?.title||slot?.label}</strong>{item?.sponsor_name&&<span className="card-sponsor"><CircleDollarSign size={12}/>{item.sponsor_name}</span>}<span className={`card-status ${item?.status||"template"}`}>{item?(item.status==="published"?"Yayında":"Planlı"):<><Plus size={12}/>İçerik planla</>}</span>{item?.status==="published"&&<span className="actual-time">Paylaşıldı: {item.published_date?shortDate(item.published_date):"Tarih belirtilmedi"}{item.published_time?` · ${item.published_time}`:" · Saat belirtilmedi"}</span>}</button>;}):<div className="day-empty">{query||platform!=="all"||status!=="all"?"Eşleşen içerik yok":"Planlanmış içerik yok"}</div>}</div></section>;})}
      </div>
      <footer className="planner-footer"><span><span className="legend-dot"/>Planlı <span className="legend-dot live"/>Yayında <span className="legend-dot template"/>Boş yuva</span><span>Türkiye saati · UTC+3</span></footer>
    </section>
  </div>;
}

function SponsorsPage({ sponsors, search, rate, displayCurrency, onSearch, onSelect, onAdd }: { sponsors: Sponsor[]; search: string; rate: Rate; displayCurrency: Currency; onSearch: (v: string) => void; onSelect: (id: string) => void; onAdd: () => void }) {
  return <div className="page-stack sponsors-page"><div className="section-heading"><div><h2>Markalar</h2><p>İş birlikleri, yayınlar ve ödeme durumu.</p></div><Button onClick={onAdd}><Plus size={17}/>Sponsor ekle</Button></div><div className="collection-toolbar"><label className="collection-search"><Search size={16}/><Input aria-label="Sponsor ara" placeholder="Marka adıyla ara…" value={search} onChange={e=>onSearch(e.target.value)}/></label><span className="result-count">{sponsors.length} marka</span></div><div className="sponsor-grid">{sponsors.map(s=>{const values=s.money||emptyMoney; const published=s.published||0,planned=s.planned||0,total=published+planned;return <button className="sponsor-tile" key={s.id} onClick={()=>onSelect(s.id)}><div className="tile-top"><SponsorLogo sponsor={s}/><span className="tile-open"><ChevronRight size={16}/></span></div><h3>{s.name}</h3><span className="sponsor-domain">{s.website_url?.replace(/^https?:\/\//,'').replace(/\/$/,'')||'Web sitesi eklenmedi'}</span><div className="sponsor-amounts"><div><small>Tahsil edilen</small><strong>{money(convertedMinor(values,"received",displayCurrency,rate),displayCurrency)}</strong></div><div><small>Bekleyen alacak</small><strong>{money(convertedMinor(values,"outstanding",displayCurrency,rate),displayCurrency)}</strong></div></div><div className="sponsor-progress" role="meter" aria-label={`${s.name} yayın durumu`} aria-valuenow={published} aria-valuemin={0} aria-valuemax={total||1}><span style={{width:`${total?published/total*100:0}%`}}/></div><div className="tile-counts"><span>{published} yayında</span><span>{planned} planlı</span></div>{(values.TRY.credit>0||values.USD.credit>0)&&<div className="tile-credit"><CreditCard size={13}/>Kredi · {sourceBreakdown(values,"credit")}</div>}</button>;})}</div>{!sponsors.length&&<Empty text={search?'Bu aramayla eşleşen marka yok.':'İlk sponsorunu ekleyerek iş birliklerini takip et.'} action={search?'Aramayı temizle':'Sponsor ekle'} onAction={search?()=>onSearch(''):onAdd}/>}</div>;
}

function SponsorDetail({ profileId, profiles, sponsor, rate, displayCurrency, onBack, onEdit, onDelete, onAddPublication, onAddSlotPublication, onAddTransaction, onAddPayment, onEditPublication, onEditTransaction }: { profileId:string; profiles:ContentProfile[]; sponsor: Sponsor; rate: Rate; displayCurrency: Currency; onBack: () => void; onEdit: () => void; onDelete: () => void; onAddPublication: () => void; onAddSlotPublication: (slot: Slot) => void; onAddTransaction: () => void; onAddPayment: (publication: Publication) => void; onEditPublication: (item: Publication) => void; onEditTransaction: (item: Transaction) => void }) {
  const [detail, setDetail] = useState<{ publications: Publication[]; transactions: Transaction[]; money: Money; published: number; planned: number } | null>(null);
  const [available, setAvailable] = useState<Slot[]>([]);
  const [loadError,setLoadError]=useState('');
  useEffect(() => { let active=true; setDetail(null);setLoadError('');api<NonNullable<typeof detail>>(`/sponsors/${sponsor.id}`).then(r=>{if(active)setDetail(r);}).catch(()=>{if(active)setLoadError('Sponsor bilgileri yüklenemedi. Sayfayı yeniden açmayı dene.');});return()=>{active=false;}; }, [sponsor.id]);
  useEffect(() => { api<{ slots: Slot[] }>(`/available?platform=YouTube&format=long&limit=6&profile=${encodeURIComponent(profileId)}`).then((r) => setAvailable(r.slots)).catch(() => {}); }, [sponsor.id,profileId]);
  if(!detail)return <div className="page-stack"><button className="back-link" onClick={onBack}><ChevronLeft size={16}/>Sponsorlar</button><p className={loadError?"form-error":"muted"} role="status">{loadError||"Sponsor bilgileri yükleniyor…"}</p></div>;
  return <div className="page-stack sponsor-detail-page"><div className="detail-heading"><button className="back-link" onClick={onBack}><ChevronLeft size={16} /> Sponsorlar</button><div className="detail-title"><SponsorLogo sponsor={sponsor} /><div><h2>{sponsor.name}</h2>{sponsor.website_url && <a href={sponsor.website_url} target="_blank" rel="noreferrer">Web sitesini aç ↗</a>}</div><div className="detail-actions"><Button variant="outline" size="sm" onClick={onEdit}>Düzenle</Button><Button variant="outline" size="sm" className="danger-button" onClick={onDelete}><Trash2 size={15} /> Kaldır</Button></div></div>{sponsor.notes && <p className="sponsor-note">{sponsor.notes}</p>}</div>
    <div className="count-strip"><div><strong>{detail?.publications.filter((p) => p.status !== "cancelled" && ["long", "short", "reel", "tiktok", "teaser"].includes(p.format)).length || 0}</strong><span>Anlaşılan video</span></div><div><strong>{detail?.published || 0}</strong><span>Yayımlanan</span></div><div><strong>{detail?.planned || 0}</strong><span>Bekleyen</span></div></div><AmountCards data={detail?.money || emptyMoney} rate={rate} displayCurrency={displayCurrency} />
    {detail && detail.publications.some(p=>p.review_status && p.review_status!=="none") && <div className="count-strip">{([['review','Ödeme incelemesinde'],['upcoming','Onaya gönderilecek']] as const).map(([state,label])=><div key={state}><strong>{(['USD','TRY'] as const).map(c=>{const n=detail.publications.filter(p=>p.review_status===state&&p.status!=="cancelled"&&p.currency===c).reduce((sum,p)=>sum+(p.outstanding_minor||0),0);return n?money(n,c):'';}).filter(Boolean).join(' + ') || '0'}</strong><span>{label}</span></div>)}</div>}
    {available.length > 0 && <Card className="content-card"><CardHeader><CardTitle>Boş YouTube uzun video tarihleri</CardTitle></CardHeader><CardContent><div className="available-dates">{available.map((slot) => <button key={`${slot.date}-${slot.id}`} onClick={() => onAddSlotPublication(slot)}><strong>{shortDate(slot.date)}</strong><small>{slot.label}{slot.time && ` · ${slot.time}`}</small></button>)}</div></CardContent></Card>}
    <Card className="content-card"><CardHeader><div className="card-header-row"><div><CardTitle>Sponsorlu yayınlar</CardTitle></div><Button size="sm" onClick={onAddPublication}><Plus size={16} /> İçerik ekle</Button></div></CardHeader><CardContent>{detail?.publications.filter((p) => p.status !== "cancelled").length ? detail.publications.filter((p) => p.status !== "cancelled").map((p) => <div className="detail-list-row publication-payment-row" key={p.id}><button className="publication-main" onClick={() => onEditPublication(p)}><div><strong>{p.title}</strong><small>{profiles.find(profile=>profile.id===p.profile_id)?.name || "Ana profil"} · {p.platform} · {trDate(p.planned_date)}{p.planned_time && ` · ${p.planned_time}`} {p.url ? "· Bağlantı kayıtlı" : p.status === "published" ? "· Yayın bağlantısı eksik" : ""}</small></div><span className={`status-pill ${p.status}`}>{p.status === "published" ? "Yayında" : "Planlandı"}</span><b>{money(p.fee_minor, p.currency)}</b><ChevronRight size={16} /></button><div className="payment-state"><span className={`payment-pill ${p.payment_status || "not_due"}`}>{p.payment_status === "paid" ? "Tahsil edildi" : p.review_status === "review" ? "Ödeme incelemesinde" : p.review_status === "upcoming" ? "Onaya gönderilecek" : paymentLabel(p.payment_status)}</span>{p.fee_minor > 0 && p.payment_status !== "paid" && <button type="button" onClick={() => onAddPayment(p)}>Ödeme ekle</button>}{p.payment_status === "partial" && <small>{money(p.outstanding_minor || 0, p.currency)} kaldı</small>}</div></div>) : <Empty text="Bu sponsor için içerik henüz eklenmedi." action="İçerik ekle" onAction={onAddPublication} />}</CardContent></Card>
    <Card className="content-card"><CardHeader><div className="card-header-row"><div><CardTitle>Tahsilat, kredi ve giderler</CardTitle></div><Button variant="outline" size="sm" onClick={onAddTransaction}><Plus size={16} /> İşlem ekle</Button></div></CardHeader><CardContent>{detail?.transactions.length ? detail.transactions.map((t) => <button className="detail-list-row" key={t.id} onClick={() => onEditTransaction(t)}><div><strong>{t.note || t.publication_title || transactionLabel(t.kind)}</strong><small>{transactionLabel(t.kind)} · {trDate(t.occurred_on)}{t.publication_title ? ` · ${t.publication_title}` : ""}</small></div><b className={t.kind === "income" ? "positive" : t.kind === "credit" ? "credit" : "negative"}>{t.kind === "expense" ? "−" : "+"}{money(t.amount_minor, t.currency)}</b><ChevronRight size={16} /></button>) : <Empty text="Henüz para hareketi kaydedilmedi." action="İşlem ekle" onAction={onAddTransaction} />}</CardContent></Card>
  </div>;
}

function FinancePage({ dashboard, transactions, rate, displayCurrency, onAdd, onEdit }: { dashboard: Dashboard | null; transactions: Transaction[]; rate: Rate; displayCurrency: Currency; onAdd: () => void; onEdit: (item: Transaction) => void }) {
  const [query,setQuery]=useState(''),[kind,setKind]=useState('all');
  const filtered=transactions.filter(t=>(kind==='all'||t.kind===kind)&&[t.sponsor_name,t.publication_title,t.note].some(v=>(v||'').toLocaleLowerCase('tr').includes(query.toLocaleLowerCase('tr'))));
  return <div className="page-stack finance-page"><div className="section-heading"><div><h2>Finansal özet</h2><p>Brüt gelir, gider ve bekleyen alacaklar. Net bakiyeler Hesaplar ekranında.</p></div><Button onClick={onAdd}><Plus size={17}/>İşlem ekle</Button></div><AmountCards data={dashboard?.money||emptyMoney} rate={rate} displayCurrency={displayCurrency}/><section className="movement-panel"><div className="movement-heading"><div><h2>Finans hareketleri</h2><p>{transactions.length>=300?'Son 300 kayıt içinde':'Tüm kayıtlar içinde'} · {filtered.length} hareket</p></div><label className="collection-search"><Search size={16}/><Input aria-label="Finans hareketi ara" placeholder="Marka, içerik veya açıklama ara…" value={query} onChange={e=>setQuery(e.target.value)}/></label></div><div className="movement-filters" role="group" aria-label="İşlem türü filtresi">{[['all','Tümü'],['income','Tahsilatlar'],['expense','Giderler'],['credit','Platform kredileri']].map(([value,label])=><button key={value} aria-pressed={kind===value} className={kind===value?'active':''} onClick={()=>setKind(value!)}>{label}<span>{transactions.filter(t=>value==='all'||t.kind===value).length}</span></button>)}</div><div className="movement-columns" aria-hidden="true"><span>İşlem / marka</span><span>Tarih</span><span>Tutar</span></div>{filtered.length?filtered.map(t=><button className="finance-row finance-button" key={t.id} onClick={()=>onEdit(t)}><span className={`transaction-icon ${t.kind}`}>{t.kind==='income'?<ArrowDownLeft size={18}/>:t.kind==='credit'?<CreditCard size={18}/>:<ArrowUpRight size={18}/>}</span><div className="row-main"><strong>{t.sponsor_name||'Genel gider'}</strong><small>{t.publication_title||t.note||transactionLabel(t.kind)}</small><span className="movement-kind">{transactionLabel(t.kind)}</span></div><span className="row-date">{trDate(t.occurred_on)}</span><b className={t.kind==='income'?'positive':t.kind==='credit'?'credit':'negative'}>{t.kind==='expense'?'−':'+'}{money(t.amount_minor,t.currency)}</b><ChevronRight className="row-chevron" size={15}/></button>):<Empty text={transactions.length?'Bu filtrelerle eşleşen hareket yok.':'Henüz finans hareketi eklenmedi.'} action={transactions.length?'Filtreleri temizle':'İşlem ekle'} onAction={transactions.length?()=>{setKind('all');setQuery('');}:onAdd}/>}</section></div>;
}

function SponsorLogo({ sponsor }: { sponsor: Sponsor }) { return <span className="sponsor-logo">{sponsor.logo_url ? <img src={sponsor.logo_url} alt="" /> : sponsor.name.slice(0, 2).toUpperCase()}</span>; }
function Empty({ text, action, onAction }: { text: string; action?: string; onAction?: () => void }) { return <div className="empty-state"><Clapperboard size={25} /><p>{text}</p>{action && onAction && <Button variant="outline" size="sm" onClick={onAction}>{action}</Button>}</div>; }

function SponsorForm({ sponsor, busy, onSubmit }: { sponsor: Sponsor | null; busy: boolean; onSubmit: (data: unknown) => Promise<void> }) {
  const [name, setName] = useState(sponsor?.name || ""); const [website, setWebsite] = useState(sponsor?.website_url || ""); const [logo, setLogo] = useState(sponsor?.logo_url || ""); const [notes, setNotes] = useState(sponsor?.notes || "");
  return <form className="form-stack" onSubmit={(e) => { e.preventDefault(); void onSubmit({ name, website_url: website, logo_url: logo, notes }); }}><Field label="Marka adı *"><Input value={name} onChange={(e) => setName(e.target.value)} required placeholder="Örn. Acme" /></Field><Field label="Web sitesi"><Input type="url" value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://" /></Field><Field label="Logo bağlantısı"><Input type={logo.startsWith("/") ? "text" : "url"} value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://.../logo.png" /></Field><Field label="Not"><Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Sponsorla ilgili kısa notlar" rows={4} /></Field><Button type="submit" disabled={busy} className="full-button">{busy ? "Kaydediliyor…" : "Kaydet"}</Button></form>;
}

function PublicationForm({ preset, profiles, defaultProfile, sponsors, slot, item, defaultSponsor, busy, onSubmit, onDelete }: { preset?: SocialSelection; profiles: ContentProfile[]; defaultProfile:string; sponsors: Sponsor[]; slot: Slot | null; item: Publication | null; defaultSponsor: string | null; busy: boolean; onSubmit: (data: unknown) => Promise<void>; onDelete?: () => void }) {
  const [contentProfile,setContentProfile]=useState(item?.profile_id||defaultProfile);
  const [title, setTitle] = useState(item?.title || ""); const [date, setDate] = useState(item?.planned_date || slot?.date || preset?.day || todayIstanbul());
  const [platform, setPlatform] = useState(item?.platform || slot?.platform || preset?.platform || "YouTube"); const [format, setFormat] = useState(item && isComment(item) ? "comment" : item?.format || slot?.format || preset?.kind || "long");
  const [sponsorId, setSponsorId] = useState(item?.sponsor_id || defaultSponsor || ""); const [fee, setFee] = useState(item ? (item.fee_minor / 100).toString() : "0");
  const [currency, setCurrency] = useState<Currency>(item?.currency || "TRY"); const [status, setStatus] = useState(item?.status || "planned");
  const [plannedTime,setPlannedTime]=useState(item ? item.planned_time || '' : slot?.time || '');
  const [publishedTime,setPublishedTime]=useState(item?.published_time || '');
  const [publishedDate, setPublishedDate] = useState(item?.published_date || item?.planned_date || slot?.date || preset?.day || todayIstanbul());
  const [url, setUrl] = useState(item?.url || ""); const [notes, setNotes] = useState(item?.notes || "");
  const [reviewStatus,setReviewStatus] = useState(item?.review_status || "none");
  const comment = format === "comment";
  // Keep legacy storage on unrelated edits, even when the form displays "Yorum".
  const storedFormat = item && comment && platform === item.platform && isComment({ ...item, title }) ? item.format : format;
  const lockedSlotId = item?.slot_id || slot?.id || null;
  return <form className="form-stack" onSubmit={(e) => { e.preventDefault(); void onSubmit({ profile_id:contentProfile, review_status: reviewStatus, title, planned_date: date, planned_time:plannedTime||null, published_time:status==="published"?publishedTime||null:null, published_date: status === "published" ? publishedDate : null, platform, format: storedFormat, allow_extra: isSocialChannel(platform), slot_id: lockedSlotId && date === (item?.planned_date || slot?.date) ? lockedSlotId : null, sponsor_id: sponsorId || null, fee_minor: sponsorId ? parseAmount(fee) : 0, currency, status, url: url || null, notes }); }}>
    <div className="form-section-heading"><h3>İçerik bilgileri</h3><p>Profil, başlık ve yayın planı.</p></div><div className="field"><label htmlFor="publication-profile">İçerik profili</label><select id="publication-profile" value={contentProfile} onChange={e=>setContentProfile(e.target.value)}>{profiles.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
    {slot && <div className="selected-slot"><CalendarDays size={17} /> {slot.platform} · {slot.label} · {trDate(slot.date)}{slot.time && ` · ${slot.time}`}</div>}
    <Field label={comment ? "Yorum başlığı *" : "İçerik başlığı *"}><Input value={title} maxLength={240} onChange={(e) => setTitle(e.target.value)} required placeholder={comment ? "Kime veya hangi gönderiye yanıt verdin?" : "Video veya paylaşım başlığı"} /></Field>
    <div className="form-row"><Field label="Planlanan yayın tarihi *"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field><Field label="Durum"><select value={status} onChange={(e) => setStatus(e.target.value as Publication["status"])}><option value="planned">Planlandı</option><option value="published">Yayında</option><option value="cancelled">İptal</option></select></Field></div>
    <div className="field"><label htmlFor="planned-time">Planlanan yayın saati</label><Input id="planned-time" type="time" value={plannedTime} onChange={e=>setPlannedTime(e.target.value)}/><small className="muted">Türkiye saati (UTC+3). Bilinmiyorsa boş bırakabilirsin.</small></div>
    {lockedSlotId && date !== (item?.planned_date || slot?.date) && <div className="date-warning">Tarihe, platforma ve formata uyan haftalık yayın yuvası kaydederken otomatik seçilir.</div>}
    {status === "published" && <div className="form-row"><Field label="Gerçek yayın tarihi *"><Input type="date" value={publishedDate} onChange={(e) => setPublishedDate(e.target.value)} required /></Field><div className="field"><label htmlFor="published-time">Gerçek yayın saati</label><Input id="published-time" type="time" value={publishedTime} onChange={e=>setPublishedTime(e.target.value)}/></div></div>}
    <div className="form-row"><Field label="Platform"><select value={platform} onChange={(e) => { setPlatform(e.target.value); if (isSocialChannel(e.target.value)) setFormat(format === "comment" ? "comment" : "post");
      else if (format === "comment") setFormat("post"); }} ><option>YouTube</option><option>Instagram</option><option>TikTok</option><option>LinkedIn</option><option>X</option><option>Substack</option><option>Reddit</option></select></Field><Field label="Format"><select value={format} onChange={(e) => setFormat(e.target.value)} >{["long", "short", "reel", "tiktok", "teaser", "carousel", "tip", "post", ...(isSocialChannel(platform) ? ["comment"] : []), "article", "newsletter", "other"].map((v) => <option key={v} value={v}>{FORMAT_LABELS[v]||v}</option>)}</select></Field></div>
    <div className="form-section-heading"><h3>İş birliği</h3><p>Organik içerik veya sponsorlu yayın.</p></div><Field label="Sponsor"><select value={sponsorId} onChange={(e) => setSponsorId(e.target.value)}><option value="">Organik içerik</option>{item?.sponsor_id && !sponsors.some((s) => s.id === item.sponsor_id) && <option value={item.sponsor_id}>{item.sponsor_name || "Kaldırılmış sponsor"}</option>}{sponsors.map((s) => <option value={s.id} key={s.id}>{s.name}</option>)}</select></Field>
    {sponsorId && <div className="form-row"><Field label="Video başına ücret"><Input inputMode="decimal" value={fee} onChange={(e) => setFee(e.target.value)} placeholder="0,00" /></Field><Field label="Para birimi"><select value={currency} onChange={(e) => setCurrency(e.target.value as Currency)}><option value="TRY">TL</option><option value="USD">USD</option></select></Field></div>}
    {sponsorId && <Field label="Kazanç onayı"><select value={reviewStatus} onChange={e=>setReviewStatus(e.target.value as typeof reviewStatus)}><option value="none">Standart ödeme takibi</option><option value="upcoming">Onaya gönderilecek</option><option value="review">Ödeme incelemesinde</option><option value="approved">Onaylandı</option></select></Field>}
    <div className="form-section-heading"><h3>Bağlantı ve notlar</h3></div><Field label={comment ? "Yorum veya gönderi bağlantısı" : "Yayın bağlantısı"}><Input type="url" value={url} onChange={(e) => setUrl(e.target.value)}  placeholder="https://" /></Field><Field label={comment ? "Yorum metni ve notlar" : "Not"}><Textarea rows={comment ? 5 : 3} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field><div className="form-actions"><Button type="submit" disabled={busy} className="full-button">{busy ? "Kaydediliyor…" : "İçeriği kaydet"}</Button>{item && onDelete && <button type="button" className="delete-link" disabled={busy} onClick={onDelete}><Trash2 size={15} /> İçeriği kaldır</button>}</div>
  </form>;
}

function TransactionForm({ sponsors, item, defaultSponsor, defaultPublication, rate, busy, onSubmit, onDelete }: { sponsors: Sponsor[]; item: Transaction | null; defaultSponsor: string | null; defaultPublication: Publication | null; rate: Rate; busy: boolean; onSubmit: (data: unknown) => Promise<void>; onDelete?: () => void }) {
  const [kind, setKind] = useState<Transaction["kind"]>(item?.kind || "income"); const [sponsorId, setSponsorId] = useState(item?.sponsor_id || defaultSponsor || "");
  const [amount, setAmount] = useState(item ? (item.amount_minor / 100).toString() : ""); const [currency, setCurrency] = useState<Currency>(item?.currency || "TRY"); const [date, setDate] = useState(item?.occurred_on || todayIstanbul()); const [note, setNote] = useState(item?.note || "");
  const [publicationId, setPublicationId] = useState(item?.publication_id || defaultPublication?.id || "");
  const [publications, setPublications] = useState<Publication[]>([]);
  useEffect(() => { if (!sponsorId) { setPublications([]); return; } api<{ publications: Publication[] }>(`/publications?sponsor=${encodeURIComponent(sponsorId)}`).then((r) => setPublications(r.publications)).catch(() => setPublications([])); }, [sponsorId]);
  const [accounts,setAccounts] = useState<Account[]>([]);
  const [accountId,setAccountId] = useState("");
  const [netBeforeTax,setNetBeforeTax] = useState("");
  useEffect(()=>{api<{accounts:Account[]}>("/ledger").then(r=>setAccounts(r.accounts)).catch(()=>{});},[]);
  const destination = accounts.find(a=>a.id===accountId);
  const eligible = publications.filter((p) => p.status !== "cancelled");
  const selectedPublication = eligible.find((p) => p.id === publicationId) || defaultPublication;
  const amountMinor = parseAmount(amount);
  const converted = !selectedPublication || !Number.isFinite(amountMinor) ? 0 : currency === selectedPublication.currency ? amountMinor
    : !rate ? 0 : currency === "TRY" ? Math.round(amountMinor / rate.usdTry) : Math.round(amountMinor * rate.usdTry);
  const previousAllocation = item && item.publication_id === selectedPublication?.id && item.applied_currency === selectedPublication?.currency ? item.applied_minor || 0 : 0;
  const remainingBefore = selectedPublication ? Math.max(0, (selectedPublication.outstanding_minor ?? selectedPublication.fee_minor) + previousAllocation) : 0;
  const appliedMinor = selectedPublication ? Math.min(converted, remainingBefore) : 0;
  const canApply = !selectedPublication || currency === selectedPublication.currency || !!rate;
  return <form className="form-stack" onSubmit={(e) => { e.preventDefault(); void onSubmit({ account_id: accountId || null, received_minor: netBeforeTax ? parseAmount(netBeforeTax) : amountMinor, kind, sponsor_id: sponsorId || null, publication_id: kind === "expense" ? null : publicationId || null, amount_minor: amountMinor, currency, applied_minor: publicationId && kind !== "expense" ? appliedMinor : null, applied_currency: publicationId && kind !== "expense" ? selectedPublication?.currency : null, occurred_on: date, note }); }}><Field label="İşlem türü"><select value={kind} onChange={(e) => { const next = e.target.value as Transaction["kind"]; setKind(next); if (next === "expense") setPublicationId(""); }}><option value="income">Tahsilat (gelen)</option><option value="credit">Platform kredisi</option><option value="expense">Gider (giden)</option></select></Field><div className="field"><label htmlFor="transaction-sponsor">Sponsor {kind !== "expense" && "*"}</label><select id="transaction-sponsor" value={sponsorId} onChange={(e) => { setSponsorId(e.target.value); setPublicationId(""); }} required={kind !== "expense"}><option value="">{kind === "expense" ? "Genel gider" : "Sponsor seç"}</option>{sponsors.map((s) => <option value={s.id} key={s.id}>{s.name}</option>)}</select></div><div className="form-row"><Field label="Brüt ödeme tutarı *"><Input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} required placeholder="0,00" /></Field><Field label="Ödeme para birimi"><select value={currency} onChange={(e) => {setCurrency(e.target.value as Currency);setAccountId("");}}><option value="TRY">TL</option><option value="USD">USD</option></select></Field></div>{!item && kind !== "credit" && <><div className="field"><label htmlFor="transaction-account">{kind==='income'?'Ödemenin ulaştığı hesap':'Ödemenin çıktığı hesap'}</label><select id="transaction-account" value={accountId} onChange={e=>setAccountId(e.target.value)}><option value="">Hesap bakiyesine işleme</option>{accounts.filter(a=>!a.archived&&a.currency===currency).map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select></div>{accountId&&kind==='income'&&<Field label="Kesinti sonrası, stopaj öncesi tutar"><Input value={netBeforeTax} placeholder={amount} onChange={e=>setNetBeforeTax(e.target.value)}/><small>Bu hesaba %{(destination?.tax_bps||0)/100} stopaj, hesabın başlangıç tarihine göre uygulanır.</small></Field>}</>}
    {sponsorId && kind !== "expense" && <Field label="Hangi video için?"><select value={publicationId} onChange={(e) => setPublicationId(e.target.value)}><option value="">Genel sponsor tahsilatı</option>{eligible.map((p) => <option value={p.id} key={p.id}>{p.title} · {paymentLabel(p.payment_status)} · {money(p.fee_minor, p.currency)}</option>)}</select></Field>}{selectedPublication && publicationId && <div className={`payment-allocation ${canApply ? "" : "unavailable"}`}><strong>{canApply ? `${money(appliedMinor, selectedPublication.currency)} videoya işlenecek` : "Kur bilgisi alınamadı"}</strong><span>Video ücreti {money(selectedPublication.fee_minor, selectedPublication.currency)} · işlem öncesi kalan {money(remainingBefore, selectedPublication.currency)}</span>{currency !== selectedPublication.currency && rate && <small>{money(amountMinor, currency)} canlı kurla çevrilir; videoya en fazla kalan tutar işlenir.</small>}</div>}<Field label="İşlem tarihi *"><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} required /></Field><Field label="Açıklama"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === "credit" ? "Örn. Hosting kredisi" : "Örn. Eylül video ödemesi"} /></Field><div className="form-actions"><Button type="submit" disabled={busy || (!!publicationId && !canApply)} className="full-button">{busy ? "Kaydediliyor…" : (kind === "expense" ? "Gideri kaydet" : kind === "credit" ? "Krediyi kaydet" : "Tahsilatı kaydet")}</Button>{item && onDelete && <button type="button" className="delete-link" disabled={busy} onClick={onDelete}><Trash2 size={15} /> İşlemi sil</button>}</div></form>;
}

function paymentLabel(status?: PaymentStatus) {
  if (status === "paid") return "Ödeme alındı";
  if (status === "partial") return "Kısmi ödeme";
  if (status === "waiting") return "Ödeme bekleniyor";
  if (status === "no_fee") return "Ücretsiz";
  return "Yayın bekleniyor";
}

createRoot(document.getElementById("root")!).render(<App />);
