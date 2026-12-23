'use strict';

// Shared by the product and design-system.html. No prototype data or storage.
const $ = selector => document.querySelector(selector);
const esc = v => String(v).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const asset = name => '<img alt="" src="assets/'+name+'.svg">';
const countries={US:'United States',GB:'United Kingdom',DE:'Germany',FR:'France',CA:'Canada',PL:'Poland',ES:'Spain',IT:'Italy',NL:'Netherlands',AU:'Australia'};

const resolutionNotes = {
 removed: 'The platform accepted the complaint and restricted the ad.',
 disappeared: 'The platform declined the complaint because the ad had already disappeared from search results.',
 rejected: 'The platform found no trademark violation and left the ad unrestricted.'
};
const statusNotes={
 ...resolutionNotes,
 ready:'The ad was detected and the complaint is ready to submit.',
 blocked:'Add a trademark registration for this market before submitting the complaint.',
 again:'The ad appeared again after removal. You can submit a new complaint.',
 review:'The platform is reviewing the complaint. No decision has been received yet.',
 whitelisted:'This domain is on your whitelist. Remove it from the whitelist to submit complaints.',
 submitted:'The complaint was sent to the advertising platform for review.'
};
const statusNames={whitelisted:'Whitelisted',ready:'To submit',blocked:'Registration needed',again:'To resubmit',review:'In review',removed:'Removed',disappeared:'Disappeared',rejected:'Rejected'};
function statusTag(status){
 return `<span class="pill ${status}" tabindex="0" data-status="${status}" aria-description="${esc(statusNotes[status])}">${statusNames[status]}</span>`;
}

// A single top-layer hint also works inside clipped accordions and modal drawers.
const hint=$('#status-hint');
let hintTarget=null;
function hideHint(){
 if(!hintTarget)return;
 hint.hidePopover();
 hintTarget=null;
}
function showHint(target){
 if(target===hintTarget)return;
 hideHint();
 hintTarget=target;
 (target.closest('dialog')||document.body).append(hint);
 hint.textContent=target.getAttribute('aria-description')??statusNotes[target.dataset.status];
 hint.showPopover();
 const box=target.getBoundingClientRect();
 const x=box.left+(box.width-hint.offsetWidth)/2;
 const top=box.top-8-hint.offsetHeight;
 hint.style.left=Math.max(12,Math.min(x,innerWidth-hint.offsetWidth-12))+'px';
 hint.style.top=(top>=8?top:box.bottom+8)+'px';
}
document.addEventListener('pointerover',e=>{
 const target=e.target.closest('[data-status]');
 if(target&&e.pointerType!=='touch')showHint(target);
});
document.addEventListener('pointerout',e=>{
 if(e.pointerType!=='touch'&&hintTarget?.contains(e.target)&&!hintTarget.contains(e.relatedTarget))hideHint();
});
document.addEventListener('focusin',e=>{
 const target=e.target.closest('[data-status]');
 if(target&&target.matches(':focus-visible'))showHint(target);
 else if(target!==hintTarget)hideHint();
});
document.addEventListener('pointerdown',e=>{
 if(!hintTarget?.contains(e.target))hideHint();
});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&hintTarget){e.preventDefault();hideHint()}
});
document.addEventListener('scroll',hideHint,true);
window.addEventListener('resize',hideHint);
function country(code) {
 const name=countries[code];
 if (!name) return esc(code);
 return '<span class="country"><img class="country-flag" alt="" src="assets/flag-'+code.toLowerCase()+'.png">'+name+'</span>';
}

