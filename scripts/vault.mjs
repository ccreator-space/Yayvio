import {readdir,readFile,stat} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),vault=join(root,'Product Vault');
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){if(e.name==='.obsidian')continue;const p=join(dir,e.name);out.push(...(e.isDirectory()?await walk(p):[p]));}return out;}
const files=await walk(vault),notes=files.filter(p=>p.endsWith('.md')),errors=[];
for(const p of notes){
 const text=await readFile(p,'utf8'),fm=text.match(/^---\n([\s\S]*?)\n---/);
 if(!fm){errors.push(`${p}: frontmatter missing`);continue;}
 for(const key of ['tur','alan','guncelleme','ozet'])if(!new RegExp(`^${key}:\\s*\\S`,'m').test(fm[1]))errors.push(`${p}: ${key} missing`);
 if((await stat(p)).size>25600)errors.push(`${p}: split note above 25KB`);
 for(const [,target] of text.matchAll(/\[\[([^\]]+)\]\]/g)){
  const name=target.split('|')[0].split('#')[0];
  if(!files.includes(resolve(vault,name+'.md')))errors.push(`${p}: broken link ${name}`);
 }
}
const manifests=files.filter(p=>p.endsWith('/asset.json'));
for(const manifest of manifests){
 const asset=JSON.parse(await readFile(manifest,'utf8')),dir=dirname(manifest);
 for(const key of (asset.kind==='vector'?['status','provider','generator','qa']:['status','provider','model','job_id','prompt','qa']))if(!asset[key])errors.push(`${manifest}: missing ${key}`);
 for(const key of ['prompt','qa','output'])if(asset[key]&&!files.includes(resolve(dir,asset[key])))errors.push(`${manifest}: missing ${asset[key]}`);
}
JSON.parse(await readFile(join(root,'brand-review/tokens.draft.json'),'utf8'));
if(errors.length){console.error(errors.join('\n'));process.exit(1);}
console.log(`Validated ${notes.length} notes, wiki links, ${manifests.length} asset manifests and draft tokens.`);
