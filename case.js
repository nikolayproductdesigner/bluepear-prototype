
'use strict';

const shortDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric'});
const longDate=new Intl.DateTimeFormat('en-US',{month:'short',day:'numeric',year:'numeric'});
function checkDate(age,format=shortDate){
 const date=new Date();
 date.setDate(date.getDate()-age);
 return format.format(date);
}

function historyPanel(row){
 const groups=caseHistoryRows(row).reverse().map(item=>{
  const number=esc(caseNumber(item));
  const current=item.id===row.id;
  const label=current?number:button('evidence',number,'case-link',item.id);
  // Derive the timeline from the same observations and decision dates as the chart.
  const events=[{title:item.repeatOf?'Ad detected again':'Ad detected',age:item.days}];
  if(item.submittedDays!=null)events.push({title:item.repeatOf?'Repeat complaint sent':'Complaint sent',age:item.submittedDays});
  if(resolutionNotes[item.status]){
   const checks=monitoringChecks(item);
   const absent=checks.find(p=>p.age<=item.submittedDays && !p.count);
   if(absent)events.push({title:'Ad no longer detected in search results',age:absent.age});
   events.push({title:resolutionNotes[item.status],age:item.resolvedDays});
   if(item.status==='rejected'&&!absent)events.push({title:'Ad still detected after review',age:checks.at(-1).age});
  }
  const timeline=events.reverse().sort((a,b)=>a.age-b.age).map(event=>
   `<li><span>${esc(event.title)}</span><time>${checkDate(event.age)}</time></li>`
  ).join('');
  return `<section class="history-case">
   <h4>${label}${current?' <small>Current case</small>':''}</h4>
   ${item.status?'':'<p class="muted">This complaint hasn’t been submitted yet.</p>'}
   ${timeline?`<ol>${timeline}</ol>`:''}
  </section>`;
 });
 return `<section id="case-history" hidden><h3 tabindex="-1">Submission history</h3>${groups.join('')}</section>`;
}

function replyPanel(row){
 const google=row.engine==='Google';
 const sender=google?'Google Ads':'Microsoft Advertising';
 const team=google?'Google Advertising Legal Support':'Microsoft Advertising Support';
 const brand=esc(projects.markFor(row).name),domain=esc(row.domain);
 // Example correspondence, adapted from the Google Ads trademark policy and public complaint correspondence.
 const decision={
  removed:`We’ve reviewed the ad you reported for <b>${domain}</b> and restricted the advertiser’s use of <b>${brand}</b> in the ad text.`,
  rejected:`After reviewing the ad for <b>${domain}</b>, we didn’t find a violation of our trademark policy. We haven’t restricted the advertiser’s use of <b>${brand}</b>.`,
  disappeared:`By the time we reviewed your report, the ad for <b>${domain}</b> was no longer appearing in search results. We declined the complaint because we couldn’t verify the ad. We took no action against the advertiser.`
 }[row.status];
 if(!decision)return '';
 const next=row.status==='removed'&&google
  ?`This restriction generally applies to other ads that use the same domain in their final URL.`
  :`If you see another ad that you believe infringes your trademark, please send us a new report with the ad’s URL and a screenshot.`;
 return `<section id="case-reply" hidden>
  <h3 tabindex="-1">Re: ${sender} trademark complaint — ${brand}</h3>
  <div class="sender">
   <span>${asset(google?'engine-google':'engine-bing')}</span>
   <div><strong>${team}</strong><small>To me</small></div>
   <time>${checkDate(row.resolvedDays,longDate)}</time>
  </div>
  <div class="correspondence">
   <p>Hello,</p>
   <p>Thank you for contacting ${sender} about the use of the ${brand} trademark in ${countries[row.geo]}.</p>
   <p>${decision}</p><p>${next}</p>
   <p>Regards,<br>${team}</p>
  </div>
 </section>`;
}

function showCaseView(view){
 const details=$('#case-details'),content=details.parentElement;
 const returning=view==='details';
 if(!returning){
  details.dataset.scrollTop=content.scrollTop;
  details.dataset.from=view;
 }
 for(const section of content.children)section.hidden=section.id!=='case-'+view;
 $('.case-tools').hidden=!returning;
 $('.case-back').hidden=returning;
 const foot=$('#modal .modal-foot');
 if(foot)foot.hidden=!returning;
 content.scrollTop=returning?Number(details.dataset.scrollTop):0;
 const target=returning?$(`.case-tools [data-value="${details.dataset.from}"]`):$(`#case-${view} h3`);
 target.focus({preventScroll:true});
}

