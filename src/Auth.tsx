import { useId, useState, type ReactNode } from 'react';
import { Button, Input } from 'poyraz-ui/atoms';
import { ArrowRight, Eye, EyeOff, CalendarDays, Handshake, Wallet, LoaderCircle } from 'lucide-react';
import logo from '../assets/brand/v1/logo/horizontal-color.svg';
import mascot from '../assets/brand/v1/mascot/optic-neutral-512.png';
import mark from '../assets/brand/v1/logo/mark-color.svg';

function AuthShell({ setup, children }: { setup: boolean; children: ReactNode }) {
  return <main className="auth-page"><div className="auth-shell">
    <section className="auth-story" aria-label="Yayvio"><img className="auth-brand" src={logo} alt="Yayvio"/>
      <div className="auth-story-copy"><h2>İçeriğinden<br/>iş birliğine.</h2><p>Yayın takvimin, sponsorların ve kazançların aynı çalışma alanında.</p></div>
      <div className="auth-art" aria-hidden="true"><div className="auth-orbit orbit-one"/><div className="auth-orbit orbit-two"/><img src={mascot} alt=""/><span className="auth-art-tag tag-plan"><CalendarDays size={17}/>Yayın planı</span><span className="auth-art-tag tag-brand"><Handshake size={17}/>İş birlikleri</span><span className="auth-art-tag tag-money"><Wallet size={17}/>Gelir takibi</span></div>
      <div className="auth-story-foot"><span className="auth-open-dot"/>Açık kaynak. Kendi sunucunda.</div>
    </section>
    <section className="auth-form-side"><img className="auth-mobile-brand" src={logo} alt="Yayvio"/><div className="auth-form-content"><span className="auth-step-label">{setup?'İlk kurulum':'Çalışma alanın'}</span><h1>{setup?'Yayvio’nu kur.':'Tekrar hoş geldin.'}</h1><p>{setup?'Yönetici hesabını oluştur. Bir sonraki adımda içerik takvimini birlikte düzenleyelim.':'Planına kaldığın yerden devam et.'}</p>{children}</div><footer className="auth-foot">{setup?'Bu adım yalnızca ilk kurulumda görünür.':'Hesabın yoksa bu kurulumun yöneticisiyle iletişime geç.'}</footer></section>
  </div></main>;
}
function PasswordField({ label, value, onChange, setup, disabled }: { label:string; value:string; onChange:(value:string)=>void; setup:boolean; disabled:boolean }) {
  const id=useId(); const [visible,setVisible]=useState(false);
  return <div className="field"><label htmlFor={id}>{label}</label><div className="password-field"><Input id={id} type={visible?'text':'password'} value={value} onChange={e=>onChange(e.target.value)} required minLength={setup?12:undefined} autoComplete={setup?'new-password':'current-password'} disabled={disabled}/><button type="button" aria-label={visible?'Parolayı gizle':'Parolayı göster'} aria-pressed={visible} onClick={()=>setVisible(v=>!v)} disabled={disabled}>{visible?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></div>;
}
export function Auth({ setup=false, onAuthenticated }: { setup?:boolean; onAuthenticated:(user:{email:string})=>void }) {
  const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[confirmation,setConfirmation]=useState(''),[error,setError]=useState(''),[busy,setBusy]=useState(false); const emailId=useId();
  return <AuthShell setup={setup}><form className="auth-form" aria-busy={busy} onSubmit={async e=>{
    e.preventDefault(); if(busy)return; if(setup&&password!==confirmation){setError('Parolalar eşleşmiyor.');return;}
    setBusy(true);setError('');
    try{const response=await fetch(`/api/${setup?'setup':'login'}`,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})});const body=await response.json();if(!response.ok)throw new Error(body.error||'İşlem tamamlanamadı.');onAuthenticated(body.user);}catch(err){setError((err as Error).message);}finally{setBusy(false);}
  }}><div className="field"><label htmlFor={emailId}>E-posta adresi</label><Input id={emailId} type="email" name="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username" placeholder="sen@ornek.com" disabled={busy}/></div>
    <PasswordField label="Parola" value={password} onChange={setPassword} setup={setup} disabled={busy}/>{setup&&<><span className="auth-field-hint">En az 12 karakter kullan.</span><PasswordField label="Parolayı tekrar gir" value={confirmation} onChange={setConfirmation} setup disabled={busy}/></>}
    {error&&<div className="form-error" role="alert">{error}</div>}<Button type="submit" disabled={busy} className="auth-submit">{busy?<><LoaderCircle className="loading-spin" size={17}/>{setup?'Hesap oluşturuluyor…':'Giriş yapılıyor…'}</>:<>{setup?'Yönetici hesabı oluştur':'Giriş yap'}<ArrowRight size={17}/></>}</Button>
  </form></AuthShell>;
}
export function LoadingScreen({ label, error, retry }: {label:string;error?:string;retry?:()=>void}) {
  return <main className="startup-screen"><img src={mark} alt="Yayvio"/><div role={error?'alert':'status'}>{error||label}</div>{error&&retry?<Button variant="outline" onClick={retry}>Tekrar dene</Button>:<span className="startup-track" aria-hidden="true"><span/></span>}</main>;
}
