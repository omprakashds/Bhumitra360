// Static snapshots. Only a shard identifier (never the search text) is needed to retrieve data.
const dataCache = new Map();
function getData(key){
  if(!dataCache.has(key)) dataCache.set(key,(async()=>{
    const response=await fetch(key==='refs'?'references.json':'data/'+key+'.bin'+(key==='revenue'?'?v=3.0.1':''));
    if(!response.ok)throw Error('Download unavailable');
    if(key==='refs')return response.json();
    return new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
  })().catch(err=>{dataCache.delete(key); throw err}));
  return dataCache.get(key);
}
let directoryData;
async function villageData(){
  if(!directoryData)directoryData=Revenue.expand(await getData('revenue'),districts);
  return directoryData;
}
const serviceIds={0:'bhumi',1:'map',10:'ror'};
function portalAction(url,fromReport){
  const id=serviceIds[sources.findIndex(item=>item[2]===url)];
  return id?' onclick="if(!event.ctrlKey&&!event.metaKey&&!event.shiftKey){showOfficial(\''+id+'\','+fromReport+');return false}"':'';
}
function officialLinks(fromReport){
  return '<div class="services noPrint"><strong>'+t('Official records|सरकारी अभिलेख')+'</strong>'+
    [0,10,1].map(j=>'<button type=button onclick="showOfficial(\''+serviceIds[j]+'\','+fromReport+')">'+i(sources[j][3])+t(sources[j][0])+i('arrow')+'</button>').join('')+'</div>';
}
function showOfficial(id,fromReport=false){
  const original=fromReport?structuredClone(current):{data:values(),tab,notes:{},status:{}};
  const data=original.data;
  const details=[0,13,1,2,12,3,10,11].filter(j=>data['f'+j]).map(j=>[j,fields[j],String(data['f'+j])]);
  const modal=document.createElement('dialog'),frame=document.createElement('iframe');
  modal.className='official';
  modal.setAttribute('aria-label',t('Official records|सरकारी अभिलेख'));
  frame.title=t('Bihar land records|बिहार भूमि अभिलेख');
  frame.src='official.html?v=3.1.0&service='+id+'&lang='+(hi?'hi':'en');
  frame.referrerPolicy='no-referrer';
  const send=()=>frame.contentWindow?.postMessage({type:'bm-details',fields:details},location.origin);
  function receive(event){
    if(!modal.open||event.origin!==location.origin||event.source!==frame.contentWindow)return;
    if(event.data?.type==='bm-jam-select'){
      const next=Jamabandi.merge(original,event.data.record,event.data.method,new Date().toISOString());
      if(!next){
        frame.contentWindow.postMessage({type:'bm-jam-conflict'},location.origin);
        return;
      }
      modal.close();
      report(next);
      return;
    }
    if(event.data?.type==='bm-close')modal.close();
    if(event.data?.type==='bm-ready')send();
  }
  window.addEventListener('message',receive);
  frame.onload=send;
  modal.onclose=()=>{window.removeEventListener('message',receive);modal.remove()};
  modal.append(frame);
  document.body.append(modal);
  modal.showModal();
}
function chooseRow(row){
  const form=$('form');
  for(const [k,v] of Object.entries(Revenue.query(row)))form.elements[k].value=v;
  form.querySelector('input').setCustomValidity('');
  form.dispatchEvent(new Event('restore'));
}
function showRows(box,items,onPick){
  box.replaceChildren();
  for(const row of items){
    const button=document.createElement('button');
    button.type='button';
    button.innerHTML='<span><b>'+esc(row.v)+'</b><small>'+esc([row.circle,row.division,row.d].join(' · '))+'</small></span><strong>'+t('Thana |थाना ')+esc(row.thana)+'</strong>';
    button.onclick=()=>onPick(row);
    box.append(button);
  }
}
async function maujaPicker(){
  const q=values();
  openPanel(t('Choose revenue mauja|राजस्व मौजा चुनें'),
    '<p>'+t('Search by revenue thana number or name. English typing suggests similar Hindi names. Confirm the exact entry.|मौजा या राजस्व थाना संख्या भरें। अंग्रेज़ी में लिखने पर मिलते-जुलते हिन्दी नाम दिखेंगे। सही प्रविष्टि चुनें।')+'</p>'+
    '<div class="filters">'+[0,13,1,2,12].map((k,j)=>'<label>'+t(fields[k])+(j<3?'<select id=p'+k+'></select>':'<input id=p'+k+' maxlength=100 placeholder="'+(k===2?'जैसे नारायणपुर':'0042')+'">')+'</label>').join('')+
    '<button class=outline id=clearPlace>'+t('Reset|हटाएँ')+'</button></div><div class="row between"><span id=total role=status class=small>'+t('Loading…|लोड हो रहा है…')+'</span><button class=link onclick="showOfficial(\'ror\')">'+t('Check live RoR|अपना खाता देखें')+i('arrow')+'</button></div><div id=choices></div><button class=outline id=more hidden>'+t('Show more|और देखें')+'</button>');
  const box=$('#choices'),total=$('#total');
  try{
    const rows=await villageData();
    if(!box.isConnected)return;
    const d=$('#p0'),div=$('#p13'),c=$('#p1'),v=$('#p2'),th=$('#p12'),more=$('#more');
    function fill(select,items,initial='',label=x=>x){
      select.replaceChildren(new Option(t('All|सभी'),''));
      for(const item of items)select.add(new Option(label(item),item));
      if(items.includes(initial))select.value=initial;
    }
    const unique=(list,k)=>[...new Set(list.map(row=>row[k]))].sort((a,b)=>a.localeCompare(b,'hi'));
    let matches,limit=50;
    function draw(){
      showRows(box,matches.slice(0,limit),row=>{chooseRow(row);D.close()});
      more.hidden=matches.length<=limit;
      total.textContent=matches.length?Math.min(limit,matches.length)+' / '+matches.length+' '+t('maujas|मौजे'):t('No match in this list. Try RoR or enter your details manually.|सूची में मिलान नहीं मिला। अपना खाता देखें या विवरण खुद भरें।');
    }
    function filter(){
      limit=50;
      const base=rows.filter(r=>(!d.value||r.d===d.value)&&(!div.value||r.division===div.value)&&(!c.value||r.circle===c.value));
      const name=Revenue.key(v.value),number=Revenue.thana(th.value);
      const hint=Revenue.suggestionKey(name);
      matches=base.filter(r=>(!name||r.place.includes(name)||Revenue.resembles(r,hint))&&(!number||r.numberKey.startsWith(number)));
      if(number||name){
        const rank=r=>Number(!!number&&number===r.numberKey)*2+Number(!!name&&name===r.place);
        matches.sort((a,b)=>rank(b)-rank(a));
      }
      draw();
    }
    function circles(initial=''){
      const scope=rows.filter(r=>r.d===d.value&&(!div.value||r.division===div.value));
      const found=scope.find(r=>r.circle===initial);
      fill(c,unique(scope,'circle'),found?.circle);
      c.disabled=!d.value;
      filter();
    }
    function changeDistrict(division='',initial=''){
      fill(div,unique(rows.filter(r=>r.d===d.value),'division'),division);
      div.disabled=!d.value;
      circles(initial);
    }
    fill(d,districts,q.f0,x=>hi?Revenue.districtLabels[districts.indexOf(x)]:x);
    v.value=q.f2||'';th.value=q.f12||'';
    changeDistrict(q.f13,q.f1);
    function resetSearch(){v.value='';th.value=''}
    d.onchange=()=>{if(c.value||div.value)resetSearch();changeDistrict()};
    div.onchange=()=>{if(c.value)resetSearch();circles()};
    c.onchange=filter;
    v.oninput=th.oninput=filter;
    $('#clearPlace').onclick=()=>{d.value='';resetSearch();d.onchange()};
    more.onclick=()=>{limit+=50;draw()};
  }catch{total.textContent=t('Directory unavailable. Use live RoR or type the details.|सूची उपलब्ध नहीं है। अपना खाता देखें या विवरण भरें।')}
}
function locationHints(){
  const form=$('form'),v=form.elements.f2,c=form.elements.f1;
  if(!v)return;
  form.classList.add('landForm');
  form.insertAdjacentHTML('beforebegin','<div class="row between pickRow"><button class=link onclick="maujaPicker()">'+i('pin')+t('Choose revenue mauja|राजस्व मौजा चुनें')+i('arrow')+'</button><span class=small id=division></span></div>');
  v.parentElement.insertAdjacentHTML('afterend','<label>'+t(fields[12])+'<input name=f12 maxlength=20 placeholder="e.g. 0042"></label><input type=hidden name=f13>');
  c.setAttribute('list','circles');
  form.insertAdjacentHTML('afterend','<datalist id=circles></datalist><div id=hints></div>');
  const {f0:d,f12:th,f13:div}=form.elements;
  let generation=0;
  async function refresh(suggest){
    const line=++generation,q=values();
    $('#hints').replaceChildren();
    $('#division').textContent=q.f13?t(fields[13])+' · '+q.f13:'';
    if(!q.f0&&!q.f2&&!q.f12){$('#circles').replaceChildren();return}
    try{
      const rows=await villageData();
      if(!form.isConnected||line!==generation)return;
      const blocks=new Set(rows.filter(r=>r.d===q.f0).map(r=>r.circle));
      $('#circles').innerHTML=[...blocks].sort().map(x=>'<option>'+esc(x)+'</option>').join('');
      if(!suggest||(!q.f2&&!q.f12))return;
      const matches=Revenue.matching(rows,q,true);
      const number=Revenue.thana(q.f12),name=Revenue.key(q.f2);
      const rank=r=>Number(!!number&&r.numberKey===number)*2+Number(!!name&&r.place===name);
      matches.sort((a,b)=>rank(b)-rank(a)||a.v.length-b.v.length);
      showRows($('#hints'),matches.slice(0,5),chooseRow);
      if(matches.length&&Revenue.suggestionKey(name)){
        const hint=document.createElement('span');
        hint.className='small';
        hint.textContent=t('Similar names · Choose the exact mauja and thana|मिलते-जुलते नाम · सही मौजा और थाना चुनें');
        $('#hints').prepend(hint);
      }
    }catch{ /* The form also accepts manual entries. */ }
  }
  form.addEventListener('restore',()=>refresh(false));
  form.addEventListener('input',e=>{
    if(![v,th,d,c].includes(e.target)){$('#hints').replaceChildren();generation++;return}
    if(e.target===d){if(div.value||c.value){c.value='';v.value='';th.value=''}div.value=''}
    if(e.target===c&&div.value){div.value='';v.value='';th.value=''}
    if(e.target===v&&div.value){div.value='';th.value=''}
    if(e.target===th&&div.value){div.value='';v.value=''}
    refresh(true);
  });
}
function coverage(){
  openPanel(t('Search coverage|खोज का दायरा'),'<div class=summary>'+t('Public data snapshot · 31 Dec 2026|सार्वजनिक डेटा · 31 दिसंबर 2026')+'</div>'+
    '<article><b id=revenueCount>'+t('Revenue maujas|राजस्व मौजे')+'</b><p>'+t('Apna Khata directory by district, subdivision, anchal, mauja and revenue thana number. Some circles or spellings may be missing. Verify the location in the current RoR before searching for a plot.|अपना खाता की सूची में जिला, अनुमंडल, अंचल, मौजा और राजस्व थाना संख्या देखें। कुछ अंचल या नाम छूट सकते हैं। खेसरा खोजने से पहले अपना खाता में जाँचें।')+'</p>'+
    '<a href="https://land.bihar.gov.in/Ror2025/ViewRor.aspx" target=_blank rel=noreferrer>RoR Bihar · अपना खाता '+i('out')+'</a></article>'+
    '<article><b>335,814 · '+t('Patna High Court CNRs|पटना उच्च न्यायालय सीएनआर')+'</b><p>'+t('Exact CNR lookup for decision dates in 2024–26 through 24 Dec 2026. Partial archive of all case types. No party list or live case status.|24 दिसंबर 2026 तक 2024–26 के निर्णय की तारीख खोजें। सभी प्रकार के मामलों का आंशिक संग्रह। पक्षकार सूची या वर्तमान स्थिति शामिल नहीं है।')+'</p><a href="https://registry.opendata.aws/indian-high-court-judgments/" target=_blank rel=noreferrer>Indian High Court Judgments · Dattam Labs '+i('out')+'</a><p class=small>CC BY 4.0 · Accessed 31 Dec 2026. Filtered by court and year. Only identifiers and dates retained.</p><a href="https://creativecommons.org/licenses/by/4.0/" target=_blank rel=noreferrer>CC BY 4.0</a></article>'+
    '<article><b>'+t('Selected official references|चुनिंदा सरकारी संदर्भ')+'</b><p>'+t('107 district notices and 14 judgments. Coverage varies by district. These references can mention a location or a number in an argument. Check the original and later orders. Jamabandi, deeds, names and mutation status require portal checks.|107 जिला नोटिस और 14 निर्णय। कवरेज सीमित है। तर्क में भी स्थान या संख्या का उल्लेख हो सकता है। मूल व बाद के आदेश जाँचें। जमाबंदी, केवाला, नाम व दाखिल खारिज के लिए पोर्टल पर जाँच करें।')+'</p></article>');
  const counter=$('#revenueCount');
  villageData().then(rows=>counter.textContent=rows.length.toLocaleString('en-IN')+' '+t('revenue entries|राजस्व प्रविष्टियाँ')+' · '+new Set(rows.map(r=>r.d)).size+' '+t('districts|जिले')).catch(()=>{});
}
function copyDetail(button){
  const value=button.dataset.value;
  if(!navigator.clipboard)return window.prompt(t('Copy|कॉपी करें'),value);
  navigator.clipboard.writeText(value).then(()=>button.textContent='✓ '+value).catch(()=>window.prompt(t('Copy|कॉपी करें'),value));
}
function publicResults(r){
  if(r.sample)return '';
  const chips=Object.entries(r.data).filter(([,v])=>v).map(([k,v])=>'<button type=button class=chip data-value="'+esc(v)+'" onclick="copyDetail(this)">'+esc(v)+'</button>').join('');
  return officialLinks(true)+'<div class="row actions noPrint"><span class=small>'+t('Tap to copy|कॉपी करें')+'</span>'+chips+'</div><div id=instant aria-live=polite><div id=cnr></div><div id=locality></div><div id=records></div></div>';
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
  if(q.f0||q.f1||q.f2||q.f12||q.f13){
    locality.textContent=pending;
    villageData().then(rows=>{
      const hits=Revenue.matching(rows,q);
      locality.innerHTML='<div class=response><strong>'+t('RoR · Revenue mauja|अपना खाता · राजस्व मौजा')+' · '+hits.length+'</strong><p class=small>'+t('Check the revenue thana and circle before selecting your land record.|जमीन का रिकॉर्ड चुनने से पहले राजस्व थाना और अंचल मिलाएँ।')+'</p>'+
        (hits.length?'<details '+(hits.length<=3?'open':'')+'><summary>'+t('Show locations|स्थान देखें')+'</summary>'+hits.slice(0,20).map(h=>'<p>'+esc(Revenue.info(h))+'</p>').join('')+(hits.length>20?'<p>'+t('First 20 shown. Narrow your search in the mauja picker.|पहले 20 परिणाम दिखाए गए हैं। मौजा सूची में और विवरण चुनें।')+'</p>':'')+'</details>':'<p>'+t('No exact match in this snapshot. Try the Hindi spelling or check the current RoR.|इस सूची में सही मिलान नहीं मिला। हिन्दी नाम से खोजें या अपना खाता में देखें।')+'</p>')+'</div>';
    }).catch(()=>locality.textContent=failed);
  }
  records.textContent=pending;
  try{
    const rows=Land.match(await getData('refs'),q);
    records.innerHTML='<div class=response><strong>'+t('Selected public references|चुनिंदा सार्वजनिक संदर्भ')+' · '+rows.length+'</strong><p class=small>'+t('Limited snapshot. A mention alone does not prove a match. Verify the district, circle, survey and plot. Disputes may exist even when no results appear.|सीमित सूची। सिर्फ उल्लेख पर्याप्त नहीं। जिला, अंचल, सर्वे और प्लॉट जाँचें। परिणाम न मिलने पर भी विवाद संभव है।')+'</p>'+
      (rows.length?rows.map(({r,keys,exact})=>'<div class=cite><span class=small>'+t(r.plot?'Patna High Court|पटना उच्च न्यायालय':'District notice|जिला नोटिस')+' · '+esc(r.date)+'</span><a target=_blank rel=noreferrer href="'+esc(r.url)+'">'+esc(r.ref)+' '+i('out')+'</a>'+esc([r.district,r.village.replaceAll(';',', '),r.khata&&t('Khata |खाता ')+r.khata,r.plot&&t('Plot |खेसरा ')+r.plot,r.survey].filter(Boolean).join(' · '))+'<p class=small>'+t(exact?'Matching fields · |मिलते विवरण · ':'Location only · |केवल स्थान · ')+keys.map(k=>t(fields[k.slice(1)])).join(', ')+'</p></div>').join(''):'<p>'+t('No reference in this selection. Continue on the official portals.|इस सूची में संदर्भ नहीं मिला। सरकारी पोर्टल पर जाँच करें।')+'</p>')+'</div>';
  }catch{records.textContent=failed}
}