function button(action,content,cls='control',value='',name='') {
 const label=name?` aria-label="${esc(name)}" title="${esc(name)}"`:'';
 return `<button type="button" class="${cls}" data-act="${action}" data-value="${esc(value)}"${label}>${content}</button>`;
}
// Inline paths also work when the prototype opens directly from disk.
const rowIcons={
 mail: `<path fill-rule="evenodd" d="M4 2.4h8c2 0 3 1.05 3 3.1v5c0 2.05-1 3.1-3 3.1H4c-2 0-3-1.05-3-3.1v-5c0-2.05 1-3.1 3-3.1Zm-.75 2.45a.68.68 0 0 0 .15.95l3.15 2.35a2.42 2.42 0 0 0 2.9 0L12.6 5.8a.68.68 0 0 0-.82-1.09L8.64 7.06a1.07 1.07 0 0 1-1.28 0L4.22 4.71a.68.68 0 0 0-.97.14Z"/>`,
 snapshot: `<path fill-rule="evenodd" d="M5 1.25h6q3.75 0 3.75 3.75v6q0 3.75-3.75 3.75H5q-3.75 0-3.75-3.75V5Q1.25 1.25 5 1.25ZM4 5.4a1.55 1.55 0 1 0 3.1 0 1.55 1.55 0 1 0-3.1 0Zm-.7 6.38 2.28-2.52q.45-.5 1-.06l1.05.86 2.7-3.13q.57-.67 1.15.04l1.64 2.08V11q0 2.12-2.12 2.12H5q-1.45 0-1.7-1.34Z"/>`,
 history: `<path fill-rule="evenodd" d="M1.2 7.75a.8.8 0 0 1 .8.8 6 6 0 1 0 1.48-4.52l1.26.03a.8.8 0 0 1-.04 1.6l-3.07-.07a.8.8 0 0 1-.79-.82L.91 1.7a.8.8 0 0 1 1.6.04l-.02.99A7.5 7.5 0 1 1 .44 8.57a.8.8 0 0 1 .76-.82Z"/><path d="M8 3.6A4.4 4.4 0 1 0 8 12.4 4.4 4.4 0 1 0 8 3.6Zm-.7 1.86a.7.7 0 0 1 1.4 0v2.15l1.5.9a.7.7 0 0 1-.72 1.2L7.64 8.6a.7.7 0 0 1-.34-.6Z" fill-rule="evenodd"/>`,
 send: `<path d="m4.55 3.9 6.04-2.02c3.02-1 4.52.5 3.52 3.52l-2.02 6.05c-1.39 4.18-3.78 4.18-5.16 0l-.47-1.4 3.86-3.87a.76.76 0 0 0-1.07-1.07L5.38 8.98l-.83-.28c-4.18-1.38-4.18-3.41 0-4.8Z"/>`,
 view: `<path fill-rule="evenodd" d="M8 2.8C4.6 2.8 2.25 5 1.12 7.18a1.77 1.77 0 0 0 0 1.64C2.25 11 4.61 13.2 8 13.2s5.75-2.2 6.88-4.38a1.77 1.77 0 0 0 0-1.64C13.75 5 11.4 2.8 8 2.8ZM8 5a3 3 0 1 0 0 6 3 3 0 1 0 0-6Z"/>
  <circle cx="8" cy="8" r="1.6"/>`,
 plus: `<path d="M8 3v10M3 8h10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>`,
 warning: `<path fill-rule="evenodd" d="M8 1a7 7 0 1 0 0 14A7 7 0 0 0 8 1ZM8 4.15a.8.8 0 0 1 .8.8v3.3a.8.8 0 0 1-1.6 0v-3.3a.8.8 0 0 1 .8-.8Zm0 5.9a.9.9 0 1 0 0 1.8.9.9 0 0 0 0-1.8Z"/>`
};
function rowIcon(name) {
 return `<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${rowIcons[name]}</svg>`;
}

const tertiaryControl='control control-small control-tertiary';
const iconControl='control control-small control-icon';

