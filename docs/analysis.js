// On-device extraction. Retain page evidence, never infer current title or case status.
const Land = (() => {
  const digits=v=>String(v??'').normalize('NFC').replace(/[०-९]/g,n=>n.charCodeAt(0)-2406);
  const norm=v=>digits(v).toLowerCase().replace(/[^\p{L}\p{M}\d]+/gu,' ').trim();
  const num=v=>digits(v).trim().toLowerCase().replace(/\s/g,'').replace(/^0+(?=\d)/,'');
  const nameHI='अररिया,अरवल,औरंगाबाद,बांका,बेगूसराय,भागलपुर,भोजपुर,बक्सर,दरभंगा,पूर्वी चंपारण,गया,गोपालगंज,जमुई,जहानाबाद,कैमूर,कटिहार,खगड़िया,किशनगंज,लखीसराय,मधेपुरा,मधुबनी,मुंगेर,मुजफ्फरपुर,नालंदा,नवादा,पटना,पूर्णिया,रोहतास,सहरसा,समस्तीपुर,सारण,शेखपुरा,शिवहर,सीतामढ़ी,सिवान,सुपौल,वैशाली,पश्चिमी चंपारण'.split(',');
  const aliases=new Map(Object.entries({'purbi champaran':'East Champaran','pashchim champaran':'West Champaran','purnea':'Purnia','kaimur bhabua':'Kaimur','नालन्दा':'Nalanda','सीवान':'Siwan','पश्चिम चम्पारण':'West Champaran','पूर्वी चम्पारण':'East Champaran'}));
  function district(term,list){
    const key=norm(term);
    return list.find((d,j)=>[d,nameHI[j]].some(x=>norm(x)===key))||aliases.get(key)||term;
  }
  const labels={
    f0:'district|जिला|ज़िला',f1:'anchal|circle|अंचल',f2:'mauza|mouza|mauja|village|मौजा|ग्राम',
    f3:'plot|kh[ae]s(?:a)?ra|खेसरा|खसरा|प्लॉट|प्लाट',f4:'name of raiyat|raiyat|रैयत|भूमिधारी',
    f7:'(?:sale\\s+)?deed|केवाला|दस्तावेज',f8:'petitioner|appellant|याचिकाकर्ता',
    f9:'civil writ jurisdiction case|C\\.?W\\.?J\\.?C\\.?|CNR|case|वाद|मुकदमा',
    f10:'khata|खाता',f11:'jamabandi|जमाबन्दी|जमाबंदी',f12:'revenue\\s+thana|राजस्व\\s*थाना',f13:'sub[ -]?division|अनुमंडल',area:'area|rakba|रकबा|क्षेत्रफल'
  };
  const sep=/(?![\p{L}\p{M}])[ \t]*(?:(?:ka|का|की|के)[ \t]+)?(?:name|नाम|numbers?|nos?|संख्या|सं0(?=[ \t.:])|सं|नं|न0(?=[ \t.:])|नंबर|क्रमांक)?[ \t:：–—#.-]*/u;
  const stop=new RegExp('[ \\t]+(?:'+Object.values(labels).join('|')+'|थाना|पिता|पति|father|s/o|thana|p\\.s\\.|under|in the|at the|block|measuring|within|respondent)(?=[\\s:.-]|$)','iu');
  function extract(pages,list){
    let hits={};
    pages.forEach((raw,j)=>{
      const text=digits(raw).slice(0,150000).replace(/[\u200c\u200d]/g,'');
      for(const [key,label] of Object.entries(labels)){
        const named=['f0','f1','f2','f4','f8','f13'].includes(key);
        let body=named?/[\p{L}\p{M}][\p{L}\p{M} \t-]{0,59}/u:/\d+(?:[/-]\d+)*(?:\([A-Za-zक-ह]\)|[a-zA-Z])?(?![\p{L}\p{M}\d])/u;
        if(key==='area')body=/\d{1,8}(?:[.]\d+)?(?:[ \t]*(?:acres?|decimals?|dismil|katha|dhur|sq\.?\s*(?:ft|m)|hectares?|डिसमिल|एकड़|कट्ठा|धुर|हेक्टेयर|डी०))?/;
        if(key==='f9')body=/(?:[A-Z]{4}[A-Z0-9]{12}\b|\d{1,8}(?:[ \t]*(?:of|\/|-|सन)[ \t]*\d{4})?)/;
        const re=new RegExp('(?:^|[^\\p{L}\\p{M}])('+label+')'+sep.source+'('+body.source+')','gimu');
        for(const m of text.matchAll(re)){
          let v=m[2].trim();
          if(named)v=v.split(stop)[0].replace(/[-\s]+$/,'').trim();
          if(key==='f0')v=district(v,list);
          if(key==='f9'&&/w\.?j|writ/i.test(m[1]))v='CWJC '+v.replace(/\s+of\s+/i,'/');
          if(!v||/^(?:of|no|का|की|नाम|संख्या|court|magistrate|and|the)$/i.test(v))continue;
          const vals=hits[key] ||= [];
          if(vals.length<40&&!vals.some(o=>o.value===v))vals.push({value:v,page:j+1,context:text.slice(Math.max(0,m.index-22),m.index+m[0].length+35).trim()});
        }
      }
    });
    return hits;
  }
  const rules=[
    ['Stay or injunction|स्थगन या निषेधाज्ञा',/\b(?:stay(?:ed)?|injunction|restrained|restraint|interim protection)\b|स्थगन|रोक लग|निषेधाज्ञा/i],
    ['Status quo|यथास्थिति',/status[\s-]+quo|यथास्थिति/i],
    ['Order changed or set aside|आदेश में बदलाव',/\b(?:set aside|quash(?:ed)?|vacated|revoked|recalled|modified|cancelled)\b|निरस्त|रद्द|निराकरण/i],
    ['Outcome wording|निपटारे का उल्लेख',/\b(?:dismissed|disposed of|allowed|remanded|withdrawn)\b|खारिज|निष्पादित|स्वीकृत/i],
    ['Next step or hearing|अगली कार्रवाई',/\b(?:list (?:this |the )?(?:matter|case)|next date|next hearing|put up|within \w+ (?:weeks?|days?)|is directed|are directed)\b|अगली तिथि|निर्देश दिया/i],
    ['Possession or title|कब्जा या स्वामित्व',/\b(?:possession|ownership|title suit|encroachment|eviction|partition)\b|कब्जा|दखल|स्वामित्व|अतिक्रमण|बंटवारा/i],
    ['Mutation or registration|दाखिल खारिज या निबंधन',/\b(?:mutation|registration|sale deed|jamabandi)\b|जमाबंदी|दाखिल[ -]खारिज|निबंधन/i],
    ['Acquisition or compensation|अर्जन या मुआवजा',/\b(?:acquisition|compensation)\b|अधिग्रहण|भू[- ]?अर्जन|मुआवजा/i],
    ['Date mentioned|उल्लेखित तारीख',/\b\d{1,2}[-./]\d{1,2}[-./]\d{4}\b/]
  ];
  function issues(pages){
    const groups=rules.map(([title])=>({title,items:[]}));
    pages.forEach((raw,j)=>{
      const lines=digits(raw).slice(0,150000).replace(/\s+/g,' ').split(/(?<=[!?।])\s+|(?<=[a-z)]\.)\s+(?=[A-Z0-9])/);
      for(const line of lines)rules.forEach(([,re],k)=>{
        const pos=line.search(re);
        if(pos<0||groups[k].items.length>=10)return;
        const excerpt=(pos>115?'…':'')+line.slice(Math.max(0,pos-115),pos+155)+(pos+155<line.length?'…':'');
        const caution=/\b(?:no|not|never|refused|rejected|denied|vacated|set aside|dismissed|without|declined|lifted)\b|नहीं|अस्वीकृत|खारिज|रद्द|निरस्त/i.test(excerpt)
          ?'Check negation or reversal|नकार या बदलाव जाँचें'
          :/\b(?:sought|prayer|prayed|seeking|submits?|submitted|alleged|contended|requested|urged)\b|प्रार्थना|अनुरोध|दावा/i.test(excerpt)
          ?'Possible request or argument|संभवतः अनुरोध या दलील':'';
        groups[k].items.push({page:j+1,excerpt,caution});
      });
    });
    return groups.filter(g=>g.items.length);
  }
  function match(rows,q){
    const result=[];
    for(const r of rows){
      const keys=[];
      if(q.f0 && norm(r.district)!==norm(q.f0))continue;
      if(q.f0)keys.push('f0');
      if(q.f2&&!r.village.split(';').some(v=>norm(v)===norm(q.f2)))continue;
      if(q.f2)keys.push('f2');
      if(q.f9){
        const canonical=x=>norm(x).replace(/\bof\b/g,'').replace(/\s/g,'');
        const wanted=canonical(q.f9),ident=canonical(r.ref);
        if(!r.plot||!wanted||![ident,ident.replace(/^cwjc/,'')].includes(wanted))continue;
        keys.push('f9');
      }
      if(q.f6&&(!r.plot||!r.ref.endsWith('/'+digits(q.f6))))continue;
      if(q.f6)keys.push('f6');
      let mismatch=false;
      for (const [key,field] of [['f3','plot'],['f10','khata']]){
        if(!q[key]||!r[field])continue;
        if(num(q[key])!==num(r[field]))mismatch=true;
        else keys.push(key);
      }
      if(mismatch||!keys.length)continue;
      const exact=keys.some(k=>['f3','f10','f9'].includes(k));
      if(!exact&&keys.length===1&&keys[0]==='f6')continue;
      result.push({r,keys,exact});
    }
    return result.sort((a,b)=>Number(b.exact)-Number(a.exact)||b.keys.length-a.keys.length);
  }
  return {extract,issues,match,district,norm,num,digits,nameHI};
})();
if(typeof module!=='undefined')module.exports=Land;
