'use strict';

const projects=(()=>{
 const head=$('#projects-heading'), body=$('#project-body'), scroll=$('#project-scroll');
 const dialog=$('#modal');
 let current, selected, targetMark, search='', serial=0;
 const id=()=>crypto.randomUUID?.()||Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-');
 const codes=Object.keys(countries);
 const summary=(n,word)=>n+' '+word+(n===1?'':'s');
 const {icon,action,small,table,letter,registrations,sizeText}=projectUI;
 const badge=(name,kind='')=>`<span class="pill ${kind}">${esc(name)}</span>`;
 function sample(key,name,owner,site,regions,seed,attached=true){
  const registrations=regions.map((region,i)=>({id:id(),region,number:'TM-'+(seed+i*107)}));
  const file=attached?{name:name+' authorization.docx',date:'2026-02-12T12:00:00',sample:true}:null;
  return {id:key,name,owner,site,registrations,file};
 }
 // Only the two Air detections require the second mark rather than the main brand.
 const airCases=[6,7];
 const airMarkets=['US','GB',...airCases.filter(i=>!data.pendingRegistrationIds.includes(i)).map(i=>getRow(i).geo)];
 data.projects??=[
  {id:'velnoriq',name:'Velnoriq',site:'velnoriq.com',labels:['Electronics','Global'],keywords:72,marks:[
   sample('vel','Velnoriq','Velnoriq Audio Ltd.','velnoriq.com',data.registered,184102),
   sample('air','Velnoriq Air','Velnoriq Audio Ltd.','velnoriq.com',airMarkets,284308,false)]},
  {id:'northline',name:'Northline',site:'northline.store',labels:['Retail','Europe'],keywords:46,marks:[
   sample('north','Northline','Northline Retail BV','northline.store',['NL','DE','FR','GB','ES'],471023)]},
  {id:'forma',name:'Forma Studio',site:'formastudio.co',labels:['Design','Global'],keywords:32,marks:[
   sample('forma','Forma Studio','Forma Studio Inc.','formastudio.co',['US','CA','AU'],520143),
   sample('home','Forma Home','Forma Studio Inc.','formastudio.co',['US','CA'],684307)]},
  {id:'morrow',name:'Morrow',site:'morrow.travel',labels:['Travel'],keywords:18,marks:[]}
 ];
 const list=data.projects, main=list.find(p=>p.id==='velnoriq');
 // Retire only the original demo number, preserving registrations added by the user.
 const air=main.marks.find(m=>m.id==='air');
 if(!data.airSampleUpdated){
  if(air?.numbers?.CA==='TM-284522')delete air.numbers.CA;
  data.airSampleUpdated=true;
 }
 // Migrate existing local projects without changing saved numbers or attachment keys.
 for(const project of list)for(const m of project.marks){
  m.registrations??=Object.entries(m.numbers||{}).map(([region,number])=>({id:id(),region,number}));
  delete m.numbers;
  for(const r of m.registrations)r.region=trademarkRights.jurisdiction(r.region);
 }
 // Older saved complaints all belong to Velnoriq.
 const projectFor=row=>list.find(p=>p.id===row.projectId)||main;
 const markFor=row=>airCases.includes(row.id)?air:projectFor(row).marks[0];
 const markUrl=mark=>'#projects/'+list.find(p=>p.marks.includes(mark)).id;
 const marketsOf=m=>[...new Set(m.registrations.flatMap(trademarkRights.markets))];
 const hasCoverage=row=>markFor(row).registrations.some(r=>trademarkRights.markets(r).includes(row.geo));
 function syncComplaints(){
  data.registered=marketsOf(main.marks[0]);
  main.tracked=[...new Set([...(main.tracked||[]),...data.registered])];
  data.pendingRegistrationIds=data.rows.filter(r=>!r.status && !hasCoverage(r) &&
   (airCases.includes(r.id)||firstRegistrations.includes(r.geo)||main.tracked.includes(r.geo))).map(r=>r.id);
 }
 syncComplaints();
 const regions=p=>[...new Set(p.marks.flatMap(marketsOf))];
 const projectName=p=>`<a class="pj-name" href="#projects/${p.id}"><strong>${esc(p.name)}</strong></a>`;
 function projectUrl(site){
  try{
   const url=new URL(/^https?:\/\//i.test(site)?site:'https://'+site);
   if(url.hostname.includes('.')&&!url.username&&!url.password)return url;
  }catch{}
  return null;
 }
 function projectDomain(site){
  const url=projectUrl(site);
  if(!url)return site?esc(site):'—';
  return `<a href="${esc(url.href)}" target="_blank" rel="noopener noreferrer"
   aria-label="${esc(url.host)} (opens in a new tab)" title="${esc(url.host)}"><span>${esc(url.host)}</span></a>`;
 }
 const settingsLink=p=>`<a class="control control-small control-icon pj-settings" title="Settings" href="#projects/${p.id}" aria-label="${esc(p.name)} settings">${icon('settings')}</a>`;
 function projectTable(items){
  const cols=['Project','Domain','Keywords','Trademarks','Countries',''];
  const rows=items.map(p=>{
   const n=p.marks.length;
   const names=regions(p).map(c=>countries[c].replaceAll(' ','\u00a0'));
   return `<tr data-url="#projects/${p.id}">
    <td>${projectName(p)}</td>
    <td class="pj-domain">${projectDomain(p.site)}</td>
    <td data-caption="${p.keywords===1?'keyword':'keywords'}">${p.keywords}</td>
    <td data-caption="${n===1?'trademark':'trademarks'}">${n}</td>
    <td class="pj-markets">${names.join(', ')||'<span class="pj-no-markets">—</span>'}</td>
    <td>${settingsLink(p)}</td>
   </tr>`;
  }).join('');
  return table(cols,rows,'pj-index');
 }
 function indexRows(){
  const items=list.filter(p=>[p.name,p.site,...p.labels,...p.marks.map(m=>m.name)].join(' ').toLowerCase().includes(search.toLowerCase().trim()));
  if(!items.length)return `<div class="empty">${asset('trademark-search')}<h2>No matching projects</h2>${action('clear','Clear search','control')}</div>`;
  return projectTable(items);
 }
 function index(){
  head.innerHTML=`<div class="pj-title"><h1 id="projects-title" tabindex="-1">Projects</h1><span class="count">${list.length}</span></div>
   <div class="pj-actions"><label class="control search-field">${asset('search-rounded')}<input type="search" id="pj-search" placeholder="Search projects" aria-label="Search projects" value="${esc(search)}"></label>
   ${action('create',icon('plus')+'New project','control submit-button')}</div>`;
  body.innerHTML=indexRows();
 }

 const statePill=m=>m.registrations.length?badge('Active','removed'):badge('No registrations');
 const ownerDrafts=new WeakMap();
 function markDetails(m){
  return `<div class="pj-details">
    <section class="pj-owner">
     <div class="pj-subhead"><h3 id="owner-${m.id}">Trademark owner</h3></div>
     <form class="pj-owner-form" aria-labelledby="owner-${m.id}" novalidate>
      ${field('Trademark name','name',m.name,'Registered name')}
      ${field('Owner’s name','owner',m.owner,'Company or individual')}
      ${website(m.site,'Owner’s website')}
      <p id="owner-error-${m.id}" role="alert" hidden></p>
      <div class="pj-actions" hidden>
       <button type="reset" class="control control-small">Cancel</button>
       <button type="submit" class="control control-small submit-button">Save changes</button>
      </div>
     </form>
    </section>
    ${letter(m)}
    ${registrations(m)}
  </div>`;
 }
 function bindOwner(mark){
  const el=document.getElementById('mark-'+mark.id).querySelector('.pj-owner-form');
  const inputs=[...el.querySelectorAll('input')], actions=el.querySelector('.pj-actions');
  const draft=ownerDrafts.get(mark);
  if(draft)for(const input of inputs)input.value=draft[input.name];
  function updateActions(){
   actions.hidden=inputs.every(input=>input.value===input.defaultValue);
   if(actions.hidden)ownerDrafts.delete(mark);
   else ownerDrafts.set(mark,Object.fromEntries(new FormData(el)));
  }
  el.addEventListener('input',updateActions);
  el.addEventListener('reset',()=>{
   el.querySelector('[role=alert]').hidden=true;
   for(const input of inputs){
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
   }
   queueMicrotask(updateActions);
  });
  updateActions();
  bindForm(el,(values,invalid)=>{
   if(actions.hidden)return;
   if(duplicateMark(values.name,mark))return invalid('This trademark already exists in this project.',el.elements.namedItem('name'));
   Object.assign(mark,values);
   for(const input of inputs)input.defaultValue=input.value=mark[input.name];
   el.closest('.pj-accordion').querySelector('.group-heading strong').textContent=mark.name;
   updateActions();
   return 'Trademark updated';
  });
 }
 function expandMark(key){
  selected=key;
  for(const toggle of body.querySelectorAll('.pj-toggle')){
   const open=toggle.dataset.key===selected;
   toggle.setAttribute('aria-expanded',open);
   document.getElementById(toggle.getAttribute('aria-controls')).inert=!open;
  }
 }
 function markList(){
  return current.marks.map(m=>`<article class="accordion pj-accordion">
   <button type="button" class="pj-toggle accordion-header group-toggle" data-project="select" data-key="${m.id}" aria-expanded="${selected===m.id}" aria-controls="mark-${m.id}">
    ${accordionHeading(m.name,statePill(m),summary(m.registrations.length,'registration')+' · '+(m.file?'Letter uploaded':'No letter uploaded'))}
    ${accordionChevron}</button>
   <div class="disclosure-panel" id="mark-${m.id}" ${selected===m.id?'':'inert'}>
    <div>${markDetails(m)}</div>
   </div></article>`).join('');
 }
 function detail(general){
  const p=current;
  const path='#projects/'+p.id;
  head.innerHTML=`<div class="page-title">
   <nav aria-label="Breadcrumb"><a class="crumb" href="#projects">Projects</a></nav>
   <h1 id="projects-title" tabindex="-1">${esc(p.name)}</h1>
  </div>`;
  const previewTab=label=>`<button class="flow-tab" type="button">${label}</button>`;
  const link=(label,href,active)=>`<a class="flow-tab${active?' active':''}" href="${href}" ${active?'aria-current="page"':''}>${label}</a>`;
  const tab=`<nav class="overview pj-tabs" aria-label="Project settings">
   <div>${link('General',path+'/general',general)}${previewTab('Locations')}${previewTab('Keywords')}</div>
   <div>${previewTab('Affiliate Tracking')}
    ${link('Trademark Infringement',path,!general)}
   </div>
  </nav>`;
  if(general){
   body.innerHTML=tab;
   projectForm(p);
   return;
  }
  const empty=p.marks.length?'':`<div class="pj-empty-marks">${asset('trademark-certificate')}<h2>No trademarks yet</h2><p class="pj-meta">Add a trademark and its registration number to file complaints for ${esc(p.name)}.</p></div>`;
  const addMark=`<div class="pj-add-mark">
   <svg class="pj-dash" aria-hidden="true"><rect rx="14"/></svg>
   ${action('add-mark',icon('plus')+'Add trademark','control control-tertiary')}
  </div>`;
  body.innerHTML=tab+markList()+empty+addMark;
  p.marks.forEach(bindOwner);
 }
 function draw(){
  const general=location.hash.split('/')[2]==='general';
  if(current)detail(general);else index();
 }
 function route(active){
  if(dialog.open)close();
  if(!active){document.title='Trademark Infringement · Bluepear';return}
  const previous=current;
  current=list.find(p=>p.id===location.hash.split('/')[1]);
  if(targetMark || previous!==current)selected=targetMark||current?.marks[0]?.id||null;
  targetMark=null;
  document.title=(current?current.name+' · ':'')+'Projects · Bluepear';
  draw();scroll.scrollTop=0;
 }
 function field(label,key,value='',placeholder='',hint=''){
  return `<label class="field">${label}
   <input class="text-field" type="text" name="${key}" value="${esc(value)}" placeholder="${esc(placeholder)}" maxlength="100" autocomplete="off">
   ${hint?`<span class="subtle">${esc(hint)}</span>`:''}
  </label>`;
 }
 function website(value,label='Website'){
  return field(label,'site',value,'example.com');
 }
 const cancel=()=>button('close','Cancel');
 function form(title,content,submit,commit,drawer=false){
  modal(title,`<form id="pj-form" novalidate>${content}<p id="pj-error" role="alert" hidden></p></form>`,
   cancel()+`<button class="control submit-button" form="pj-form">${submit}</button>`,{drawer});
  return bindForm($('#pj-form'),commit);
 }
 function bindForm(el,commit){
  const error=el.querySelector(':scope > [role=alert]');
  function invalid(message,input){
   error.textContent=message;
   error.hidden=false;
   if(input){
    input.setAttribute('aria-invalid','true');
    input.setAttribute('aria-describedby',error.id);
    const pair=input.closest('.pj-pair');
    if(pair)pair.append(error);
    else if(el.matches('.pj-owner-form'))input.after(error);
    else (input.closest('.field,.pj-drop')||input).after(error);
    input.focus();
   }
   error.scrollIntoView({block:'nearest'});
  }
  function clearError(event){
   const invalid=el.querySelector('[aria-invalid=true]');
   if(!invalid||!(invalid.closest('.pj-pair')||invalid).contains(event.target))return;
   invalid.removeAttribute('aria-invalid');
   invalid.removeAttribute('aria-describedby');
   error.hidden=true;
  }
  el.addEventListener('input',clearError);
  el.addEventListener('change',clearError);
  el.onsubmit=async event=>{
   event.preventDefault();
   const submitter=event.submitter || el.querySelector('[type=submit]') || $('[form="pj-form"]');
   if(submitter.disabled)return;
   error.hidden=true;
   el.querySelectorAll('[aria-invalid]').forEach(e=>{e.removeAttribute('aria-invalid');e.removeAttribute('aria-describedby')});
   const values=Object.fromEntries([...el.querySelectorAll('input[name]')].map(e=>[e.name,e.value.trim()]));
   for(const key of ['name','owner','site']){
    if(key in values&&!values[key])return invalid('Enter the '+({name:'name',owner:'owner’s name',site:'website'})[key]+'.',el.elements.namedItem(key));
   }
   if(values.site){
    const url=projectUrl(values.site);
    if(!url)return invalid('Enter a website such as example.com.',el.elements.namedItem('site'));
    values.site=url.host+url.pathname.replace(/\/$/,'');
   }
   submitter.disabled=true;
   try{
    const message=await commit(values,invalid,el);
    if(!message)return;
    if(el.matches('.pj-owner-form')){
     save();
     notify(message);
     return;
    }
    if(el.id==='pj-general'){
     save();
     el.elements.namedItem('name').value=current.name;
     el.elements.namedItem('site').value=current.site;
     el.elements.namedItem('tags').value=current.labels.join(', ');
     $('#projects-title').textContent=current.name;
     document.title=current.name+' · Projects · Bluepear';
     notify(message);
     return;
    }
    syncComplaints();
    for(const rid of ui.selected)if(!canSubmit(getRow(rid)))ui.selected.delete(rid);
    save();render();close();
    if(!$('#projects-content').hidden){
     draw();
     if(message==='Trademark added')body.querySelector('[data-project="select"][data-key="'+selected+'"]')?.scrollIntoView({block:'nearest'});
    }
    notify(message);
   }catch(err){console.error(err);invalid('Could not save in this browser. Check available storage and try again.')}
   finally{submitter.disabled=false}
  };
  return el;
 }
 function projectForm(p){
  const fields=field('Project name','name',p?.name)+website(p?.site)+
   field('Labels (optional)','tags',p?.labels.join(', '),'Retail, Europe','Separate labels with commas.');
  function commit(v,invalid,el){
    if(list.some(item=>item!==p&&item.name.toLowerCase()===v.name.toLowerCase()))return invalid('Choose a different project name.',el.elements.namedItem('name'));
    const values={name:v.name,site:v.site,labels:[...new Set(v.tags.split(',').map(t=>t.trim()).filter(Boolean))]};
    if(p)Object.assign(p,values);
    else{list.unshift({...values,id:id(),keywords:0,marks:[]});search=''}
    return p?'Project updated':'Project created';
  }
  if(!p)return form('New project',fields,'Create project',commit);
  body.insertAdjacentHTML('beforeend',`<form id="pj-general" class="large-controls" novalidate>
   ${fields}
   <p id="pj-general-error" role="alert" hidden></p>
   <button type="submit" class="control submit-button">Save changes</button>
  </form>`);
  bindForm($('#pj-general'),commit);
 }

 // Keep the file itself out of localStorage, including for 50 MB attachments.
 const previewFiles=new Map();
 function storeFile(method,key,blob){
  if(libraryPreview){
   if(method==='put')previewFiles.set(key,blob);
   if(method==='delete')previewFiles.delete(key);
   return Promise.resolve(previewFiles.get(key));
  }
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open('bluepear-letters',1);
   request.onupgradeneeded=()=>request.result.createObjectStore('files');
   request.onerror=()=>reject(request.error);
   request.onsuccess=()=>{
    const db=request.result;
    const transaction=db.transaction('files',method==='get'?'readonly':'readwrite');
    const files=transaction.objectStore('files');
    const result=method==='put'?files.put(blob,key):files[method](key);
    transaction.oncomplete=()=>{db.close();resolve(result.result)};
    transaction.onabort=()=>{db.close();reject(transaction.error)};
   };
  });
 }
 function download(blob,name){
  const link=document.createElement('a');
  link.href=URL.createObjectURL(blob);link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),30000);
 }
 function uploadField(optional=false){
  return `<section><div class="pj-subhead"><h3>Authorization letter${optional?' (optional)':''}</h3>${action('template','Download sample')}</div>
   <p class="subtle pj-letter-note">For representatives filing on the owner’s behalf. Check that the signed letter covers this trademark and the relevant territories.</p>
   <label class="pj-drop">${icon('upload')}<strong>Choose a file or drop it here</strong>
    <span>Signed letter · PDF or DOCX, up to 50 MB</span><input type="file" accept=".pdf,.docx" aria-label="Authorization letter"></label>
    <p class="pj-file-error" role="alert" hidden></p></section>`;
 }
 function attach(el){
  const drop=el.querySelector('.pj-drop'), input=drop.querySelector('input'), error=el.querySelector('.pj-file-error');
  let file;
  function choose(files){
   const candidate=files[0];
   if(!candidate)return;
   file=null;
   const message=files.length>1?'Choose one file.':!(/\.(pdf|docx)$/i.test(candidate.name))?'Choose a PDF or DOCX file.':
    candidate.size>50*1024*1024?'Choose a file smaller than 50 MB.':!candidate.size?'This file is empty. Choose another file.':'';
   if(!message)file=candidate;
   error.textContent=message;error.hidden=!message;
   drop.querySelector('strong').textContent=file?file.name:'Choose a file or drop it here';
   drop.querySelector('span').textContent=file?sizeText(file.size)+' · Click to change':'Signed letter · PDF or DOCX, up to 50 MB';
   drop.classList.toggle('ready',Boolean(file));
   if(input.hasAttribute('aria-invalid')){
    $('#pj-error').hidden=true;
    input.removeAttribute('aria-invalid');
    input.removeAttribute('aria-describedby');
   }
   input.value='';
  }
  input.onchange=()=>choose(input.files);
  drop.ondragover=e=>{e.preventDefault();drop.classList.add('dragging')};
  drop.ondragleave=()=>drop.classList.remove('dragging');
  drop.ondrop=e=>{e.preventDefault();drop.classList.remove('dragging');choose(e.dataTransfer.files)};
  return async(required,invalid)=>{
   if(!error.hidden){input.focus();return}
   if(!file){
    if(required){invalid('Choose a signed letter to upload.',input);return}
    return null;
   }
   const key=id();
   drop.querySelector('span').textContent='Saving in this browser…';
   try{
    await storeFile('put',key,file);
    if(!el.isConnected||!dialog.open){await storeFile('delete',key);return}
    return {key,name:file.name,size:file.size,date:Date.now()};
   }finally{drop.querySelector('span').textContent=sizeText(file.size)+' · Click to change'}
  };
 }
 function registrationFields(existing,market=''){
  const region=existing?.region||trademarkRights.jurisdiction(market);
  const choices=trademarkRights.options(market);
  if(!market)choices.unshift(['','Select jurisdiction']);
  const selector=pickerField('Jurisdiction','regGeo'+(++serial),choices,region);
  const markets=existing?.markets||[];
  return `<div class="pj-pair" data-market="${market}">
    ${selector}
    ${field('Registration number','number',existing?.number,'e.g. 6070723')}
    ${small('drop-country','trash','','Remove registration')}
    <p class="pj-benelux subtle" ${region==='BX'?'':'hidden'}>A Benelux registration covers Belgium, the Netherlands and Luxembourg.</p>
    <p class="pj-eu subtle" ${region==='EU'?'':'hidden'}>One EU registration covers all 27 EU countries. The UK is separate.</p>
    <fieldset class="pj-coverage" ${region==='WO'?'':'hidden'}>
     <legend>Protected markets</legend>
     <p class="subtle">Select only markets where protection has been granted. Check each country in <a class="pj-link" href="https://www3.wipo.int/madrid/monitor/en/" target="_blank" rel="noopener noreferrer">Madrid Monitor</a>.</p>
     <div>${codes.map(c=>`<label><input type="checkbox" class="check" value="${c}" ${markets.includes(c)?'checked':''}>${country(c)}</label>`).join('')}</div>
    </fieldset>
    <div class="pj-import">
     <label>${icon('upload')}Read certificate (PDF)<input type="file" accept="application/pdf,.pdf" aria-label="Read registration certificate"></label>
     <p class="subtle" role="status"></p>
    </div>
   </div>`;
 }
 function showScope(row,region){
  row.querySelector('.pj-benelux').hidden=region!=='BX';
  row.querySelector('.pj-eu').hidden=region!=='EU';
  row.querySelector('.pj-coverage').hidden=region!=='WO';
 }
 // Coverage must be reconfirmed if a different international number is entered.
 dialog.addEventListener('input',e=>{
  if(!e.target.matches('.pj-pair [name=number]'))return;
  const row=e.target.closest('.pj-pair');
  for(const box of row.querySelectorAll('.pj-coverage input:checked'))box.checked=false;
 });
 dialog.addEventListener('change',async e=>{
  const input=e.target,row=input.closest('.pj-pair');
  if(!row)return;
  if(input.matches('details')){
   showScope(row,input.dataset.value);
   return;
  }
  if(!input.matches('.pj-import input')||!input.files.length)return;
  const file=input.files[0],status=row.querySelector('.pj-import [role=status]');
  input.value='';
  if(!file.size||file.size>20*1024*1024||!file.name.toLowerCase().endsWith('.pdf')){
   status.textContent='Choose a PDF up to 20 MB or enter the details manually.';
   return;
  }
  const picker=row.querySelector('details'),number=row.querySelector('[name=number]');
  const previous=number.value,region=picker.dataset.value;
  input.disabled=true;
  status.textContent='Reading the first page locally…';
  try{
   const result=await trademarkRights.readCertificate(file);
   if(!row.isConnected||!dialog.open)return;
   if(!result){
    status.textContent='No supported registration found. Enter the details manually or try a certificate with selectable text.';
    return;
   }
   if(!trademarkRights.options(row.dataset.market).some(([code])=>code===result.region)){
    status.textContent='This registration does not cover '+countries[row.dataset.market]+'. Choose another certificate.';
    return;
   }
   if(number.value!==previous||picker.dataset.value!==region){
    status.textContent='The fields changed while reading. Check your entries or reselect the PDF.';
    return;
   }
   setPicker(picker,result.region);
   showScope(row,result.region);
   number.value=result.number;
   number.dispatchEvent(new Event('input',{bubbles:true}));
   status.textContent='Check the trademark, jurisdiction and number before saving. The PDF is not stored.';
   number.focus();
  }catch{
   status.textContent=location.protocol==='file:'?'Open the prototype via HTTP to read PDFs or enter the details manually.':'Unable to read the PDF. Try an unlocked certificate or enter the details manually.';
  }finally{input.disabled=false}
 });
 function readRegistrations(el,invalid,mark,existing){
  const records=[];
  const taken=new Set((mark?.registrations||[]).filter(r=>r!==existing).map(trademarkRights.identity));
  for(const row of el.querySelectorAll('.pj-pair')){
   const picker=row.querySelector('details'),region=picker.dataset.value;
   const input=row.querySelector('[name=number]'),number=input.value.trim();
   if(row.querySelector('.pj-import input').disabled)return invalid('Wait for the PDF to finish loading.',input);
   if(!region)return invalid('Choose a jurisdiction.',picker.querySelector('summary'));
   if(!/[\p{L}\p{N}]/u.test(number))return invalid('Enter the registration number.',input);
   const record={region,number,id:existing?.id||id()};
   if(region==='WO'){
    record.markets=Array.from(row.querySelectorAll('.check:checked'),box=>box.value);
    const market=row.dataset.market;
    if(market&&!record.markets.includes(market))return invalid('Confirm protection in '+countries[market]+' to use this registration for the complaint.',row.querySelector('.check[value="'+market+'"]'));
    if(!record.markets.length)return invalid('Select at least one protected market.',row.querySelector('.check'));
   }
   const key=trademarkRights.identity(record);
   if(taken.has(key))return invalid('This registration is already listed. Edit the existing entry to update its coverage.',input);
   taken.add(key);
   records.push(record);
  }
  return records;
 }
 const localNote='<p class="subtle">Use sample data. Files and changes stay in this browser.</p>';
 const duplicateMark=(name,except)=>current.marks.some(m=>m!==except&&m.name.toLowerCase()===name.toLowerCase());
 function markForm(){
  const owner=current.marks[0];
  const fields=field('Trademark name','name','','Registered name')+field('Trademark owner','owner',owner?.owner,'Company or individual')+website(owner?.site||current.site,'Owner’s website');
  const extra=`<section><div class="pj-subhead"><h3>Registrations</h3>${action('more-country',icon('plus')+'Add registration')}</div>
   <div class="pj-pairs">${registrationFields()}</div></section>${uploadField(true)}${localNote}`;
  const el=form('Add trademark',fields+extra,'Create trademark',async(v,invalid,el)=>{
   if(duplicateMark(v.name))return invalid('This trademark already exists in this project.',el.elements.namedItem('name'));
   const values={name:v.name,owner:v.owner,site:v.site};
   const registrations=readRegistrations(el,invalid);
   if(!registrations)return;
   const file=await saveLetter(false,invalid);
   if(file===undefined)return;
   selected=id();
   current.marks.push({...values,id:selected,registrations,file});
   return 'Trademark added';
  },true);
  const saveLetter=attach(el);
 }
 function registration(mark,key='',edit=false,fromComplaint=false){
  const existing=edit?mark.registrations.find(r=>r.id===key):null;
  const market=fromComplaint?key:'';
  const extra=fromComplaint?`<a class="pj-link" data-project="go-mark" data-key="${mark.id}" href="${markUrl(mark)}">View trademark settings</a>`:'';
  form(edit?'Edit registration':'Add registration',`<div class="pj-context"><strong>${esc(mark.name)}${market?' · '+countries[market]:''}</strong>${extra}</div>
    <div class="pj-pairs">${registrationFields(existing,market)}</div>${localNote}`,
    edit?'Save changes':'Add registration',(v,invalid,el)=>{
     const records=readRegistrations(el,invalid,mark,existing);
     if(!records)return;
     if(existing)mark.registrations[mark.registrations.indexOf(existing)]=records[0];
     else mark.registrations.push(records[0]);
     return 'Registration '+(edit?'updated':'added')+' for '+trademarkRights.labels[records[0].region];
    },!fromComplaint);
 }
 function letterForm(mark){
  const el=form(mark.file?'Replace letter':'Upload letter',`<strong>${esc(mark.name)}</strong>${uploadField()}${localNote}`,
   mark.file?'Replace letter':'Upload letter',async(v,invalid)=>{
    const file=await saveLetter(true,invalid);
    if(!file)return;
    if(mark.file?.key)await storeFile('delete',mark.file.key);
    mark.file=file;
    return 'Authorization letter saved';
   },'letter');
  const saveLetter=attach(el);
 }
 function remove(mark,code){
  const title=code?'Delete registration?':'Delete authorization letter?';
  const entry=mark.registrations.find(r=>r.id===code);
  const text=code?`Delete ${esc(entry.number)} (${trademarkRights.labels[entry.region]}) for ${esc(mark.name)}? Other registrations and previously submitted complaints will stay in place.`:
   `Remove ${esc(mark.file.name)} from ${esc(mark.name)}? Registrations will stay in this project.`;
  form(title,`<p>${text}</p>`,'Delete',async()=>{
   if(code){mark.registrations=mark.registrations.filter(r=>r!==entry);return 'Registration deleted'}
   if(mark.file.key)await storeFile('delete',mark.file.key);
   mark.file=null;
   return 'Authorization letter deleted';
  });
 }
 head.addEventListener('input',e=>{if(e.target.id==='pj-search'){search=e.target.value;body.innerHTML=indexRows()}});
 document.addEventListener('click',async e=>{
  const row=e.target.closest('#project-scroll [data-url]');
  if(row&&!e.target.closest('a,button')&&!window.getSelection().toString()){location.hash=row.dataset.url;return}
  const btn=e.target.closest('[data-project]');
  if(!btn)return;
  const {project:type,key}=btn.dataset;
  const [markId,code]=key.split(':');
  const mark=current?.marks.find(m=>m.id===markId);
  switch(type){
   case 'clear':search='';index();$('#pj-search').focus();break;
   case 'create':projectForm();break;
   case 'select':expandMark(selected===key?null:key);break;
   case 'add-mark':markForm();break;
   case 'add-reg':registration(mark,code);break;
   case 'edit-reg':registration(mark,code,true);break;
   case 'remove-reg':remove(mark,code);break;
   case 'upload':letterForm(mark);break;
   case 'remove-file':remove(mark);break;
   case 'template':download(complaintExport.letter(),'Authorization-sample.docx');break;
   case 'download':
    try{
     const blob=mark.file.sample?complaintExport.letter(mark):await storeFile('get',mark.file.key);
     if(!blob)throw Error();
     download(blob,mark.file.name);
    }catch{notify('File unavailable. Replace the letter to upload it again.')}
    break;
   case 'go-mark':targetMark=key;close();break;
   case 'more-country':{
    const pairs=$('#pj-form .pj-pairs');
    pairs.insertAdjacentHTML('beforeend',registrationFields());
    pairs.lastElementChild.querySelector('summary').focus();
    break;
   }
   case 'drop-country':{
    if($('#pj-form .pj-pairs').children.length<2)break;
    const error=$('#pj-error');
    const pair=btn.closest('.pj-pair');
    if(pair.contains(error)){
     error.hidden=true;
     $('#pj-form').append(error);
    }
    pair.remove();
    break;
   }
  }
 });
 const productName=row=>projectFor(row)===main?air.name:markFor(row).name;
 return {route,projectFor,markFor,markUrl,hasCoverage,productName,register:row=>registration(markFor(row),row.geo,false,true)};
})();
