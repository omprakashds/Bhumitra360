// Official district, subdivision, anchal and revenue thana stay separate.
const Revenue=((Land)=>{
  const key=v=>Land.norm(v).replace(/[\u093c\s]/gu,'');
  const thana=v=>Land.digits(v).trim().toLowerCase().replace(/\s+/g,'').replace(/^0+(?=\d)/,'');
  const districtLabels=['अररिया','अरवल','औरंगाबाद','बांका','बेगुसराय','भागलपुर','भोजपुर','बक्सर','दरभंगा','पूर्वीचम्पारण','गया','गोपालगंज','जमुई','जहानाबाद','कैमूर','कटिहार','खगड़िया','किशनगंज','लखीसराय','मधेपुरा','मधुबनी','मुंगेर','मुज़फ्फरपुर','नालन्दा','नवादा','पटना','पूर्णिया','रोह्तास','सहरसा','समस्तीपुर','सारण','शेखपुरा','शिवहर','सीतामढ़ी','सिवान','सुपौल','वैशाली','पश्चिमी चंपारण'];
  const getCircle=v=>v.replace(/\s*\[\d+\]\s*$/u,'').trim();
  // English typing can suggest Hindi names. Only an explicit pick supplies an official name.
  const sound={
    क:'k',ख:'kh',ग:'g',घ:'gh',ङ:'n',च:'ch',छ:'chh',ज:'j',झ:'jh',ञ:'n',
    ट:'t',ठ:'th',ड:'d',ढ:'dh',ण:'n',त:'t',थ:'th',द:'d',ध:'dh',न:'n',
    प:'p',फ:'ph',ब:'b',भ:'bh',म:'m',य:'y',र:'r',ल:'l',व:'v',श:'sh',
    ष:'sh',स:'s',ह:'h','ं':'n','ँ':'n','ृ':'r'
  };
  const roman=v=>v.replace(/[aeiou]/g,'').replaceAll('w','v').replaceAll('ph','f');
  const suggestionKey=v=>/^[a-z]+$/.test(v)&&roman(v).length>=3?roman(v):'';
  function resembles(row,term){
    if(!term||!/[क-ह]/u.test(row.place))return false;
    row.sound??=roman([...row.place].map(l=>sound[l]||'').join(''));
    return row.sound.startsWith(term);
  }
  function expand(raw,list){
    const rows=[];
    for(const [district,division,circle,items] of raw){
      const n=districtLabels.findIndex(x=>key(x)===key(district));
      if(n<0||!list[n])throw Error('Unknown revenue district '+district);
      const d=list[n],c=getCircle(circle),block=key(c),div=key(division);
      for(const [name,number] of items)rows.push({
        d,c,division,circle,v:name,thana:number,div,block,place:key(name),numberKey:thana(number)
      });
    }
    return rows;
  }
  function matching(rows,q,partial=false){
    const label=Land.digits(q.f1).trim(),c=key(getCircle(label)),v=key(q.f2),th=thana(q.f12),div=key(q.f13);
    const numbered=label!==getCircle(label),hint=partial?suggestionKey(v):null;
    if(!c&&!v&&!th&&!div&&!q.f0)return [];
    return rows.filter(row=>
      (!q.f0||q.f0===row.d)&&(!div||div===row.div)&&(numbered?Land.digits(row.circle)===label:(!c||row.block===c))&&
      (!v||(partial?(row.place.includes(v)||resembles(row,hint)):row.place===v))&&
      (!th||(partial?row.numberKey.startsWith(th):row.numberKey===th)));
  }
  const info=row=>[row.v,'थाना '+row.thana,row.circle,row.division,row.d].join(' · ');
  const query=row=>({f0:row.d,f13:row.division,f1:row.circle,f2:row.v,f12:row.thana});
  return {expand,matching,info,query,key,thana,districtLabels,suggestionKey,resembles};
})(typeof module!=='undefined'?require('./analysis.js'):Land);
if(typeof module!=='undefined')module.exports=Revenue;
