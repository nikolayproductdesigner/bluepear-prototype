'use strict';

(() => {
 const mainSections = [
  {id:'serp', label:'Search Results', icon:'nav-monitoring', items:['Paid Search','Organic Search']},
  {id:'protection', label:'Brand Protection', icon:'nav-protection', items:[
   'Affiliate Violations', ['Trademark Infringement','#complaints']
  ]},
  {id:'communication', label:'Communication', icon:'nav-messages', items:['Inbox','Email Templates']},
  {id:'tools', label:'More tools', icon:'nav-tools', items:[
   {heading:'Research Tools'}, 'SEO Position Tracker','On-Site Brand Mentions','Advertising Research',
   {heading:'Uncloaking'}, 'Uncloaking','Blackhat Monitoring'
  ]},
  {id:'projects', label:'Projects', icon:'nav-projects', href:'#projects'},
  {id:'referral', label:'Referral', icon:'nav-billing'}
 ];

 const supportSections = [
  {label:'Help', icon:'nav-help'},
  {label:'Account', icon:'nav-account'}
 ];

 const sidebar = $('#sidebar');
 const expand = $('#expand-sidebar');
 const collapse = $('#collapse-sidebar');
 const phone = matchMedia('(width < 600px)');
 const desktop = matchMedia('(width >= 1280px)');
 let layout;
 const menu = $('#more-menu');
 const shell = $('.app-shell');
 const openSections = new Set();
 let inProjects;
 let expanded = true;
 let flyout = null;
 let pinned = false;

 function itemMarkup(item) {
  if (item.heading) return '<p class="side-caption">'+item.heading+'</p>';
  const [label, href] = Array.isArray(item) ? item : [item];
  const content = '<span>'+label+'</span>';
  if (href) return '<a class="side-subitem" href="'+href+'">'+content+'</a>';
  return '<button type="button" class="side-subitem" data-destination="'+esc(label)+'">'+content+'</button>';
 }

 function sectionMarkup({id,label,icon,href,items}) {
  const labelMarkup = `<img class="side-icon" alt="" src="assets/${icon}.svg?v=rounded">
   <span class="side-label" aria-hidden="true">${label}</span>`;
  const trigger = 'class="side-item" aria-label="'+esc(label)+'"';
  if (href) return '<a '+trigger+' href="'+href+'" title="'+esc(label)+'">'+labelMarkup+'</a>';
  if (!items) {
   return '<button type="button" '+trigger+' title="'+esc(label)+'" data-destination="'+esc(label)+'">'+labelMarkup+'</button>';
  }
  return `<div class="side-section" data-section="${id}">
   <button type="button" ${trigger} aria-controls="side-${id}" aria-expanded="false">
    ${labelMarkup}<img class="side-arrow" alt="" src="assets/sidebar-chevron.svg">
   </button>
   <div id="side-${id}" class="side-submenu disclosure-panel" hidden inert>
    <div class="side-submenu-content">${items.map(itemMarkup).join('')}</div>
   </div>
  </div>`;
 }

 $('#side-main').innerHTML = mainSections.map(sectionMarkup).join('');
 const used=168, limit=200;
 const remainingPercent=Math.round(100*(limit-used)/limit);
 const planLabel=`Business plan · ${used} of ${limit} keywords used · ${limit-used} left`;
 $('#side-bottom').innerHTML = supportSections.map(sectionMarkup).join('')+`
  <button type="button" class="side-item side-plan" aria-label="${planLabel}" title="${planLabel}" data-destination="Business plan">
   <span class="plan-ring" aria-hidden="true">
    <svg viewBox="0 0 40 40" fill="none" stroke-width="3.5">
     <circle cx="20" cy="20" r="17.5" stroke="var(--plan-track)"/>
     <circle cx="20" cy="20" r="17.5" stroke="currentColor" stroke-linecap="round" pathLength="100" stroke-dasharray="${remainingPercent} 100" transform="rotate(-90 20 20)"/>
    </svg>
    <span>${remainingPercent}%</span>
   </span>
   <span class="plan-copy" aria-hidden="true">
    <strong>Business plan</strong>
    <small class="plan-left">${limit-used} keywords left</small>
   </span>
  </button>`;
 const sections = [...sidebar.querySelectorAll('.side-section')];

 function positionFlyout() {
  if (!flyout) return;
  const panel = flyout.lastElementChild;
  const anchor = flyout.firstElementChild.getBoundingClientRect();
  const top = Math.min(anchor.top, window.innerHeight-panel.offsetHeight-8);
  panel.style.top = Math.max(8,top)+'px';
  panel.style.left = sidebar.getBoundingClientRect().right-1+'px';
 }

 function syncSections() {
  for (const section of sections) {
   const visible = expanded ? openSections.has(section.dataset.section) : flyout===section;
   const trigger = section.firstElementChild;
   const panel = section.lastElementChild;
   trigger.setAttribute('aria-expanded',visible);
   panel.inert = !visible;
   panel.hidden = !expanded && !visible;
   if (expanded) {
    panel.style.removeProperty('top');
    panel.style.removeProperty('left');
   }
  }
  positionFlyout();
 }

 function showFlyout(section, keepOpen = false) {
  flyout = section;
  pinned = keepOpen;
  syncSections();
 }

 function closeFlyout() {
  if (!flyout) return;
  showFlyout(null);
 }

 function setExpanded(value, moveFocus = false) {
  expanded = value;
  flyout = null;
  pinned = false;
  sidebar.classList.toggle('is-expanded',expanded);
  expand.hidden = expanded;
  expand.setAttribute('aria-expanded',expanded);
  collapse.hidden = !expanded;
  syncSections();
  if (moveFocus) (expanded ? collapse : expand).focus();
 }

 function closeOverlay() {
  if (layout==='overlay' && expanded) setExpanded(false);
 }

 function showPage(moveFocus = false) {
  clearTimeout(noticeTimer);
  $('#notice').textContent='';
  const isProjects = /^#projects(\/|$)/.test(location.hash);
  if (isProjects!==inProjects) {
   inProjects=isProjects;
   if (isProjects) openSections.delete('protection');
   else openSections.add('protection');
   syncSections();
  }
  projects.route(isProjects);
  const isKit = location.hash==='#components';
  $('#components').hidden = !isKit;
  sidebar.hidden = isKit;
  $('.app-shell').hidden = isKit;
  document.documentElement.classList.toggle('wireframe', location.hash==='#wireframe' || new URLSearchParams(location.search).has('wireframe'));
  for (const id of ['projects','complaints']) {
   const active = (id==='projects')===isProjects;
   $('#'+id+'-heading').hidden = !active;
   $('#'+id+'-content').hidden = !active;
  }
  for (const link of document.querySelectorAll('.side-item[href], .side-subitem[href], .bottom-nav a')) {
   if (link.hash===(isProjects?'#projects':'#complaints')) link.setAttribute('aria-current','page');
   else link.removeAttribute('aria-current');
  }
  closeFlyout();
  closeOverlay();
  menu.close();
  if (moveFocus) {
   const heading=isKit?'#components h1':isProjects?'#projects-heading h1':'#complaints-heading h1';
   $(heading).focus({preventScroll:true});
  }
 }

 function openDestination(label) {
  const trigger = flyout?.firstElementChild;
  closeFlyout();
  trigger?.focus();
  if (label==='Help') {
   help();
   return;
  }
  modal('This is a prototype',`<p class="prototype-availability">Only
   <a href="#projects" data-act="close">Projects</a> and
   <a href="#complaints" data-act="close">Trademark Infringement</a> are available.</p>`);
 }

 expand.addEventListener('click',event => setExpanded(true,event.detail===0));
 $('#expand-sidebar-space').addEventListener('click',() => setExpanded(true));
 collapse.addEventListener('click',event => setExpanded(false,event.detail===0));

 for (const section of sections) {
  const trigger = section.firstElementChild;
  const panel = section.lastElementChild;
  section.addEventListener('pointerenter',event => {
   if (!expanded && event.pointerType==='mouse' && flyout!==section) showFlyout(section);
  });
  section.addEventListener('pointerleave',() => {
   if (flyout===section && !pinned && !panel.contains(document.activeElement)) closeFlyout();
  });
  trigger.addEventListener('click',() => {
   if (expanded) {
    const key = section.dataset.section;
    if (openSections.has(key)) openSections.delete(key);
    else openSections.add(key);
    syncSections();
   } else if (flyout===section && pinned) closeFlyout();
   else showFlyout(section,true);
  });
  trigger.addEventListener('keydown',event => {
   if (event.key!=='ArrowDown') return;
   event.preventDefault();
   if (expanded) {
    openSections.add(section.dataset.section);
    syncSections();
   } else showFlyout(section,true);
   panel.querySelector('button, a').focus({preventScroll:true});
  });
 }

 sidebar.addEventListener('click',event => {
  const destination = event.target.closest('[data-destination]');
  if (destination) {
   menu.close();
   closeOverlay();
   openDestination(destination.dataset.destination);
  }
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash===location.hash) showPage(true);
 });

 sidebar.addEventListener('focusout',event => {
  if (flyout?.contains(event.target) && !flyout.contains(event.relatedTarget)) closeFlyout();
  if (event.relatedTarget && !sidebar.contains(event.relatedTarget)) closeOverlay();
 });

 document.addEventListener('pointerdown',event => {
  if (sidebar.contains(event.target)) return;
  closeFlyout();
  closeOverlay();
 });

 document.addEventListener('keydown',event => {
  if (event.key!=='Escape' || $('#modal').open || menu.open) return;
  if (flyout) {
   const trigger = flyout.firstElementChild;
   closeFlyout();
   trigger.focus();
  } else if (expanded && (layout==='overlay' || sidebar.contains(document.activeElement))) setExpanded(false,true);
 });

 // Reuse the same navigation tree and preserve the open sections across rotations.
 let desktopExpanded = true;
 function layoutNavigation() {
  const next=phone.matches?'phone':desktop.matches?'desktop':'overlay';
  if (layout===next) return;
  if (layout==='desktop') desktopExpanded=expanded;
  layout=next;
  if(layout==='phone'){
   menu.append(sidebar);
   setExpanded(true);
  }else{
   menu.close();
   if(menu.contains(sidebar))shell.before(sidebar);
   setExpanded(layout==='desktop' && desktopExpanded);
  }
 }
 $('.bottom-nav [aria-controls="more-menu"]').addEventListener('click',()=>{
  menu.showModal();
  menu.scrollTop=0;
 });
 menu.querySelector('.close').addEventListener('click',()=>menu.close());
 menu.addEventListener('click',event=>{
  if(event.target!==menu)return;
  const rect=menu.getBoundingClientRect();
  if(event.clientY<rect.top || event.clientX<rect.left || event.clientX>rect.right)menu.close();
 });
 phone.addEventListener('change',layoutNavigation);
 desktop.addEventListener('change',layoutNavigation);
 window.addEventListener('resize',positionFlyout);
 sidebar.addEventListener('scroll',positionFlyout);
 window.addEventListener('hashchange',() => showPage(true));
 layoutNavigation();
 showPage();
})();
