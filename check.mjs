import fs from 'node:fs';
import { Script } from 'node:vm';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const dir=fileURLToPath(new URL('public/',import.meta.url));
const read=file=>fs.readFileSync(join(dir,file),'utf8');
const asset=(file,mime)=>'data:'+mime+';base64,'+fs.readFileSync(join(dir,'assets',file)).toString('base64');
let html=read('index.html');
let css=['styles','practice','journal'].map(s=>read(s+'.css')).join('\n');
const vars=['lake','objects'].map(k=>{
  css=css.replaceAll(new RegExp('url\\(["\\\']\\./assets/'+k+'\\.webp["\\\']\\)','g'),'var(--img-'+k+')');
  return '--img-'+k+':url("'+asset(k+'.webp','image/webp')+'");';
});
let script='(function(){ "use strict"; const modules={};\n';
for(const key of ['data','ui','radio','practice','journal','home','preferences','app']){
  let js=read(key+'.js');
  if(key==='radio'){
    for(const track of ['rain','ocean','birds','nature-mix']){
      js=js.replace('./assets/'+track+'.mp3',asset(track+'.mp3','audio/mpeg'));
    }
  }
  const names=Array.from(js.matchAll(/^export (?:const|function) (\w+)/gm),match=>match[1]);
  js=js.replace(/^import (\{.+?\}) from '\.\/(\w+)\.js';$/gm,'const $1 = modules.$2;').replace(/^export /gm,'');
  script+='modules.'+key+'=(()=>{\n'+js+'\nreturn {'+names.join(',')+'};\n})();\n';
}
script+='\n})();';
new Script(script);
html=html.replaceAll('./assets/brand.svg',asset('brand.svg','image/svg+xml'))
  .replace(/<link rel="(?:stylesheet|preload)".*?>/g,'')
  .replace('</head>',()=>'<style>:root{'+vars.join('')+'}\n'+css+'</style></head>')
  .replace('<script type="module" src="./app.js"></script>',()=>'<script>'+script.replaceAll('</script','<\\/script')+'</script>');
if(html.includes('./assets/')||html.includes('type="module"'))throw Error('Unbundled asset');
const out=new URL('Brainful.html',import.meta.url);
fs.writeFileSync(out,html);
console.log('Built '+fileURLToPath(out)+' ('+fs.statSync(out).size+' bytes).');
