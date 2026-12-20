/* ---------- update checking (shown in Settings > Updates) ---------- */
const UPD={avail:false,busy:false,msg:'',last:+(localStorage.getItem('docket.updchk')||0)};
function markUpdate(){
  if(UPD.avail)return;UPD.avail=true;
  if(typeof tab!=='undefined'&&tab=='settings'&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))render();
  else{const b=document.querySelector('[data-tab=settings]');if(b&&!b.querySelector('.dot'))b.insertAdjacentHTML('beforeend',' <span class="dot"></span>')}
}
async function checkUpdate(manual){
  if(UPD.busy)return;UPD.busy=true;UPD.msg='';
  try{
    if(navigator.serviceWorker&&location.protocol!=='file:'){const r=await navigator.serviceWorker.getRegistration();if(r)await r.update().catch(()=>{})}
    const r=await fetch('store.js',{cache:'no-store'});
    if(!r.ok)throw 0;
    const m=(await r.text()).match(/BUILD='([^']+)'/);
    if(m&&m[1]!==BUILD)markUpdate();else if(manual)UPD.msg="You're up to date.";
    UPD.last=Date.now();try{localStorage.setItem('docket.updchk',UPD.last)}catch(e){}
  }catch(e){if(manual)UPD.msg="Couldn't check. Are you online?"}
  UPD.busy=false;
}
const dayAgo=()=>Date.now()-UPD.last>864e5;
if('serviceWorker' in navigator&&location.protocol!=='file:'){
  const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').catch(()=>{});
  navigator.serviceWorker.addEventListener('controllerchange',()=>{if(had)markUpdate()});
  const auto=()=>{if(dayAgo())checkUpdate(false)};
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)auto()});
  setInterval(auto,60*60*1000);
  window.addEventListener('load',()=>setTimeout(auto,3000));
}
