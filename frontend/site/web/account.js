(async () => {
  if(location.protocol==='http:'&&['localhost','127.0.0.1'].includes(location.hostname)&&new URLSearchParams(location.search).get('mode')==='mysql'&&document.getElementById('workspace')){
    const load=src=>new Promise((resolve,reject)=>{const s=document.createElement('script');s.src=src;s.onload=resolve;s.onerror=reject;document.body.append(s);});
    try{await load('mysql-client.js');await load('mysql-app.js');}catch{const p=document.getElementById('project-list');p.textContent='Local MySQL integration unavailable.';}
    return;
  }
  const en=document.documentElement.lang==='en', tr=(ar,english)=>en?english:ar;
  const home=en?'index-en.html':'index.html', login=en?'login-en.html':'login.html';
  const form=document.getElementById('account-form'), message=document.getElementById('account-message');
  const errors={
    credentials:tr('البريد الإلكتروني أو كلمة المرور غير صحيحة.','Incorrect email or password.'),
    short:tr('يجب أن تكون كلمة المرور ١٥ حرفًا على الأقل.','Use at least 15 characters.'),
    unavailable:tr('تعذّر إنشاء حساب بهذا البريد. جرّبي تسجيل الدخول.','Could not create an account with this email. Try signing in.'),
    rate:tr('محاولات كثيرة. حاولي بعد عشر دقائق.','Too many attempts. Try again in ten minutes.'),
    invalid:tr('تحققي من البريد الإلكتروني وكلمة المرور.','Check your email and password.'),
    service:tr('تعذّر الاتصال بخدمة الحسابات. حاولي مرة أخرى.','The account service is unavailable. Please try again.')
  };
  async function api(action,body) {
    const options={credentials:'same-origin',cache:'no-store'};
    if(body!==undefined)Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
    const response=await fetch('/api/auth/'+action,options);
    const data=await response.json();
    if(!response.ok)throw Error(data.error||'service');
    return data;
  }
  let user=null;
  try{user=(await api('session')).user;}catch{if(message)message.textContent=errors.service;}
  window.basmahAccount=user;
  const accountTitle=tr('حسابي','My account');
  if(user)document.querySelectorAll('a[href="'+login+'"]:not([data-locale])').forEach(a=>a.textContent=accountTitle);
  const intent=new URLSearchParams(location.search).get('continue');
  const resume=/^(workspace|new-project|manage-\d+|preview-\d+|comment-[a-zA-Z0-9-]+)$/.test(intent||'')?intent:'workspace';
  if(window.initGallery)window.initGallery(user);
  if(user && document.getElementById('workspace')){
    document.getElementById('workspace').hidden=false;
    const script=document.createElement('script');script.src='app.js';document.body.append(script);
  }
  window.addEventListener('pageshow',e=>{if(e.persisted)location.reload();});
  window.addEventListener('storage',e=>{if(e.key==='basmah-session-update')location.reload();});
  const notify=()=>{try{localStorage.setItem('basmah-session-update',String(Date.now()));}catch{}};
  if(!form)return;
  const heading=document.getElementById('hero-title'),mode=document.getElementById('account-mode');
  if(user){
    form.hidden=true;mode.hidden=true;heading.textContent=accountTitle;
    document.getElementById('signed-account').hidden=false;
    document.getElementById('signed-email').textContent=user.email;
    document.getElementById('sign-out').onclick=async event=>{
      const button=event.currentTarget;button.disabled=true;
      try{await api('logout',{});notify();location.replace(login);}
      catch{message.textContent=errors.service;button.disabled=false;}
    };
    return;
  }
  const password=form.elements.password,submit=form.querySelector('[type=submit]');
  const create=tr('إنشاء حساب جديد','Create an account'),signIn=tr('تسجيل الدخول','Sign in');
  let register=false;
  mode.onclick=()=>{
    register=!register;password.value='';message.textContent='';
    heading.textContent=submit.textContent=register?create:signIn;
    mode.textContent=register?tr('عندي حساب، تسجيل الدخول','Already have an account? Sign in'):create;
    password.autocomplete=register?'new-password':'current-password';password.minLength=register?15:1;
    document.getElementById('password-hint').hidden=!register;
    if(register)password.setAttribute('aria-describedby','password-hint');else password.removeAttribute('aria-describedby');
    form.elements.email.focus();
  };
  form.onsubmit=async event=>{
    event.preventDefault();submit.disabled=true;mode.disabled=true;message.textContent='';
    try{
      await api(register?'register':'login',{email:form.elements.email.value,password:password.value});
      if(!(await api('session')).user)throw Error('service');
      notify();location.replace(home+'#'+resume);
    }catch(e){message.textContent=errors[e.message]||errors.service;submit.disabled=false;mode.disabled=false;}
  };
})();
