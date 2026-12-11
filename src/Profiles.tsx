import { useState } from 'react';
import { Button, Input } from 'poyraz-ui/atoms';
import { ChevronDown, Plus, Trash2, Users } from 'lucide-react';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuRadioGroup, DropdownMenuRadioItem, DropdownMenuSeparator, DropdownMenuItem } from 'poyraz-ui/molecules';
import { Dialog, Field, financeApi } from './Accounts';
import { PlatformIcon } from './ScheduleEditor';
export type SocialAccount = {id:string;platform:string;label:string;language:string;url:string};
export type ContentProfile = {id:string;name:string;avatar_url:string|null;accounts:SocialAccount[]};
export function ProfileAvatar({profile}:{profile:ContentProfile|undefined}) {
 return <span className="profile-avatar">{profile?.avatar_url?<img src={profile.avatar_url} alt=""/>:profile?.name.slice(0,2).toLocaleUpperCase('tr')||<Users size={22}/>}</span>;
}
export function ProfileSelect({profiles,selected,onSelect,onManage,onCreate}:{profiles:ContentProfile[];selected:string;onSelect:(id:string)=>void;onManage:()=>void;onCreate:()=>void}) {
 const profile=profiles.find(p=>p.id===selected);
 return <DropdownMenu><DropdownMenuTrigger asChild><button type="button" className="profile-select-trigger" aria-label={`İçerik profili: ${profile?.name||'Profil seç'}`}><ProfileAvatar profile={profile}/><span>{profile?.name||'Profil seç'}</span><ChevronDown className="profile-select-chevron" size={15}/></button></DropdownMenuTrigger>
 <DropdownMenuContent className="profile-select-menu" align="start" sideOffset={8} collisionPadding={12}>
  <DropdownMenuRadioGroup value={selected} onValueChange={onSelect}>{profiles.map(p=><DropdownMenuRadioItem key={p.id} value={p.id} className="profile-select-option" textValue={p.name}><ProfileAvatar profile={p}/><span className="profile-option-name">{p.name}</span></DropdownMenuRadioItem>)}</DropdownMenuRadioGroup>
  <DropdownMenuSeparator/>
  <DropdownMenuItem className="profile-menu-action" onSelect={onManage}><Users size={16}/>Profilleri düzenle</DropdownMenuItem>
  <DropdownMenuItem className="profile-menu-action profile-menu-create" onSelect={onCreate}><Plus size={16}/>Yeni profil ekle</DropdownMenuItem>
 </DropdownMenuContent></DropdownMenu>;
}
export function ProfileManager({profiles,onSaved,close,startNew=false}:{startNew?:boolean;profiles:ContentProfile[];onSaved:(id:string)=>Promise<void>;close:()=>void}) {
 const [editing,setEditing]=useState<ContentProfile|null|undefined>(startNew?null:undefined);
 return <Dialog title={editing===undefined?'İçerik profilleri':editing?'Profili düzenle':'Yeni profil'} close={close}>{editing===undefined?<div className="form-stack"><p className="muted">Kişisel hesabın, projelerin ve farklı dillerdeki hesapların için ayrı takvimler oluştur. Sponsorlar ve finans çalışma alanında ortak kalır.</p><div className="profile-list">{profiles.map(p=><button key={p.id} className="profile-list-item" onClick={()=>setEditing(p)}><ProfileAvatar profile={p}/><span><strong>{p.name}</strong><small>{p.accounts.length} sosyal hesap · Düzenle</small></span></button>)}</div><Button onClick={()=>setEditing(null)}><Plus size={16}/>Yeni profil</Button></div>:<ProfileForm item={editing} onSaved={onSaved} back={()=>setEditing(undefined)}/>}</Dialog>;
}
function ProfileForm({item,onSaved,back}:{item:ContentProfile|null;onSaved:(id:string)=>Promise<void>;back:()=>void}) {
 const [name,setName]=useState(item?.name||''),[avatar,setAvatar]=useState(item?.avatar_url||''),[accounts,setAccounts]=useState<SocialAccount[]>(item?.accounts||[]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const change=(id:string,patch:Partial<SocialAccount>)=>setAccounts(old=>old.map(a=>a.id===id?{...a,...patch}:a));
 return <form className="form-stack" onSubmit={async e=>{e.preventDefault();setBusy(true);setError('');try{const result=await financeApi<{id?:string}>(item?`/profiles/${item.id}`:'/profiles',{name,avatar_url:avatar||null,accounts},item?'PATCH':'POST');await onSaved(item?.id||result.id!);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}}>
 <Field label="Profil adı"><Input required maxLength={100} value={name} onChange={e=>setName(e.target.value)} placeholder="Örn. Projem veya klon hesabım"/></Field>
 <div className="profile-image-field"><ProfileAvatar profile={{id:'preview',name,avatar_url:avatar,accounts:[]}}/><div className="form-stack"><Field label="Profil görseli yükle"><input type="file" accept="image/png,image/jpeg,image/webp" onChange={async e=>{const f=e.target.files?.[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>1_000_000){setError('En fazla 1 MB PNG, JPEG veya WebP dosyası seç.');return;}try{const value=await new Promise<string>((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(String(r.result));r.onerror=reject;r.readAsDataURL(f);});setAvatar(value);setError('');}catch{setError('Görsel okunamadı.');}}}/></Field>{avatar&&<button type="button" className="text-button" onClick={()=>setAvatar('')}>Görseli kaldır</button>}</div></div>
 <Field label="Veya görsel bağlantısı"><Input type="url" value={avatar.startsWith('data:')?'':avatar} onChange={e=>setAvatar(e.target.value)} placeholder="https://…"/></Field>
 <div><h3>Sosyal hesaplar</h3><p className="muted">Türkçe ve İngilizce hesapları aynı profile ekleyebilirsin. Aynı platformdaki hesaplar ortak takvimi kullanır; içerik ve sponsor ücreti bir kez kaydedilir.</p></div>
 {accounts.map(a=><div className="profile-account-row" key={a.id}><div className="card-header-row"><PlatformIcon platform={a.platform}/><button type="button" className="icon-button" aria-label={`${a.label||a.platform} hesabını kaldır`} onClick={()=>setAccounts(old=>old.filter(x=>x.id!==a.id))}><Trash2 size={16}/></button></div><div className="form-row"><Field label="Hesap platformu"><select value={a.platform} onChange={e=>change(a.id,{platform:e.target.value})}>{['YouTube','Instagram','TikTok','LinkedIn','X','Substack','Reddit'].map(p=><option key={p}>{p}</option>)}</select></Field><Field label="Hesap adı"><Input required maxLength={100} value={a.label} onChange={e=>change(a.id,{label:e.target.value})} placeholder="Örn. Klon Türkçe"/></Field></div><div className="form-row"><Field label="Dil"><Input maxLength={30} value={a.language} onChange={e=>change(a.id,{language:e.target.value})} placeholder="Türkçe / English"/></Field><Field label="Hesap bağlantısı"><Input type="url" value={a.url} onChange={e=>change(a.id,{url:e.target.value})} placeholder="https://…"/></Field></div></div>)}
 <Button type="button" variant="outline" disabled={accounts.length>=30} onClick={()=>setAccounts(old=>[...old,{id:crypto.randomUUID(),platform:'YouTube',label:'',language:'',url:''}])}><Plus size={16}/>Sosyal hesap ekle</Button>
 {error&&<div className="form-error" role="alert">{error}</div>}<div className="toolbar-buttons"><Button type="button" variant="outline" onClick={back} disabled={busy}>Geri</Button><Button type="submit" disabled={busy}>{busy?'Kaydediliyor…':'Profili kaydet'}</Button></div>
 </form>;
}
