const encoder = new TextEncoder();
const hex = buffer => Array.from(new Uint8Array(buffer), byte => byte.toString(16).padStart(2,'0')).join('');
const random = size => hex(crypto.getRandomValues(new Uint8Array(size)));
const digest = async value => hex(await crypto.subtle.digest('SHA-256',encoder.encode(value)));
const day = 86400;
function json(status,data,cookie) {
  const headers={'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
  if(cookie)headers['Set-Cookie']=cookie;
  return new Response(JSON.stringify(data),{status,headers});
}
function sessionCookie(value,age) {
  return '__Host-basmah='+value+'; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age='+age;
}
async function verifier(password,salt) {
  const key=await crypto.subtle.importKey('raw',encoder.encode(password),'PBKDF2',false,['deriveBits']);
  return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:encoder.encode(salt),iterations:100000},key,256));
}
function matches(a,b) {
  let diff=a.length^b.length;
  for(let i=0;i<a.length;i++)diff|=a.charCodeAt(i)^b.charCodeAt(i);
  return diff===0;
}
async function takeAttempt(db,bucket,now) {
  const row=await db.prepare(`INSERT INTO auth_attempts VALUES(?,1,?) ON CONFLICT(bucket) DO UPDATE SET
    count=CASE WHEN expires<=? THEN 1 ELSE count+1 END,
    expires=CASE WHEN expires<=? THEN excluded.expires ELSE expires END RETURNING count`).bind(bucket,now+600,now,now).first();
  return row.count;
}
export async function auth(request,db) {
  const url=new URL(request.url),action=url.pathname.slice('/api/auth/'.length);
  const now=Math.floor(Date.now()/1000);
  const token=/(?:^|;\s*)__Host-basmah=([a-f0-9]{64})(?:;|$)/.exec(request.headers.get('Cookie')||'');
  const old=token ? await digest(token[1]) : null;
  if(action==='session' && request.method==='GET') {
    const user=old ? await db.prepare('SELECT a.id,a.email FROM auth_sessions s JOIN auth_accounts a ON a.id=s.account_id WHERE s.digest=? AND s.expires>?').bind(old,now).first() : null;
    return json(200,{user:user||null});
  }
  if(!['register','login','logout'].includes(action))return json(404,{error:'missing'});
  if(request.method!=='POST')return json(405,{error:'method'});
  if(request.headers.get('Origin')!==url.origin || request.headers.get('Content-Type')?.split(';')[0]!=='application/json')return json(403,{error:'origin'});
  if(action==='logout') {
    if(old)await db.prepare('DELETE FROM auth_sessions WHERE digest=?').bind(old).run();
    return json(200,{},sessionCookie('',0));
  }
  if(Number(request.headers.get('Content-Length'))>4096)return json(413,{error:'invalid'});
  const raw=await request.text();
  if(raw.length>4096)return json(413,{error:'invalid'});
  let payload;
  try { payload=JSON.parse(raw); } catch { return json(400,{error:'invalid'}); }
  const email=typeof payload?.email==='string'?payload.email.trim().toLowerCase():'';
  const password=payload?.password;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||typeof password!=='string'||!password.length||password.length>128)return json(400,{error:'invalid'});
  if(action==='register'&&password.length<15)return json(400,{error:'short'});
  await db.batch([db.prepare('DELETE FROM auth_attempts WHERE expires<=?').bind(now),db.prepare('DELETE FROM auth_sessions WHERE expires<=?').bind(now)]);
  const address=request.headers.get('CF-Connecting-IP')||request.headers.get('oai-authenticated-user-id')||'preview';
  if(await takeAttempt(db,'ip:'+await digest(address),now)>72 || await takeAttempt(db,action+':'+await digest(email),now)>12)return json(429,{error:'rate'});
  let user;
  if(action==='register'){
    const salt=random(16);
    user=await db.prepare('INSERT INTO auth_accounts VALUES(?,?,?,?) ON CONFLICT(email) DO NOTHING RETURNING id,email').bind(crypto.randomUUID(),email,salt,await verifier(password,salt)).first();
    if(!user)return json(409,{error:'unavailable'});
  }else{
    user=await db.prepare('SELECT * FROM auth_accounts WHERE email=?').bind(email).first();
    const actual=await verifier(password,user?.salt||'0'.repeat(32));
    if(!matches(actual,user?.verifier||'0'.repeat(64))||!user)return json(401,{error:'credentials'});
  }
  const fresh=random(32);
  const changes=[db.prepare('INSERT INTO auth_sessions VALUES(?,?,?)').bind(await digest(fresh),user.id,now+7*day)];
  if(old)changes.push(db.prepare('DELETE FROM auth_sessions WHERE digest=?').bind(old));
  await db.batch(changes);
  return json(200,{user:{id:user.id,email:user.email}},sessionCookie(fresh,7*day));
}
