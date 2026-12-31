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
  for(const frame of by('views').children)frame.hidden=true;
  let frame=by(active);
  if(!frame){
    frame=document.createElement('iframe');
    frame.id=active;frame.title=item[lang];
    frame.referrerPolicy='no-referrer';
    frame.src=item[2];
    by('views').append(frame);
  }
  frame.hidden=false;
}
addEventListener('message',event=>{
  if(!embedded||event.source!==parent||event.origin!==location.origin||event.data?.type!=='bm-details')return;
  by('details').replaceChildren();
  for(const pair of event.data.fields.slice(0,14)){
    const chip=document.createElement('button');
    chip.textContent=pair[0]+' · '+pair[1];
    chip.onclick=async()=>{try{await navigator.clipboard.writeText(pair[1]);chip.textContent='✓ '+pair[0]+' · '+pair[1]}catch{prompt(pair[0],pair[1])}};
    by('details').append(chip);
  }
});
show();
