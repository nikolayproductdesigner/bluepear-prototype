'use strict';
const sites = [
 'nomadcover.io', 'adpulse.media', 'deals.com', 'shopnow.io',
 'savebig.org', 'offers.co', 'playwave.net', 'couponfly.com',
 'gamerbay.io', 'bestdeal.co', 'fastpromo.net', 'lootshop.io'
];
const firstRegistrations = ['US','GB','DE','FR','CA','ES','IT','NL'];
const demoStorageKey = 'bluepear-complaints-compare-200-v1';

function seed() {
 const rows = [];
 const queueSizes = [8,6,20,12,11,10,9,18,16,5,3,2];
 const outcomes = ['removed','disappeared','removed','rejected'];
 const markets = Object.keys(countries);
 for (const [site,domain] of sites.entries()) {
  const pending = queueSizes[site];
  const reviews = site < 4 ? 4 : 3;
  const closed = site < 4 ? 4 : 3;
  const records = [];
  // Each active combination of country, ad format and engine occurs once per site.
  const combinations = [];
  for (let variant=0; variant<4; variant++) {
   for (let i=0; i<markets.length; i++) {
    const geo=markets[(i+site)%markets.length];
    const format=(variant+site+i)%2?'Shopping':'Text';
    const useBing = (i+site)%4===3;
    const engine=useBing===(variant<2)?'Bing':'Google';
    combinations.push({geo,format,engine});
   }
  }
  const covered=combinations.filter(c=>firstRegistrations.includes(c.geo));
  const missing=combinations.filter(c=>!firstRegistrations.includes(c.geo));
  for(let i=0; i<pending+reviews+closed; i++) {
   const status=i<pending?'':i<pending+reviews?'review':outcomes[(i-pending-reviews+site)%4];
   const ad=(!status && (i+site)%9===7)?missing.shift():covered.shift();
   const days=(site*3+i*7)%15+(status?4:0);
   const submittedDays=status?Math.max(2,days-1):null;
   const resolvedDays=resolutionNotes[status]?submittedDays-2:null;
   // Give the demo projects examples in their registered markets.
   const projectId=domain==='lootshop.io'?'northline':
    domain==='fastpromo.net'&&['US','CA'].includes(ad.geo)?'forma':'velnoriq';
   const record={id:rows.length+1,projectId,domain,...ad,status,days,submittedDays,resolvedDays};
   rows.push(record);
   records.push(record);
  }
  if(site%3===0){
   const previous=records.find(r=>r.status==='removed');
   const next=records.find(r=>!r.status&&firstRegistrations.includes(r.geo));
   Object.assign(next,{geo:previous.geo,engine:previous.engine,format:previous.format,days:0,repeatOf:previous.id});
   previous.repeatCaseId=next.id;
  }
 }
 return {rows,registered:[...firstRegistrations]};
}
function ageLabel(days) {
 if(days===0)return 'Today';
 return days===1?'Yesterday':days+' days ago';
}
const libraryPreview=window.parent!==window && new URLSearchParams(location.search).get('preview')==='library';
function readDemo(){
 if(libraryPreview)return seed();
 try{
  const saved=JSON.parse(localStorage.getItem(demoStorageKey));
  if([200,201].includes(saved?.rows?.length) && Array.isArray(saved.registered))return saved;
 }catch{}
 return seed();
}
const data=readDemo();
if(data.rows.length===200){
 const afterAdpulse=data.rows.findLastIndex(row=>row.domain==='adpulse.media')+1;
 data.rows.splice(afterAdpulse,0,{
  id:201,domain:'markettrail.example',geo:'FR',format:'Text',engine:'Google',
  status:'',days:2,submittedDays:null,resolvedDays:null
 });
}
data.whitelist ??= [];
// The last two demo detections for nomadcover.io need their own registration evidence.
data.pendingRegistrationIds ??= [6, 7];
function save(){if(libraryPreview)return;try{localStorage.setItem(demoStorageKey,JSON.stringify(data))}catch{}}
const pageSize = 20;
const defaultDays = '';
const defaultFilters = {q:'',days:defaultDays,resolution:'',submission:'',project:'',geo:'',engine:'',showWhitelisted:false,hideRegistrationRequired:false};
const ui = {
 ...defaultFilters,
 area:'detections',page:1,selected:new Set(),
 groupExpansion:new Map()
};
let confirmation=[];
const complaintsContent=$('#complaints-content');
const scrollArea=$('#complaints-scroll');
const results=$('#content');
const toolbar=$('.toolbar');
const pagination=$('#pagination');
const needsRegistration=row=>data.pendingRegistrationIds.includes(row.id);
function state(row){
 if(row.status)return row.status;
 if(data.whitelist.includes(row.domain))return 'whitelisted';
 if(!projects.hasCoverage(row))return 'blocked';
 return row.repeatOf?'again':'ready';
}
const canSubmit=r=>r&&submittableStates.includes(state(r));
const seen=r=>r.days===0?'Today':r.days===1?'Yesterday':r.days+' days ago';
const getRow=id=>data.rows.find(r=>r.id===Number(id));
const caseNumber=r=>'BP-'+String(r.id).padStart(4,'0');

