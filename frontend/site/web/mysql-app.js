// Local MySQL demo only. Hosted V14 is unchanged.
(async()=>{
if(!['localhost','127.0.0.1'].includes(location.hostname)||location.protocol!=='http:'||new URLSearchParams(location.search).get('mode')!=='mysql')return;
const en=document.documentElement.lang==='en',tr=(ar,english)=>en?english:ar;
const api=window.BasmahMysql;
const account=null;
const tables = {
  Projects: ['ProjectID','ProjectName','Description','OwnerID'],
  Claims: ['ClaimID','ProjectID','CreatedBy','ClaimText','Status'],
  Sources: ['SourceID','Title','URL','SourceType'],
  Evidence: ['EvidenceID','ClaimID','SourceID','EvidenceText','EvidenceType'],
  Reviews: ['ReviewID','ClaimID','ReviewerID','Decision','ReviewDate'],
  Versions: ['VersionID','ClaimID','ChangedBy','PreviousText','ChangedAt'],
  ActivityLogs: ['LogID','UserID','Action','ActionDate']
};
const tableLabels = {Projects:'المشاريع',Claims:'الادعاءات',Sources:'المصادر',Evidence:'الأدلة',Reviews:'المراجعات',Versions:'الإصدارات',ActivityLogs:'سجل الأنشطة'};
const names = {ProjectName:['اسم المشروع','Project name'],Description:['الوصف','Description'],OwnerID:['المالك','Owner'],ProjectID:['المشروع','Project'],ClaimID:['الادعاء','Claim'],CreatedBy:['أضيف بواسطة','Created by'],ClaimText:['نص الادعاء','Claim text'],Status:['الحالة','Status'],Title:['عنوان المصدر','Source title'],URL:['رابط المصدر','Source URL'],SourceType:['نوع المصدر','Source type'],SourceID:['المصدر','Source'],EvidenceText:['نص الدليل','Evidence text'],EvidenceType:['نوع الدليل','Evidence type'],ReviewerID:['المراجع','Reviewer'],Decision:['القرار','Decision'],ReviewDate:['تاريخ المراجعة','Review date'],ChangedBy:['عدّل بواسطة','Changed by'],PreviousText:['النص السابق','Previous text'],ChangedAt:['تاريخ التعديل','Changed at'],UserID:['المستخدم','User'],Action:['النشاط','Action'],ActionDate:['وقت النشاط','Activity date']};
const choices={};
const arabicValues = {Draft:'مسودة','Under review':'قيد المراجعة',Reviewed:'تمت المراجعة',Accepted:'مقبول','Needs revision':'يتطلب تعديلًا',Rejected:'مرفوض',Article:'مقال',Book:'كتاب',Website:'موقع',Other:'أخرى',Quotation:'اقتباس',Observation:'ملاحظة',Summary:'ملخص'};
const writable = {Projects:['ProjectName','Description'],Claims:['ProjectID','ClaimText','Status'],Sources:['Title','URL','SourceType'],Evidence:['ClaimID','SourceID','EvidenceText','EvidenceType'],Reviews:['ClaimID','Decision']};
const references = {ProjectID:['Projects','ProjectName'],ClaimID:['Claims','ClaimText'],SourceID:['Sources','Title']};
const userFields = new Set(['UserID','OwnerID','CreatedBy','ReviewerID','ChangedBy']);
const filters = {Projects:'OwnerID',Claims:'ProjectID',Sources:'SourceType',Evidence:'ClaimID',Reviews:'Decision',Versions:'ClaimID',ActivityLogs:'UserID'};
const lengths={ProjectName:150,Title:200,URL:500};
const $ = id => document.getElementById(id);
function el(tag,text,cls) {
  const node=document.createElement(tag);
  if(text!==undefined) node.textContent=text;
  if(cls) node.className=cls;
  return node;
}
function option(value,label){return new Option(label,String(value));}
let db=Object.fromEntries(['Users',...Object.keys(tables)].map(t=>[t,[]]));
let current='Projects',actor=0,editing=null,ready=false;
const metaMap={Status:'claim_statuses',Decision:'review_decisions',SourceType:'source_types',EvidenceType:'evidence_types'};
async function reload(){
  ready=false;
  const data=await api.load();
  for(const [field,key] of Object.entries(metaMap)) choices[field]=data.allowed[key];
  db=data.db;
  const selected=db.Users.find(u=>u.UserID===actor)||db.Users[0];
  actor=selected?.UserID||0;
  $('role').replaceChildren(...db.Users.map(u=>option(u.UserID,u.FullName+' · '+u.Role)));
  $('role').value=String(actor);
  ready=true;
}
function errorText(e){return tr('تعذّر إكمال الطلب: ','Request failed: ')+(e.message||'Unknown error');}
const banner=el('p',tr('وضع MySQL المحلي — اختيار مستخدم تجريبي وليس تسجيل دخول. لا تستخدم بيانات حساسة.','Local MySQL demo — actor selection is not authentication. Do not use sensitive data.'),'empty-panel');
$('workspace').prepend(banner);
$('workspace').hidden=false;
const intro=$('workspace').querySelector('.section-head p');
if(intro)intro.textContent=tr('السجلات تُقرأ وتُحفظ في MySQL عبر FastAPI. النشر والتعليقات غير متاحة.','Records are read and saved in MySQL through FastAPI. Publishing and comments are unavailable.');
const refresh=el('button',tr('إعادة الاتصال','Reconnect'),'row-action');refresh.type='button';banner.after(refresh);
refresh.onclick=()=>initialize();
const login=document.querySelector('header nav a[href*="login"]');if(login){login.textContent=tr('وضع العرض المحلي','Local demo');login.href='#workspace';}
for(const link of document.querySelectorAll('a[href]')){const u=new URL(link.href,location.href);if(u.origin===location.origin&&/\/index(?:-en)?\.html$/.test(u.pathname)){u.searchParams.set('mode','mysql');link.href=u;}}
const label = key => en ? key.replace('ActivityLogs','Activity logs') : tableLabels[key];
const fieldName = f => tr(...names[f]);
function userLabel(id){return db.Users.find(u=>u.UserID===Number(id))?.FullName||String(id??'');}
function display(field,value){
  if(userFields.has(field)) return userLabel(value);
  if(references[field]){
    const [table,col]=references[field];
    return db[table].find(r=>r[tables[table][0]]===value)?.[col]||String(value);
  }
  if(['ReviewDate','ChangedAt','ActionDate'].includes(field)) return new Date(value).toLocaleString(en?'en-GB':'ar-SA-u-ca-gregory');
  if(field==='Action')return value??'';
  return en ? (value??'') : arabicValues[value]||value||'';
}
function action(text,fn){const b=el('button',text,'row-action');b.type='button';b.onclick=fn;return b;}
function visibleRows(){return db[current];}
function selectTab(table,selectedFilter=''){
  $('section-picker').value=table;current=table;$('search').value='';$('feedback').textContent='';
  for(const b of $('sections').children)b.setAttribute('aria-pressed',String(b.dataset.table===table));
  const f=filters[current];
  const parent=references[f]?.[0];
  const values=parent ? db[parent].map(row=>row[tables[parent][0]]) : [...new Set(visibleRows().map(r=>r[f]))];
  $('filter').replaceChildren(option('',tr('الكل','All')+' · '+fieldName(f)),...values.map(v=>option(v,display(f,v))));
  $('filter').value=String(selectedFilter);
  $('add').hidden=!writable[current];$('add').disabled=!ready||!actor;
  $('add').textContent=tr('إضافة','Add')+' · '+label(current);
  render();
}
function render(){
  const result=$('rows');result.replaceChildren();
  const q=$('search').value.trim().toLowerCase(),filter=$('filter').value;
  const fields=tables[current].slice(1);
  const rows=visibleRows().filter(r=>(!filter||String(r[filters[current]])===filter)&&fields.some(f=>String(display(f,r[f])).toLowerCase().includes(q)));
  if(!ready){result.append(el('p',tr('لا يوجد اتصال مؤكد بقاعدة البيانات.','No confirmed database connection.'),'empty-panel'));return;}
  if(!rows.length){
    const hints={Projects:tr('أضف مشروعك الأول لبدء توثيق الادعاءات.','Add your first project to start documenting claims.'),Claims:tr('أنشئ مشروعًا ثم أضف ادعاءً مرتبطًا به.','Create a project, then add a claim.'),Sources:tr('أضف مصدرًا لتتمكن من ربطه بدليل.','Add a source to use it in evidence.'),Evidence:tr('أضف ادعاءً ومصدرًا أولًا ثم اربطهما بدليل.','Create a claim and a source, then link them with evidence.'),Reviews:tr('اختر ادعاءً وسجّل قرار المراجعة.','Choose a claim and record a review decision.'),Versions:tr('يظهر النص السابق هنا عند تعديل ادعاء.','Edit a claim to see its previous text here.'),ActivityLogs:tr('تظهر هنا إضافاتك وتعديلاتك بعد حفظ أول سجل.','Your additions and edits appear after you save your first record.')};
    result.append(el('p',q||filter?tr('لا توجد نتائج مطابقة. غيّر البحث أو التصفية.','No matches. Change the search or filter.'):hints[current],'empty-panel'));return;
  }
  if(current==='Projects'){
    const grid=el('div',undefined,'results');
    for(const row of rows){
      const card=el('article',undefined,'project'),buttons=el('div',undefined,'project-footer');
      buttons.append(action(tr('إدارة المشروع','Manage project'),()=>location.hash='manage-'+row.ProjectID),action(tr('معاينة','Preview'),()=>location.hash='preview-'+row.ProjectID));
      card.append(el('small',userLabel(row.OwnerID),'tag'),el('h3',row.ProjectName),el('p',row.Description),buttons);grid.append(card);
    }
    result.append(grid);return;
  }
  const wrap=el('div',undefined,'sheet'),table=el('table');wrap.tabIndex=0;table.setAttribute('aria-label',label(current));
  const canEdit=current==='Claims';
  const header=table.createTHead().insertRow();for(const f of fields){const th=el('th',fieldName(f));th.scope='col';header.append(th);};
  if(canEdit)header.append(el('th',tr('إجراء','Action')));
  const body=table.createTBody();
  for(const row of [...rows].reverse()){
    const line=body.insertRow();
    for(const f of fields){
      const cell=line.insertCell();cell.textContent=display(f,row[f]);
      if(f==='URL' && /^https?:\/\//i.test(row[f])){const a=el('a',tr('فتح المصدر','Open source'));a.href=row[f];a.target='_blank';a.rel='noopener noreferrer';cell.replaceChildren(a);}
    }
    if(canEdit)line.insertCell().append(action(tr('تعديل','Edit'),()=>openForm(row)));
  }
  wrap.append(table);result.append(wrap);
}
let formTable, context={};
function openForm(row=null,table=current,scope={}){
  if(!ready||!actor)return;
  if(row&&table!=='Claims')return;
  formTable=table;context=scope;
  editing=row;$('fields').replaceChildren();$('form-error').textContent='';$('record-form').querySelector('[type=submit]').disabled=false;
  $('form-heading').textContent=(row?tr('تعديل','Edit'):tr('إضافة','Add'))+' · '+label(table);
  for(const f of writable[table]){
    const labelEl=el('label',fieldName(f));let control;
    if(references[f]||choices[f]){
      control=el('select');
      if(references[f]){
        const [parent,col]=references[f];
        if(!db[parent].length){$('feedback').textContent=tr('أضف سجلًا أولًا في قسم ','First add a record under ')+label(parent);return;}
        db[parent].forEach(r=>control.add(option(r[tables[parent][0]],r[col])));
        
      }else choices[f].forEach(v=>control.add(option(v,display(f,v))));
    }else{
      control=el(['Description','ClaimText','EvidenceText'].includes(f)?'textarea':'input');
      if(f==='URL'){control.type='url';control.pattern='https?://.+';control.placeholder='https://';}
      if(lengths[f])control.maxLength=lengths[f];
    }
    control.name=f;control.required=!['URL','Description'].includes(f);
    if(row)control.value=row[f]??'';
    else if(table===current && f===filters[current] && $('filter').value)control.value=$('filter').value;
    if((f==='ProjectID' && (scope.project||row))||(f==='ClaimID' && scope.claim)){
      control.value=f==='ProjectID'?(scope.project||row.ProjectID):scope.claim;
      control.disabled=true;
    }
    labelEl.append(control);$('fields').append(labelEl);
  }
  if(table==='Reviews'){
    const choice=$('record-form').elements.ClaimID,summary=el('section');
    const reviewerLabel=el('label',tr('المراجع التجريبي (ليس تسجيل دخول)','Demo reviewer (not authentication)'));
    const reviewer=el('select');reviewer.name='DemoReviewer';reviewer.required=true;
    reviewerLabel.append(reviewer);$('fields').append(reviewerLabel);
    const submit=$('record-form').querySelector('[type=submit]');
    function updateSummary(){
      const claim=db.Claims.find(c=>c.ClaimID===Number(choice.value));
      summary.replaceChildren();
      if(claim){summary.append(el('strong',claim.ClaimText));appendEvidence(summary,claim);}
      const eligible=claim?api.eligibleReviewers(db.Users,claim.CreatedBy):[];
      reviewer.replaceChildren(option('',tr('اختاري مراجعًا','Select a reviewer')),...eligible.map(u=>option(u.UserID,u.FullName+' · '+u.Role)));
      reviewer.value='';
      reviewer.disabled=!eligible.length;
      submit.disabled=!eligible.length;
      $('form-error').textContent=eligible.length?'':tr('لا يوجد مراجع مؤهل لهذا الادعاء.','No eligible reviewer for this claim.');
    }
    choice.onchange=updateSummary;updateSummary();$('fields').prepend(summary);
  }
  $('editor').showModal();
}
async function save(event){
  event.preventDefault();if(!ready||!actor)return;
  const form=event.currentTarget,data={};
  for(const f of writable[formTable]){const ctrl=form.elements[f];const v=ctrl.value.trim();if(ctrl.required&&!v){ctrl.focus();return;}data[f]=references[f]?Number(v):v||null;}
  const table=formTable,prior=editing,scope={...context};
  let selectedActor=actor;
  if(table==='Reviews'){
    selectedActor=Number(form.elements.DemoReviewer?.value);
    const claim=db.Claims.find(c=>c.ClaimID===data.ClaimID);
    if(!claim||!api.eligibleReviewers(db.Users,claim.CreatedBy).some(u=>u.UserID===selectedActor)){
      $('form-error').textContent=tr('اختاري مراجعًا مؤهلًا غير صاحب الادعاء.','Select an eligible reviewer other than the claim author.');return;
    }
  }
  const submit=form.querySelector('[type=submit]');submit.disabled=true;
  try{
    await api.save(table,data,selectedActor,prior?.[tables[table][0]]);
  }catch(e){$('form-error').textContent=errorText(e);submit.disabled=false;return;}
  // Write has succeeded. Never offer an automatic retry of a committed write.
  $('editor').close();submit.disabled=false;
  try{await reload();selectTab(table);renderGallery();if(scope.project)projectRoute();$('feedback').textContent=tr('تم الحفظ في MySQL.','Saved in MySQL.');}
  catch(e){ready=false;render();$('feedback').textContent=tr('تم الحفظ، لكن تعذّر تحديث العرض. أعيدي الاتصال ولا تعيدي الإضافة.','Saved, but refresh failed. Reconnect; do not repeat the write.');}
}
$('section-picker').onchange=event=>selectTab(event.target.value);
for(const name of Object.keys(tables)){
  $('section-picker').add(option(name,label(name)));
  const btn=action(label(name),()=>selectTab(name));btn.dataset.table=name;$('sections').append(btn);
}
$('role').replaceChildren();
if(account) $('role').closest('label').hidden=true;
$('role').onchange=()=>{actor=Number($('role').value);selectTab(current);};
$('search').oninput=render;$('filter').onchange=render;$('add').onclick=()=>openForm();
$('record-form').onsubmit=save;
document.querySelector('#editor .close').onclick=()=>$('editor').close();


function resumeProjectForm(){
  if(!ready||location.hash!=='#new-project')return;
  selectTab('Projects');openForm();
  history.replaceState(null,'','#workspace');
}
window.addEventListener('hashchange',resumeProjectForm);
const manager=el('section',undefined,'workspace project-manager');
manager.hidden=true;manager.tabIndex=-1;
$('workspace').after(manager);
function appendEvidence(container,claim){
  const evidence=db.Evidence.filter(e=>e.ClaimID===claim.ClaimID);
  if(!evidence.length)container.append(el('p',tr('لم يُرفق دليل بعد.','No evidence attached yet.')));
  for(const e of evidence){
    const item=el('blockquote'),source=db.Sources.find(s=>s.SourceID===e.SourceID);
    item.append(el('p',e.EvidenceText));
    if(source){
      const ref=el('cite',source.Title);
      if(/^https?:\/\//i.test(source.URL)){const a=el('a',source.Title,'row-action');a.href=source.URL;a.target='_blank';a.rel='noopener noreferrer';ref.replaceChildren(a);}
      item.append(ref);
    }
    container.append(item);
  }
}
function projectRoute(){
  const match=/^#(manage|preview)-(\d+)$/.exec(location.hash);
  manager.hidden=!match||match[1]!=='manage';
  document.body.classList.toggle('managing-project',!manager.hidden);
  $('reading').hidden=!match||match[1]!=='preview';document.body.classList.toggle('reading-project',!!match&&match[1]==='preview');if(!match||!ready)return;
  const project=Number(match[2]),row=db.Projects.find(p=>p.ProjectID===project);
  if(!row){return;}
  if(match[1]==='preview'){showPreview(row);return;}
  manager.replaceChildren();
  const back=el('a',tr('كل مشاريعي','My projects'),'row-action');back.href='#workspace';back.onclick=()=>selectTab('Projects');
  manager.append(back,el('h2',row.ProjectName),el('p',row.Description));
  const bar=el('div',undefined,'project-footer');
  bar.append(action(tr('معاينة المشروع','Preview project'),()=>location.hash='preview-'+project));
  manager.append(bar,el('h3',tr('الادعاءات والأدلة','Claims and evidence')),action(tr('إضافة ادعاء','Add claim'),()=>openForm(null,'Claims',{project})));
  const claims=db.Claims.filter(c=>c.ProjectID===project);
  if(!claims.length)manager.append(el('p',tr('أضيفي أول ادعاء ثم اربطيه بدليله ومصدره.','Add a claim, then link evidence and a source.')));
  for(const c of claims){
    const card=el('article',undefined,'project claim-card'),scope={project,claim:c.ClaimID};
    card.append(el('small',display('Status',c.Status),'tag'),el('h4',c.ClaimText));
    appendEvidence(card,c);
    for(const r of db.Reviews.filter(r=>r.ClaimID===c.ClaimID))card.append(el('p',display('Decision',r.Decision)+' · '+display('ReviewDate',r.ReviewDate)));
    const actions=el('div',undefined,'project-footer');
    actions.append(action(tr('إضافة دليل','Add evidence'),()=>openForm(null,'Evidence',scope)),action(tr('مراجعة الادعاء','Review claim'),()=>openForm(null,'Reviews',scope)),action(tr('تعديل الادعاء','Edit claim'),()=>openForm(c,'Claims',scope)));
    card.append(actions);manager.append(card);
  }
  manager.focus();
}
window.addEventListener('hashchange',projectRoute);
function showPreview(row){
 const panel=$('reading');panel.hidden=false;panel.replaceChildren();
 const back=el('a',tr('العودة للمشاريع','Back to projects'),'row-action');back.href='#projects';
 panel.append(back,el('h2',row.ProjectName),el('small',userLabel(row.OwnerID),'tag'),el('p',row.Description||''));
 for(const c of db.Claims.filter(c=>c.ProjectID===row.ProjectID)){const item=el('article',undefined,'project');item.append(el('h3',c.ClaimText),el('small',display('Status',c.Status),'tag'));appendEvidence(item,c);for(const r of db.Reviews.filter(r=>r.ClaimID===c.ClaimID))item.append(el('p',display('Decision',r.Decision)+' · '+userLabel(r.ReviewerID)));panel.append(item);}
 panel.focus();
}
function renderGallery(){
 const list=$('project-list'),q=$('project-query').value.trim().toLowerCase();list.replaceChildren();
 if(!ready){list.append(el('p',tr('اتصال MySQL غير متاح. استخدمي إعادة الاتصال في مساحة العمل.','MySQL unavailable. Use Reconnect in the workspace.'),'empty-panel'));return;}
 for(const p of db.Projects.filter(p=>[p.ProjectName,userLabel(p.OwnerID)].some(v=>String(v).toLowerCase().includes(q)))){const card=el('article',undefined,'project');card.append(el('small',tr('MySQL · مشروع','MySQL · Project'),'tag'),el('h3',p.ProjectName),el('p',p.Description||''),el('span',userLabel(p.OwnerID)),action(tr('عرض المشروع','View project'),()=>location.hash='preview-'+p.ProjectID));list.append(card);}
 if(!list.children.length)list.append(el('p',tr('لا توجد نتائج مطابقة.','No matching projects.'),'empty-panel'));
}
$('project-query').oninput=renderGallery;
async function initialize(){
 refresh.disabled=true;ready=false;selectTab(current);renderGallery();
 try{await reload();selectTab(current);renderGallery();resumeProjectForm();projectRoute();$('feedback').textContent=tr('متصل بقاعدة MySQL.','Connected to MySQL.');}
 catch(e){ready=false;selectTab(current);renderGallery();$('feedback').textContent=errorText(e);}
 finally{refresh.disabled=false;}
}
await initialize();
})();
