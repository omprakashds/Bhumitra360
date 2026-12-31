// Static snapshots. Only a shard identifier (never the search text) is needed to retrieve data.
const dataCache = new Map();
function getData(key){
  if(!dataCache.has(key)) dataCache.set(key,(async()=>{
    const response=await fetch(key==='refs'?'references.json':'data/'+key+'.bin');
    if(!response.ok)throw Error('Download unavailable');
    if(key==='refs')return response.json();
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  })().catch(err=>{dataCache.delete(key); throw err}));
  return dataCache.get(key);
}
let directoryData;
async function villageData(){
  if(!directoryData){
    const rows=await getData('villages');
    const names=new Map();
    directoryData=rows.map(([d,c,v,code])=>{
      if(!names.has(d))names.set(d,Land.district(d,districts));
      return {d:names.get(d),c,v,code,place:Land.norm(v),block:Land.norm(c)};
    });
  }
  return directoryData;
}
function villageRows(rows,q,partial=false){
  const circle=Land.norm(q.f1),place=Land.norm(q.f2);
  if(!circle&&!place&&!q.f0)return [];
  return rows.filter(row=>(!q.f0||q.f0===row.d)&&
    (!circle||row.block===circle)&&
    (!place||row.code===place||(partial?row.place.startsWith(place):row.place===place)));
}
function locationHints(){
  const form=$('form'),v=form.elements.f2,c=form.elements.f1;
  if(!v)return;
  c.setAttribute('list','circles');
  form.insertAdjacentHTML('afterend','<datalist id=circles></datalist><div id=hints></div>');
  let generation=0;
  async function refresh(){
    const line=++generation, q=values();
    $('#hints').replaceChildren();
    if(!q.f0 && q.f2.length<2)return;
    try{
      const rows=await villageData();
      if(!form.isConnected||line!==generation)return;
      if(!form.isConnected)return;
      const blocks=new Set(rows.filter(r=>r.d===q.f0).map(r=>r.c));
      $('#circles').innerHTML=[...blocks].sort().map(x=>'<option>'+esc(x)+'</option>').join('');
      if(q.f2.length<2)return;
      const matches=villageRows(rows,q,true);
      matches.sort((a,b)=>a.v.length-b.v.length);
      for(const row of matches.slice(0,5)){
        const pick=document.createElement('button');
        pick.textContent=row.v+' · '+row.c+' · '+row.d+' · LGD '+row.code;
        pick.onclick=()=>{form.elements.f0.value=row.d;c.value=row.c;v.value=row.v;$('#hints').replaceChildren()};
        $('#hints').append(pick);
      }
    }catch{ /* Free text remains available */ }
  }
  form.addEventListener('input',refresh);
}
function coverage(){
  openPanel(t('Search coverage|खोज का दायरा'),'<div class=summary>'+t('Public data snapshot · 31 Dec 2026|सार्वजनिक डेटा · 31 दिसंबर 2026')+'</div>'+
    '<article><b>48,927 · '+t('Village directory|ग्राम निर्देशिका')+'</b><p>'+t('All 38 Bihar districts. Search by English village name or LGD code. A subdistrict may differ from a revenue circle. Confirm the survey mauja.|बिहार के 38 जिले। अंग्रेज़ी ग्राम नाम या LGD कोड खोजें। उपजिला और राजस्व अंचल अलग हो सकते हैं। मौजा जाँचें।')+'</p>'+
    '<a href="https://lgdirectory.gov.in/" target=_blank rel=noreferrer>Local Government Directory, Government of India '+i('out')+'</a><a href="https://github.com/vanga/india-local-government-directory" target=_blank rel=noreferrer>LGD export · 25 May 2026</a></article>'+
    '<article><b>335,814 · '+t('Patna High Court CNRs|पटना उच्च न्यायालय सीएनआर')+'</b><p>'+t('Exact CNR lookup for decision dates in 2024–26 through 24 Dec 2026. Partial archive of all case types. No party list or live case status.|24 दिसंबर 2026 तक 2024–26 के निर्णय की तारीख खोजें। सभी प्रकार के मामलों का आंशिक संग्रह। पक्षकार सूची या वर्तमान स्थिति शामिल नहीं है।')+'</p><a href="https://registry.opendata.aws/indian-high-court-judgments/" target=_blank rel=noreferrer>Indian High Court Judgments · Dattam Labs '+i('out')+'</a><p class=small>CC BY 4.0 · Accessed 31 Dec 2026. Filtered by court and year. Only identifiers and dates retained.</p><a href="https://creativecommons.org/licenses/by/4.0/" target=_blank rel=noreferrer>CC BY 4.0</a></article>'+
    '<article><b>'+t('Selected official references|चुनिंदा सरकारी संदर्भ')+'</b><p>'+t('107 district notices and 14 judgments. Coverage varies by district. These references can mention a location or a number in an argument. Check the original and later orders. Jamabandi, deeds, names and mutation status require portal checks.|107 जिला नोटिस और 14 निर्णय। कवरेज सीमित है। तर्क में भी स्थान या संख्या का उल्लेख हो सकता है। मूल व बाद के आदेश जाँचें। जमाबंदी, केवाला, नाम व दाखिल खारिज के लिए पोर्टल पर जाँच करें।')+'</p></article>');
}
function copyDetail(button){
  const value=button.dataset.value;
  if(!navigator.clipboard)return window.prompt(t('Copy|कॉपी करें'),value);
  navigator.clipboard.writeText(value).then(()=>button.textContent='✓ '+value).catch(()=>window.prompt(t('Copy|कॉपी करें'),value));
}
function publicResults(r){
  if(r.sample)return '';
  const chips=Object.entries(r.data).filter(([,v])=>v).map(([k,v])=>'<button type=button class=chip data-value="'+esc(v)+'" onclick="copyDetail(this)">'+esc(v)+'</button>').join('');
  return '<div class="row actions noPrint"><span class=small>'+t('Tap to copy|कॉपी करें')+'</span>'+chips+'</div><div id=instant aria-live=polite><div id=cnr></div><div id=locality></div><div id=records></div></div>';
}
async function loadPublic(q){
  const cnr=$('#cnr'),locality=$('#locality'),records=$('#records');
  if(!records)return;
  const pending=t('Checking public index…|सार्वजनिक सूची जाँची जा रही है…');
  const failed=t('Index unavailable. Retry or use the official portal below.|सूची उपलब्ध नहीं है। फिर प्रयास करें या नीचे दिए पोर्टल पर जाएँ।');
  const id=Land.digits(q.f9).replace(/[-\s]/g,'').toUpperCase();
  if(/^BRHC01\d{10}$/.test(id)){
    cnr.textContent=pending;
    getData('case-'+id.at(-5)).then(index=>{
      const dates=index[id.slice(6)];
      cnr.innerHTML='<div class=response><strong>'+t('Patna High Court · CNR|पटना उच्च न्यायालय · सीएनआर')+'</strong><p>'+esc(id)+' · '+(dates?t('Decision date(s) |निर्णय तिथि ')+esc(dates.join(', ')):t('No date in this snapshot|इस सूची में तारीख नहीं मिली'))+'</p><p class=small>'+t('2024–26 archive only. Confirm the order, case status and property details on the official portal.|केवल 2024–26 का संग्रह। आदेश, स्थिति और संपत्ति का विवरण पोर्टल पर जाँचें।')+'</p></div>';
    }).catch(()=>cnr.textContent=failed);
  }
  if(q.f0||q.f1||q.f2){
    locality.textContent=pending;
    villageData().then(rows=>{
      const hits=villageRows(rows,q);
      locality.innerHTML='<div class=response><strong>'+t('Village directory|ग्राम निर्देशिका')+' · '+hits.length+'</strong><p class=small>'+t('LGD village ≠ revenue plot. Check the mauja separately.|LGD गाँव और राजस्व भूखंड अलग हैं। मौजा जाँचें।')+'</p>'+
        (hits.length?'<details '+(hits.length<=3?'open':'')+'><summary>'+t('Show locations|स्थान देखें')+'</summary>'+hits.slice(0,20).map(h=>'<p>'+esc([h.v,h.c,h.d].join(' · '))+' · LGD '+esc(h.code)+'</p>').join('')+(hits.length>20?'<p>'+t('First 20 shown. Add the village or circle to narrow results.|पहले 20 परिणाम। ग्राम या अंचल भरें।')+'</p>':'')+'</details>':'<p>'+t('No exact location. Check English spelling or enter the LGD code.|सटीक स्थान नहीं मिला। अंग्रेज़ी नाम या LGD कोड डालें।')+'</p>')+'</div>';
    }).catch(()=>locality.textContent=failed);
  }
  records.textContent=pending;
  try{
    const rows=Land.match(await getData('refs'),q);
    records.innerHTML='<div class=response><strong>'+t('Selected public references|चुनिंदा सार्वजनिक संदर्भ')+' · '+rows.length+'</strong><p class=small>'+t('Limited snapshot. A mention alone does not prove a match. Verify the district, circle, survey and plot. Disputes may exist even when no results appear.|सीमित सूची। सिर्फ उल्लेख पर्याप्त नहीं। जिला, अंचल, सर्वे और प्लॉट जाँचें। परिणाम न मिलने पर भी विवाद संभव है।')+'</p>'+
      (rows.length?rows.map(({r,keys,exact})=>'<div class=cite><span class=small>'+t(r.plot?'Patna High Court|पटना उच्च न्यायालय':'District notice|जिला नोटिस')+' · '+esc(r.date)+'</span><a target=_blank rel=noreferrer href="'+esc(r.url)+'">'+esc(r.ref)+' '+i('out')+'</a>'+esc([r.district,r.village.replaceAll(';',', '),r.khata&&t('Khata |खाता ')+r.khata,r.plot&&t('Plot |खेसरा ')+r.plot,r.survey].filter(Boolean).join(' · '))+'<p class=small>'+t(exact?'Matching fields · |मिलते विवरण · ':'Location only · |केवल स्थान · ')+keys.map(k=>t(fields[k.slice(1)])).join(', ')+'</p></div>').join(''):'<p>'+t('No reference in this selection. Continue on the official portals.|इस सूची में संदर्भ नहीं मिला। सरकारी पोर्टल पर जाँच करें।')+'</p>')+'</div>';
  }catch{records.textContent=failed}
}