function projectFilter(projects,selected=''){
 return pickerField('Project','project',[['','All projects'],...projects.map(p=>[p.id,p.name])],selected);
}
function pickerField(label,field,items,value){
 const isCountry=field==='geo'||field.startsWith('regGeo');
 const display=([key,text])=>isCountry&&countries[key]?country(key):esc(text);
 const current=items.find(([key])=>key===value);
 const options=items.map(item=>`<button type="button" data-act="choose" data-value="${esc(item[0])}" aria-current="${item[0]===value}">${display(item)}</button>`).join('');
 const search=isCountry?`<div class="country-search">
   <label class="control search-field">${asset('search-rounded')}
    <input type="search" aria-label="Search countries" placeholder="Search countries" autocomplete="off" spellcheck="false">
   </label>
  </div>`:'';
 return `<div class="field"><span id="${field}-label">${esc(label)}</span>
  <details class="picker field-picker" data-field="${field}" data-value="${esc(value)}">
   <summary aria-labelledby="${field}-label ${field}-value"><span id="${field}-value">${current?display(current):''}</span>${asset('chevron')}</summary>
   <div class="picker-options" role="group" aria-label="${esc(label)}">${search}${options}
    ${isCountry?'<span class="country-empty" role="status" hidden>No countries found</span>':''}
   </div>
  </details>
 </div>`;
}
function setPicker(picker,value){
 picker.dataset.value=value;
 for(const option of picker.querySelectorAll('[data-act=choose]')){
  const selected=option.dataset.value===value;
  option.ariaCurrent=String(selected);
  if(selected)picker.querySelector('summary span').innerHTML=option.innerHTML;
 }
 picker.open=false;
}
function searchCountries(input){
 const menu=input.closest('.picker-options');
 const term=input.value.trim().toLowerCase();
 let matches=0;
 for(const option of menu.querySelectorAll('button')){
  const code=option.dataset.value;
  const match=code && (option.textContent.toLowerCase().includes(term) ||
   (code==='BX'&&('netherlands'.includes(term)||term==='nl')) ||
   code.toLowerCase()===term || (code==='GB'&&term==='uk') || (code==='US'&&term==='usa'));
  option.hidden=Boolean(term&&!match);
  if(!option.hidden)matches++;
 }
 menu.querySelector('.country-empty').hidden=matches>0;
 menu.scrollTop=0;
}

function counterMarkup(value,title='') {
 const tooltip=title?` title="${esc(title)}"`:'';
 return `<span class="count"${tooltip}>${esc(value)}</span>`;
}

function accordionHeading(title, badge, summary) {
 return `<span class="group-heading">
  <strong>${esc(title)}</strong>${badge}
  <span class="group-summary">${esc(summary)}</span>
 </span>`;
}
const accordionChevron=`<span class="group-chevron ${iconControl}" aria-hidden="true">${asset('chevron')}</span>`;

const submittableStates=['ready','again'];

const stages = {
 detections: {label:'To submit', states:submittableStates},
 journal: {label:'In progress', states:['review']},
 resolved: {label:'Resolved', states:['removed','disappeared','rejected']}
};

function stageTab(key,count,active) {
 const tab=document.createElement('button');
 tab.type='button';
 tab.className='flow-tab';
 tab.dataset.value=key;
 tab.innerHTML=stages[key].label+counterMarkup(count);
 tab.classList.toggle('active',active);
 tab.setAttribute('aria-pressed',active);
 return tab;
}

function syncStageIndicator(tabs) {
 const active=tabs.querySelector('.flow-tab.active');
 if(!active || !active.offsetWidth)return;
 let line=tabs.querySelector('.stage-indicator');
 if(!line){
  line=document.createElement('span');
  line.className='stage-indicator';
  line.setAttribute('aria-hidden','true');
  tabs.append(line);
 }
 const rect=active.getBoundingClientRect();
 const left=rect.left-tabs.getBoundingClientRect().left+tabs.scrollLeft;
 const moving=line.dataset.stage && line.dataset.stage!==active.dataset.value;
 if(left<tabs.scrollLeft || left+rect.width>tabs.scrollLeft+tabs.clientWidth){
  tabs.scrollLeft=left<tabs.scrollLeft?left:left+rect.width-tabs.clientWidth;
 }
 if(!moving && line.style.translate===left+'px' && line.style.width===rect.width+'px')return;
 line.classList.toggle('is-moving',Boolean(moving));
 line.dataset.stage=active.dataset.value;
 line.style.translate=left+'px';
 line.style.width=rect.width+'px';
 if(moving && !matchMedia('(prefers-reduced-motion: reduce)').matches){
  line.animate([{scale:'1'},{scale:'1',offset:.58},{scale:'.97 1.01',offset:.76},{scale:'1'}],520);
 }
}

