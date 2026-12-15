/* ---------- helpers ---------- */
const $=(s,r=document)=>r.querySelector(s);
const uid=()=>Math.random().toString(36).slice(2,10);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const today=()=>ymd(new Date());
const ldt=iso=>{if(!iso)return '';const d=new Date(iso);return ymd(d)+' '+pad(d.getHours())+':'+pad(d.getMinutes())};
const hm=iso=>iso?ldt(iso).slice(11):'';
const dur=m=>{m=Math.round(m);const h=Math.floor(m/60);return h?h+'h '+pad(m%60)+'m':m+'m'};
const clock=ms=>{const s=Math.floor(ms/1000);return pad(Math.floor(s/3600))+':'+pad(Math.floor(s/60)%60)+':'+pad(s%60)};
const task=id=>S.tasks.find(t=>t.id==id), proj=id=>S.projects.find(p=>p.id==id), cat=id=>S.cats.find(c=>c.id==id);
const folder=id=>S.folders.find(f=>f.id==id);
const STATUSES=[['backlog','Backlog'],['active','Active'],['hold','On Hold'],['done','Done']],SL={backlog:'Backlog',active:'Active',hold:'On Hold',done:'Done'};
const stOf=t=>(t.status=='done'||(t.waitUntil&&t.waitUntil>today()))?'done':(t.status||(t.done?'done':t.backlog?'backlog':'active'));
const recOn=t=>!!(t.rec&&t.rec.type&&t.rec.type!='none');
function undoWait(t){if(t.waitUntil&&t.waitUntil>today()){t.due=t.prevDue||'';t.waitUntil='';t.prevDue='';t.lastDone='';(t.hist||[]).pop();(t.histTs||[]).pop();return true}return false}
function setStatus(t,st){
  if(st=='done'){
    if(stOf(t)=='done')return;
    if(recOn(t)){
      let nx=addInterval(t.due||t.created||today(),t.rec.type,t.rec.n);
      while(nx<=today())nx=addInterval(nx,t.rec.type,t.rec.n);
      (t.hist=t.hist||[]).push(today());(t.histTs=t.histTs||[]).push(new Date().toISOString());t.prevDue=t.due||'';t.due=nx;t.waitUntil=nx;t.lastDone=today();
    }else{
      t.prevStatus=t.status&&t.status!='done'?t.status:'active';
      t.status='done';t.completedAt=t.completedAt||today();t.completedTs=t.completedTs||new Date().toISOString();
    }
    return;
  }
  undoWait(t);
  if(t.status=='done'){t.completedAt='';t.completedTs=''}
  t.status=st;
}
function fixStatus(){S.shifts=S.shifts||[];S.opt=S.opt||{};let ch=0;S.tasks.forEach(t=>{if(!t.status){t.status=t.done?'done':t.backlog?'backlog':'active';ch=1}if('done' in t||'backlog' in t){delete t.done;delete t.backlog;ch=1}});if(ch)save()}
const createdOf=t=>t.created||'';
function fixCreated(){let ch=0;S.tasks.forEach(t=>{if(!t.created){t.created=S.entries.filter(e=>e.taskId==t.id).map(e=>e.date).sort()[0]||today();ch=1}});if(ch)save()}
const byPri=(a,b)=>(a.priority||'P9').localeCompare(b.priority||'P9')||(a.due||'9999').localeCompare(b.due||'9999');
const chip=t=>t.priority?`<span class="pc ${t.priority.toLowerCase()}">${t.priority}</span>`:'';
const sub=(c,id)=>((cat(c)||{}).subs||[]).find(s=>s.id==id);
const taskMins=id=>S.entries.filter(e=>e.taskId==id).reduce((a,e)=>a+e.mins,0);
const opt=(v,l,sel)=>`<option value="${esc(v)}"${sel?' selected':''}>${esc(l)}</option>`;
const fld=(l,h)=>`<label class="fl"><span>${l}</span>${h}</label>`;

function projOpts(sel){
  let h=opt('','No project',!sel);const live=p=>!p.archived||p.id==sel;
  S.folders.forEach(f=>{const ps=S.projects.filter(p=>p.folderId==f.id&&live(p));
    if(ps.length)h+=`<optgroup label="${esc(f.name)}">`+ps.map(p=>opt(p.id,p.name,p.id==sel)).join('')+'</optgroup>'});
  return h+S.projects.filter(p=>!folder(p.folderId)&&live(p)).map(p=>opt(p.id,p.name,p.id==sel)).join('');
}
const catOpts=sel=>opt('','None',!sel)+S.cats.map(c=>opt(c.id,c.name,c.id==sel)).join('');
const subOpts=(c,sel)=>opt('','None',!sel)+(((cat(c)||{}).subs)||[]).map(s=>opt(s.id,s.name,s.id==sel)).join('');

function parseDur(s){
  s=(s||'').trim().toLowerCase();if(!s)return 0;
  let m=s.match(/^(\d+):(\d{1,2})$/);if(m)return +m[1]*60+ +m[2];
  const h=s.match(/(\d+(?:\.\d+)?)\s*h/),mi=s.match(/(\d+(?:\.\d+)?)\s*m/);
  if(h||mi)return Math.round((h?+h[1]*60:0)+(mi?+mi[1]:0));
  return /^\d+(\.\d+)?$/.test(s)?Math.round(+s):0;
}
function addInterval(ds,type,n){
  const d=new Date(ds+'T00:00'),day=d.getDate();
  if(type=='daily')d.setDate(day+n);
  else if(type=='weekly')d.setDate(day+7*n);
  else if(type=='monthly'){d.setMonth(d.getMonth()+n);if(d.getDate()!==day)d.setDate(0)}
  else if(type=='yearly'){d.setFullYear(d.getFullYear()+n);if(d.getDate()!==day)d.setDate(0)}
  return ymd(d);
}
const UNIT={daily:'day',weekly:'week',monthly:'month',yearly:'year'};
const recText=r=>r&&r.type!='none'?'↻ every '+(r.n>1?r.n+' '+UNIT[r.type]+'s':UNIT[r.type]):'';
function isoWeek(d){
  const t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),n=t.getUTCDay()||7;
  t.setUTCDate(t.getUTCDate()+4-n);const y=t.getUTCFullYear();
  return y+'-W'+pad(Math.ceil(((t-Date.UTC(y,0,1))/864e5+1)/7));
}
const monday=d=>{const x=new Date(d);x.setDate(x.getDate()-((x.getDay()+6)%7));return ymd(x)};
