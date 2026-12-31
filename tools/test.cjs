const assert = require('node:assert/strict');
const test = require('node:test');
const {readFileSync} = require('node:fs');
const {gunzipSync} = require('node:zlib');
const L = require('../docs/analysis.js');
const refs = require('../docs/references.json');
const districts = readFileSync('docs/app.js','utf8').match(/const districts='([^']+)'/)[1].split(',');
const data=k=>JSON.parse(gunzipSync(readFileSync('docs/data/'+k+'.bin')));
const Revenue=require('../docs/revenue.js');
test('RoR keeps the published location hierarchy and thana numbers',()=>{
  const raw=data('revenue');
  const rows=Revenue.expand(raw,districts);
  assert.equal(rows.length,42818);
  assert.equal(raw.length,520);
  assert.deepEqual(new Set(rows.map(r=>r.d)),new Set(districts));
  assert.equal(new Set(raw.map(x=>x[0])).size,new Set(rows.map(r=>r.d)).size);
  assert.equal(new Set(raw.map(x=>x.slice(0,3).join('/'))).size,raw.length);
  assert.ok(rows.every(r=>r.d&&r.c&&r.division&&r.v&&r.thana));
  const q={f0:'Bhagalpur',f1:'नाथनगर',f2:'इंगलिश'};
  const matches=Revenue.matching(rows,q);
  for(const n of ['0361','0362','0363'])assert.ok(matches.some(m=>m.thana===n));
  const hit=Revenue.matching(rows,{...q,f1:'नाथनगर [011]',f12:'३६२'});
  assert.equal(Revenue.query(hit[0]).f1,'नाथनगर [011]');
  assert.equal(Revenue.matching(rows,{...q,f1:'नाथनगर [081]',f12:'0362'}).length,1);
  assert.ok(Revenue.matching(rows,{...q,f12:'0362'}).length>=2);
  assert.equal(hit.length,1);
  assert.equal(Revenue.query(hit[0]).f12,'0362');
  assert.equal(Revenue.matching(rows,{...q,f13:'दूसरा'}).length,0);
  assert.equal(Revenue.matching(rows,{f2:'123456'}).length,0);
  assert.ok(Revenue.matching(rows,{f0:'Bhagalpur',f2:'इंग',f12:'036'},true).length>=3);
});
test('Rohtas revenue thana matches both digit sets and Roman hints require a selection',()=>{
  const rows=Revenue.expand(data('revenue'),districts);
  const q={f0:'Rohtas',f13:'बिक्रमगंज',f1:'सूर्यपुरा [015]',f2:'नारायणपुर',f12:'427'};
  const hits=Revenue.matching(rows,q);
  assert.equal(hits.length,1);
  assert.equal(Revenue.query(hits[0]).f12,'0427');
  assert.equal(Revenue.matching(rows,{...q,f12:'०४२७'})[0],hits[0]);
  const typed={...q,f2:'Narayanpur'};
  assert.ok(Revenue.matching(rows,typed,true).includes(hits[0]));
  assert.equal(Revenue.matching(rows,typed).length,0);
});
test('Only explicitly labelled revenue thana is extracted',()=>{
  const result=L.extract(['थाना संख्या 99, राजस्व थाना सं० ०३६२, अनुमंडल भागलपुर, खेसरा 602'],districts);
  assert.equal(result.f12.length,1);
  assert.equal(result.f12[0].value,'0362');
  assert.equal(result.f13[0].value,'भागलपुर');
  assert.equal(result.f3[0].value,'602');
  assert.equal(L.extract(['Police thana 101, थाना 42'],districts).f12,undefined);
});
test('Decision date shards have valid keys and dates',()=>{
  let count=0;
  for(let i=0;i<10;i++){
    const shard=data('case-'+i);
    for(const [k,dates] of Object.entries(shard)){
      assert.match(k,/^\d{10}$/);
      assert.equal(+k.at(-5),i);
      assert.ok(dates.every(d=>/^202[456]-\d\d-\d\d$/.test(d)));
      count++;
    }
  }
  assert.equal(count,335814);
});
test('Exact plot, Hindi digits, khata, district and case with year',()=>{
  const r=L.match(refs,{f0:'Gaya',f2:'Budhi',f3:'११३२',f10:'161'});
  assert.equal(r.length,1);
  assert.equal(r[0].r.ref,'CWJC 1668/2023');
  assert.equal(L.match(refs,{f3:'113'}).length,0);
  assert.equal(L.match(refs,{f10:'161',f0:'Patna'}).filter(x=>x.exact).length,0);
  assert.equal(L.match(refs,{f9:'CWJC 1668 of 2023'})[0].r.village,'Budhi');
  assert.equal(L.match(refs,{f9:'1668/2024'}).length,0);
  assert.equal(L.match(refs,{f4:'A name only'}).length,0);
  assert.ok(L.match(refs,{f0:'Patna',f2:'Sarhan',f3:'999'}).every(x=>!x.exact));
  assert.ok(refs.every(r=>/^https:\/\/([a-z]+\.nic\.in\/(?:hi\/)?notice\/|patnahighcourt\.gov\.in\/viewjudgment\/)/.test(r.url)));
  assert.equal(new Set(refs.filter(x=>x.plot).map(x=>x.ref)).size,14);
});
test('Extract printed Hindi, alternate plots and English case identity with pages',()=>{
  const h=L.extract(['जिला पटना, मौजा नारायणपुर, खेसरा संख्या ६०२, रैयत का नाम राम कुमार, रकबा 25 डिसमिल, जमाबंदी संख्या १८९','CWJC No. 98765 of 2026\nKhata No. 18, Plot No. 106/2'],districts);
  assert.equal(h.f0[0].value,'Patna');assert.equal(h.f2[0].value,'नारायणपुर');
  assert.equal(h.f4[0].value,'राम कुमार');assert.equal(h.f11[0].value,'189');
  assert.equal(h.area[0].value,'25 डिसमिल');assert.deepEqual(h.f3.map(o=>o.value),['602','106/2']);
  assert.equal(h.f9[0].value,'CWJC 98765/2026');assert.equal(h.f10[0].page,2);
});
test('Negative and request wording stays in context, separate Hindi order page',()=>{
  const groups=L.issues(['The petitioner sought an interim stay. The request for stay is rejected.','यथास्थिति बनाए रखें। आदेश रद्द किया गया।']);
  assert.match(groups[0].items[0].caution,/request/);
  assert.match(groups[0].items[1].caution,/negation/);
  assert.equal(groups[1].items[0].page,2);
});
test('Browser scripts parse',()=>{
  const parts=['analysis','revenue','jamabandi','lookup','app','scan'].map(n=>readFileSync('docs/'+n+'.js','utf8'));
  new Function(['jamabandi','official','transfer'].map(n=>readFileSync('docs/'+n+'.js','utf8')).join('\n'));
  new Function(parts.join('\n'));
});
test('Report renders matching field names and CNR dates in both languages',async()=>{
  const src=readFileSync('docs/lookup.js','utf8');
  for(const locale of [0,1]){
    const nodes={'#records':{},'#cnr':{},'#locality':{}};
    const context={
      Land:L,Revenue,districts,$:q=>nodes[q],esc:String,i:()=>'',
      fields:['District|जिला','Circle|अंचल','Mauja|मौजा','Plot|खेसरा'],
      t:s=>s.split('|')[locale],
      fetch:async()=>({ok:true,json:async()=>refs})
    };
    const api=require('node:vm').runInNewContext(src+'\n;({loadPublic,dataCache})',context);
    api.dataCache.set('revenue',Promise.resolve([['गया','गया','गया [001]',[['बुधी','0123']]]]));
    await api.loadPublic({f0:'Gaya',f3:'1132'});
    assert.match(nodes['#locality'].innerHTML,/थाना 0123/);
    assert.match(nodes['#records'].innerHTML,/CWJC 1668\/2023/);
    assert.ok(nodes['#records'].innerHTML.includes(locale?'खेसरा':'Plot'));
    await api.loadPublic({f0:'Patna',f2:'Sarhan'});
    assert.match(nodes['#records'].innerHTML,/NTPC Barh/);
    const shard=data('case-1'),key=Object.keys(shard)[0];
    api.dataCache.set('case-1',Promise.resolve(shard));
    await api.loadPublic({f9:'BRHC01'+key});
    assert.ok(nodes['#cnr'].innerHTML.includes(shard[key][0]));
  }
});

