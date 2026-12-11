/* BASMAH read-only API client. No credentials or writes. */
function createBasmahApi({baseUrl="http://127.0.0.1:8000",fetchImpl=globalThis.fetch,timeoutMs=10000}={}) {
  const url=new URL(baseUrl);
  if (!["localhost","127.0.0.1","[::1]"].includes(url.hostname)||!["http:","https:"].includes(url.protocol)||url.username||url.password||url.pathname!=="/"||url.search||url.hash) throw new Error("Local API origin required; do not expose the unauthenticated API publicly.");
  const origin=url.origin;
  const filters={users:["role"],projects:["search"],claims:["project_id","status","search"],sources:["source_type","search"],evidence:["claim_id","source_id","evidence_type"],reviews:["claim_id","reviewer_id","decision"],versions:["claim_id"],"activity-logs":["user_id","search"]};
  async function request(path,params={}) {
    const u=new URL(path,origin);
    for(const [k,v] of Object.entries(params)) if(v!==undefined&&v!==null&&v!=="")u.searchParams.set(k,String(v));
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),timeoutMs);
    try {
      const response=await fetchImpl(u.toString(),{method:"GET",headers:{Accept:"application/json"},credentials:"omit",signal:controller.signal,cache:"no-store",redirect:"error"});
      if(!response.ok){const error=new Error(`BASMAH API HTTP ${response.status}`);error.status=response.status;throw error;}
      return await response.json();
    } catch(error) { if(error.name==="AbortError")throw new Error("BASMAH API request timed out");throw error; } finally{clearTimeout(timer);}
  }
  async function list(resource,params={}){
    if(!Object.hasOwn(filters,resource))throw new Error("Unknown resource");
    for(const k of Object.keys(params))if(!filters[resource].includes(k))throw new Error(`Unsupported filter: ${k}`);
    const all=[];let offset=0;
    for(let page=0;page<1000;page++){
      const data=await request(`/${resource}`,{...params,limit:100,offset});
      if(!data||!Array.isArray(data.items)||!Number.isSafeInteger(data.total)||data.total<0||data.offset!==offset||data.items.length>100)throw new Error("Invalid paginated API response");
      all.push(...data.items);
      if(all.length>=data.total)return all;
      if(data.items.length===0)throw new Error("Incomplete paginated API response");
      offset+=data.items.length;
    }
    throw new Error("Pagination safety limit reached");
  }
  const detail=(resource,id)=>{if(!["projects","claims","sources"].includes(resource)||!Number.isSafeInteger(id)||id<1)throw new Error("Invalid detail request");return request(`/${resource}/${id}`)};
  async function workspace(){
    const health=await request("/health/db");
    if(health?.database!=="connected")throw new Error("MySQL connection not confirmed");
    const [projects,claims,sources,evidence,reviews,versions,allowed]=await Promise.all([list("projects"),list("claims"),list("sources"),list("evidence"),list("reviews"),list("versions"),request("/meta/allowed-values")]);
    return {projects,claims,sources,evidence,reviews,versions,allowed,health};
  }
  return Object.freeze({health:()=>request("/health/db"),allowedValues:()=>request("/meta/allowed-values"),list,detail,workspace});
}
if(typeof module==="object"&&module.exports)module.exports={createBasmahApi};
