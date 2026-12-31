'use strict';
const gov={
  bhumi:['Bihar Bhumi','बिहार भूमि','https://emutation.bihar.gov.in/biharBhumireport/ViewJamabandi',
    'Choose district, circle, Proceed, halka and revenue mauja. Enter the security code only in Bihar Bhumi’s own form below, then select Search.',
    'जिला और अंचल चुनकर Proceed दबाएँ। हल्का, राजस्व मौजा और खोज का विकल्प चुनें। सुरक्षा कोड नीचे बिहार भूमि के अपने फॉर्म में ही भरें और Search दबाएँ।'],
  map:['BhuNaksha','भू नक्शा','https://bhunaksha.bihar.gov.in/index.jsp',
    'Select district, subdivision, circle and mauja. Check the thana, survey, map and sheet before entering the plot number.',
    'जिला, अनुमंडल, अंचल और मौजा चुनें। प्लॉट भरने से पहले थाना, सर्वे, नक्शा और शीट जाँचें।'],
  ror:['RoR · Apna Khata','अपना खाता','https://land.bihar.gov.in/Ror2025/ViewRor.aspx',
    'Choose district, subdivision and circle. Match the revenue thana in the mauja table. Choose a khata, khesra or holder search.',
    'जिला, अनुमंडल और अंचल चुनें। मौजा सूची में राजस्व थाना मिलाएँ। खाता, खेसरा या खाताधारी के नाम से खोजें।']
};
const by=id=>document.getElementById(id),params=new URLSearchParams(location.search);
let active=Object.hasOwn(gov,params.get('service'))?params.get('service'):'bhumi';
let lang=Number(params.get('lang')==='hi'),embedded=parent!==window;
if(embedded)document.body.classList.add('embedded');
by('return').onclick=()=>parent.postMessage({type:'bm-close'},location.origin);
by('language').onclick=()=>{lang=1-lang;show()};
function show(){
  document.documentElement.lang=lang?'hi':'en';
  by('language').textContent=lang?'English':'हिन्दी';
  by('home').textContent=lang?'भूमि खोज':'Land search';
  if(!embedded&&active==='bhumi'){
    by('home').textContent=lang?'जमाबंदी आयात करें':'Import Jamabandi';
    by('home').href='./?service=bhumi';
  }else by('home').href='./';
  by('return').textContent=lang?'वापस':'Back';
  const nav=document.querySelector('nav');
  nav.replaceChildren();
  for(const [id,item] of Object.entries(gov)){
    const button=document.createElement('button');
    button.textContent=item[lang];
    button.setAttribute('aria-pressed',id===active);
    button.onclick=()=>{active=id;show()};
    nav.append(button);
  }
  const item=gov[active];
  by('help').textContent=item[3+lang];
  by('origin').textContent=new URL(item[2]).hostname;
  by('direct').href=item[2];
  by('direct').textContent=lang?'अलग टैब में खोलें ↗':'Open in new tab ↗';
  by('note').textContent=lang?'यदि फॉर्म न खुले तो अलग टैब में खोलें। एक ही टैब में सत्यापन पूरा करें। भूमित्र सुरक्षा कोड नहीं पढ़ता या सहेजता है।':'If a form is unavailable, open it in a new tab and complete the check there. BhuMitra cannot read or save security codes.';
  drawDetails();
  for(const frame of by('views').children)frame.hidden=true;
  let frame=by(active);
  if(!frame){
    frame=document.createElement('iframe');
    frame.id=active;frame.title=item[lang];
    frame.referrerPolicy='no-referrer';
    if(active==='bhumi')frame.addEventListener('load',transfer.newDocument);
    frame.src=item[2];
    by('views').append(frame);
  }
  frame.hidden=false;
  transfer.onShow();
}
addEventListener('message',event=>{
  if(!embedded||event.source!==parent||event.origin!==location.origin||event.data?.type!=='bm-details')return;
  if(!Array.isArray(event.data.fields))return;
  locationFields=event.data.fields.filter(x=>Array.isArray(x)&&x.length===3&&
    [0,1,2,3,10,11,12,13].includes(x[0])&&typeof x[1]==='string'&&typeof x[2]==='string').slice(0,8);
  if(!by('plot').value)by('plot').value=locationFields.find(([id])=>id===3)?.[2]||'';
  drawDetails();
  transfer.display();
});
let locationFields=[];
const translated=([id,label,value])=>[label.split('|')[lang],value];
function drawDetails(){
  if(active==='map')mapView();
  by('details').replaceChildren();
  for(const [name,value] of locationFields.map(translated)){
    const chip=document.createElement('button');
    chip.textContent=name+' · '+value;
    chip.onclick=async()=>{try{await navigator.clipboard.writeText(value);chip.textContent='✓ '+name+' · '+value}catch{prompt(name,value)}};
    by('details').append(chip);
  }
}
function mapView(){
  const label=(id,en,hi)=>by(id).textContent=lang?hi:en;
  label('mapTitle','Find the same plot on BhuNaksha','भू नक्शा पर यही खेसरा खोजें');
  label('mapIntro','The map opens in a separate tab. Keep this checklist here and match the location on the official map. Fill in any survey and sheet details you know.','नक्शा अलग टैब में खुलेगा। नीचे दिए विवरण वहाँ मिलाएँ। सर्वे और शीट की जानकारी हो तो यहाँ भरें।');
  label('surveyLabel','Survey','सर्वे');
  by('survey').options[0].textContent=lang?'चुनें':'Select';
  label('sheetLabel','Sheet no.','शीट संख्या');
  label('plotLabel','Plot no.','खेसरा संख्या');
  by('launch').href=gov.map[2];
  label('launch','Open BhuNaksha ↗','भू नक्शा खोलें ↗');
  label('note','Only the official map displays plot boundaries. These notes last until you close this viewer.','भूखंड की सीमा सरकारी नक्शे पर देखें। यहाँ की टिप्पणियाँ विंडो बंद करने तक रहेंगी।');
  const parts=locationFields.filter(([id])=>![3,10,11].includes(id)).map(translated);
  for(const k of ['survey','sheet','plot']){
    const value=by(k).value.trim();
    if(value)parts.push([by(k+'Label').textContent,value]);
  }
  const lines=parts.map(pair=>pair.join(' · '));
  const box=by('mapChecklist');
  box.replaceChildren();
  for(const line of lines){
    const p=document.createElement('p');p.textContent=line;box.append(p);
  }
  label('copyPlot','Copy plot no.','खेसरा कॉपी करें');
  label('copyMap','Copy all details','पूरा विवरण कॉपी करें');
  by('copyMap').hidden=!lines.length;
  by('copyPlot').hidden=!by('plot').value.trim();
  async function copy(button,value){
    try{await navigator.clipboard.writeText(value);button.textContent=lang?'✓ कॉपी हो गया':'✓ Copied'}
    catch{prompt(button.textContent,value)}
  }
  by('copyMap').onclick=()=>copy(by('copyMap'),lines.join('\n'));
  by('copyPlot').onclick=()=>copy(by('copyPlot'),by('plot').value.trim());
}
for(const id of ['plot','survey','sheet'])by(id).oninput=mapView;
document.addEventListener('DOMContentLoaded',()=>{
  show();
  if(embedded)parent.postMessage({type:'bm-ready'},location.origin);
});
