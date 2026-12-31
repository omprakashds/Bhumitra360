// Lazy-load recognition tools only when a file needs them. No document upload.
const scanner=(()=>{
  const base='https://cdn.jsdelivr.net/npm/';
  const pdfBase=base+'pdfjs-dist@5.6.205/';
  let session;
  const string=(en,hindi)=>hi?hindi:en;
  function end(){
    if(session)session.cancel();
    session=null;
  }
  function open(court=false){
    end();
    const example=court?t('Try sample order|नमूना आदेश'):t('Try sample image|नमूना चित्र');
    openPanel(t(court?'Analyse a court order|आदेश का विश्लेषण':'Scan a land document|भूमि दस्तावेज़ स्कैन करें'),
      '<p>'+t('Choose a clear printed document or paste text. PDF text is read first. Photos and scanned pages use Hindi and English OCR.|साफ छपा दस्तावेज़ चुनें या टेक्स्ट पेस्ट करें। पहले PDF का टेक्स्ट पढ़ा जाएगा। फोटो और स्कैन पन्नों पर हिंदी व अंग्रेज़ी OCR चलेगा।')+'</p>'+
      '<div class=drop><label class="outline pick">'+i('doc')+t('Choose PDF, photo or TXT|PDF, फोटो या TXT चुनें')+'<input type=file id=upload accept=".pdf,.txt,image/jpeg,image/png,image/webp"></label>'+
      '<div class="row between"><label>'+t('First PDF page|पहला PDF पृष्ठ')+'<input id=startPage type=number value=1 min=1 step=1></label><label>'+t('OCR language|OCR भाषा')+'<select id=ocrLang><option value="eng+hin">English + हिंदी</option><option value=eng>English</option><option value=hin>हिंदी</option></select></label></div>'+
      '<label class=row><input id=force type=checkbox>'+t('Use OCR even on text PDFs|टेक्स्ट PDF पर भी OCR करें')+'</label></div>'+
      '<div class="row between actions"><button class=link id=demo>'+example+'</button><button class=link id=stop hidden>'+t('Cancel scan|स्कैन रोकें')+'</button></div>'+
      '<p class=small>'+t('Up to 20 MB, 12 PDF pages at a time. Processing stays on this device. Reader and language files download from jsDelivr. Handwriting and old fonts may fail.|20 MB तक, एक बार में 12 पृष्ठ। दस्तावेज़ इसी डिवाइस पर पढ़े जाते हैं। रीडर और भाषा फ़ाइलें jsDelivr से आती हैं। लिखावट और पुराने फॉन्ट गलत पढ़े जा सकते हैं।')+'</p>'+
      '<p role=status id=progress></p><label>'+t('Review or paste text|टेक्स्ट जाँचें या पेस्ट करें')+'<textarea id=raw maxlength=500000 placeholder="'+t('Paste the document here…|दस्तावेज़ यहाँ पेस्ट करें…')+'"></textarea></label>'+
      '<button class=primary id=review>'+t('Analyse text|टेक्स्ट जाँचें')+'</button><div id=analysis></div>');
    $('#upload').onchange=e=>{const f=e.target.files[0];if(f)read(f);e.target.value=''};
    $('#stop').onclick=()=>{end();busy(false);$('#progress').textContent=t('Stopped|रोक दिया गया')};
    $('#demo').onclick=()=>{
      if(court){
        $('#raw').value='FICTIONAL EXAMPLE\nCWJC No. 98765 of 2026\nDistrict: Patna\nMauza: Examplepur\nKhata No. 125, Plot No. 602.\nThe petitioner sought an interim stay. The request for stay is rejected. The petition is disposed of on 10-04-2026.';
        $('#progress').textContent=t('Fictional text for practice|अभ्यास हेतु काल्पनिक टेक्स्ट');
        analyse();
      }else{
        const canvas=document.createElement('canvas');canvas.width=1250;canvas.height=550;
        const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,1250,550);
        ctx.fillStyle='black';ctx.font='44px Arial';
        ['SAMPLE ONLY','District: Patna','Mauza: Examplepur','Khata No. 125','Plot No. 602','Area: 25 decimal'].forEach((line,j)=>ctx.fillText(line,55,80+j*78));
        read(canvas);
      }
    };
    $('#review').onclick=analyse;
    $('#raw').oninput=()=>$('#analysis').replaceChildren();
  }
  function busy(value){
    for(const el of D.querySelectorAll('#review,#upload,#demo,#raw,#force,#startPage,#ocrLang'))el.disabled=value;
    $('#stop').hidden=!value;
  }
  function loadScript(){
    if(window.Tesseract)return Promise.resolve();
    return new Promise((resolve,reject)=>{
      const s=document.createElement('script');
      s.crossOrigin='anonymous';s.integrity='sha384-2BQ3U3OdKOb0Uczxqr41I9UvZkzr4V9Hv8uSzMMZAlmhsFClvdZX5wi5fDCzG+tM';
      s.onload=resolve;s.onerror=reject;
      s.src=base+'tesseract.js@7.0.0/dist/tesseract.min.js';document.head.append(s);
    });
  }
  async function read(file){
    end();busy(true);$('#analysis').replaceChildren();$('#raw').value='';
    let worker,pdf,controller,pageLabel='',texts=[],confidence=[],range='',ready=false;
    const first=Math.max(1,Math.trunc(Number($('#startPage').value)||1));
    const lang=$('#ocrLang').value,force=$('#force').checked;
    const job=session={cancel(){worker?.terminate();controller?.destroy()}};
    const valid=()=>session===job&&D.open&&$('#raw');
    function tell(s){if(valid())$('#progress').textContent=s}
    const fail=(en,hn)=>{throw {reason:string(en,hn)}};
    async function recognise(canvas){
      tell(pageLabel+t('Loading OCR…|OCR लोड हो रहा है…'));
      if(!worker){
        await loadScript();
        if(!valid())return '';
        worker=await window.Tesseract.createWorker(lang,1,{
          workerPath:base+'tesseract.js@7.0.0/dist/worker.min.js',
          corePath:base+'tesseract.js-core@7.0.0',
          logger:m=>{if(m.status==='recognizing text')tell(pageLabel+'OCR · '+Math.round(m.progress*100)+'%')},
          errorHandler:()=>tell(t('OCR unavailable. Paste text below.|OCR उपलब्ध नहीं है। टेक्स्ट पेस्ट करें।'))
        });
        if(!valid()){worker.terminate();return ''}
      }
      const result=await worker.recognize(canvas);
      confidence.push(Math.round(result.data.confidence));
      return result.data.text;
    }
    function add(text,page){
      texts.push('[[Page '+page+']]\n'+text.trim());
      if(valid())$('#raw').value=texts.join('\n\n');
    }
    try{
      if(file.size>20*1024*1024)fail('Choose a file below 20 MB.','20 MB से छोटी फ़ाइल चुनें।');
      tell(t('Opening…|खुल रहा है…'));
      if(file instanceof HTMLCanvasElement){
        range=t('Sample image · |नमूना चित्र · ');add(await recognise(file),1);
      }else if(/\.txt$/i.test(file.name)){
        if(file.size>500000)fail('Paste a shorter section.','छोटा अंश पेस्ट करें।');
        add(await file.text(),1);
      }else if(file.type==='application/pdf'||/\.pdf$/i.test(file.name)){
        const lib=await import(pdfBase+'build/pdf.min.mjs');
        lib.GlobalWorkerOptions.workerSrc=pdfBase+'build/pdf.worker.min.mjs';
        if(!valid())return;
        controller=lib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false,enableXfa:false,
          cMapUrl:pdfBase+'cmaps/',cMapPacked:true,standardFontDataUrl:pdfBase+'standard_fonts/',wasmUrl:pdfBase+'wasm/'});
        pdf=await controller.promise;
        if(first>pdf.numPages)fail('Last page is '+pdf.numPages,'अंतिम पृष्ठ '+pdf.numPages);
        const last=Math.min(first+11,pdf.numPages);
        range=t('Pages |पृष्ठ ')+first+'–'+last+' / '+pdf.numPages+' · ';
        if(first>1||last<pdf.numPages)range+=t('Partial document · |आंशिक दस्तावेज़ · ');
        for(let n=first;n<=last&&valid();n++){
          pageLabel=n+' / '+pdf.numPages+' · ';tell(pageLabel+t('Reading PDF|PDF पढ़ रहे हैं'));
          const page=await pdf.getPage(n);
          const content=force?[]:(await page.getTextContent().catch(()=>({items:[]}))).items;
          let text=content.map(item=>(item.str||'')+(item.hasEOL?'\n':' ')).join('');
          if(force||text.replace(/\s/g,'').length<18||text.includes('\uFFFD')){
            const v=page.getViewport({scale:1});
            const view=page.getViewport({scale:Math.min(3,2350/Math.max(v.width,v.height))});
            const canvas=document.createElement('canvas');canvas.width=view.width;canvas.height=view.height;
            await page.render({canvas,canvasContext:canvas.getContext('2d'),viewport:view}).promise;
            if(!valid())break;
            text=await recognise(canvas);canvas.width=canvas.height=1;
          }
          add(text,n);page.cleanup();
        }
      }else{
        if(!/^image\/(png|jpeg|webp)$/i.test(file.type))fail('Use JPEG, PNG, WebP, PDF or TXT.','JPEG, PNG, WebP, PDF या TXT चुनें।');
        const image=await createImageBitmap(file);
        const canvas=document.createElement('canvas'),scale=Math.min(2,2500/Math.max(image.width,image.height));
        canvas.width=image.width*scale;canvas.height=image.height*scale;
        const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);
        ctx.drawImage(image,0,0,canvas.width,canvas.height);image.close();
        add(await recognise(canvas),1);
      }
      if(!valid())return;
      tell(range+(confidence.length?t('Lowest page OCR confidence |न्यूनतम पृष्ठ OCR विश्वास ')+Math.min(...confidence)+'% · ':'')+t('Check against the original.|मूल से मिलाएँ।'));
      ready=true;
    }catch(e){
      tell(e?.reason||(e?.name==='PasswordException'?t('Use an unlocked copy you can access.|अपनी अधिकृत खुली प्रति चुनें।'):t('Could not finish. Check connectivity, try a smaller file or paste text. Any text below may be partial.|स्कैन पूरा नहीं हुआ। इंटरनेट जाँचें, छोटी फ़ाइल चुनें या टेक्स्ट पेस्ट करें। नीचे दिया टेक्स्ट अधूरा हो सकता है।')));
    }finally{
      if(valid()){
        busy(false);end();
        if(ready)analyse();
      }
    }
  }
  function analyse(){
    const data=$('#raw').value.split(/^\[\[Page (\d{1,5})\]\]\s*$/m);
    const pages=[],numbers=[];
    if(data[0].trim()){pages.push(data[0]);numbers.push(1)}
    for(let j=1;j<data.length;j+=2){pages.push(data[j+1]);numbers.push(Number(data[j]))}
    if(!pages.some(p=>p.trim())){$('#progress').textContent=t('No readable text. Paste text or retry OCR.|टेक्स्ट नहीं मिला। पेस्ट करें या OCR दोबारा करें।');return}
    if(pages.length>100||pages.some(p=>p.length>150000)){$('#progress').textContent=t('Use a shorter extract.|छोटा अंश डालें।');return}
    const found=Land.extract(pages,districts),issues=Land.issues(pages);
    const label=k=>k==='area'?t('Area|रकबा'):t(fields[k.slice(1)]);
    const page=j=>t('Page |पृष्ठ ')+numbers[j-1];
    const node=$('#analysis');
    node.innerHTML='<h3>'+t('Check extracted fields|निकाले गए विवरण जाँचें')+'</h3><p class=small>'+t('Select the correct values for one property. Multiple candidates need review. Numbers are normalised to 0–9.|एक भूखंड के सही विकल्प चुनें। कई विकल्प हों तो जाँचें। अंक 0–9 में बदले गए हैं।')+'</p>'+
      (Object.keys(found).length?'<div class=fields>'+Object.entries(found).map(([key,vs])=>'<label>'+label(key)+
        (vs.length>1?'<select data-pick="'+key+'"><option value="">'+t('Choose one|एक चुनें')+'</option>'+vs.map((x,j)=>'<option value="'+j+'">'+esc(x.value)+' · '+page(x.page)+'</option>').join('')+'</select>':'')+
        '<input maxlength=100 data-key="'+key+'" value="'+(vs.length===1?esc(vs[0].value):'')+'"><small id="hint-'+key+'">'+(vs.length===1?page(vs[0].page)+' · '+esc(vs[0].context):'')+'</small></label>').join('')+'</div>':'<p>'+t('No labelled fields. Check spellings or enter a labelled value in the text.|लेबल वाले विवरण नहीं मिले। वर्तनी जाँचें या लेबल सहित विवरण भरें।')+'</p>')+
      '<h3>'+t('Order passages|आदेश के अंश')+'</h3><p class=warning>'+t('Keyword review only. A request, refusal or old order can contain the same terms. Check the final directions and later orders. Select passages to include in the report.|केवल शब्दों की जाँच। माँग, अस्वीकृति या पुराने आदेश में भी वही शब्द हो सकते हैं। अंतिम निर्देश और बाद के आदेश जाँचें। रिपोर्ट के अंश चुनें।')+'</p>'+
      (issues.map(({title,items})=>'<details open><summary>'+t(title)+' · '+items.length+'</summary>'+items.map(x=>'<label class=passage><input type=checkbox><span><b>'+page(x.page)+' · '+t(title)+'</b> '+(x.caution?'<em>'+t(x.caution)+'</em> ':'')+esc(x.excerpt)+'</span></label>').join('')+'</details>').join('')||'<p>'+t('No review keywords detected. This does not exclude restrictions.|समीक्षा के शब्द नहीं मिले। फिर भी प्रतिबंध हो सकते हैं।')+'</p>')+
      '<button class=primary id=useFields>'+t('Create report & search|रिपोर्ट बनाएँ व खोजें')+'</button><p role=status id=message></p>';
    node.querySelectorAll('[data-pick]').forEach(select=>select.onchange=()=>{
      const k=select.dataset.pick,o=found[k][select.value];
      node.querySelector('[data-key="'+k+'"]').value=o?.value||'';
      $('#hint-'+k).textContent=o?page(o.page)+' · '+o.context:'';
    });
    $('#useFields').onclick=()=>{
      let q={};
      node.querySelectorAll('input[data-key]').forEach(el=>{if(el.value.trim())q[el.dataset.key]=el.value.trim()});
      const highlights=[...node.querySelectorAll('.passage input:checked')].map(x=>x.nextElementSibling.textContent);
      if(!Object.keys(q).length&&!highlights.length){$('#message').textContent=t('Choose a field or passage.|विवरण या अंश चुनें।');return}
      const mode=q.f9?3:q.f7?2:q.f3?0:q.f10?4:q.f11?5:q.f4?1:0;
      report({data:q,tab:mode,notes:{},status:{},highlights,scanned:true});
    };
    node.scrollIntoView({block:'start'});
  }
  D.addEventListener('close',()=>{end();D.replaceChildren()});
  return {open};
})();
