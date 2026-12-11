import {readdir,readFile,writeFile,mkdir,copyFile} from 'node:fs/promises';
import {extname} from 'node:path';
const types={'.js':'text/javascript','.css':'text/css','.html':'text/html; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.woff':'font/woff','.txt':'text/plain'};
const assets={};
async function collect(dir) {
  for(const e of await readdir('web/'+dir,{withFileTypes:true})){
    const p=dir+e.name;
    if(e.isDirectory())await collect(p+'/');
    else assets['/'+p]=[types[extname(p)],(await readFile('web/'+p)).toString('base64')];
  }
}
await collect('');
await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
await writeFile('dist/server/index.js',(await readFile('worker/auth.mjs','utf8'))+'\nconst assets='+JSON.stringify(assets)+';\n'+(await readFile('worker/entry.mjs','utf8')));