function searchMonitoring(checks){
 const last=checks.length-1;
 const points=checks.map(({age,count,event,status},i)=>({
  date:checkDate(age),count,event,status,x:100*i/last,y:100-count*12.5
 }));
 const events=points.filter(p=>p.event);
 const mid=events.length===2?(events[0].x+events[1].x)/2:50;
 const path=points.reduce((path,p,i)=>{
  if(!i)return `M0 ${p.y}`;
  const prev=points[i-1],dx=(p.x-prev.x)*.42;
  return `${path} C${prev.x+dx} ${prev.y} ${p.x-dx} ${p.y} ${p.x} ${p.y}`;
 },'');
 const ticks=Array.from({length:5},(_,i)=>Math.round(last*i/4));
 const pointStyle=p=>`--x:${p.x}%;--y:${p.y}%`;
 const description=p=>`${p.event?p.event+', ':''}${p.date}, ${p.count} ads detected`;
 return `<section class="monitoring-panel" aria-labelledby="monitoring-title">
  <div class="section-title">
   <h3 id="monitoring-title">Search monitoring</h3>
  </div>
  <div class="monitoring-graph ${events.length?'has-events':''}" style="--mid:${mid}%">
   <div class="monitoring-plot">
    ${[8,6,4,2,0].map(n=>`<div class="grid-rule" style="top:${100-12.5*n}%"><span>${n}</span></div>`).join('')}
    <svg class="monitoring-series" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
     <defs><linearGradient id="ad-fill" x2="0" y2="1">
      <stop stop-color="currentColor" stop-opacity=".075"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/>
     </linearGradient></defs>
     <path d="${path}V100H0Z" fill="url(#ad-fill)"/>
     <path d="${path}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" vector-effect="non-scaling-stroke"/>
    </svg>
    ${events.map((point,i)=>`<div class="event-guide ${point.event.toLowerCase()}" style="${pointStyle(point)}"></div>
     <button type="button" class="event-tag ${point.event.toLowerCase()} ${events.length===2?(i?'later':'earlier'):''}" style="${pointStyle(point)}" data-index="${points.indexOf(point)}" data-status="${point.status}" aria-label="${description(point)}" aria-description="${esc(statusNotes[point.status])}">${point.event}</button>`).join('')}
    ${points.map((point,i)=>`<button type="button" class="monitoring-check ${point.event?.toLowerCase()||''}" style="${pointStyle(point)}" data-chart-check
     data-index="${i}"
     aria-label="${description(point)}" aria-pressed="${i===last}"></button>`).join('')}
   </div>
   <div class="monitoring-dates">${ticks.map(i=>`<span style="left:${points[i].x}%">${points[i].date}</span>`).join('')}</div>
  </div>
 </section>`;
}

function bindChart(){
 const chart=$('.monitoring-panel');
 const checks=chart.querySelectorAll('[data-chart-check]');
 let pinned=checks.length-1;
 function display(i){
  const check=checks[i];
  if(check.ariaPressed==='true')return;
  chart.querySelector('[aria-pressed="true"]').ariaPressed='false';
  check.ariaPressed='true';
 }
 for(const type of ['pointerover','focusin','click']){
  chart.addEventListener(type,event=>{
   const target=event.target.closest('[data-index]');
   if(!target)return;
   const index=Number(target.dataset.index);
   if(type==='click')pinned=index;
   display(index);
  });
 }
 chart.addEventListener('pointerleave',()=>display(pinned));
 chart.addEventListener('focusout',e=>{if(!chart.contains(e.relatedTarget))display(pinned)});
}


function shoppingAds(row){
 const currency=({US:'USD',GB:'GBP',CA:'CAD',AU:'AUD',PL:'PLN'})[row.geo]||'EUR';
 const price=new Intl.NumberFormat('en-US',{style:'currency',currency});
 return `<div class="shopping-results">${['Graphite','Ivory','Midnight'].map((color,i)=>`<div>
  <div class="product-image" style="background-position:${i*50}% center"></div>
  <span>${esc(projects.productName(row))} – ${color}</span>
  <b>${price.format([159,169,179][i])}</b>
  <small>${esc(row.domain)}</small>
 </div>`).join('')}</div>`;
}

