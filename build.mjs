import {readFileSync,writeFileSync, mkdirSync,copyFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {dirname,join} from 'node:path';
import {createHash} from 'node:crypto';
const root=dirname(fileURLToPath(import.meta.url));
const read=p=>readFileSync(join(root,p),'utf8');
const parts=['physics','audio','pigeons','fx','harbor-life','contacts','shop','pier','view','game'];
let page=read('index.html')
  .replace('<link rel="stylesheet" href="style.css">',()=>'<style>'+read('style.css')+'</style>')
  .replace(/<script src="([^"]+)"><\/script>/g,(_,path)=>{
    if(path!=='vendor/planck.min.js'&&!parts.some(p=>path==='src/'+p+'.js'))throw Error('Unexpected script '+path);
    let source=read(path).replaceAll('</script>','<\\/script>').replace(/^\/\/# sourceMappingURL=.*$/gm,'');
    if(path.startsWith('vendor/'))source='/*! Planck.js 1.4.2\n'+read('vendor/PLANCK-LICENSE.txt')+'*/\n'+source;
    return '<script>\n'+source+'\n</script>';
  });
const out=join(root,'dist');
mkdirSync(join(out,'art'),{recursive:true});
let portable=page;
const pictures=[...new Set(page.match(/art\/[a-z]+\.webp/g))];
for(const file of pictures){
  const bytes=readFileSync(join(root,file));
  const newName=file.replace('.webp','-'+createHash('sha256').update(bytes).digest('hex').slice(0,10)+'.webp');
  copyFileSync(join(root,file),join(out,newName));
  page=page.replaceAll(file,()=>newName);
  portable=portable.replaceAll(file,()=>'data:image/webp;base64,'+bytes.toString('base64'));
}
if(!pictures.length||portable.includes('art/'))throw Error('Unbundled imagery');
writeFileSync(join(out,'index.html'),page);
if(process.argv[2])writeFileSync(process.argv[2],portable);
console.log(pictures.length+' assets. Offline HTML '+Buffer.byteLength(portable)+' bytes.');