// Keep a full week of negative checks before a repeat detection, including saved demos.
for(const row of data.rows){
 if(!row.repeatOf)continue;
 const previous=getRow(row.repeatOf);
 if(previous?.status!=='removed')continue;
 const shift=row.days+8-previous.resolvedDays;
 if(shift>0){
  previous.days+=shift;
  previous.submittedDays+=shift;
  previous.resolvedDays+=shift;
 }
}

// Two demo campaigns finish days after a rejection, independently of the decision.
// Ages are relative to today, like the other observations in the demo.
const lastSeenAfterRejection = new Map([[29,3],[183,1]]);

function monitoringChecks(row) {
 const followUp=getRow(row.repeatCaseId);
 const submitted=row.submittedDays;
 const decided=row.resolvedDays;
 const outcome={removed:'Accepted',disappeared:'Declined',rejected:'Rejected'}[row.status];
 // Keep a returned ad's evidence with the new case, separate from the original removal.
 const latest=followUp?followUp.days+1:submitted==null?row.days:0;
 const first=submitted>0?submitted+Math.max(4,Math.ceil(submitted/2)):row.days+6;
 const lastSeen=row.status==='rejected'?lastSeenAfterRejection.get(row.id):null;
 const before=[3,4,4,6,5,6,5,6,7];
 return Array.from({length:first-latest+1},(_,i)=>{
  const age=first-i;
  const event=age===submitted?'Submitted':age===decided?outcome:null;
  let count=before[(i+row.id)%before.length];
  if(submitted>0&&age<=submitted)count=[6,7,6,6,5,7][(submitted-age)%6];
  // Sending a saved detection today cannot create a newer sighting or change past checks.
  if(submitted===0&&age<row.days)count=0;
  if(row.status==='removed'&&age<decided)count=0;
  if(row.status==='disappeared'&&age<submitted)count=0;
  if(lastSeen!=null&&age<lastSeen)count=0;
  if(row.repeatOf && age>row.days)count=0;
  return {age,count,event,status:event==='Submitted'?'submitted':row.status};
 });
}

function stageRows(area) {
 const term=ui.q.trim().toLowerCase();
 const dateKey={detections:'days',journal:'submittedDays',resolved:'resolvedDays'}[area];
 return data.rows.filter(r=>{
  if(ui.project && projects.projectFor(r).id!==ui.project)return false;
  const status=state(r);
  return (stages[area].states.includes(status) ||
   (area==='detections'&&((status==='blocked'&&!ui.hideRegistrationRequired&&needsRegistration(r)) ||
    (status==='whitelisted'&&ui.showWhitelisted)))) &&
  (area!=='resolved'||!r.repeatCaseId) &&
  (!term || r.domain.toLowerCase().includes(term) || caseNumber(r).toLowerCase().includes(term) ||
   (term.startsWith('bp-') && caseHistoryRows(r).some(row=>caseNumber(row).toLowerCase().includes(term)))) &&
  (!ui.geo || r.geo===ui.geo) && (!ui.engine || r.engine===ui.engine) &&
  (!ui.days || r[dateKey]<Number(ui.days));
 });
}

function matchesStatus(row, status) {
 return !status || state(row)===status;
}

function activeRows() {
 const rows=stageRows(ui.area);
 if (ui.area==='resolved') return rows.filter(row=>matchesStatus(row,ui.resolution));
 if (ui.area==='detections') return rows.filter(row=>matchesStatus(row,ui.submission));
 return rows;
}

function resetResults() {
 ui.page=1;
 ui.selected.clear();
 scrollArea.scrollTop=0;
}

