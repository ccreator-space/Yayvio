import {readFile,writeFile} from 'node:fs/promises';
import {resolve,join,dirname} from 'node:path';
import {fileURLToPath} from 'node:url';
import * as fontkit from 'fontkit';
import {Resvg} from '@resvg/resvg-js';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const out=join(root,'Product Vault/Asset_Pipeline/type-01');
const icon=(await readFile(join(root,'assets/brand/v1/logo/mark-color.svg'),'utf8')).replace(/^.*?<\/title>/,'').replace(/<\/svg>\s*$/,'');
let board='<rect width="1800" height="1240" fill="#F5F7FC"/><text x="64" y="74" font-size="38" font-weight="600" fill="#111827">Yayvio / Yeni yazı karakterleri</text><text x="64" y="111" font-size="17" fill="#66728B">Aynı Optic işareti · Üç farklı harf yapısı · Logo için karşılaştırma</text>';
const fonts=[{name:'SpaceGrotesk',label:'01 / SPACE GROTESK',desc:'Keskin, teknik, belirgin harf detayları',weight:600,tracking:-15},{name:'Sora',label:'02 / SORA',desc:'Geniş, geometrik, güçlü bir teknoloji hissi',weight:600,tracking:-20},{name:'Outfit',label:'03 / OUTFIT',desc:'Akıcı, yuvarlak, maskotla daha yumuşak bir uyum',weight:600,tracking:-10}];
for(const [i,option] of fonts.entries()){
 const font=fontkit.openSync(join(root,'brand-review/fonts',option.name+'.ttf')).getVariation({wght:option.weight});
 const run=font.layout('yayvio');let x=0,minX=Infinity,minY=Infinity,maxX=-Infinity,maxY=-Infinity,paths='';
 for(let k=0;k<run.glyphs.length;k++){
  const g=run.glyphs[k],p=run.positions[k],b=g.bbox,px=x+p.xOffset,py=p.yOffset;
  paths+=`<path transform="translate(${px} ${py})" d="${g.path.toSVG()}"/>`;
  minX=Math.min(minX,px+b.minX);maxX=Math.max(maxX,px+b.maxX);minY=Math.min(minY,py+b.minY);maxY=Math.max(maxY,py+b.maxY);x+=p.xAdvance+option.tracking;
 }
 const word=(px,py,w)=>`<g fill="#111827" transform="translate(${px} ${py}) scale(${w/(maxX-minX)} ${-w/(maxX-minX)}) translate(${-minX} ${-maxY})">${paths}</g>`;
 const y=158+i*350;
 board+=`<rect x="48" y="${y}" width="1704" height="322" rx="24" fill="white"/><text x="80" y="${y+42}" font-size="15" font-weight="600" fill="#245BFF">${option.label}</text><text x="80" y="${y+70}" font-size="15" fill="#66728B">${option.desc}</text><g transform="translate(80 ${y+97}) scale(.72)">${icon}</g>${word(320,y+104,650)}<line x1="1215" y1="${y+35}" x2="1215" y2="${y+285}" stroke="#E4E8F0"/><g transform="translate(1400 ${y+25}) scale(.55)">${icon}</g>${word(1357,y+182,230)}`;
 const own=`<svg xmlns="http://www.w3.org/2000/svg" width="1180" height="300" viewBox="0 0 1180 300"><title>Yayvio ${option.name} candidate</title><g transform="translate(10 20)">${icon}</g>${word(310,60,700)}</svg>`;
 await writeFile(join(out,option.name.toLowerCase()+'.svg'),own);
}
const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1240" font-family="Inter">${board}</svg>`;
await writeFile(join(out,'comparison.png'),new Resvg(svg,{font:{fontFiles:[join(root,'brand-review/fonts/Inter.ttf')],loadSystemFonts:false}}).render().asPng());
await writeFile(join(out,'options.json'),JSON.stringify(fonts,null,2)+'\n');
console.log('Type comparison generated');
