'use strict';

// Keep the issuing jurisdiction distinct from the markets supported by this demo.
const trademarkRights=(()=>{
 const jurisdiction=market=>market==='NL'?'BX':market;
 const labels={...countries,BX:'Benelux (BOIP)',EU:'European Union (EUIPO)',WO:'International (WIPO)'};
 delete labels.NL;
 const eu=new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE'.split(' '));
 const euMarkets=Object.keys(countries).filter(code=>eu.has(code));
 function markets(registration){
  if(registration.region==='BX')return ['NL'];
  if(registration.region==='EU')return euMarkets;
  if(registration.region==='WO')return registration.markets;
  return [registration.region];
 }
 function options(market){
  return Object.entries(labels).filter(([region])=>!market || region===jurisdiction(market) ||
   region==='WO'||(region==='EU'&&eu.has(market)));
 }
 function identity(r){
  return r.region+':'+r.number.toUpperCase().replace(/[\s,]/g,'');
 }
 // Only suggest explicitly labelled registration numbers. Never infer grants from a designation list.
 function parseCertificate(text){
  text=text.replace(/\s+/g,' ').trim();
  if(/authori[sz]ation letter|letter of authori[sz]ation|power of attorney/i.test(text))return null;
  let region, match;
  if(/\b(?:Principal|Supplemental) Register\b/i.test(text)&&/\bRegistered\b/i.test(text)){
   region='US';
   match=text.match(/\bReg(?:istration)?\.? No\.?\s*:?\s*(\d(?:,?\d){5,8})\b/i);
  }else if(/\b(?:EUIPO|European Union Intellectual Property Office)\b/i.test(text)&&/certificate of registration|registration certificate/i.test(text)){
   region='EU';
   match=text.match(/\b(?:registration|trade ?mark|EUTM|certificate) (?:No\.?|number)\s*:?\s*(\d{7,9})\b/i);
  }else if(/\b(?:WIPO|World Intellectual Property Organization)\b/i.test(text)&&/certificate of (?:international )?registration/i.test(text)){
   region='WO';
   match=text.match(/\binternational registration (?:No\.?|number)\s*:?\s*(\d(?:[ ,]?\d){5,7}[A-Z]?)\b/i);
  }
  return match?{region,number:match[1].replace(/[, ]/g,'')}:null;
 }
 async function readCertificate(file){
  const pdf=await import('./assets/pdfjs/build/pdf.min.mjs');
  pdf.GlobalWorkerOptions.workerSrc=new URL('assets/pdfjs/build/pdf.worker.min.mjs',document.baseURI).href;
  const task=pdf.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,useWasm:false});
  try{
   const document=await task.promise;
   const page=await document.getPage(1);
   const content=await page.getTextContent();
   return parseCertificate(content.items.map(item=>item.str).join(' '));
  }finally{
   await task.destroy();
  }
 }
 return {labels,markets,options,jurisdiction,identity,readCertificate};
})();
