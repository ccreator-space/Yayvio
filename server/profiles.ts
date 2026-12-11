import type { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { randomUUID } from 'node:crypto';
import type { Db } from './db.js';

const platforms = new Set(['YouTube','Instagram','TikTok','LinkedIn','X','Substack','Reddit']);
export function profileExists(db: Db, id: unknown): boolean {
  return typeof id === 'string' && !!db.prepare('SELECT 1 FROM content_profiles WHERE id=?').get(id);
}
function cleanProfile(body: Record<string,unknown>) {
  if(typeof body.name!=='string'||!body.name.trim()||body.name.trim().length>100)throw new Error('En fazla 100 karakterli profil adı gir.');
  const avatar=body.avatar_url || null;
  if(avatar!==null&&(typeof avatar!=='string'||avatar.length>1_500_000||!(/^https?:\/\/[^\s]+$/i.test(avatar)||/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(avatar))))throw new Error('PNG, JPEG veya WebP görsel yükle ya da geçerli bir görsel bağlantısı gir.');
  if(!Array.isArray(body.accounts)||body.accounts.length>30)throw new Error('En fazla 30 sosyal hesap ekleyebilirsin.');
  const ids=new Set<string>();
  const accounts=body.accounts.map((a:Record<string,unknown>)=>{
    if(!a||typeof a!=='object'||!platforms.has(String(a.platform))||typeof a.label!=='string'||!a.label.trim()||a.label.length>100||typeof a.language!=='string'||a.language.length>30||typeof a.url!=='string'||a.url.length>1000||(a.url&&!/^https?:\/\/[^\s]+$/i.test(a.url)))throw new Error('Sosyal hesap adı, platformu, dili veya bağlantısını kontrol et.');
    const id=typeof a.id==='string'&&a.id.length<=100?a.id:randomUUID();
    if(ids.has(id))throw new Error('Aynı hesap iki kez eklenemez.');ids.add(id);
    return {id,platform:a.platform,label:a.label.trim(),language:a.language.trim(),url:a.url.trim()};
  });
  return {name:body.name.trim(),avatar_url:avatar,accounts};
}
export function profileRoutes(app:Hono<{Variables:{user:{id:string;email:string}}}>,db:Db) {
  app.use('/api/profiles/*',bodyLimit({maxSize:2_000_000}));
  app.use('/api/profiles',bodyLimit({maxSize:2_000_000}));
  app.get('/api/profiles',c=>c.json({profiles:(db.prepare("SELECT * FROM content_profiles ORDER BY CASE WHEN id='default' THEN 0 ELSE 1 END,created_at,name").all() as Array<{id:string;name:string;avatar_url:string|null;accounts_json:string}>).map(p=>({id:p.id,name:p.name,avatar_url:p.avatar_url,accounts:JSON.parse(p.accounts_json)}))}));
  const save=(body:Record<string,unknown>,id:string,userId:string,create:boolean)=>{
    const data=cleanProfile(body);
    db.transaction(()=>{
      if(create)db.prepare('INSERT INTO content_profiles(id,name,avatar_url,accounts_json) VALUES(?,?,?,?)').run(id,data.name,data.avatar_url,JSON.stringify(data.accounts));
      else db.prepare('UPDATE content_profiles SET name=?,avatar_url=?,accounts_json=?,updated_at=CURRENT_TIMESTAMP WHERE id=?').run(data.name,data.avatar_url,JSON.stringify(data.accounts),id);
      db.prepare("INSERT INTO activity_log(id,user_id,entity,entity_id,action) VALUES(?,?,'profile',?,?)").run(randomUUID(),userId,id,create?'create':'update');
    })();
  };
  app.post('/api/profiles',async c=>{try{const id=randomUUID();save(await c.req.json(),id,c.get('user').id,true);return c.json({id},201);}catch(e){return c.json({error:(e as Error).message},400);}});
  app.patch('/api/profiles/:id',async c=>{const id=c.req.param('id');if(!profileExists(db,id))return c.json({error:'Profil bulunamadı.'},404);try{save(await c.req.json(),id,c.get('user').id,false);return c.json({ok:true});}catch(e){return c.json({error:(e as Error).message},400);}});
}