function clearFilters() {
 Object.assign(ui,defaultFilters);
 $('#search').value='';
 resetResults();
}


function positionMenu(picker){
 const menu=picker.querySelector('.picker-options');
 const container=picker.closest('.modal-content');
 const bounds=container.getBoundingClientRect(),field=picker.getBoundingClientRect();
 const above=field.top-bounds.top-10,below=bounds.bottom-field.bottom-10;
 const up=below<menu.scrollHeight+2&&above>below;
 picker.classList.toggle('opens-up',up);
 const itemHeight=menu.querySelector('button:not([hidden])')?.offsetHeight;
 if(!itemHeight)return;
 const overhead=10+(menu.querySelector('.country-search')?.offsetHeight||0);
 const visibleItems=Math.max(1,Math.floor(((up?above:below)-overhead)/itemHeight));
 menu.style.maxHeight=visibleItems*itemHeight+overhead+'px';
}
document.addEventListener('toggle',e=>{
 const picker=e.target;
 if(!picker.matches('.field-picker'))return;
 const search=picker.querySelector('.country-search input');
 if(!picker.open){
  if(search){search.value='';searchCountries(search)}
  return;
 }
 positionMenu(picker);
 if(search && !picker.querySelector('.picker-options button:focus') && matchMedia('(pointer: fine)').matches){
  search.focus({preventScroll:true});
 }
},true);
window.addEventListener('resize',()=>{
 const picker=$('.field-picker[open]');
 if(picker)positionMenu(picker);
});
function check(r) {
 return '<input class="check" type="checkbox" data-row="'+r.id+'" aria-label="Select '+esc(r.domain)+
  ', '+countries[r.geo]+', '+r.format+' ad, '+r.engine+', '+caseNumber(r)+'" '+
  (ui.selected.has(r.id)?'checked ':'')+(canSubmit(r)?'':'disabled')+'>';
}

function batch(rows,label) {
 const ids=rows.filter(canSubmit).map(r=>r.id);
 const selected=ids.filter(id=>ui.selected.has(id)).length;
 const checked=ids.length && selected===ids.length;
 return `<input type="checkbox" class="check" aria-label="${esc(label)}" data-batch="${ids.join(',')}" ${checked?'checked':''} ${ids.length?'':'disabled'}>`;
}

function updateChecks() {
 for(const box of results.querySelectorAll('[data-row]')){
  box.checked=ui.selected.has(Number(box.dataset.row));
 }
 for(const box of complaintsContent.querySelectorAll('[data-batch]:enabled')){
  const ids=box.dataset.batch.split(',').map(Number);
  const count=ids.filter(id=>ui.selected.has(id)).length;
  box.checked=count===ids.length;
  box.indeterminate=count>0 && count<ids.length;
 }
 updateSelectionLabel();
}

function submitLabel(row) {
 return state(row)==='again'?'Resubmit':'Submit';
}
function actionCell(row) {
 const status=state(row);
 const details=button('evidence',rowIcon('view'),iconControl,row.id,status==='whitelisted'?'View ad':'View details');
 if(status==='blocked')return button('register',rowIcon('plus')+'Add registration',tertiaryControl,row.id)+details;
 if(canSubmit(row))return button('confirm-row',rowIcon('send')+submitLabel(row),tertiaryControl,row.id)+details;
 return resolutionNotes[status]?details+button('reply',rowIcon('mail'),iconControl,row.id,'View reply'):details;
}

function expansionKey(domain) {
 return `${ui.area}:${domain}`;
}

function groupSummary(rows) {
 const markets=[...new Set(rows.map(row=>row.geo))];
 const marketLabel=markets.length===1?(countries[markets[0]]??markets[0]):`${markets.length} countries`;
 const engines=[...new Set(rows.map(row=>row.engine))].join(', ');
 return `${marketLabel} · ${engines}`;
}

