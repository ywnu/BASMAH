window.initGallery = function (account) {
  const english = document.documentElement.lang === 'en';
  const t = (ar,en) => english ? en : ar;
  const byId = id => document.getElementById(id);
  const list = byId('project-list'), panel = byId('reading');
  if (!list) return;
  const projectKey = 'basmah-public-project:', commentKey = 'basmah-comment:';
  const profileKey = account && 'basmah-display-name:'+account.id;
  const example = {
    id:'basmah-example', title:t('بصمة | توثيق المشاريع البحثية','Basmah | Documenting research projects'),
    author:t('فريق بصمة','Basmah team'), description:t('مثال توضيحي من تصميم قاعدة بيانات بصمة يبيّن كيف يرتبط الادعاء بدليله ومصدره.','An example from the Basmah database design showing how claims, evidence and sources connect.'),
    claims:[{text:t('يمكن ربط دليل محدد بادعاء ومصدر.','An evidence record can link a claim to a source.'), evidence:[{text:'Evidence.ClaimID · Evidence.SourceID', title:t('مستودع بصمة','Basmah repository'),url:'https://github.com/ywnu/BASMAH'}], reviews:[]}]
  };
  function records(prefix) {
    const result=[];
    for(const key of Object.keys(localStorage).filter(k=>k.startsWith(prefix))) {
      try { const value=JSON.parse(localStorage.getItem(key)); if(value)result.push(value); } catch {}
    }
    return result;
  }
  function node(tag,content,cls) {
    const item=document.createElement(tag);
    if(content!=null)item.textContent=content;
    if(cls)item.className=cls;
    return item;
  }
  function link(text,href,cls) {const a=node('a',text,cls);a.href=href;return a;}
  function signIn(intent){location.assign((english?'login-en.html':'login.html')+'?continue='+encodeURIComponent(intent));}
  function projects(){return [example,...records(projectKey)];}
  function filter(){
    const query=byId('project-query').value.trim().toLocaleLowerCase();
    const matches=projects().filter(p=>[p.title,p.author].some(v=>v.toLocaleLowerCase().includes(query)));
    list.replaceChildren();
    for(const p of matches){
      const card=node('article',null,'project');
      const title=node('h3');title.append(link(p.title,'#project-'+p.id));
      card.append(node('small',p.id===example.id?t('مشروع توضيحي','Example project'):t('منشور في هذا المتصفح','Published in this browser'),'tag'),title,node('p',p.description),node('span',p.author),link(t('عرض المشروع','View project'),'#project-'+p.id,'row-action'));
      list.append(card);
    }
    if(!matches.length)list.append(node('p',t('ما لقينا مشروعًا مطابقًا. جرّبي اسمًا آخر.','No projects match. Try another name.'),'empty-panel'));
  }
  function field(form,label,tag,max){
    const wrapper=node('label',label),input=node(tag);input.required=true;input.maxLength=max;wrapper.append(input);form.append(wrapper);return input;
  }
  function authorField(form){
    const input=field(form,t('اسمك الظاهر للقراء','Your public name'),'input',80);
    input.value=localStorage.getItem(profileKey)||'';return input;
  }
  function publicForm(id){
    const form=node('form',null,'public-form');form.id=id;
    const status=node('p');status.setAttribute('role','status');
    const submit=node('button',t('حفظ','Save'),'primary');submit.type='submit';
    return {form,status,submit};
  }
  async function validSession(intent){
    const response=await fetch('/api/auth/session',{cache:'no-store'});
    if(!response.ok)throw Error();
    if(!account || (await response.json()).user?.id!==account.id){signIn(intent);return false;}
    return true;
  }
  function translateValue(value){
    const values={'Draft':'مسودة','Under review':'قيد المراجعة',Reviewed:'تمت المراجعة',Accepted:'مقبول','Needs revision':'يتطلب تعديلاً',Rejected:'مرفوض'};
    return english?value:values[value]||value;
  }
  function show(p,comment,preview=false){
    panel.hidden=false;panel.replaceChildren(link(t('كل المشاريع','All projects'),'#projects','row-action'),node('h2',p.title),node('small',p.author,'tag'),node('p',p.description),node('h3',t('الادعاءات والأدلة','Claims and evidence')));
    if(!p.claims.length)panel.append(node('p',t('لم تُضف ادعاءات بعد.','No claims yet.')));
    for(const c of p.claims){
      const details=node('details'),summary=node('summary',c.text);details.append(summary);
      for(const e of c.evidence){
        details.append(node('p',e.text));
        if(e.title && /^https?:\/\//i.test(e.url))details.append(link(e.title,e.url,'row-action'));
        else if(e.title)details.append(node('span',e.title));
      }
      if(!c.evidence.length)details.append(node('p',t('لم يُرفق دليل بعد.','No evidence attached yet.')));
      if(c.status)details.append(node('p',translateValue(c.status)));
      for(const r of c.reviews)details.append(node('p',t('قرار المراجعة · ','Review decision · ')+translateValue(r)));
      panel.append(details);
    }
    if(preview){
      const back=link(t('العودة لتحرير المشروع','Back to project editor'),'#manage-'+p.projectId,'row-action');
      panel.firstChild.replaceWith(back);
      panel.prepend(node('small',t('معاينة قبل النشر','Unpublished preview'),'tag'));
      panel.focus();return;
    }
    panel.append(node('h3',t('التعليقات','Comments')),node('small',t('تعليقات هذه المعاينة محفوظة في هذا المتصفح.','Preview comments are stored in this browser.')));
    const comments=records(commentKey+p.id+':').sort((a,b)=>a.time-b.time);
    if(!comments.length)panel.append(node('p',t('ما فيه تعليقات حتى الآن.','No comments yet.')));
    for(const c of comments){const block=node('article',null,'project');block.append(node('strong',c.author),node('p',c.text));panel.append(block);}
    if(!comment){panel.append(link(t('أضف تعليق','Add a comment'),'#comment-'+p.id,'row-action'));}
    else {
      const {form,status,submit}=publicForm('comment-form'),name=authorField(form),body=field(form,t('تعليقك','Your comment'),'textarea',2000);
      submit.textContent=t('نشر التعليق','Post comment');form.append(submit,status);panel.append(form);
      form.onsubmit=async ev=>{
        ev.preventDefault();if(!name.value.trim()||!body.value.trim())return;
        submit.disabled=true;
        try{
          if(!await validSession('comment-'+p.id))return;
          localStorage.setItem(profileKey,name.value.trim());
          localStorage.setItem(commentKey+p.id+':'+crypto.randomUUID(),JSON.stringify({author:name.value.trim(),text:body.value.trim(),time:Date.now()}));
          location.hash='project-'+p.id;
        }catch{status.textContent=t('تعذّر حفظ التعليق. حاولي مرة أخرى.','Could not save your comment. Try again.');}
        finally{submit.disabled=false;}
      };
      body.focus();return;
    }
    panel.focus();
  }
  function snapshot(db,row,author){
    const claims=db.Claims.filter(c=>c.ProjectID===row.ProjectID).map(c=>({text:c.ClaimText,status:c.Status,evidence:db.Evidence.filter(e=>e.ClaimID===c.ClaimID).map(e=>{const src=db.Sources.find(s=>s.SourceID===e.SourceID);return {text:e.EvidenceText,title:src?.Title,url:src?.URL};}),reviews:db.Reviews.filter(r=>r.ClaimID===c.ClaimID).map(r=>r.Decision)}));
    return {id:account.id+'-'+row.ProjectID,projectId:row.ProjectID,title:row.ProjectName,description:row.Description,author,claims};
  }
  window.previewProject=(db,row)=>{
    show(snapshot(db,row,localStorage.getItem(profileKey)||t('اسم الباحث يُحدّد عند النشر','Author name is set at publication')),false,true);
    const publish=node('button',t('نشر في الدليل','Publish to directory'),'primary');
    publish.type='button';publish.onclick=()=>window.publishProject(db,row);
    panel.append(publish);
  };
  window.publishProject=(db,row)=>{
    if(!account)return signIn('new-project');
    const dialog=node('dialog'),{form,status,submit}=publicForm('publish-form');
    const heading=node('h2',t('نشر المشروع في الدليل','Publish in the directory'));heading.id='publish-title';dialog.setAttribute('aria-labelledby',heading.id);
    form.append(heading,node('p',t('ستظهر نسخة من المشروع وادعاءاته وأدلته لزوّار هذا المتصفح. أعيدي النشر بعد أي تعديل لتحديث النسخة.','A snapshot of this project and its evidence will appear to visitors in this browser. Publish again to update it.')));
    const name=authorField(form),cancel=node('button',t('إلغاء','Cancel'),'row-action');cancel.type='button';cancel.onclick=()=>dialog.close();
    submit.textContent=t('نشر المشروع','Publish project');form.append(submit,cancel,status);dialog.append(form);document.body.append(dialog);dialog.onclose=()=>dialog.remove();dialog.showModal();
    form.onsubmit=async ev=>{
      ev.preventDefault();if(!name.value.trim())return;submit.disabled=true;
      try{
        if(!await validSession('workspace'))return;
        const project=snapshot(db,row,name.value.trim());
        localStorage.setItem(profileKey,name.value.trim());
        localStorage.setItem(projectKey+project.id,JSON.stringify(project));
        const id=project.id;
        dialog.close();filter();location.hash='project-'+id;
      }catch{status.textContent=t('تعذّر النشر. حاولي مرة أخرى.','Could not publish. Try again.');}
      finally{submit.disabled=false;}
    };
  };
  function route(){
    const hash=location.hash.slice(1);
    if(!account && /^(workspace|new-project|manage-\d+|preview-\d+|comment-[\w-]+)$/.test(hash))return signIn(hash);
    const match=/^(project|comment)-([\w-]+)$/.exec(hash);
    document.body.classList.toggle('reading-project',Boolean(match)||/^preview-\d+$/.test(hash));
    if(!match){panel.hidden=true;return;}
    const p=projects().find(item=>item.id===match[2]);
    if(p)show(p,match[1]==='comment');
    else{panel.hidden=false;panel.replaceChildren(node('p',t('المشروع غير متاح في هذا المتصفح.','Project unavailable in this browser.')),link(t('تصفّح المشاريع','Browse projects'),'#projects'));panel.focus();}
  }
  byId('project-query').oninput=filter;
  window.addEventListener('hashchange',route);
  window.addEventListener('storage',e=>{if(e.key?.startsWith(projectKey)||e.key?.startsWith(commentKey)){filter();if(!byId('comment-form'))route();}});
  filter();route();
};
