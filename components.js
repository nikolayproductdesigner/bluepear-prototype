'use strict';

// The preview uses the same stage definitions, labels and controls as the results table.
(() => {
 const kit = $('#components');
 const tabs = kit.querySelector('.overview');
 const search = kit.querySelector('[type="search"]');
 const url = kit.querySelector('[type="url"]');
 const message = $('#url-message');
 const statuses = $('#sample-statuses');

 $('#sample-tertiary').innerHTML = button('evidence', rowIcon('view')+'View details', tertiaryControl, 14)
  + '<button class="'+tertiaryControl+'" disabled>'+rowIcon('send')+'Submit</button>';

 function showStatuses() {
  const query = search.value.trim().toLowerCase();
  const current = tabs.querySelector('.active');
  const matches = stages[current.dataset.value].states.filter(key => statusNames[key].toLowerCase().includes(query));
  statuses.innerHTML = matches.length ? matches.map(statusTag).join('') : 'No matching statuses';
 }

 for (const [key, stage] of Object.entries(stages)) {
  const tab = stageTab(key, stage.states.length, key === 'detections');
  tab.addEventListener('click', () => {
   for (const sibling of tabs.querySelectorAll('.flow-tab')) {
    sibling.classList.toggle('active', sibling === tab);
    sibling.setAttribute('aria-pressed', sibling === tab);
   }
   syncStageIndicator(tabs);
   showStatuses();
  });
  tabs.append(tab);
  stageLayout.observe(tab);
 }
 search.addEventListener('input', showStatuses);
 showStatuses();

 function validateUrl() {
  const empty = !url.value;
  const valid = /^https?:\/\//i.test(url.value) && url.validity.valid;
  url.setAttribute('aria-invalid', !empty && !valid);
  url.classList.toggle('success', valid);
  message.textContent = empty ? '' : valid ? 'Valid URL' : 'Enter a full URL starting with http:// or https://';
 }
 url.addEventListener('blur', validateUrl);
 url.addEventListener('input', () => {
  if (message.textContent) validateUrl();
 });
 url.addEventListener('keydown', event => {
  if (event.key === 'Enter') validateUrl();
 });
})();