function complaintItem(row,before) {
 const status=state(row);
 const blocked=status==='blocked';
 let selection='';
 if(before&&status!=='whitelisted'){
  if(blocked){
   const instruction=`Select Add registration and enter your trademark registration number for ${countries[row.geo]??row.geo}.`;
   selection=`<span class="registration-warning" role="img" tabindex="0" data-status="blocked" aria-label="Registration required" aria-description="${esc(instruction)}">${rowIcon('warning')}</span>`;
  }else selection=check(row);
 }
 const id=button('evidence',caseNumber(row),'case-link',row.id);
 const location=before&&!blocked?button('evidence',country(row.geo),'location-link',row.id):country(row.geo);
 const format=row.format+' ad';
 const snapshot=button('snapshot',esc(format),'snapshot-link',row.id,`${format} · View search results snapshot`);
 let details='';
 if(before)details=`<span class="complaint-date"><span class="sr-only">Last detected </span>${seen(row)}</span>`;
 if(ui.area==='journal')details=`<span class="case-id">${id}</span><span class="complaint-date"><span class="sr-only">Submitted </span>${ageLabel(row.submittedDays)}</span>`;
 if(ui.area==='resolved')details=`<span class="case-id">${id}</span><span class="outcome">${statusTag(row.status)}</span>`;
 return `<li class="complaint${blocked?' needs-registration':''}" data-case="${row.id}">${selection}
  <div class="complaint-content">
   <div class="complaint-details"><span class="market">${location}</span><span class="ad-info"><span>${snapshot}</span><span>${esc(row.engine)}</span></span>${details}</div>
   <div class="complaint-action">${actionCell(row)}</div>
  </div></li>`;
}

function domainList(pageRows,allRows) {
 const before=ui.area==='detections';
 const pageDomains=[...new Set(pageRows.map(row=>row.domain))];
 const blocks=pageDomains.map((domain,index)=>{
  const visible=pageRows.filter(row=>row.domain===domain);
  const all=allRows.filter(row=>row.domain===domain);
  const open=ui.groupExpansion.get(expansionKey(domain)) ?? (index===0);
  const panelId='domain-complaints-'+visible[0].id;
  const count=visible.length===all.length?String(all.length):`${visible.length} of ${all.length}`;
  const eligible=all.filter(canSubmit).length;
  const label=`Select ${eligible} eligible complaints for ${domain} across all filtered pages`;
  const allowed=before&&data.whitelist.includes(domain);
  return `<section class="accordion domain-block${allowed?' whitelisted':''}" aria-label="${esc(domain)}">
   <div class="domain-header accordion-header">${before?(allowed?asset('whitelist'):batch(all,label)):''}
    <h2><button type="button" class="group-toggle" data-act="toggle-group" data-value="${esc(domain)}"
     aria-expanded="${open}" aria-controls="${panelId}">
     ${accordionHeading(domain, counterMarkup(count,'Complaints on this page / matching complaints') +
       (allowed?statusTag('whitelisted'):''), groupSummary(all))}
     ${accordionChevron}
    </button></h2>
    ${allowed?button('unwhitelist','Remove from whitelist','row-link whitelist-remove',domain):''}
   </div>
   <div id="${panelId}" class="disclosure-panel" ${open?'':'inert'}>
    <ul class="domain-complaints" role="list">${visible.map(row=>complaintItem(row,before)).join('')}</ul>
   </div>
  </section>`;
 });
 return `<div class="domain-list ${ui.area}">${blocks.join('')}</div>`;
}

function updateSelectionLabel() {
 const count=ui.selected.size;
 $('#bulk-actions').hidden=!count || ui.area!=='detections';
 $('#selected-count').innerHTML=count+'<span> selected</span>';
 $('#clear-selection').checked=Boolean(count);
}

