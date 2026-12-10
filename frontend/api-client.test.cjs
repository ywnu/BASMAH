const assert=require("node:assert/strict");
const {createBasmahApi}=require("./api-client.js");
(async()=>{
const calls=[];
const fake=async(u,opts)=>{const p=new URL(u);calls.push(opts.method);if(p.pathname==="/health/db")return {ok:true,json:async()=>({database:"connected"})};if(p.pathname==="/meta/allowed-values")return {ok:true,json:async()=>({claim_statuses:["Pending"]})};if(p.pathname==="/claims/9999")return {ok:false,status:404};if(p.pathname==="/claims/1")return {ok:true,json:async()=>({claim_id:1,evidence:[],reviews:[],versions:[]})};const offset=Number(p.searchParams.get("offset"));const items=p.pathname==="/projects"?(offset===0?Array.from({length:100},(_,i)=>({project_id:i+1})):[{project_id:101}]):[];return {ok:true,json:async()=>({items,total:p.pathname==="/projects"?101:0,offset})}};
const api=createBasmahApi({fetchImpl:fake});
assert.equal((await api.list("projects")).length,101);
assert.equal((await api.workspace()).projects.length,101);
assert.equal((await api.detail("claims",1)).claim_id,1);
await assert.rejects(api.detail("claims",9999),e=>e.status===404);
assert.throws(()=>createBasmahApi({baseUrl:"https://example.com",fetchImpl:fake}),/Local API/);
await assert.rejects(api.list("claims",{bogus:1}),/Unsupported filter/);
assert.ok(calls.every(x=>x==="GET"));
const bad=createBasmahApi({fetchImpl:async()=>({ok:true,json:async()=>({items:[],total:2,offset:0})})});await assert.rejects(bad.list("projects"),/Incomplete/);
console.log("8 mocked checks passed");
})().catch(error=>{console.error(error);process.exitCode=1});
