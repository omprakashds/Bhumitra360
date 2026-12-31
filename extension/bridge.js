// MV3 isolated content script. No network, storage, clipboard or form interaction.
(() => {
  'use strict';
  const host='https://omprakashds.github.io';
  const chain=location.ancestorOrigins;
  if(location.origin!=='https://emutation.bihar.gov.in'||
     !/^\/biharbhumireport\/viewjamabandi\/?$/i.test(location.pathname)||
     !chain||chain.length!==2||chain[0]!==host||chain[1]!==host)return;

  const post=data=>parent.postMessage(data,host);
  const visible=node=>node.getClientRects().length>0&&getComputedStyle(node).visibility==='visible'&&
    !node.closest('[hidden],[aria-hidden="true"]');
  function safeCell(cell){
    if(cell.colSpan!==1||cell.rowSpan!==1||!visible(cell)||
       cell.querySelector('table,form,select,input,textarea,button,[contenteditable]'))return '';
    return cell.innerText.trim();
  }
  function collect(){
    const entries=[];
    for(const table of document.querySelectorAll('table')){
      if(!visible(table)||table.rows.length<2)continue;
      let keys=null;
      for(let i=0;i<table.rows.length;i++){
        if(!keys&&i>=6)break;
        const tr=table.rows[i];
        if(!visible(tr)||tr.cells.length<2||tr.cells.length>35)continue;
        if(!keys){
          // Only a recognised Jamabandi header can start a result table.
          const labels=Array.from(tr.cells,c=>Jamabandi.column(safeCell(c)));
          if(Jamabandi.validKeys(labels))keys=labels;
          continue;
        }
        if(tr.cells.length!==keys.length||tr.querySelector('table'))continue;
        const cells=keys.map((key,index)=>key?safeCell(tr.cells[index]):'');
        const record=Jamabandi.fromCells(keys,cells);
        if(record)entries.push(record);
        if(entries.length>Jamabandi.limit)return entries;
      }
    }
    return entries;
  }
  let generation=0,enabled=false,timer,previous='';
  function scan(){
    if(!enabled)return;
    const rows=collect();
    const fingerprint=JSON.stringify(rows);
    if(previous===fingerprint)return;
    previous=fingerprint;
    post({type:'bm-jam-rows',generation,rows:rows.slice(0,Jamabandi.limit),more:rows.length>Jamabandi.limit});
  }
  const observer=new MutationObserver(()=>{
    clearTimeout(timer);
    timer=setTimeout(scan,250);
  });
  function stop(){
    enabled=false;
    observer.disconnect();
    clearTimeout(timer);
    previous='';
  }
  window.addEventListener('message',event=>{
    if(event.source!==parent||event.origin!==host)return;
    if(event.data?.type==='bm-jam-ping'){hello();return}
    if(event.data?.type!=='bm-jam-watch'||!Number.isSafeInteger(event.data.generation))return;
    generation=event.data.generation;
    stop();
    if(event.data.on!==true)return;
    enabled=true;
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,
      attributeFilter:['hidden','aria-hidden','style','class']});
    scan();
  });
  window.addEventListener('pagehide',stop);
  const hello=()=>post({type:'bm-jam-available'});
  window.addEventListener('pageshow',hello);
  hello();
})();