const stageLayout=new ResizeObserver(entries=>{
 const groups=new Set(entries.map(entry=>entry.target.closest('.overview')));
 for(const tabs of groups)syncStageIndicator(tabs);
});

function modal(title,body,foot='',{drawer=false,subtitle='',badge='',action=''}={}){
 const dialog=$('#modal');
 const replacingDrawer=dialog.open&&(drawer||dialog.classList.contains('modal-drawer'));
 dialog.classList.toggle('modal-drawer',Boolean(drawer));
 dialog.classList.toggle('filters-drawer',drawer==='filters');
 dialog.classList.toggle('case-drawer',drawer==='case');
 const heading=`<h2 id="modal-title">${title}</h2>`;
 $('#modal-body').innerHTML=`<div class="modal-head">
  ${subtitle?`<div class="case-heading"><div>${heading}${badge}</div>${subtitle}</div>`:heading}
  ${action}<button type="button" class="control control-icon close" data-act="close" aria-label="Close dialog" autofocus>${asset('close')}</button></div>
  <div class="modal-content">${body}</div>${foot?`<div class="modal-foot">${foot}</div>`:''}`;
 if(!dialog.open)dialog.showModal();
 else if(replacingDrawer)dialog.querySelector('.close').focus({preventScroll:true});
}
function close(){if($('#modal').open)$('#modal').close()}
function notify(msg){clearTimeout(noticeTimer);$('#notice').textContent=msg;noticeTimer=setTimeout(()=>$('#notice').textContent='',4000)}

let noticeTimer;

function pageControls(pagination,currentPage,pageSize,total,pages,start) {
 const summary=total?'Showing '+(start+1)+'–'+Math.min(start+pageSize,total)+' of '+total+' complaints':'Showing 0 complaints';
 const atStart=currentPage===1;
 const pageOptions=Array.from({length:pages},(_,index)=>{
  const page=index+1;
  return `<button type="button" data-act="page" data-value="${page}" ${page===currentPage?'aria-current="page"':''}>Page ${page}</button>`;
 }).join('');
 const details=pagination.querySelector('.pagination-details');
 details.textContent=summary;
 details.dataset.short=total?`${start+1}–${Math.min(start+pageSize,total)} of ${total}`:'0 complaints';
 pagination.querySelector('.page-buttons').innerHTML=`
   <button data-act="page" data-value="previous" aria-label="Previous page" ${atStart?'disabled':''}>${asset('chevron')}</button>
   <details class="picker page-select">
    <summary>Page ${currentPage} of ${pages}</summary>
    <div class="picker-options" role="group" aria-label="Choose page">${pageOptions}</div>
   </details>
   <button data-act="page" data-value="next" aria-label="Next page" ${currentPage===pages?'disabled':''}>${asset('chevron')}</button>`;
}

