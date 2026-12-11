export default {async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/auth/')){
    try{return await auth(request,env.DB);}catch{return json(503,{error:'service'});}
  }
  if(!['GET','HEAD'].includes(request.method))return new Response(null,{status:405});
  const asset=assets[path==='/'?'/index.html':path];
  if(!Array.isArray(asset))return new Response('Not found',{status:404});
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(asset[1]),c=>c.charCodeAt(0)),{headers:{'Content-Type':asset[0],'Cache-Control':'no-cache','X-Content-Type-Options':'nosniff'}});
}};