function render() {
 hideHint();
 const area=ui.area;
 const stats=Object.fromEntries(Object.keys(stages).map(key=>[key,stageRows(key)]));
 const overview=$('#overview');
 for(const key of Object.keys(stages)){
  const active=area===key;
  const count=stats[key].length;
  let tab=overview.querySelector('[data-value="'+key+'"]');
  if(!tab){
   tab=stageTab(key,count,active);
   tab.dataset.act='area';
   tab.title='Complaints in this stage';
   overview.append(tab);
   stageLayout.observe(tab);
  }
  tab.classList.toggle('active',active);
  tab.setAttribute('aria-pressed',active);
  tab.querySelector('.count').textContent=count;
 }
 syncStageIndicator(overview);

 const datePurpose={detections:'Last detected',journal:'Submitted',resolved:'Resolved'}[area];
 $('.date-field').title=datePurpose;
 for(const option of document.querySelectorAll('.date-picker [data-act="days"]')){
  const current=option.dataset.value===ui.days;
  option.setAttribute('aria-current',String(current));
  if(current)$('#date-label').textContent=option.textContent;
 }
 $('.date-field').setAttribute('aria-label',datePurpose+' date range, '+$('#date-label').textContent);
 const statusField=complaintStatusField();
 const filtersActive=ui.project||ui.geo||ui.engine||(area==='detections'&&(ui.showWhitelisted||ui.hideRegistrationRequired))||
  (statusField&&ui[statusField]!==defaultFilters[statusField]);
 $('#filter-button').dataset.active=String(Boolean(filtersActive));
 updateFilterIndicator();

 const rows=activeRows();
 const pages=Math.max(1,Math.ceil(rows.length/pageSize));
 ui.page=Math.min(ui.page,pages);
 const start=(ui.page-1)*pageSize;
 const pageRows=rows.slice(start,start+pageSize);
 const scrollTop=scrollArea.scrollTop;

 const filtering=ui.q||ui.days||filtersActive;
 const empty=filtering?`<h2>No matching complaints</h2><p>Try a different search or clear your filters.</p>${button('clear','Clear filters','control')}`
  :`<h2>${area==='detections'?'No complaints to submit':area==='journal'?'No complaints in progress':'No resolved cases'}</h2>`+
   (area==='detections'&&data.whitelist.length?`<p>Show whitelisted domains to review hidden complaints.</p>${button('filters','Filters','control')}`:'');
 const art=filtering?'search':area==='journal'?'sent':area==='resolved'?'outcomes':data.rows.length?'done':'monitor';
 results.innerHTML=rows.length?domainList(pageRows,rows):`<div class="empty">${asset('trademark-'+art)}${empty}</div>`;
 scrollArea.scrollTop=scrollTop;
 pageControls(pagination,ui.page,pageSize,rows.length,pages,start);
 updateChecks();
}
function groupByDomain(rows){
 const groups=new Map();
 for(const row of rows){
  if(!groups.has(row.domain))groups.set(row.domain,[]);
  groups.get(row.domain).push(row);
 }
 return groups;
}
function complaintCount(n){return n===1?'1 complaint':`${n} complaints`}
function confirm(ids=[...ui.selected]){
 const rows=ids.map(getRow).filter(canSubmit);
 if(!rows.length){notify('Select at least one complaint to submit');return;}
 confirmation=rows.map(row=>row.id);
 const list=[...groupByDomain(rows)].map(([domain,items])=>`<section class="review-group">
  <h3>${esc(domain)}${counterMarkup(items.length)}</h3>
  <ul>${items.map(row=>`<li>${country(row.geo)}<span>${row.format} ad</span>
   <span class="review-engine">${asset('engine-'+row.engine.toLowerCase())}${esc(row.engine)}</span>
  </li>`).join('')}</ul>
 </section>`).join('');
 const markets=new Set(rows.map(row=>row.geo)).size;
 const summary=rows.length>1?`<p class="review-summary">${complaintCount(rows.length)} across ${markets===1?'1 market':markets+' markets'}. Each gets a separate reply.</p>`:'';
 const action=rows.length===1?submitLabel(rows[0]):'Submit';
 const title=action==='Resubmit'?'Confirm resubmission':'Confirm submission';
 const googleMarks=[...new Set(rows.filter(row=>row.engine==='Google').map(projects.markFor))];
 const missing=googleMarks.filter(mark=>!mark.file||mark.file.sample);
 const guidance=missing.length?
  `If you’re filing as a representative, add a signed authorization letter for ${missing.map(mark=>`<a class="pj-link" data-project="go-mark" data-key="${mark.id}" href="${projects.markUrl(mark)}">${esc(mark.name)}</a>`).join(', ')} before filing with Google. Sample letters are for preview only.`:
  googleMarks.length?'If you represent the owner, check that your authorization covers the trademarks and countries in this submission.':
  'Only the trademark owner or an authorized representative can file a complaint.';
 modal(title,`${summary}${list}<p class="subtle review-note">${guidance}</p><p class="subtle review-note">Submissions stay in this prototype.</p>`,
  button('close','Cancel')+button('send',asset('submit')+`${action} ${rows.length===1?'complaint':rows.length}`,'control submit-button'));
}
function selectedDomains(){
 return [...new Set([...ui.selected].map(getRow).filter(canSubmit).map(row=>row.domain))];
}
function confirmWhitelist(){
 const domains=selectedDomains();
 if(!domains.length)return;
 const groups=groupByDomain(data.rows.filter(row=>domains.includes(row.domain)&&(canSubmit(row)||needsRegistration(row))));
 const list=domains.map(domain=>`<li><strong>${esc(domain)}</strong><span>${complaintCount(groups.get(domain).length)}</span></li>`).join('');
 modal('Add to whitelist?',`<p>All complaints for ${domains.length===1?'this domain':'these domains'} will be hidden from To submit, including unselected rows. Submitted cases stay in your history.</p>
  <ul class="whitelist-review">${list}</ul>
  <p class="subtle review-note">To restore a domain, turn on Show whitelisted domains in Filters.</p>`,
  button('close','Cancel')+button('add-whitelist','Add to whitelist','control submit-button'));
}
function changeWhitelist(domains,add){
 if(!domains.length)return;
 data.whitelist=add?[...new Set([...data.whitelist,...domains])]:data.whitelist.filter(domain=>!domains.includes(domain));
 if(add)ui.selected.clear();
 save();
 close();
 render();
 const label=domains.length===1?domains[0]:domains.length+' domains';
 notify(label+(add?' added to whitelist':' removed from whitelist'));
}
function send(){
 const ready=confirmation.map(getRow).filter(canSubmit);
 ready.forEach(r=>{r.status='review';r.submittedDays=0});
 confirmation=[];save();close();clearFilters();ui.area='journal';render();notify(ready.length+' submitted · now in progress');
}
function caseHistoryRows(row) {
 const visited=new Set([row.id]);
 const cases=[row];
 let previous=getRow(row.repeatOf);
 while(previous&&!visited.has(previous.id)){
  cases.unshift(previous);
  visited.add(previous.id);
  previous=getRow(previous.repeatOf);
 }
 let next=getRow(row.repeatCaseId);
 while(next&&!visited.has(next.id)){
  cases.push(next);
  visited.add(next.id);
  next=getRow(next.repeatCaseId);
 }
 return cases;
}

