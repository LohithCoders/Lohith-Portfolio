import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import postcss from 'postcss';

const source = process.argv[2];
if (!source) throw new Error('Pass the cinematic sample outputs directory.');
const destination = 'public/cinematic';
const component = 'src/components/content';
fs.mkdirSync(`${destination}/audio`, {recursive:true});
fs.mkdirSync(`${component}/cinematic-fonts`, {recursive:true});
for (const file of ['esa-wanted.png','lohith-cinematic.png']) fs.copyFileSync(path.join(source,file),`${destination}/${file}`);
for (const file of ['original-clock-loop.wav','pixabay-whoosh.mp3','pixabay-riser.mp3','extraordinary-reveal.wav']) {
  fs.copyFileSync(path.join(source,'audio',file),`${destination}/audio/${file}`);
}
fs.copyFileSync(path.join(source,'AUDIO-CREDITS.md'),`${destination}/AUDIO-CREDITS.md`);
for (const file of fs.readdirSync(path.join(source,'fonts'))) {
  if (file.includes('latin-') && file.endsWith('.woff2') || file.endsWith('LICENSE.txt')) {
    fs.copyFileSync(path.join(source,'fonts',file),`${component}/cinematic-fonts/${file}`);
  }
}
const intro = fs.readFileSync(path.join(source,'intro.js'),'utf8');
const sceneSetup = intro.slice(intro.indexOf('(() => {') + 8, intro.indexOf('  const overlay ='));
const scenes = vm.runInNewContext(`${sceneSetup}; scenes`);
const companion = fs.readFileSync(path.join(source,'companion.js'),'utf8');
const svgTemplate = companion.match(/widget\.innerHTML=`([\s\S]*?)`;/)?.[1];
if (!svgTemplate) throw new Error('Companion artwork missing.');
const marks = Array.from({length:12},(_,i)=>`<path d="M100 29 V35" transform="rotate(${i*30} 100 77)"/>`).join('');
const svg = new Function('marks',`return \`${svgTemplate}\`;`)(marks);
fs.writeFileSync('src/data/cinematic.ts', `// Imported from the authored cinematic sequence.\nexport const cinematicScenes = ${JSON.stringify(scenes,null,2)} as const;\nexport const companionArtwork = ${JSON.stringify(svg)};\n`);

const css = fs.readFileSync(path.join(source,'intro.css'),'utf8')+'\n'+fs.readFileSync(path.join(source,'typography.css'),'utf8');
const root = postcss.parse(css);
root.walkRules(rule=>{
  if (rule.parent?.type==='atrule' && /keyframes$/i.test(rule.parent.name)) return;
  rule.selectors = rule.selectors.map(selector=>{
    if (/^(html|body|:root)$/.test(selector)) return '.cinematic-host';
    if (selector.startsWith('body.')) return `.cinematic-host${selector.slice(4)}`;
    return `.cinematic-host ${selector}`;
  });
});
root.walkDecls(decl=>{decl.value=decl.value.replaceAll('url(\'fonts/','url(\'./cinematic-fonts/');});
fs.writeFileSync(`${component}/cinematic.css`,root.toString());
