// Shared by the viewer, report and the optional, read-only browser extension.
const Jamabandi = (() => {
  'use strict';
  const labels={
    f11:['Jamabandi no.','जमाबंदी संख्या'],digital:['Computerised Jamabandi no.','कंप्यूटरीकृत जमाबंदी संख्या'],
    f4:['Raiyat','रैयत'],f10:['Khata','खाता'],f3:['Plot','खेसरा'],area:['Area','रकबा'],
    part:['Part','भाग वर्तमान'],page:['Page','पृष्ठ संख्या'],f2:['Mauja','मौजा'],f12:['Revenue thana','राजस्व थाना']
  };
  const limit=100;
  const digits=s=>String(s??'').replace(/[०-९]/g,c=>c.charCodeAt(0)-2406);
  const clean=s=>String(s??'').normalize('NFC').replace(/[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/gu,'').replace(/\s+/gu,' ').trim();
  const norm=s=>clean(s).toLowerCase().replace(/[^\p{L}\p{M}\d]/gu,'').replace(/न्द/g,'ंद').replace(/\u093c/g,'');
  function column(title){
    const h=norm(title);
    if(!h||h.length>55||/पति|पिता|अभिभावक|आधार|मोबाइल|माता|guardian|father|husband|mother|phone|mobile|aadhaar|captcha|security|सुरक्षा/.test(h))return '';
    if(/जमा[बव]ंद[ीि]|jama?ba?ndh?i/.test(h)){
      if(/खोज|search|विवरण|सूची|प्रति|पंजी|report|detail/.test(h))return '';
      return /क[ंम]्?प|computer|digital|online|unique/.test(h)?'digital':'f11';
    }
    if(/^(?:रैयत(?:ों|धारी)?|खाताधारी)(?:(?:का|के|की)?नाम)?$|^(?:nameof)?rai?yat(?:name|names)?$|^नामरैयत$/.test(h))return 'f4';
    const base=h.replace(/(?:संख्या|सं०?|नंबर|नम्बर|नं०?|no|number|nos)$/,'');
    if(/^(खाता|khata)$/.test(base))return 'f10';
    if(/^(प्लॉट|प्लाट|खेसरा|खसरा|खेसारा|plot|khesra|khasra|khesara)$/.test(base))return 'f3';
    if(/^(भाग|वर्तमानभाग|बर्तमानभाग|part|volume|currentpart)/.test(h))return 'part';
    if(/^(पृष्ठ|पुष्ठ|पृष्ट|पेज|वर्तमानपृ|बर्तमानपृ|page|currentpage)/.test(h))return 'page';
    if(/^(रकबा|कुलरकबा|क्षेत्रफल|area|rakba|totalarea)$/.test(h))return 'area';
    if(/^(मौजा|मौजाकानाम|मौजानाम|mauja|mauza|mouza|maujaname)$/.test(h))return 'f2';
    if(/^(राजस्वथाना|revenuethana)$/.test(base))return 'f12';
    return '';
  }
  function validKeys(keys){
    const found=keys.filter(Boolean);
    return found.length>=2&&new Set(found).size===found.length&&
      (found.includes('f11')||found.includes('digital')||['f4','part','page','f10'].every(k=>found.includes(k)));
  }
  function sanitize(obj){
    if(!obj||typeof obj!=='object'||Array.isArray(obj))return null;
    const row={};
    for(const k of Object.keys(labels)){
      if(typeof obj[k]!=='string')continue;
      const value=clean(obj[k]);
      if(!value||value.length>(k==='f4'?200:100)||/[<>]|(?:https?:|@|captcha|security code|aadhaar|आधार|सुरक्षा कोड)/i.test(value))continue;
      if(k==='f4'||k==='f2'){
        if(!/\p{L}/u.test(value)||/\d{6}/.test(digits(value))||/पिता|पति[:/]|अभिभावक|जाति|मोबाइल|father|guardian/i.test(value))continue;
      }else{
        const n=digits(value);
        if(!/\d/.test(n)||!(/^[\p{L}\p{M}0-9\s.,()\/\-+]+$/u.test(n)))continue;
        if(k!=='area'&&(n.length>55||/[\p{L}\p{M}]{5}/u.test(n)))continue;
      }
      row[k]=value;
    }
    return validKeys(Object.keys(row))?row:null;
  }
  function fromCells(keys,cells){
    if(cells.length>keys.length||keys.slice(cells.length).some(Boolean)||!validKeys(keys))return null;
    const row={};
    keys.forEach((k,i)=>{if(k)row[k]=cells[i]});
    return sanitize(row);
  }
  // Fail closed on unlabelled rows, repeated columns and mixed record blocks.
  function parse(text){
    if(typeof text!=='string'||!text.trim()||text.length>200000)return [];
    const lines=text.replace(/\r\n?/g,'\n').split('\n').filter(s=>s.trim());
    const rows=[];
    let keys=null;
    for(const line of lines){
      const cells=line.split(line.includes('\t')?'\t':line.includes('|')?'|':/ {2,}/).map(clean);
      const header=cells.map(column);
      if(validKeys(header)){keys=header;continue}
      if(!keys)continue;
      const row=fromCells(keys,cells);
      if(row)rows.push(row);
      if(rows.length>limit)break;
    }
    if(keys)return rows;
    const row={};
    for(const line of lines){
      const pair=line.match(/^\s*([^:：\t]{1,64})\s*[:：\t]\s*([^\t]+)$/);
      if(!pair)continue;
      const key=column(pair[1]);
      if(!key)continue;
      if(Object.hasOwn(row,key))return [];
      row[key]=pair[2];
    }
    return [sanitize(row)].filter(Boolean);
  }
  function differences(query,row){
    return ['f11','f10','f3','f2','f12','f4','area'].filter(k=>{
      if(!row[k]||!query[k])return false;
      const id=s=>digits(clean(s)).toLowerCase().replace(/\s+/gu,'').replace(/^0+(?=\d)/,'');
      return id(row[k])!==id(query[k]);
    });
  }
  function merge(original,record,method,at){
    const row=sanitize(record);
    if(!row||original.sample||!['automatic','paste'].includes(method)||differences(original.data,row).length)return null;
    const earlier=original.jamabandi?.row;
    if(earlier&&Object.keys(earlier).some(k=>earlier[k]!==row[k]))return null;
    const result=structuredClone(original);
    for(const k of ['f11','f4','f10','f3','f2','f12','area']){
      if(row[k]&&!result.data[k])result.data[k]=row[k];
    }
    result.jamabandi={row,method,at};
    if(!result.status[0])result.status[0]=2;
    return result;
  }
  return {labels,limit,column,validKeys,sanitize,fromCells,parse,differences,merge};
})();
if(typeof module!=='undefined')module.exports=Jamabandi;
