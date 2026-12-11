// Browser-only demonstration of the tables in sql/schema/01_create_tables.sql.
const en = document.documentElement.lang === 'en';
const tr = (ar, english) => en ? english : ar;
const account = window.basmahAccount;
const dbKey = account ? 'basmah-workspace-'+account.id : 'basmah-schema-preview-v1';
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
const choices = {Status:['Draft','Under review','Reviewed'],Decision:['Accepted','Needs revision','Rejected'],SourceType:['Article','Book','Website','Other'],EvidenceType:['Quotation','Observation','Summary','Other']};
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
function nextID(db,table){return db[table].reduce((n,row)=>Math.max(n,row[tables[table][0]]),0)+1;}
function emptyDatabase(){
  const db=Object.fromEntries(Object.keys(tables).map(table=>[table,[]]));
  if(account){
    db.Users=[{UserID:1,FullName:account.email,Email:account.email,Role:"researcher"}];
    return db;
  }
  db.Users=[{UserID:1,FullName:'Demo Researcher',Email:'researcher@example.invalid',Role:'researcher'},{UserID:2,FullName:'Demo Administrator',Email:'admin@example.invalid',Role:'admin'}];
  // Bring forward the previous demo's projects without changing or deleting its storage.
  let legacy=[];
  try{legacy=JSON.parse(localStorage.getItem('basmah-projects-v1'))||[];}catch{}
  for(const p of Array.isArray(legacy)?legacy:[]){
    if(!p || typeof p.title!=='string') continue;
    const id=nextID(db,'Projects');
    db.Projects.push({ProjectID:id,ProjectName:p.title,Description:p.description||'',OwnerID:1});
    for(const c of Array.isArray(p.claims)?p.claims:[]){
      const cid=nextID(db,'Claims'),sid=nextID(db,'Sources');
      db.Claims.push({ClaimID:cid,ProjectID:id,CreatedBy:1,ClaimText:c.text,Status:'Under review'});
      db.Sources.push({SourceID:sid,Title:c.source,URL:c.url,SourceType:'Website'});
      db.Evidence.push({EvidenceID:nextID(db,'Evidence'),ClaimID:cid,SourceID:sid,EvidenceText:c.text,EvidenceType:'Summary'});
    }
  }
  return db;
}
function load(){const raw=localStorage.getItem(dbKey);return raw?JSON.parse(raw):emptyDatabase();}
let db;
try{db=load();}catch{db=emptyDatabase();}
let current='Projects', actor=1, editing=null;
const label = key => en ? key.replace('ActivityLogs','Activity logs') : tableLabels[key];
const fieldName = f => tr(...names[f]);
function userLabel(id){if(account)return account.email;return Number(id)===2?tr('المشرف التجريبي','Demo administrator'):tr('الباحث التجريبي','Demo researcher');}
function display(field,value){
  if(userFields.has(field)) return userLabel(value);
  if(references[field]){
    const [table,col]=references[field];
    return db[table].find(r=>r[tables[table][0]]===value)?.[col]||String(value);
  }
  if(['ReviewDate','ChangedAt','ActionDate'].includes(field)) return new Date(value).toLocaleString(en?'en-GB':'ar-SA-u-ca-gregory');
  if(field==='Action'){
    const [op,t,id]=value.split(' ');
    return [op==='Create'?tr('إضافة','Create'):tr('تعديل','Edit'),label(t),id].join(' · ');
  }
  return en ? (value??'') : arabicValues[value]||value||'';
}
function action(text,fn){const b=el('button',text,'row-action');b.type='button';b.onclick=fn;return b;}
function visibleRows(){return db[current].filter(r=>current!=='ActivityLogs'||(!account&&actor===2)||r.UserID===actor);}
function selectTab(table,selectedFilter=''){
  $('section-picker').value=table;current=table;$('search').value='';$('feedback').textContent='';
  for(const b of $('sections').children)b.setAttribute('aria-pressed',String(b.dataset.table===table));
  const f=filters[current];
  const parent=references[f]?.[0];
  const values=parent ? db[parent].map(row=>row[tables[parent][0]]) : [...new Set(visibleRows().map(r=>r[f]))];
  $('filter').replaceChildren(option('',tr('الكل','All')+' · '+fieldName(f)),...values.map(v=>option(v,display(f,v))));
  $('filter').value=String(selectedFilter);
  $('add').hidden=!writable[current];
  $('add').textContent=tr('إضافة','Add')+' · '+label(current);
  render();
}
function render(){
  const result=$('rows');result.replaceChildren();
  const q=$('search').value.trim().toLowerCase(),filter=$('filter').value;
  const fields=tables[current].slice(1);
  const rows=visibleRows().filter(r=>(!filter||String(r[filters[current]])===filter)&&fields.some(f=>String(display(f,r[f])).toLowerCase().includes(q)));
  if(!rows.length){
    const hints={Projects:tr('أضف مشروعك الأول لبدء توثيق الادعاءات.','Add your first project to start documenting claims.'),Claims:tr('أنشئ مشروعًا ثم أضف ادعاءً مرتبطًا به.','Create a project, then add a claim.'),Sources:tr('أضف مصدرًا لتتمكن من ربطه بدليل.','Add a source to use it in evidence.'),Evidence:tr('أضف ادعاءً ومصدرًا أولًا ثم اربطهما بدليل.','Create a claim and a source, then link them with evidence.'),Reviews:tr('اختر ادعاءً وسجّل قرار المراجعة.','Choose a claim and record a review decision.'),Versions:tr('يظهر النص السابق هنا عند تعديل ادعاء.','Edit a claim to see its previous text here.'),ActivityLogs:tr('تظهر هنا إضافاتك وتعديلاتك بعد حفظ أول سجل.','Your additions and edits appear after you save your first record.')};
    result.append(el('p',q||filter?tr('لا توجد نتائج مطابقة. غيّر البحث أو التصفية.','No matches. Change the search or filter.'):hints[current],'empty-panel'));return;
  }
  if(current==='Projects'){
    const grid=el('div',undefined,'results');
    for(const row of rows){
      const card=el('article',undefined,'project'),buttons=el('div',undefined,'project-footer');
      buttons.append(action(tr('إدارة المشروع','Manage project'),()=>location.hash='manage-'+row.ProjectID),action(tr('معاينة','Preview'),()=>location.hash='preview-'+row.ProjectID),action(tr('نشر في الدليل','Publish to directory'),()=>window.publishProject(db,row)));
      card.append(el('small',userLabel(row.OwnerID),'tag'),el('h3',row.ProjectName),el('p',row.Description),buttons);grid.append(card);
    }
    result.append(grid);return;
  }
  const wrap=el('div',undefined,'sheet'),table=el('table');wrap.tabIndex=0;table.setAttribute('aria-label',label(current));
  const canEdit=writable[current] && current!=='Reviews';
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
  formTable=table;context=scope;
  editing=row;$('fields').replaceChildren();$('form-error').textContent='';
  $('form-heading').textContent=(row?tr('تعديل','Edit'):tr('إضافة','Add'))+' · '+label(table);
  for(const f of writable[table]){
    const labelEl=el('label',fieldName(f));let control;
    if(references[f]||choices[f]){
      control=el('select');
      if(references[f]){
        const [parent,col]=references[f];
        if(!db[parent].length && !(scope.claim && f==='SourceID')){$('feedback').textContent=tr('أضف سجلًا أولًا في قسم ','First add a record under ')+label(parent);return;}
        db[parent].forEach(r=>control.add(option(r[tables[parent][0]],r[col])));
        if(scope.claim && f==='SourceID')control.add(option('new',tr('إضافة مصدر جديد','Add a new source')));
      }else choices[f].forEach(v=>control.add(option(v,display(f,v))));
    }else{
      control=el(['Description','ClaimText','EvidenceText'].includes(f)?'textarea':'input');
      if(f==='URL'){control.type='url';control.pattern='https?://.+';control.placeholder='https://';}
      if(lengths[f])control.maxLength=lengths[f];
    }
    control.name=f;control.required=!['URL','Description'].includes(f);
    if(row)control.value=row[f]??'';
    else if(table===current && f===filters[current] && $('filter').value)control.value=$('filter').value;
    if((f==='ProjectID' && scope.project)||(f==='ClaimID' && scope.claim)){
      control.value=f==='ProjectID'?scope.project:scope.claim;
      control.disabled=true;
    }
    labelEl.append(control);$('fields').append(labelEl);
  }
  if(table==='Reviews'){
    const choice=$('record-form').elements.ClaimID,summary=el('section');
    function updateSummary(){
      const claim=db.Claims.find(c=>c.ClaimID===Number(choice.value));
      summary.replaceChildren();
      if(claim){summary.append(el('strong',claim.ClaimText));appendEvidence(summary,claim);}
    }
    choice.onchange=updateSummary;updateSummary();$('fields').prepend(summary);
  }
  if(scope.claim && table==='Evidence'){
    const source=$('record-form').elements.SourceID,group=el('div');
    for(const key of writable.Sources){
      const labelEl=el('label',fieldName(key)),input=el(key==='SourceType'?'select':'input');
      input.name='new'+key;
      if(key==='SourceType')choices.SourceType.forEach(v=>input.add(option(v,display(key,v))));
      if(key==='URL'){input.type='url';input.pattern='https?://.+';}
      if(lengths[key])input.maxLength=lengths[key];
      labelEl.append(input);group.append(labelEl);
    }
    $('fields').append(group);
    function toggle(){group.hidden=source.value!=='new';for(const input of group.querySelectorAll('input,select')){input.disabled=group.hidden;input.required=!group.hidden && input.name==='newTitle';}}
    source.onchange=toggle;toggle();
  }
  $('editor').showModal();
}
async function save(event){
  event.preventDefault();
  const form=event.currentTarget,data={};
  for(const f of writable[formTable]){
    const ctrl=form.elements[f];const v=ctrl.value.trim();
    if(ctrl.required&&!v){ctrl.focus();return;}
    data[f]=references[f]?Number(v):v||null;
  }
  const newSource=form.elements.SourceID?.value==='new'?{
    Title:form.elements.newTitle.value.trim(),URL:form.elements.newURL.value.trim()||null,SourceType:form.elements.newSourceType.value
  }:null;
  if(newSource && !newSource.Title){form.elements.newTitle.focus();return;}
  const table=formTable,pk=tables[table][0],prior=editing;
  function write(){
    const latest=load();
    if(newSource){
      data.SourceID=nextID(latest,'Sources');
      latest.Sources.push({SourceID:data.SourceID,...newSource});
      latest.ActivityLogs.push({LogID:nextID(latest,'ActivityLogs'),UserID:actor,Action:'Create Sources '+data.SourceID,ActionDate:new Date().toISOString()});
    }
    const previous=prior && latest[table].find(r=>r[pk]===prior[pk]);
    if(prior && JSON.stringify(previous)!==JSON.stringify(prior))throw Error('conflict');
    for(const f of writable[table].filter(f=>references[f])){
      const [parent]=references[f];if(!latest[parent].some(r=>r[tables[parent][0]]===data[f]))throw Error('conflict');
    }
    const now=new Date().toISOString(),id=previous?previous[pk]:nextID(latest,table);
    if(previous){
      if(table==='Claims' && writable.Claims.some(f=>previous[f]!==data[f]))latest.Versions.push({VersionID:nextID(latest,'Versions'),ClaimID:id,ChangedBy:actor,PreviousText:previous.ClaimText,ChangedAt:now});
      Object.assign(previous,data);
    }else{
      const record={[pk]:id,...data};
      if(table==='Projects')record.OwnerID=actor;
      if(table==='Claims')record.CreatedBy=actor;
      if(table==='Reviews')Object.assign(record,{ReviewerID:actor,ReviewDate:now});
      latest[table].push(record);
    }
    latest.ActivityLogs.push({LogID:nextID(latest,'ActivityLogs'),UserID:actor,Action:(previous?'Edit ':'Create ')+table+' '+id,ActionDate:now});
    localStorage.setItem(dbKey,JSON.stringify(latest));db=latest;
  }
  const submit=form.querySelector('[type=submit]');submit.disabled=true;
  try{
    const response=await fetch('/api/auth/session',{cache:'no-store'});
    if(!response.ok)throw Error();
    if((await response.json()).user?.id!==account.id){
      location.assign((en?'login-en.html':'login.html')+'?continue='+(context.project?'manage-'+context.project:'workspace'));return;
    }
    if(navigator.locks)await navigator.locks.request(dbKey,write);else write();
    $('editor').close();if(context.project)projectRoute();else selectTab(table);$('feedback').textContent=tr('تم الحفظ في هذا المتصفح.','Saved in this browser.');
  }catch(e){$('form-error').textContent=e.message==='conflict'?tr('تغيّر السجل. أعد فتح النموذج.','The record changed. Reopen the form.'):tr('تعذّر الحفظ. تحقق من السماح بتخزين بيانات الموقع.','Could not save. Check browser storage permissions.');}
  finally{submit.disabled=false;}
}
$('section-picker').onchange=event=>selectTab(event.target.value);
for(const name of Object.keys(tables)){
  $('section-picker').add(option(name,label(name)));
  const btn=action(label(name),()=>selectTab(name));btn.dataset.table=name;$('sections').append(btn);
}
$('role').replaceChildren(option(1,userLabel(1)),option(2,userLabel(2)));
if(account) $('role').closest('label').hidden=true;
$('role').onchange=()=>{actor=Number($('role').value);selectTab(current);};
$('search').oninput=render;$('filter').onchange=render;$('add').onclick=()=>openForm();
$('record-form').onsubmit=save;
document.querySelector('#editor .close').onclick=()=>$('editor').close();
window.addEventListener('storage',event=>{if(event.key===dbKey||!event.key){db=load();selectTab(current);projectRoute();}});
selectTab(current);

function resumeProjectForm(){
  if(location.hash!=='#new-project')return;
  selectTab('Projects');openForm();
  history.replaceState(null,'','#workspace');
}
window.addEventListener('hashchange',resumeProjectForm);
resumeProjectForm();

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
  if(!match)return;
  const project=Number(match[2]),row=db.Projects.find(p=>p.ProjectID===project);
  if(!row){location.replace('#workspace');return;}
  if(match[1]==='preview'){window.previewProject(db,row);return;}
  manager.replaceChildren();
  const back=el('a',tr('كل مشاريعي','My projects'),'row-action');back.href='#workspace';back.onclick=()=>selectTab('Projects');
  manager.append(back,el('h2',row.ProjectName),el('p',row.Description));
  const bar=el('div',undefined,'project-footer');
  bar.append(action(tr('تعديل المشروع','Edit project'),()=>openForm(row,'Projects',{project})),action(tr('معاينة قبل النشر','Preview before publishing'),()=>location.hash='preview-'+project),action(tr('نشر في الدليل','Publish to directory'),()=>window.publishProject(db,row)));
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
projectRoute();