const projectUI=(()=>{
 const sizeText=n=>n>=1048576?(n/1048576).toFixed(1)+' MB':Math.ceil(n/1024)+' KB';
 const shortDate=date=>new Date(date).toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}).toLowerCase();
 const icons={
  edit:'<path d="m11 2 3 3-8.2 8.2-3.9.9.9-3.9zM12 1a2.1 2.1 0 0 1 3 3z"/>',
  trash:'<path fill-rule="evenodd" d="M6 1h4l1 1.5h2.8a1 1 0 0 1 0 2H2.2a1 1 0 0 1 0-2H5zm-3 5h10l-.6 7q-.16 2-2.2 2H5.8q-2 0-2.2-2zm3 2v4a.6.6 0 0 0 1.2 0V8A.6.6 0 0 0 6 8zm3 0v4a.6.6 0 0 0 1.2 0V8A.6.6 0 0 0 9 8z"/>',
  upload:'<path d="M8 10V2m-3 3 3-3 3 3M2 10v2q0 2 2 2h8q2 0 2-2v-2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>',
  settings:'<path fill-rule="evenodd" d="M6.5 1h3l.6 1.8 1.3.7 1.8-.3 1.5 2.6-1.2 1.4v1.6l1.2 1.4-1.5 2.6-1.8-.3-1.3.7L9.5 15h-3l-.6-1.8-1.3-.7-1.8.3-1.5-2.6 1.2-1.4V7.2L1.3 5.8l1.5-2.6 1.8.3 1.3-.7zM8 5.4a2.6 2.6 0 1 0 0 5.2 2.6 2.6 0 0 0 0-5.2"/>'
 };
 const icon=name=>icons[name]?`<svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${icons[name]}</svg>`:rowIcon(name);
 const action=(type,label,cls=tertiaryControl,key='',title='')=>`<button type="button" class="${cls}" data-project="${type}" data-key="${esc(key)}" ${title?`title="${esc(title)}" aria-label="${esc(title)}"`:''}>${label}</button>`;
 const small=(type,symbol,key,title)=>action(type,icon(symbol),iconControl,key,title);

 const table=(cols,rows,cls='')=>`<table class="pj-table ${cls}"><thead><tr>${cols.map(c=>`<th scope="col">${c}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>`;

 const paired=(m,c)=>m.id+':'+c;
 const addReg=m=>action('add-reg',icon('plus')+'Add registration','control control-small',m.id);
 function registrations(m){
  const entries=m.registrations;
  const items=entries.map(r=>{
   const label=trademarkRights.labels[r.region];
   const key=paired(m,r.id);
   const territory=r.region==='BX'?'<span title="Belgium, the Netherlands and Luxembourg">Benelux</span>':
    countries[r.region]?country(r.region):r.region==='EU'?
    '<span title="All 27 EU member states">European Union</span>':
    `<span>WIPO<span class="pj-meta">${r.markets.map(c=>countries[c]).join(', ')}</span></span>`;
   return `<tr>
    <td>${territory}</td>
    <td class="pj-number">${esc(r.number)}</td>
    <td><div class="pj-actions">${small('edit-reg','edit',key,'Edit '+label+' registration '+r.number)}
     ${small('remove-reg','trash',key,'Delete '+label+' registration '+r.number)}</div></td>
   </tr>`;
  }).join('');
  return `<section class="pj-registrations">
   <div class="pj-subhead"><h3>Registrations <span class="count">${entries.length}</span></h3>
    ${addReg(m)}</div>
   ${items?table(['Jurisdiction','Registration number','<span class="sr-only">Actions</span>'],items,'pj-reg'):'<p class="pj-meta">Add a registration to cover the markets you monitor.</p>'}
  </section>`;
 }
 function letter(m){
  const f=m.file;
  const type=f && (f.name.toLowerCase().endsWith('.pdf')?'PDF':'DOCX');
  const documentIcon=`<span class="pj-doc" aria-hidden="true">
    <span class="pj-doc-sheet"></span>
    ${type?`<span class="pj-doc-format">${type}</span>`:''}
  </span>`;
  const file=f?`<button type="button" class="pj-file" data-project="download" data-key="${m.id}" title="Download ${esc(f.name)}">
    ${documentIcon}
    <span><span class="sr-only">Download </span><span class="pj-filename">${esc(f.name)}</span>
     <span class="pj-meta">Uploaded ${shortDate(f.date)}${f.size?' · '+sizeText(f.size):''}</span></span>
   </button>`:`<p class="pj-file">${documentIcon}<span class="pj-meta">No letter uploaded<br>PDF or DOCX, up to 50 MB</span></p>`;
  return `<section class="pj-letter">
   <div class="pj-subhead"><h3>Authorization letter</h3></div>
   <div class="pj-attachment">${file}
    <div class="pj-actions">${action('upload',icon('upload')+(f?'Replace':'Upload'),'control control-small',m.id)}
     ${f?small('remove-file','trash',m.id,'Delete authorization letter'):''}</div>
   </div>
  </section>`;
 }

 return {icon,icons,action,small,table,letter,registrations,sizeText};
})();
