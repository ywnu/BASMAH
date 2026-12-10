import './build.mjs';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync,mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
const {default:worker}=await import('../dist/server/index.js');
mkdirSync('.local',{recursive:true});
const sqlite=new DatabaseSync('.local/preview.sqlite');
if(!sqlite.prepare("SELECT name FROM sqlite_master WHERE name='auth_accounts'").get())sqlite.exec(readFileSync('drizzle/0000_accounts.sql','utf8'));
function statement(sql,params=[]){
  const q=sqlite.prepare(sql);
  return {bind:(...items)=>statement(sql,items),first:()=>q.get(...params)||null,run:()=>q.run(...params)};
}
const db={prepare:statement,batch(stmts){sqlite.exec('BEGIN');try{const result=stmts.map(s=>s.run());sqlite.exec('COMMIT');return result;}catch(e){sqlite.exec('ROLLBACK');throw e;}}};
const portIndex=process.argv.indexOf('--port');
const port=Number(process.env.PORT||(portIndex>=0?process.argv[portIndex+1]:4173));
createServer(async(req,res)=>{
  try{
    const chunks=[];for await(const chunk of req)chunks.push(chunk);
    const headers=new Headers(req.headers);
    const origin=(headers.get('origin')?.startsWith('http://127.0.0.1:')?headers.get('origin'):null)||'http://'+req.headers.host;
    const request=new Request(new URL(req.url,origin),{method:req.method,headers,body:chunks.length?Buffer.concat(chunks):undefined});
    const response=await worker.fetch(request,{DB:db});
    res.writeHead(response.status,Object.fromEntries(response.headers));res.end(Buffer.from(await response.arrayBuffer()));
  }catch{res.writeHead(500);res.end();}
}).listen(port,'127.0.0.1');
