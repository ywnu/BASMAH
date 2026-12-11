/* Local-only API contract v0.4. No browser storage, credentials, or automatic write retry. */
(function(root){
const map={Projects:['projects','ProjectID','ProjectName','Description','OwnerID'],Claims:['claims','ClaimID','ProjectID','CreatedBy','ClaimText','Status'],Sources:['sources','SourceID','Title','URL','SourceType'],Evidence:['evidence','EvidenceID','ClaimID','SourceID','EvidenceText','EvidenceType'],Reviews:['reviews','ReviewID','ClaimID','ReviewerID','Decision','ReviewDate'],Versions:['versions','VersionID','ClaimID','ChangedBy','PreviousText','ChangedAt'],ActivityLogs:['activity-logs','LogID','UserID','Action','ActionDate'],Users:['users','UserID','FullName','Email','Role']};
const snake=k=>k==='URL'?'url':k.replace(/([a-z])([A-Z])/g,'$1_$2').replace(/ID$/,'Id').replace(/([a-z])([A-Z])/g,'$1_$2').toLowerCase();
function payload(table,d,actor,id){
 if(!Number.isSafeInteger(actor)||actor<1)throw Error('Select a valid demo actor');
 if(id&&table!=='Claims')throw Error('Only claims can be edited');
 const fields={Projects:['ProjectName','Description'],Claims:id?['ClaimText','Status']:['ProjectID','ClaimText','Status'],Sources:['Title','URL','SourceType'],Evidence:['ClaimID','SourceID','EvidenceText','EvidenceType'],Reviews:['ClaimID','Decision']}[table];
 if(!fields)throw Error('Read-only resource');
 const body=Object.fromEntries(fields.filter(f=>d[f]!==undefined).map(f=>[snake(f),d[f]]));
 if(table==='Projects')body.owner_id=actor;
 if(table==='Claims')body[id?'changed_by':'created_by']=actor;
 if(table==='Reviews')body.reviewer_id=actor;
 return {path:'/'+map[table][0]+(id?'/'+id:''),method:id?'PUT':'POST',body};
}
function eligibleReviewers(users,creatorId){return users.filter(u=>u.Role==='Reviewer'&&Number(u.UserID)!==Number(creatorId));}
function create(fetcher=globalThis.fetch){
 const origin='http://127.0.0.1:8000';
 async function request(path,method='GET',body){
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
  try{const res=await fetcher(origin+path,{method,headers:body?{Accept:'application/json','Content-Type':'application/json'}:{Accept:'application/json'},credentials:'omit',cache:'no-store',redirect:'error',signal:controller.signal,...(body?{body:JSON.stringify(body)}:{})});
   let data;try{data=await res.json();}catch{throw Error('Invalid API response ('+res.status+')');}
   if(!res.ok){const detail=Array.isArray(data.detail)?data.detail.map(x=>(x.loc||[]).join('.')+': '+x.msg).join('; '):data.detail;throw Error(res.status+' '+(detail||'API error'));}return data;
  }finally{clearTimeout(timer);}
 }
 async function list(path){const all=[];for(let i=0;i<1000;i++){const p=await request('/'+path+'?limit=100&offset='+all.length);if(!Array.isArray(p.items)||!Number.isSafeInteger(p.total)||p.total<0||p.offset!==all.length||p.items.length>100)throw Error('Invalid list response');all.push(...p.items);if(all.length>=p.total)return all;if(!p.items.length)throw Error('Incomplete list');}throw Error('Too many records');}
 async function load(){const health=await request('/health/db');if(health.database!=='connected')throw Error('MySQL not connected');const allowed=await request('/meta/allowed-values');for(const k of ['claim_statuses','review_decisions','source_types','evidence_types','user_roles'])if(!Array.isArray(allowed[k])||!allowed[k].length)throw Error('Missing allowed values: '+k);
 const db={};const entries=Object.entries(map);
 // Keep requests below the backend's original five-connection pool even during normal reloads.
 for(let i=0;i<entries.length;i+=3){
   const batch=await Promise.allSettled(entries.slice(i,i+3).map(async ([t,[path,...fields]])=>[t,(await list(path)).map(row=>Object.fromEntries(fields.map(f=>[f,row[snake(f)]])))]));
   for(const result of batch){if(result.status==='rejected')throw result.reason;const [t,rows]=result.value;db[t]=rows;}
 }
 return {db,allowed};}
 return {load,eligibleReviewers,save:(t,d,a,id)=>{const p=payload(t,d,a,id);return request(p.path,p.method,p.body);}};
}
if(typeof module==='object'&&module.exports)module.exports={create,payload,snake,eligibleReviewers};
else if(['localhost','127.0.0.1'].includes(location.hostname)&&location.protocol==='http:'&&new URLSearchParams(location.search).get('mode')==='mysql')root.BasmahMysql=create();
})(globalThis);