function searchSnapshot(row,age){
 const google=row.engine==='Google';
 const domain=esc(row.domain),brand=esc(projects.markFor(row).name);
 const shopping=row.format==='Shopping';
 const logo=google?'<img src="assets/google-wordmark.png" alt="Google" class="google-logo">':`<span class="bing-logo">${asset('engine-bing')}Bing</span>`;
 const tabs=google?['AI Mode','All','Shopping','Images','Videos','News','More']:['All','Search','Shopping','Images','Videos','Maps','More'];
 const ad=`<div class="text-result">
  <div class="advertiser"><span class="ad-mark">${domain[0].toUpperCase()}</span>
   <div>${domain}<small>https://${domain} › headphones <b>⋮</b></small></div>
  </div>
  <div class="result-title">${brand} Wireless Headphones – Save 25%</div>
  <div class="result-copy">Shop <b>${brand}</b> noise-cancelling headphones. Up to 40 hours of listening on a single charge. Free shipping and 30-day returns.</div>
  <div class="result-links">Shop headphones &nbsp;·&nbsp; Compare models &nbsp;·&nbsp; Special offers</div>
 </div>`;
 return `<section id="case-snapshot" hidden>
  <div class="section-title"><h3 tabindex="-1">${row.status?'Last detected ad':'Detection evidence'}</h3><time>${checkDate(age,longDate)}</time></div>
  <div class="serp ${google?'google':'bing'}" role="img" aria-label="${esc(row.engine)} search for ${brand} headphones. ${esc(row.format)} ad by ${domain}.">
   <div class="search-brand">${logo}
    <div class="serp-query"><span>${brand} headphones</span>
     ${asset('close')}<i></i>
     <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor"><rect x="9" y="2" width="6" height="13" rx="3"/><path fill="none" stroke="currentColor" stroke-width="2" d="M5 11a7 7 0 1 0 14 0m-7 7v4"/></svg>
     <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V7a3 3 0 0 1 3-3h2l2-2h4l2 2h2a3 3 0 0 1 3 3v2M3 14v3a3 3 0 0 0 3 3h3m12-7v-1"/><circle cx="12" cy="11" r="3" fill="currentColor"/><circle cx="19" cy="18" r="1.6" fill="currentColor"/></svg>
     ${asset('search')}
    </div>
   </div>
   <div class="serp-tabs">${tabs.map(t=>`<span class="${t==='All'?'current':''}">${t}</span>`).join('')}</div>
   <div class="serp-body"><div class="serp-heading">${shopping?'Sponsored products':google?'Sponsored results':'Ads'}</div>
    ${shopping?shoppingAds(row):ad}
   </div>
  </div>
 </section>`;
}

function evidence(id){
 const row=getRow(id);
 if(!row)return;
 const status=state(row);
 const checks=monitoringChecks(row);
 const detected=checks.findLast(p=>p.count>0);
 const context=`<p class="case-context">${country(row.geo)}<span>${esc(row.engine)}</span><span>${esc(row.format)} ad</span><span>${caseNumber(row)}</span></p>`;
 const reply=replyPanel(row);
 const actions=`<div class="case-tools">
  ${reply?button('case-view',rowIcon('mail')+'View reply','control','reply'):''}
  ${button('case-view',rowIcon('snapshot')+'Snapshot','control','snapshot')}
  ${button('case-view',rowIcon('history')+'<span><span class="history-prefix">Submission </span>history</span>','control history-toggle','history')}
 </div>
 <button type="button" class="control case-back" data-act="case-view" data-value="details" hidden>${asset('chevron')}Back to details</button>`;
 const body=`<section id="case-details">${searchMonitoring(checks)}</section>${searchSnapshot(row,detected.age)}${historyPanel(row)}${reply}`;
 let foot='';
 if(canSubmit(row))foot=button('confirm-row',submitLabel(row),'control submit-button',row.id);
 else if(status==='blocked')foot=button('register','Add registration','control submit-button',row.id);
 modal(esc(row.domain),body,foot,{drawer:'case',subtitle:context,badge:statusTag(status),action:actions});
 bindChart();
}


// Optional prototype link to a particular complaint.
document.addEventListener('DOMContentLoaded',()=>{
 const number=new URLSearchParams(location.search).get('case');
 if(!number||$('#complaints-content').hidden)return;
 const row=data.rows.find(item=>caseNumber(item)===number);
 if(!row)return;
 const area=Object.keys(stages).find(key=>stageRows(key).includes(row));
 if(!area)return;
 ui.area=area;
 ui.page=Math.floor(activeRows().indexOf(row)/pageSize)+1;
 ui.groupExpansion.set(expansionKey(row.domain),true);
 render();
 evidence(row.id);
});
