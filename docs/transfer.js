// Inside the BhuMitra official viewer. Cross-origin reports are never read by the site.
const transfer=(()=>{
  const root=by('transfer'),origin=new URL(gov.bhumi[2]).origin;
  const tr=(en,hi)=>lang?hi:en;
  let generation=0,installed=false,watching=true,automatic=[],pasted=[],more=false,manualMore=false;
  let mode='automatic',error=false,busy=false;
  const send=on=>by('bhumi')?.contentWindow?.postMessage({type:'bm-jam-watch',on,generation},origin);
  function node(tag,text,cls){
    const elem=document.createElement(tag);
    if(text)elem.textContent=text;
    if(cls)elem.className=cls;
    return elem;
  }
  function fieldList(row){
    const list=node('dl');
    for(const [id,value] of Object.entries(row)){
      const group=node('div');
      group.append(node('dt',Jamabandi.labels[id][lang]),node('dd',value));
      list.append(group);
    }
    return list;
  }
  function renderRows(){
    const rows=mode==='paste'?pasted:automatic;
    const box=by('jamRows');
    box.replaceChildren();
    by('jamReview').hidden=!rows.length;
    by('jamWarning').hidden=!rows.length;
    by('jamReview').textContent=tr('Review results','परिणाम देखें')+' ('+rows.length+')';
    if(!rows.length){by('jamList').hidden=true;return}
    const q=Object.fromEntries(locationFields.map(([id,,value])=>['f'+id,value]));
    for(const row of rows){
      const card=node('article');
      card.append(fieldList(row));
      const changes=Jamabandi.differences(q,row);
      if(changes.length){
        card.append(node('p',tr('Different from your search. Check ','खोज से विवरण अलग हैं। जाँचें — ')+
          changes.map(k=>Jamabandi.labels[k][lang]).join(', '),'jamMismatch'));
      }else{
        const add=node('button',tr('Add to report','रिपोर्ट में जोड़ें'),'addJam');
        add.onclick=()=>{
          if(busy)return;
          busy=true;
          parent.postMessage({type:'bm-jam-select',record:row,method:mode},location.origin);
        };
        card.append(add);
      }
      box.append(card);
    }
    by('jamWarning').textContent=tr(
      'Check district, mauja and thana first. Results can omit location details. Only your selected row goes into the report.',
      'पहले जिला, मौजा और थाना मिलाएँ। सूची में स्थान का विवरण छूट सकता है। सिर्फ चुनी हुई पंक्ति रिपोर्ट में जाएगी।');
    if(mode==='paste'?manualMore:more)by('jamWarning').textContent+=' '+tr('Showing the first 100 rows. Narrow the search for more.','पहली 100 पंक्तियाँ हैं। आगे के लिए खोज सीमित करें।');
  }
  function display(){
    root.hidden=active!=='bhumi'||!embedded;
    if(root.hidden)return;
    by('jamState').textContent=installed?(watching?
      tr('Auto transfer on','स्वतः आयात चालू'):tr('Auto transfer off','स्वतः आयात बंद')):
      tr('Jamabandi results','जमाबंदी के परिणाम');
    by('jamStatus').textContent=automatic.length?
      tr('Received ','प्राप्त पंक्तियाँ ')+automatic.length+tr(' result rows',''):
      (installed&&watching?tr('Waiting for a results table','परिणाम सूची की प्रतीक्षा है'):tr('Use the add-on or paste the table','ऐड-ऑन या पेस्ट से आयात करें'));
    by('jamToggle').hidden=!installed;
    by('jamToggle').textContent=watching?tr('Pause','रोकें'):tr('Enable','चालू करें');
    by('jamSetup').hidden=installed;
    by('jamSetup').textContent=tr('Set up auto transfer','स्वतः आयात सेट करें');
    by('jamGuide').textContent=tr(
      'Desktop Chrome or Edge only. Download and unzip the add-on. Open chrome://extensions or edge://extensions, enable Developer mode, choose Load unpacked and select the folder containing manifest.json. Reload BhuMitra. Search in the embedded form. The add-on sends visible result rows to this viewer on your device. No passwords, security codes or cookies are needed by the add-on.',
      'कंप्यूटर पर Chrome या Edge में ZIP डाउनलोड करके खोलें। chrome://extensions या edge://extensions में Developer mode चालू करें। Load unpacked से manifest.json वाला फ़ोल्डर चुनें और भूमित्र रीफ़्रेश करें। नीचे के फॉर्म में खोजें। ऐड-ऑन दिखने वाली पंक्तियाँ इसी डिवाइस पर भूमित्र को देता है। इसे पासवर्ड, कुकी या सुरक्षा कोड की ज़रूरत नहीं है।');
    by('jamZip').textContent=tr('Download add-on (.zip)','ऐड-ऑन डाउनलोड करें (.zip)');
    by('jamSource').textContent=tr('View source ↗','कोड देखें ↗');
    by('jamPaste').textContent=tr('Paste results','परिणाम पेस्ट करें');
    by('jamInstructions').textContent=tr(
      'Copy the results table including column headings. Paste here to extract rows automatically. Do not paste security codes or the search form.',
      'शीर्षक सहित परिणाम तालिका कॉपी करके यहाँ पेस्ट करें। पंक्तियाँ अपने आप भरेंगी। सुरक्षा कोड या खोज फॉर्म पेस्ट न करें।');
    by('jamInput').placeholder=tr('Paste the table or one labelled record here','तालिका या एक रिकॉर्ड का विवरण यहाँ पेस्ट करें');
    by('jamInput').setAttribute('aria-label',tr('Jamabandi table','जमाबंदी तालिका'));
    by('jamProcess').hidden=!by('jamInput').value.trim();
    by('jamProcess').textContent=tr('Read results','परिणाम पढ़ें');
    by('jamClear').textContent=tr('Clear pasted rows','पेस्ट की पंक्तियाँ हटाएँ');
    by('jamError').textContent=error?tr(
      'No valid Jamabandi rows. Include headings and one or more rows, or paste one record with one labelled field per line.',
      'जमाबंदी नहीं मिली। कॉलम के शीर्षक और पंक्तियाँ साथ पेस्ट करें या एक रिकॉर्ड का हर लेबल और विवरण अलग लाइन में दें।'):'';
    by('jamAuto').hidden=!(automatic.length&&mode==='paste');
    by('jamAuto').textContent=tr('Show automatic results','स्वतः मिले परिणाम देखें');
    by('jamClose').textContent=tr('Hide results','परिणाम छिपाएँ');
    renderRows();
  }
  function expand(){
    by('jamList').hidden=false;
    by('jamList').scrollIntoView({block:'nearest'});
  }
  by('jamReview').onclick=expand;
  by('jamClose').onclick=()=>{by('jamList').hidden=true};
  by('jamSetup').onclick=()=>{by('jamInstall').hidden=!by('jamInstall').hidden};
  by('jamToggle').onclick=()=>{
    watching=!watching;
    automatic=[];
    send(watching);
    display();
  };
  by('jamAuto').onclick=()=>{mode='automatic';display();expand()};
  by('jamPaste').onclick=()=>{
    by('jamManual').hidden=!by('jamManual').hidden;
    if(!by('jamManual').hidden){
      by('jamInput').focus();
      if(pasted.length){mode='paste';display();expand()}
    }
  };
  function readPaste(value){
    const rows=Jamabandi.parse(value);
    pasted=rows.slice(0,Jamabandi.limit);
    manualMore=rows.length>Jamabandi.limit;
    error=!pasted.length;
    by('jamInput').value='';
    mode='paste';
    display();
    if(!error)expand();
  }
  by('jamInput').onpaste=e=>{
    if(!e.clipboardData)return;
    e.preventDefault();
    readPaste(e.clipboardData.getData('text/plain'));
  };
  by('jamInput').oninput=()=>{by('jamProcess').hidden=!by('jamInput').value.trim()};
  by('jamProcess').onclick=()=>{if(by('jamInput').value.trim())readPaste(by('jamInput').value)};
  by('jamClear').onclick=()=>{
    pasted=[];mode='automatic';error=false;
    by('jamInput').value='';display();
  };
  window.addEventListener('message',event=>{
    if(!embedded)return;
    if(event.origin===location.origin&&event.source===parent&&event.data?.type==='bm-jam-conflict'){
      busy=false;
      by('jamWarning').textContent=tr('This row conflicts with the report. Check the search fields or start a new report.','यह पंक्ति रिपोर्ट से मेल नहीं खाती। खोज के विवरण जाँचें या नई रिपोर्ट शुरू करें।');
      by('jamWarning').scrollIntoView({block:'nearest'});
      return;
    }
    const frame=by('bhumi');
    if(!frame||event.source!==frame.contentWindow||event.origin!==origin)return;
    const data=event.data;
    if(data?.type==='bm-jam-available'){
      installed=true;
      by('jamInstall').hidden=true;
      automatic=[];
      display();
      send(watching&&active==='bhumi');
    }
    if(!installed||!watching||active!=='bhumi'||data?.type!=='bm-jam-rows'||data.generation!==generation||
       !Array.isArray(data.rows)||data.rows.length>Jamabandi.limit)return;
    automatic=data.rows.map(Jamabandi.sanitize).filter(Boolean);
    more=data.more===true;
    if(automatic.length&&mode!=='paste')by('jamList').hidden=false;
    display();
  });
  function newDocument(){
    // A navigation may replace the list entirely. Never retain rows across documents.
    generation++;
    automatic=[];
    installed=false;
    display();
    by('bhumi').contentWindow.postMessage({type:'bm-jam-ping'},origin);
  }
  function onShow(){
    if(installed)send(watching&&active==='bhumi');
    display();
  }
  return {onShow,display,newDocument};
})();