function complaintStatusField() {
 if (ui.area==='detections') return 'submission';
 if (ui.area==='resolved') return 'resolution';
 return '';
}

// Keep edits in the drawer until the user applies them.
function filterChanges() {
 const changes={};
 for(const control of document.querySelectorAll('.filter-fields [data-field]')){
  const field=control.dataset.field;
  const value=control.type==='checkbox'?control.checked:control.type==='search'?control.value:control.dataset.value;
  if(value!==ui[field])changes[field]=value;
 }
 return changes;
}

function updateApplyButton(changedField) {
 // The most recent choice wins when the two registration filters conflict.
 const submission=$('.filter-fields [data-field="submission"]');
 const hideRequired=$('.filter-fields [data-field="hideRegistrationRequired"]');
 if(submission?.dataset.value==='blocked' && hideRequired.checked){
  if(changedField==='submission')hideRequired.checked=false;
  else setPicker(submission,'');
 }
 $('[data-act="apply-filters"]').disabled=!Object.keys(filterChanges()).length;
}

function compactFilters(){
 return getComputedStyle($('.toolbar-group')).getPropertyValue('--compact-filters').trim()==='1';
}
function updateFilterIndicator(){
 const trigger=$('#filter-button');
 const active=trigger.dataset.active==='true'||(compactFilters() && Boolean(ui.q||ui.days));
 trigger.setAttribute('aria-pressed',active);
}
function filters() {
 let quick='';
 if(compactFilters()){
  const periods=[...document.querySelectorAll('.date-picker [data-act="days"]')].map(option=>[option.dataset.value,option.textContent]);
  quick=`<label class="field">Search<input class="text-field" type="search" data-field="q" value="${esc(ui.q)}" placeholder="Domain or case ID"></label>`+
   pickerField($('.date-field').title,'days',periods,ui.days);
 }
 const countryOptions=[['','All countries'],...Object.entries(countries)];
 const engineOptions=[['','All search engines'],['Google','Google'],['Bing','Bing']];
 const fields=pickerField('Country','geo',countryOptions,ui.geo)+pickerField('Search engine','engine',engineOptions,ui.engine);
 const field=complaintStatusField();
 let statusSelect='';
 if (field) {
  const label=field==='submission'?'Submission status':'Complaint outcome';
  const keys=field==='submission'?[...stages.detections.states,'blocked']:stages.resolved.states;
  statusSelect=pickerField(label,field,[['','All statuses'],...keys.map(key=>[key,statusNames[key]])],ui[field]);
 }
 const switches=ui.area==='detections'?`
  <div class="filter-switches" role="group" aria-label="Complaint visibility">
   <label class="filter-switch">Hide complaints requiring registration
    <input role="switch" type="checkbox" data-field="hideRegistrationRequired" ${ui.hideRegistrationRequired?'checked':''}></label>
   <label class="filter-switch">Show whitelisted domains
    <input role="switch" type="checkbox" data-field="showWhitelisted" ${ui.showWhitelisted?'checked':''}></label>
  </div>`:'';
 modal('Filters',`<div class="filter-fields">${quick}${projectFilter(data.projects,ui.project)}${statusSelect}${fields}${switches}</div>`,
  button('clear-filters','Clear filters')+'<button type="button" class="control submit-button" data-act="apply-filters" disabled>Apply</button>',{drawer:'filters'});
}

