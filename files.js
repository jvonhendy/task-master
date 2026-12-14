/* ---------- optional data file on this device (File System Access API) ---------- */
const FS={h:null,msg:'',q:Promise.resolve()};
const canFile='showSaveFilePicker' in window;
const sig=o=>{const s=JSON.stringify({...o,savedAt:0,opt:0});let h=0;for(let i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return String(h)};
const hasData=o=>['tasks','entries','projects','cats','folders','shifts'].some(k=>o[k]&&o[k].length);
function idb(mode,fn){return new Promise((res,rej)=>{const r=indexedDB.open('docket',1);
  r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onerror=()=>rej(r.error);
  r.onsuccess=()=>{const t=r.result.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=()=>{res(q.result);r.result.close()};t.onerror=()=>rej(t.error)}})}
async function readData(h){
  const text=await (await h.getFile()).text();if(!text.trim())return null;
  const o=JSON.parse(text);if(!o||!Array.isArray(o.tasks))throw new Error('not a Docket data file');return o;
}
function adopt(o){S=o;try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
function keepCopy(o){dl('docket-replaced-'+today()+'-'+Date.now()+'.json',JSON.stringify(o,null,1),'application/json')}
/* Runs one at a time: reconciles the file with the browser copy */
function fileSync(){
  FS.q=FS.q.then(async()=>{
    const h=FS.h;if(!h)return;
    const was=FS.msg;
    try{
      if(await h.queryPermission({mode:'readwrite'})!=='granted'){FS.msg='Reconnect to keep saving to '+h.name+'.';if(was!==FS.msg)render();return}
      const file=await readData(h),last=localStorage.getItem(K+'.sync');
      let write=!file;
      if(file&&sig(file)!==sig(S)){
        if(sig(file)===last)write=true;
        else if(sig(S)===last||!hasData(S)){adopt(file);FS.redraw=true}
        else if(confirm('The data file and this browser both changed.\n\nOK: use the file.\nCancel: keep what is in this browser.\n\nA copy of the other version will be downloaded.')){keepCopy(S);adopt(file);FS.redraw=true}
        else{keepCopy(file);write=true}
      }
      if(write){const w=await h.createWritable();await w.write(JSON.stringify(S,null,1));await w.close()}
      localStorage.setItem(K+'.sync',sig(S));FS.msg='';
    }catch(e){FS.msg='Could not save to '+h.name+' ('+e.message+'). Your changes are still in this browser.'}
    if(FS.redraw||was!==FS.msg){FS.redraw=false;render()}else status();
  });
  return FS.q;
}
async function useFile(h){
  FS.h=h;FS.msg='';localStorage.removeItem(K+'.sync');
  try{await idb('readwrite',s=>s.put(h,'file'))}catch(e){}
}
async function initFile(){
  if(!canFile)return;
  try{FS.h=await idb('readonly',s=>s.get('file'))||null}catch(e){}
  await fileSync();render();
}
window.addEventListener('focus',()=>fileSync());
Object.assign(A,{
  async fnew(){try{const h=await showSaveFilePicker({suggestedName:'docket-data.json',types:[{accept:{'application/json':['.json']}}]});
    const w=await h.createWritable();await w.close();await useFile(h);await fileSync();render()}catch(e){if(e.name!=='AbortError')alert('Could not create the file: '+e.message)}},
  async fopen(){try{const [h]=await showOpenFilePicker({types:[{accept:{'application/json':['.json']}}]});
    if(await h.requestPermission({mode:'readwrite'})!=='granted')return;
    const o=await readData(h);
    if(o&&hasData(S)&&sig(o)!==sig(S)){if(!confirm('Replace what is in this browser with the data in '+h.name+'? A copy of the current data will be downloaded.'))return;keepCopy(S)}
    if(o)adopt(o);await useFile(h);await fileSync();render()}catch(e){if(e.name!=='AbortError')alert('Could not open the file: '+e.message)}},
  async frecon(){try{await FS.h.requestPermission({mode:'readwrite'})}catch(e){}await fileSync();render()},
  async fstop(){FS.h=null;FS.msg='';try{await idb('readwrite',s=>s.delete('file'))}catch(e){}render()},
});
function fileBanner(){return FS.h&&FS.msg?`<div class="card">${esc(FS.msg)} <button data-a="frecon">Reconnect</button></div>`:''}
function vStorage(){
  return '<h2>Data storage</h2>'+(!canFile?'<div class="meta">Saving to a file needs Chrome or Edge on a computer. Data stays in this browser.</div>':
  `<div class="meta" style="margin-bottom:8px">${FS.h?'Saving to <b>'+esc(FS.h.name)+'</b>, with a working copy in this browser.':'Saving in this browser only.'}</div>
  <div class="bar"><button data-a="fnew">Save to a new file…</button><button data-a="fopen">Open a data file…</button>${FS.h?'<button data-a="fstop">Stop using file</button>':''}</div>`);
}
