/* ---------- clock in / out ---------- */
const shiftMins=s=>Math.max(0,(+new Date(s.end||Date.now())-+new Date(s.start))/6e4);
function shiftTasks(s,pred){
  const a=+new Date(s.start),b=+new Date(s.end||Date.now()),g={};
  const add=(id,x,y)=>{const o=Math.max(0,Math.min(y,b)-Math.max(x,a))/6e4;if(o>0&&(!pred||pred(task(id))))g[id]=(g[id]||0)+o};
  const d=ymd(new Date(s.start)),f=shareOf(s);
  S.entries.forEach(e=>{if(e.start&&e.end)add(e.taskId,+new Date(e.start),+new Date(e.end));else if(!e.start&&f&&e.date==d&&(!pred||pred(task(e.taskId))))g[e.taskId]=(g[e.taskId]||0)+e.mins*f});
  if(S.timer)add(S.timer.taskId,+new Date(S.timer.start),Date.now());
  return Object.entries(g).map(([id,m])=>({t:task(id),m})).sort((x,y)=>y.m-x.m);
}
const taskMinsIn=(s,pred)=>shiftTasks(s,pred).reduce((a,r)=>a+r.m,0);
const utilOf=(c,t)=>c?Math.min(100,Math.round(t/c*100)):0;
const allShifts=()=>[...S.shifts,...(S.clock?[{id:'open',start:S.clock.start,end:null}]:[])];
const shiftOf=e=>{if(!e.start)return null;const t=+new Date(e.start);return allShifts().find(s=>t>=+new Date(s.start)&&(!s.end||t<=+new Date(s.end)))||null};
const clk=e=>{const s=shiftOf(e);return s?[ldt(s.start),s.end?ldt(s.end):'']:['','']};
function ckText(){const s={start:S.clock.start},c=shiftMins(s);return dur(c)+' · '+utilOf(c,taskMinsIn(s))+'% utilization'}
function clockBar(){
  const on=!!S.clock;
  return `<div class="ckb${on?' on':''}"><span>${on?`● Clocked in since <b>${hm(S.clock.start)}</b> · <span data-ck>${ckText()}</span>`:'Not clocked in'}</span><span class="hact" style="margin:0">${on?'<button data-a="editshift" data-id="open">Edit time</button>':''}<button class="${on?'':'pri'}" data-a="${on?'clockout':'clockin'}">${on?'Clock out':'Clock in'}</button></span></div>`;
}
function shiftRows(){
  const L=allShifts().filter(s=>{const d=ymd(new Date(s.start));return(!X.from||d>=X.from)&&(!X.to||d<=X.to)}).sort((a,b)=>a.start.localeCompare(b.start));
  return [['Date','Clock In','Clock Out','Clocked Minutes','Clocked Hours','Task Minutes','Task Hours','Utilization %'],
    ...L.map(s=>{const c=shiftMins(s),t=taskMinsIn(s);return [ymd(new Date(s.start)),ldt(s.start),s.end?ldt(s.end):'',+c.toFixed(2),(c/60).toFixed(2),+t.toFixed(2),(t/60).toFixed(2),utilOf(c,t)]})];
}