function exportComplaints(format) {
 const columns=['Domain','Country','Ad format','Search engine','Status','Case'];
 const records=activeRows().map(r=>[r.domain,countries[r.geo],r.format+' ad',r.engine,statusNames[state(r)],caseNumber(r)]);
 const url=URL.createObjectURL(complaintExport[format](columns,records));
 const link=document.createElement('a');
 link.href=url;
 link.download='bluepear-trademark-complaints.'+format;
 link.click();
 setTimeout(()=>URL.revokeObjectURL(url),1000);
}


function help() {
 const steps=[
  ['Review a detection','Open a domain and choose a country. Snapshot shows the last ad found.'],
  ['Submit complaints','Select rows or a whole domain, then choose Submit in the bottom bar. Each row is reviewed separately.'],
  ['Manage the whitelist','Add to whitelist hides an entire domain. Turn on Show whitelisted domains in Filters to restore it.'],
  ['Track the result','Open In progress or Resolved to see the timeline, replies and submission history.']
 ];
 modal('Trademark infringement',`<ol class="tour">${steps.map(([title,copy])=>`<li><strong>${title}</strong><p>${copy}</p></li>`).join('')}</ol>`,
  button('settings','Trademark settings')+button('close','Done','control submit-button'));
}
function closeOtherPickers(event){
 for(const picker of document.querySelectorAll('.picker[open]')){
  if(!picker.contains(event.target))picker.open=false;
 }
}
document.addEventListener('focusin',closeOtherPickers);
document.addEventListener('click',e=>{
 closeOtherPickers(e);
 const badge=e.target.closest('.pill[data-status], .registration-warning');
 if(badge){
  if(e.pointerType==='touch' && hintTarget===badge)hideHint();
  else showHint(badge);
  return;
 }
 const control=e.target.closest('[data-act]');
 if(!control){
  const row=e.target.closest('.complaint[data-case]:not(.needs-registration)');
  if(row && !e.target.closest('input') && !window.getSelection().toString())evidence(row.dataset.case);
  return;
 }
 const {act,value}=control.dataset;
 switch(act){
 case 'toggle-group': {
  const open=control.getAttribute('aria-expanded')==='false';
  ui.groupExpansion.set(expansionKey(value),open);
  control.setAttribute('aria-expanded',open);
  document.getElementById(control.getAttribute('aria-controls')).inert=!open;
  break;
 }
 case 'close':close();break;
 case 'help':help();break;
 case 'filters':filters();break;
 case 'export': {
  const picker=control.closest('.export-picker');
  picker.open=false;
  picker.querySelector('summary').focus({preventScroll:true});
  exportComplaints(value);
  break;
 }
 case 'settings':close();location.hash='#projects/velnoriq';break;
 case 'register':projects.register(getRow(value));break;
 case 'area':
  ui.area=value;
  resetResults();
  render();
  break;
 case 'choose': {
  const picker=control.closest('.field-picker');
  setPicker(picker,value);
  picker.dispatchEvent(new Event("change",{bubbles:true}));
  picker.querySelector('summary').focus({preventScroll:true});
  if(picker.closest('.filter-fields'))updateApplyButton(picker.dataset.field);
  break;
 }
 case 'days':
  $('.date-picker').open=false;
  if(ui.days!==value){
   ui.days=value;
   resetResults();
   render();
  }
  $('.date-field').focus({preventScroll:true});
  break;
 case 'page': {
  const arrow=value==='next'||value==='previous';
  const nextPage=arrow?ui.page+(value==='next'?1:-1):Number(value);
  if(nextPage!==ui.page){
   ui.page=nextPage;
   scrollArea.scrollTop=0;
   render();
  }else{
   $('.page-select').open=false;
  }
  const arrowButton=arrow&&$('.page-buttons > button[data-value="'+value+'"]:not(:disabled)');
  const target=arrowButton||$('.page-select summary');
  target.focus({preventScroll:true});
  break;
 }
 case 'evidence':evidence(value);break;
 case 'snapshot':evidence(value);showCaseView('snapshot');break;
 case 'reply':evidence(value);showCaseView('reply');break;
 case 'case-view':showCaseView(value);break;
 case 'confirm':confirm();break;
 case 'whitelist':confirmWhitelist();break;
 case 'add-whitelist':changeWhitelist(selectedDomains(),true);break;
 case 'unwhitelist':changeWhitelist([value],false);break;
 case 'confirm-row':confirm([Number(value)]);break;
 case 'send':send();break;
 case 'clear':clearFilters();render();$(compactFilters()?'#filter-button':'#search').focus();break;
 case 'clear-filters': {
  for(const field of document.querySelectorAll('.filter-fields [data-field]')){
   const value=defaultFilters[field.dataset.field];
   if(field.type==='checkbox')field.checked=value;
   else if(field.type==='search')field.value=value;
   else setPicker(field,value);
  }
  updateApplyButton();
  break;
 }
 case 'apply-filters':
  Object.assign(ui,filterChanges());
  $('#search').value=ui.q;
  resetResults();
  close();
  render();
  break;
 }
});

