import {mkdir,writeFile,readFile,copyFile} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {Resvg} from '@resvg/resvg-js';
import * as fontkit from 'fontkit';
import sharp from 'sharp';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=join(root,'assets/brand/v1');
const src=join(root,'Product Vault/Asset_Pipeline/brand-04');
await mkdir(out,{recursive:true});
const files=[];
const colors={blue:'#245BFF',sapphire:'#1746CB',navy:'#081A41',ice:'#BFEFFF',ink:'#111827',paper:'#F5F7FC'};
const body='M90 38H164C204 38 222 56 222 96V164C222 204 204 222 164 222H90C50 222 32 204 32 164V96C32 56 50 38 90 38Z';
const tab='M181 44L204 22Q209 17 214 22L238 46Q243 51 238 56L217 77Z';
const leftEye='M63 134C75 108 91 108 107 122C114 128 120 132 125 133C111 138 101 127 89 126C78 124 70 129 63 134Z';
const rightEye='M131 133C143 132 153 117 166 113C177 109 188 113 194 126C185 120 178 120 170 123C156 129 144 138 131 133Z';
function mark(variant='color',micro=false){
 const tone={black:'#000000',white:'#FFFFFF',blue:colors.blue}[variant];
 const eyePaths=micro ? '<path d="M66 131Q87 108 119 132M137 132Q170 108 190 124" fill="none" stroke="black" stroke-width="13" stroke-linecap="round"/>' : `<path d="${leftEye}${rightEye}" fill="black"/>`;
 if(tone){
  if(micro)return `<defs><mask id="cutout"><rect width="256" height="256" fill="white"/>${eyePaths}</mask></defs><g fill="${tone}" mask="url(#cutout)"><path d="${tab}"/><path d="${body}"/></g>`;
  return `<g fill="${tone}"><path d="${tab}"/><path fill-rule="evenodd" d="${body}${leftEye}${rightEye}"/></g>`;
 }
 return `<defs>
 <linearGradient id="optic-glass" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#BFEFFF"/><stop offset=".16" stop-color="#326CFF"/><stop offset=".34" stop-color="#153DA8"/><stop offset=".48" stop-color="#5C9EFF"/><stop offset=".62" stop-color="#0B36BD"/><stop offset=".84" stop-color="#2E7AFF"/><stop offset="1" stop-color="#99ECFF"/></linearGradient>
 <linearGradient id="optic-rim" x1="0" y1="0" x2=".8" y2="1"><stop stop-color="#E3F7FF"/><stop offset=".28" stop-color="#347CFF"/><stop offset=".55" stop-color="#112E85"/><stop offset=".86" stop-color="#6ACDFF"/><stop offset="1" stop-color="#D6F6FF"/></linearGradient>
 <radialGradient id="optic-face" cx=".28" cy=".12" r=".95"><stop stop-color="#264774"/><stop offset=".48" stop-color="#10274D"/><stop offset="1" stop-color="#030D23"/></radialGradient>
 <linearGradient id="optic-eyes" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#FFFFFF"/><stop offset=".55" stop-color="#F2FCFF"/><stop offset="1" stop-color="#9CDEFF"/></linearGradient>
 </defs><path d="${tab}" fill="url(#optic-glass)" stroke="#2251AC" stroke-width="2"/><path d="${body}" fill="url(#optic-glass)" stroke="#1A56D2" stroke-width="2"/>
 ${micro?'': '<rect x="40" y="46" width="174" height="168" rx="51" fill="none" stroke="url(#optic-rim)" stroke-width="3"/>'}
 <rect x="49" y="55" width="156" height="150" rx="44" fill="url(#optic-face)" stroke="url(#optic-rim)" stroke-width="${micro?3:2}"/>
 ${micro?'<path d="M66 131Q87 108 119 132M137 132Q170 108 190 124" fill="none" stroke="#F0FBFF" stroke-width="13" stroke-linecap="round"/>':`<path d="${leftEye}${rightEye}" fill="none" stroke="#488BFF" stroke-width="4" opacity=".55"/><path d="${leftEye}${rightEye}" fill="url(#optic-eyes)"/><path d="M61 68Q74 48 111 48H165Q192 48 204 69M48 179Q50 211 90 212H164Q197 212 208 190" fill="none" stroke="url(#optic-rim)" stroke-width="2" stroke-linecap="round" opacity=".85"/>`}`;

}
const face=fontkit.openSync(join(root,'brand-review/fonts/InterTight.ttf')).getVariation({wght:900});
function lettering(text='yayvio'){
 const run=face.layout(text);let cursor=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,paths=[];
 for(let i=0;i<run.glyphs.length;i++){
  const g=run.glyphs[i],pos=run.positions[i],x=cursor+pos.xOffset,y=pos.yOffset,b=g.bbox;
  paths.push(`<path transform="translate(${x} ${y})" d="${g.path.toSVG()}"/>`);
  minX=Math.min(minX,x+b.minX);maxX=Math.max(maxX,x+b.maxX);minY=Math.min(minY,y+b.minY);maxY=Math.max(maxY,y+b.maxY);
  cursor+=pos.xAdvance+(i===2?52:-20);
 }
 return {paths:paths.join(''),minX,maxY,width:maxX-minX,height:maxY-minY};
}
const letters=lettering();
function word(x,y,width,color){const k=width/letters.width;return `<g fill="${color}" transform="translate(${x} ${y}) scale(${k} ${-k}) translate(${-letters.minX} ${-letters.maxY})">${letters.paths}</g>`;}
function svg(w,h,content,title){return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img"><title>${title}</title>${content}</svg>\n`;}
async function save(name,data,info={}){if(name.endsWith('.svg'))data=data.split('\n').map(line=>line.trimEnd()).join('\n');const p=join(out,name);await mkdir(dirname(p),{recursive:true});await writeFile(p,data);files.push({file:name,...info});}
async function vector(name,w,h,content,pngWidth=w){
 const data=svg(w,h,content,`Yayvio ${name}`);await save(name+'.svg',data,{format:'svg',width:w,height:h,background:'transparent'});
 const png=new Resvg(data,{font:{loadSystemFonts:false},fitTo:{mode:'width',value:pngWidth}}).render().asPng();
 await save(name+'.png',png,{format:'png',width:pngWidth,height:Math.round(pngWidth*h/w),background:'transparent'});
}
for(const variant of ['color','black','white','blue']){
 const ink=variant==='white'?'#FFFFFF':variant==='blue'?colors.blue:variant==='black'?'#000000':colors.ink;
 await vector(`logo/mark-${variant}`,256,256,mark(variant),1024);
 // Visually centered using actual glyph bounds, including the y descender.
 const textW=530,textH=textW*letters.height/letters.width;
 await vector(`logo/horizontal-${variant}`,860,256,`<g transform="translate(4 0)">${mark(variant)}</g>${word(278,(256-textH)/2,textW,ink)}`,1720);
 const stackW=300,stackH=stackW*letters.height/letters.width;
 await vector(`logo/stacked-${variant}`,512,512,`<g transform="translate(76 24) scale(1.4)">${mark(variant)}</g>${word((512-stackW)/2,369,stackW,ink)}`,1024);
 const textHeight=600*letters.height/letters.width;
 await vector(`logo/wordmark-${variant}`,680,Math.ceil(textHeight+80),word(40,40,600,ink),1360);
}
await vector('logo/mark-micro-color',256,256,mark('color',true),256);
await vector('logo/mark-micro-blue',256,256,mark('blue',true),256);
await vector('logo/mark-micro-white',256,256,mark('white',true),256);
// Opaque flat alternative is useful where a dimensional store icon is not appropriate.
const flatIcon=svg(1024,1024,`<rect width="1024" height="1024" fill="${colors.blue}"/><g transform="translate(96 96) scale(3.25)">${mark('white')}</g>`,'Yayvio flat app icon');
await save('app/icon-flat.svg',flatIcon,{format:'svg',width:1024,height:1024,background:'opaque'});
await save('app/icon-flat-1024.png',new Resvg(flatIcon).render().asPng(),{format:'png',width:1024,height:1024,background:'opaque'});
// Full approved character, including feet, on a genuinely transparent canvas.
const store=join(src,'mascot-alpha.png');
for(const [name,size] of [['icon-store-1024',1024],['icon-store-512',512],['icon-web-192',192],['icon-web-512',512],['apple-touch-icon',180]]){
 await save(`app/${name}.png`,await sharp(store).resize(size,size,{fit:'contain',background:'#00000000'}).png().toBuffer(),{format:'png',width:size,height:size,background:'transparent'});
}
const tiny=svg(256,256,`<g transform="translate(-10 -10) scale(1.08)">${mark('color',true)}</g>`,'Yayvio Optic gradient favicon');
await save('app/favicon.svg',tiny,{format:'svg',width:256,height:256,background:'transparent'});
const icoImages=[];
for(const size of [16,32,48]){const png=new Resvg(tiny,{fitTo:{mode:'width',value:size}}).render().asPng();await save(`app/favicon-${size}.png`,png,{format:'png',width:size,height:size,background:'transparent'});icoImages.push({size,png});}
// ICO container embeds the exact PNG representations at 16/32/48 px.
const header=Buffer.alloc(6+icoImages.length*16);header.writeUInt16LE(1,2);header.writeUInt16LE(icoImages.length,4);let offset=header.length;
icoImages.forEach(({size,png},i)=>{const b=6+i*16;header[b]=size;header[b+1]=size;header.writeUInt16LE(1,b+4);header.writeUInt16LE(32,b+6);header.writeUInt32LE(png.length,b+8);header.writeUInt32LE(offset,b+12);offset+=png.length;});
await save('app/favicon.ico',Buffer.concat([header,...icoImages.map(x=>x.png)]),{format:'ico',sizes:[16,32,48]});
const mascot=join(src,'mascot-alpha.png');
const meta=await sharp(mascot).metadata();if(!meta.hasAlpha)throw new Error('Mascot must have a genuine alpha channel.');
for(const size of [2048,1024,512])await save(`mascot/optic-neutral-${size}.png`,await sharp(mascot).resize(size,size,{fit:'contain',background:'#00000000'}).png().toBuffer(),{format:'png',width:size,height:size,background:'transparent'});
await save('mascot/optic-neutral.webp',await sharp(mascot).resize(1024).webp({quality:92,alphaQuality:100}).toBuffer(),{format:'webp',width:1024,height:1024,background:'transparent'});
// Complete, centered white-on-blue composition requested by the user.
const stackedWhite=await readFile(join(out,'logo/stacked-white.svg'),'utf8');
const stackInner=stackedWhite.replace(/^.*?<\/title>/,'').replace(/<\/svg>\s*$/,'');
const socialSquare=svg(1080,1080,`<rect width="1080" height="1080" fill="${colors.blue}"/><g transform="translate(130 100) scale(1.6)">${stackInner}</g>`,'Yayvio white icon above centered wordmark');
await save('social/white-stacked-on-blue.svg',socialSquare,{format:'svg',width:1080,height:1080,background:'opaque'});
await save('social/white-stacked-on-blue.png',new Resvg(socialSquare).render().asPng(),{format:'png',width:1080,height:1080,background:'opaque'});
const poster=svg(1200,630,`<rect width="1200" height="630" fill="${colors.navy}"/><image x="665" y="40" width="550" height="550" href="data:image/png;base64,${(await readFile(join(out,'mascot/optic-neutral-1024.png'))).toString('base64')}"/>${word(80,210,500,'white')}<path d="M80 382H148" stroke="${colors.blue}" stroke-width="8"/>`,'Yayvio social cover');
await save('social/cover-1200x630.png',new Resvg(poster).render().asPng(),{format:'png',width:1200,height:630,background:'opaque'});
const feature=svg(1024,500,`<rect width="1024" height="500" fill="${colors.navy}"/><image x="545" y="25" width="450" height="450" href="data:image/png;base64,${(await readFile(join(out,'mascot/optic-neutral-1024.png'))).toString('base64')}"/>${word(70,175,400,'white')}<path d="M70 320H130" stroke="${colors.blue}" stroke-width="7"/>`,'Yayvio feature graphic');
await save('app/feature-graphic-1024x500.png',await sharp(new Resvg(feature).render().asPng()).flatten({background:colors.navy}).png().toBuffer(),{format:'png',width:1024,height:500,background:'opaque'});
for(const name of ['InterTight.ttf','InterTight-OFL.txt','Inter.ttf','Inter-OFL.txt'])await save('typography/'+name,await readFile(join(root,'brand-review/fonts',name)),{format:name.endsWith('.ttf')?'ttf':'txt'});
const tokens={version:1,revision:2,name:'Yayvio',mascot:'Signal / Optic',status:'name-and-direction-approved',colorMark:'optic-glass-gradient',appIcon:'full-character-transparent',colors,typography:{display:{family:'Inter Tight',weight:900},ui:{family:'Inter',weights:[400,500,600]}},logo:{wordmark:'yayvio',font:'Inter Tight',weight:900,trackingInFontUnits:-20,pairOverrides:{yv:52},outlines:true},spacing:{unit:8,markClearSpace:'at least 24 units around a 256-unit mark',lockupClearSpace:'at least 0.5 lowercase x-height'},minimums:{regularMarkPx:32,microMarkPx:16,horizontalLockupPx:160,stackedLockupPx:120}};
await save('tokens.json',JSON.stringify(tokens,null,2)+'\n',{format:'json'});
for(const f of files){const buf=await readFile(join(out,f.file));f.bytes=buf.length;f.sha256=createHash('sha256').update(buf).digest('hex');}
await writeFile(join(out,'manifest.json'),JSON.stringify({name:'Yayvio',version:1,revision:2,date:'2026-12-06',generatedBy:'scripts/build-brand.mjs',files},null,2)+'\n');
console.log(`Built ${files.length} assets at assets/brand/v1`);