const J=require('../docs/jamabandi.js');
const table='क्रम सं०\tरैयत का नाम\tअभिभावक\tभाग बर्तमान\tपृष्ट संख्या बर्तमान\tजमाबन्दी संख्या\tकम्प्यूटरीकृत जमाबन्दी संख्या\tखाता सं०\tदेखें\n'+
            '1\tनमूना एक\tPrivate A\t03\t९\t१८९\t000000012345\t0012\tView\n2\tनमूना दो\tPrivate B\t04\t10\t१९०\t000000012346\t0013';
test('Jamabandi table keeps identities, Hindi digits and blank action cells separate',()=>{
  const rows=J.parse(table);
  assert.equal(rows.length,2);
  assert.deepEqual(rows[0],{f4:'नमूना एक',part:'03',page:'९',f11:'१८९',digital:'000000012345',f10:'0012'});
  assert.equal(rows[1].f11,'१९०');
  assert.equal(rows[1].f10,'0013');
  assert.equal(JSON.stringify(rows).includes('Private'),false);
  assert.equal(J.parse('Jamabandi No.\tKhata No.\tRaiyat Name\tPlot No.\tArea\n0009\t8\tSample\t602/4\t27 decimals')[0].f3,'602/4');
  assert.equal(J.parse('भाग वर्तमान\tपृष्ठ संख्या\tखाता संख्या\tरैयत का नाम\n1\t2\t3\tनमूना')[0].page,'2');
});
test('Single labelled record and hostile or ambiguous input',()=>{
  assert.deepEqual(J.parse('जमाबंदी संख्या : 0101\nखेसरा : 34/5\nरकबा : 25 डिसमिल\nराजस्व थाना : ०४२७\nमोबाइल : 0000000000'),
    [{f11:'0101',f3:'34/5',area:'25 डिसमिल',f12:'०४२७'}]);
  for(const s of ['1\t2\t3\t4','सुरक्षा कोड : 12\nखाता : 6','Jamabandi: 9\nJamabandi: 10\nRaiyat: Example',
    'खाता\tजमाबंदी\tखाता\n1\t2\t3','Raiyat\tJamabandi\n<img onerror=example>\t4','Jamabandi\tKhata\tPlot\n7\t8',
    'Security code\tMobile\tPassword\tJamabandi\n000\t111\t222\t333']){
    assert.deepEqual(J.parse(s),[]);
  }
  assert.deepEqual(J.sanitize({f11:'0001',f10:'16',secret:'x',url:'http://example.org',f4:'<i>H</i>'}),{f11:'0001',f10:'16'});
});
test('Selected row populates a draft, preserves saved report notes and prevents conflicting merges',()=>{
  const [a,b]=J.parse(table);
  const q={data:{f0:'Rohtas',f11:'189',f12:'0427'},status:{2:1},notes:{0:'Original'},id:736,tab:5};
  const out=J.merge(q,a,'automatic','2027-01-01T00:00:00Z');
  assert.equal(out.data.f11,'189');
  assert.equal(out.data.f12,'0427');
  assert.equal(out.data.f4,'नमूना एक');
  assert.equal(out.jamabandi.row.f11,'१८९');
  assert.equal(out.status[0],2);
  assert.equal(out.status[2],1);
  assert.equal(out.notes[0],'Original');
  assert.equal(q.data.f4,undefined);
  assert.equal(J.merge(q,b,'automatic','x'),null);
  assert.equal(J.merge({...q,sample:true},a,'paste','x'),null);
  assert.equal(J.merge(q,a,'unsupported','x'),null);
  assert.equal(J.merge(out,{...a,digital:'00041'},'paste','x'),null);
  assert.deepEqual(J.differences({f3:'602'},{f3:'602/2'}),['f3']);
});
test('Extension is limited to the Jamabandi results view and requests no privileged APIs',()=>{
  const manifest=require('../extension/manifest.json');
  assert.equal(manifest.manifest_version,3);
  assert.equal(manifest.permissions,undefined);
  assert.equal(manifest.host_permissions,undefined);
  assert.equal(manifest.background,undefined);
  const script=manifest.content_scripts[0];
  assert.ok(script.matches.every(x=>x.toLowerCase()==='https://emutation.bihar.gov.in/biharbhumireport/viewjamabandi*'));
  assert.doesNotMatch(readFileSync('extension/bridge.js','utf8'),/fetch\(|XMLHttpRequest|document\.cookie|localStorage|\.value\b/);
});