const shareOf=s=>{const d=ymd(new Date(s.start)),dc=allShifts().filter(x=>ymd(new Date(x.start))==d).reduce((n,x)=>n+shiftMins(x),0);return dc?shiftMins(s)/dc:0};
const manualIn=s=>shareOf(s)*S.entries.filter(e=>!e.start&&e.date==ymd(new Date(s.start))).reduce((n,e)=>n+e.mins,0);
const NOTASK='(Clocked in – no task tracked)';
/* clocked-in time with no task running; manual time is treated as filling the earliest gaps first */
function idleGaps(){
  const out=[];
  allShifts().forEach(s=>{
    const a=+new Date(s.start),b=+new Date(s.end||Date.now()),now=Date.now();
    const iv=S.entries.filter(e=>e.start&&e.end).map(e=>[Math.max(a,+new Date(e.start)),Math.min(b,+new Date(e.end))]);
    if(S.timer)iv.push([Math.max(a,+new Date(S.timer.start)),Math.min(b,now)]);
    let gaps=[],cur=a;
    iv.filter(x=>x[1]>x[0]).sort((x,y)=>x[0]-y[0]).forEach(([x,y])=>{if(x>cur)gaps.push([cur,x]);cur=Math.max(cur,y)});
    if(b>cur)gaps.push([cur,b]);
    let M=manualIn(s);
    gaps=gaps.map(g=>{if(M<=0)return g;const len=(g[1]-g[0])/6e4,t=Math.min(M,len);M-=t;return t>=len?null:[g[0]+t*6e4,g[1]]}).filter(Boolean);
    gaps.forEach(([x,y])=>{if((y-x)/6e4>=1)out.push({s,date:ymd(new Date(x)),start:new Date(x).toISOString(),end:new Date(y).toISOString(),mins:(y-x)/6e4})});
  });
  return out;
}
const idleIn=()=>(X.pr||X.bill)?[]:idleGaps().filter(g=>(!X.from||g.date>=X.from)&&(!X.to||g.date<=X.to));
const gapRows=()=>idleIn().map(g=>({k:g.date+g.start,r:[g.date,ldt(g.start),ldt(g.end),+g.mins.toFixed(2),(g.mins/60).toFixed(2),NOTASK,...Array(11).fill(''),ldt(g.s.start),g.s.end?ldt(g.s.end):'']}));
function shiftForm(id){
  const nw=id=='new',op=id=='open',d=today();
  const s=nw?{start:new Date(d+'T09:00').toISOString(),end:new Date(d+'T17:00').toISOString()}:op?{start:S.clock&&S.clock.start,end:null}:S.shifts.find(x=>x.id==id);
  if(!s||!s.start)return;
  const dtl=iso=>ldt(iso).replace(' ','T');
  modal(nw?'Add shift':'Edit shift',
    fld('Clock in',`<input type="datetime-local" id="sh_in" value="${dtl(s.start)}">`)+(op?'<div class="meta">Still clocked in.</div>':fld('Clock out',`<input type="datetime-local" id="sh_out" value="${dtl(s.end)}">`))+
    `<div id="sh_err" class="meta" style="color:var(--rd)"></div>`+(nw||op?'':'<button id="shdel" type="button">Delete shift</button>'),
    ()=>{
      const a=new Date($('#sh_in').value),b=op?new Date():new Date($('#sh_out').value),err=m=>{$('#sh_err').textContent=m;return false};
      if(isNaN(a)||isNaN(b))return err('Enter both times.');
      if(b<=a)return err(op?'Clock in must be in the past.':'Clock out must be after clock in.');
      if(+a>Date.now()||+b>Date.now()+6e4)return err("Times can't be in the future.");
      if(allShifts().some(x=>x.id!=id&&+new Date(x.start)<+b&&+a<+new Date(x.end||Date.now())))return err('This overlaps another shift.');
      if(nw)S.shifts.push({id:uid(),start:a.toISOString(),end:b.toISOString()});
      else if(op)S.clock.start=a.toISOString();
      else{s.start=a.toISOString();s.end=b.toISOString()}
    },
    ()=>{const x=$('#shdel');if(x)x.onclick=()=>del('Delete this shift? Your time entries are not affected.',()=>{S.shifts=S.shifts.filter(y=>y.id!=id)})});
}
/* sign-off text */
const SIGNOFFS=["Another day, another docket.","Your timesheet thanks you. Your couch misses you.","Go forth and do absolutely nothing.","Time well spent. Mostly.","Please retain this receipt for your therapist.","No refunds on hours already worked.","The tasks will still be here tomorrow. Sadly.","Clocked out. Mentally, much earlier.","Your effort has been logged. Applause pending.","Thank you for shopping at Your Own Productivity."];
const signList=()=>Array.isArray(S.opt&&S.opt.signoffs)?S.opt.signoffs:SIGNOFFS;
/* what happened during a shift */
function shiftStats(s,rows){
  const a=+new Date(s.start),b=+new Date(s.end||Date.now()),inW=iso=>{const t=+new Date(iso);return iso&&t>=a&&t<=b};
  const day=ymd(new Date(s.start)),firstOfDay=allShifts().filter(x=>ymd(new Date(x.start))==day).map(x=>x.start).sort()[0]==s.start;
  const done=[],added=[];
  S.tasks.forEach(t=>{
    const n=(t.histTs||[]).filter(inW).length+(t.status=='done'&&inW(t.completedTs)?1:0);
    for(let i=0;i<n;i++)done.push(t.title);
    if(t.createdTs?inW(t.createdTs):(firstOfDay&&t.created==day))added.push(t.title);
  });
  return {done,added,worked:rows.filter(r=>r.t).length};
}
/* overlay (animation + receipt) */
let OVT=0;
function ovClose(){clearTimeout(OVT);const o=$('#ov');if(o)o.remove()}
function ovShow(html){ovClose();const o=document.createElement('div');o.id='ov';o.className='ov';o.setAttribute('role','dialog');o.innerHTML=html;document.body.appendChild(o);return o}
document.addEventListener('keydown',e=>{const o=$('#ov');if(o&&o.onkey){e.preventDefault();o.onkey(e)}});
const animOn=()=>!(S.opt&&S.opt.anim===false);
function sceneHTML(I,T,D,full){
  const L=I?'IN':'OUT';
  return `<div class="pxw"><svg viewBox="0 0 160 124" class="pxsvg" shape-rendering="crispEdges" aria-hidden="true">
  <g class="mc"><rect x="28" y="56" width="104" height="8" fill="#94b0c2"/><rect x="52" y="56" width="56" height="4" fill="#1a1c2c"/></g>
  <g class="cd"><rect x="60" y="22" width="40" height="46" fill="#f4f4f4"/><rect x="60" y="22" width="40" height="8" fill="#ffcd75"/><text x="64" y="28.5" class="t5" fill="#333c57">CARD</text>
    <rect x="64" y="56" width="32" height="2" fill="#b4b4c8"/><rect x="64" y="62" width="32" height="2" fill="#b4b4c8"/>
    <g class="stp"><text x="64" y="38" class="t5" fill="#b13e53">${L}</text><text x="64" y="45" class="t5" fill="#b13e53">${T}</text><text x="64" y="52" class="t5" fill="#b13e53">${D}</text></g></g>
  <g class="mc"><rect x="28" y="60" width="104" height="58" fill="#566c86"/><rect x="28" y="60" width="24" height="4" fill="#94b0c2"/><rect x="108" y="60" width="24" height="4" fill="#94b0c2"/><rect x="28" y="115" width="104" height="3" fill="#333c57"/>
    <rect x="42" y="70" width="76" height="18" fill="#1a1c2c"/><rect x="42" y="70" width="76" height="2" fill="#333c57"/>
    <text x="80" y="82.5" class="t7 lcd" text-anchor="middle" fill="#a7f070">${L} ${T}</text>
    <rect x="44" y="96" width="8" height="8" fill="#b13e53"/><rect x="58" y="96" width="8" height="8" fill="#257179"/><rect x="58" y="96" width="8" height="8" fill="#a7f070" class="lt"/>
    <rect x="96" y="96" width="22" height="8" fill="#333c57"/><text x="107" y="102.5" class="t5" text-anchor="middle" fill="#94b0c2">TIME</text></g></svg>
  <div class="pxt">CLOCKED ${I?'IN':'OUT'}</div><div class="pxd">${full} ${T}</div><div class="pxh">TAP TO SKIP</div></div>`;
}
function punch(kind,sid){
  if(!animOn()){if(kind=='out')showReceipt(sid);return}
  const n=new Date(),T=pad(n.getHours())+':'+pad(n.getMinutes()),D=pad(n.getMonth()+1)+'/'+pad(n.getDate());
  const o=ovShow(sceneHTML(kind=='in',T,D,ymd(n)));
  const next=()=>{ovClose();if(kind=='out')showReceipt(sid)};
  o.onclick=next;o.onkey=next;OVT=setTimeout(next,kind=='out'?3800:3400);
}
function showReceipt(id){
  const s=S.shifts.find(x=>x.id==id);if(!s)return;
  /* day summary: every closed shift that started on this calendar date */
  const day=ymd(new Date(s.start)),sh=S.shifts.filter(x=>ymd(new Date(x.start))==day).sort((x,y)=>+new Date(x.start)-+new Date(y.start));
  const merged={},st={done:[],added:[]};
  sh.forEach(x=>{const r=shiftTasks(x),q=shiftStats(x,r);r.forEach(y=>{const k=y.t?y.t.id:'?'+Math.random();(merged[k]=merged[k]||{t:y.t,m:0}).m+=y.m});st.done.push(...q.done)});
  st.added=S.tasks.filter(t=>t.created==day).map(t=>t.title); /* everything created on the date, in or out of a shift */
  const rows=Object.values(merged).sort((x,y)=>y.m-x.m),c=sh.reduce((n,x)=>n+shiftMins(x),0),tm=rows.reduce((a,r)=>a+r.m,0),u=utilOf(c,tm),fill=Math.round(u/5);
  const gaps=sh.slice(1).map((x,i)=>Math.max(0,(+new Date(x.start)-+new Date(sh[i].end))/6e4)),brk=gaps.reduce((n,g)=>n+g,0);
  const L=(a,b)=>`<div class="rl"><span>${a}</span><span>${b}</span></div>`,names=l=>l.map(x=>`<div class="rn">- ${esc(x)}</div>`).join('');
  const punches=sh.map((x,i)=>(i?L('BREAK',dur(gaps[i-1])):'')+L('IN '+hm(x.start),'OUT '+hm(x.end))).join('');
  const so=signList(),sign=so.length?so[Math.floor(Math.random()*so.length)]:'';
  const o=ovShow(`<div class="rcw"><div class="rcs"></div><div class="rc${animOn()?' print':''}">
    <div class="rch">* DOCKET *<br>DAILY SUMMARY</div><div class="rcd">${day}</div><hr>
    ${punches}<hr>
    ${L('COMPLETED',st.done.length)+names(st.done)+L('WORKED',rows.filter(r=>r.t).length)+L('ADDED',st.added.length)+names(st.added)}<hr>
    <div class="rcd">TASKS WORKED</div>
    ${rows.length?rows.map(r=>L(esc(r.t?r.t.title:'(deleted task)'),dur(r.m))).join(''):'<div class="rcd">NO TASKS TIMED</div>'}<hr>
    ${L('TASK TIME',dur(tm))+L('CLOCKED IN',dur(c))+L('UNTRACKED',dur(Math.max(0,c-tm)))+(sh.length>1?L('BREAKS',dur(brk)):'')}<hr>
    <div class="rl big"><span>UTILIZATION</span><span>${u}%</span></div>
    <div class="rcb">${Array.from({length:20},(_,i)=>`<i${i<fill?' class="f"':''}></i>`).join('')}</div>${sign?`<hr>
    <div class="rcd">${esc(sign)}</div>`:''}</div><button class="pri" id="rcx">Close</button></div>`);
  const r=o.querySelector('.rc'),skip=()=>r.classList.add('skip');
  r.addEventListener('animationend',skip);
  o.querySelector('#rcx').onclick=ovClose;
  o.onclick=e=>{if(r.classList.contains('print')&&!r.classList.contains('skip')){skip();return}if(e.target==o)ovClose()};
  o.onkey=e=>{if(e.key=='Escape')ovClose();else skip()};
}
