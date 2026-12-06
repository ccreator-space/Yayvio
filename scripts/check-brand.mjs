import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..'),out=join(root,'assets/brand/v1');
const manifest=JSON.parse(await readFile(join(out,'manifest.json'),'utf8'));
for(const f of manifest.files){
 const buffer=await readFile(join(out,f.file));
 assert.equal(createHash('sha256').update(buffer).digest('hex'),f.sha256,`${f.file}: checksum`);
 assert.equal(buffer.length,f.bytes,`${f.file}: byte count`);
 if(['png','webp'].includes(f.format)){
  const meta=await sharp(buffer).metadata();assert.equal(meta.width,f.width,f.file);assert.equal(meta.height,f.height,f.file);
  const stats=await sharp(buffer).stats();
  if(f.background==='transparent'){
   assert.equal(meta.hasAlpha,true,`${f.file}: missing alpha`);
   assert.equal(stats.channels.at(-1).min,0,`${f.file}: background is not transparent`);
   assert.equal(stats.channels.at(-1).max,255,`${f.file}: no opaque foreground`);
  }else if(f.background==='opaque'&&meta.hasAlpha)assert.equal(stats.channels.at(-1).min,255,`${f.file}: unwanted transparency`);
 }
 if(f.format==='svg'){
  const svg=buffer.toString();
  assert(!/<text[\s>]|<script[\s>]|@font-face|<foreignObject/.test(svg),`${f.file}: nonportable content`);
  assert(!/(?:href|url\()\s*=?\s*["']?https?:/.test(svg),`${f.file}: external dependency`);
 }
 if(f.file.startsWith('logo/')&&/-(black|white)\.png$/.test(f.file)){
  const color=f.file.includes('-white.')?255:0;
  const {data}=await sharp(buffer).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  for(let i=0;i<data.length;i+=4)if(data[i+3]>0)assert(data[i]===color&&data[i+1]===color&&data[i+2]===color,`${f.file}: non-monochrome pixel`);
 }
}
const store=await readFile(join(out,'app/icon-store-512.png'));assert(store.length<=1024*1024,'Play icon exceeds 1 MB');
const ico=await readFile(join(out,'app/favicon.ico'));assert.equal(ico.readUInt16LE(2),1);assert.equal(ico.readUInt16LE(4),3);
for(let i=0;i<3;i++){
 const pos=6+i*16,offset=ico.readUInt32LE(pos+12),length=ico.readUInt32LE(pos+8),m=await sharp(ico.subarray(offset,offset+length)).metadata();
 assert.equal(m.width,[16,32,48][i]);assert.equal(m.height,m.width);
}
const mascot=await sharp(join(out,'mascot/optic-neutral-1024.png')).ensureAlpha().raw().toBuffer({resolveWithObject:true});
for(const [x,y] of [[0,0],[1023,0],[0,1023],[1023,1023]])assert.equal(mascot.data[(y*1024+x)*4+3],0,'Mascot corner must be transparent');
// Required variants are a delivery contract, not merely whichever files the builder emitted.
for(const style of ['color','black','white','blue'])for(const layout of ['mark','horizontal','stacked','wordmark'])for(const format of ['svg','png'])assert(manifest.files.some(f=>f.file===`logo/${layout}-${style}.${format}`),'Missing required logo variant');
console.log(`Verified ${manifest.files.length} assets: checksums, dimensions, alpha, true monochrome, outlined SVGs and ICO representations.`);

async function walk(dir,prefix=''){const result=[];for(const e of await readdir(dir,{withFileTypes:true})){const name=prefix+e.name;result.push(...(e.isDirectory()?await walk(join(dir,e.name),name+'/'):[name]));}return result;}
const allowed=new Set([...manifest.files.map(f=>f.file),'manifest.json','README.md','preview.png']);
for(const file of await walk(out))assert(allowed.has(file),`Unexpected or stale delivery: ${file}`);

const preserved=JSON.parse(await readFile(join(root,'Product Vault/Asset_Pipeline/brand-05/preserved-variants.json'),'utf8'));
for(const [file,hash] of Object.entries(preserved))assert.equal(createHash('sha256').update(await readFile(join(out,file))).digest('hex'),hash,`${file}: preserved variant changed`);
for(const size of [512,1024]){
 const icon=await sharp(join(out,`app/icon-store-${size}.png`)).ensureAlpha().raw().toBuffer();
 const full=await sharp(join(out,`mascot/optic-neutral-${size}.png`)).ensureAlpha().raw().toBuffer();
 assert.deepEqual(icon,full,'Character icon must retain the full approved mascot and alpha, including feet');
}
const colorMark=await readFile(join(out,'logo/mark-color.svg'),'utf8');
assert(colorMark.includes('<linearGradient')&&colorMark.includes('<radialGradient'),'Color mark must use the Optic gradients');
assert(!colorMark.includes('<image'),'Color mark must remain vector');
console.log(`Preserved ${Object.keys(preserved).length} monochrome files; full-character alpha icons and gradient SVG verified.`);