document.addEventListener('change',e=>{
 const control=e.target;
 if(control.id==='clear-selection'){
  ui.selected.clear();
  updateChecks();
  return;
 }
 if(control.hasAttribute('data-row')||control.hasAttribute('data-batch')){
  const isRow=control.hasAttribute('data-row');
  const ids=(isRow?control.dataset.row:control.dataset.batch).split(',').map(Number);
  ids.filter(id=>canSubmit(getRow(id))).forEach(id=>control.checked?ui.selected.add(id):ui.selected.delete(id));
  updateChecks();
  return;
 }
 if(control.matches('.filter-fields input[type="checkbox"]'))updateApplyButton();
});

document.addEventListener('input',e=>{
 if(e.target.matches('.country-search input'))searchCountries(e.target);
 if(e.target.matches('.filter-fields [data-field="q"]'))updateApplyButton();
});
$('#search').addEventListener('input',e=>{
 ui.q=e.target.value;
 resetResults();
 render();
});

const layoutObserver=new ResizeObserver(()=>{
 const search=$('#search');
 search.placeholder=search.clientWidth<118?'Search…':'Domain or case ID';
 const header=toolbar.offsetHeight?toolbar:$('.results-header');
 const stickyHeight=getComputedStyle(header).position==='sticky'?header.offsetHeight:0;
 complaintsContent.style.setProperty('--filter-height',stickyHeight+'px');
 updateFilterIndicator();
});
layoutObserver.observe(toolbar);
layoutObserver.observe($('.results-header'));
stageLayout.observe($('#overview'));
layoutObserver.observe($('#search'));

document.addEventListener('keydown',e=>{
 const picker=e.target.closest('.picker');
 if(!picker)return;
 if(e.key==='Escape'&&picker.open){
  e.preventDefault();
  e.stopPropagation();
  picker.open=false;
  picker.querySelector('summary').focus({preventScroll:true});
 }
 const search=e.target.matches('.country-search input');
 if(search && e.key==='Enter'){
  e.preventDefault();
  if(!e.isComposing)picker.querySelector('.picker-options button:not([hidden])')?.click();
  return;
 }
 if(e.key!=='ArrowDown'&&e.key!=='ArrowUp')return;
 e.preventDefault();
 picker.open=true;
 const options=[...picker.querySelectorAll('.picker-options button:not([hidden])')];
 if(!options.length)return;
 if(search){
  options[e.key==='ArrowDown'?0:options.length-1].focus();
  return;
 }
 const index=options.indexOf(e.target);
 const next=index<0?options.find(option=>option.ariaCurrent==='page'||option.ariaCurrent==='true'):
  options[(index+(e.key==='ArrowDown'?1:-1)+options.length)%options.length];
 (next||options[0]).focus();
});

$('#modal').addEventListener('click',e=>{if(e.target===$('#modal')){const b=e.target.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)close()}});
document.addEventListener('DOMContentLoaded',render,{once:true});
