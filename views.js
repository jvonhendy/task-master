/* ---------- views ---------- */
function inSel(t){
  const p=t&&proj(t.projectId);
  if(F.pr=='none')return !!t&&!t.projectId;
  if(F.pr)return !!t&&t.projectId==F.pr;
  if(F.fo)return !!p&&p.folderId==F.fo;
  return !!t;
}
let CF={},PS=false;
function scopeName(){
  if(F.pr=='none')return 'No project';
  if(F.pr){const p=proj(F.pr);return p?p.name:'All projects'}
  if(F.fo){const f=folder(F.fo);return f?f.name:'All projects'}
  return 'All projects';
}
function tSide(){
  const live=S.projects.filter(p=>!p.archived),cnt=p=>S.tasks.filter(t=>t.projectId==p.id&&stOf(t)!='done').length;
  const show=p=>!F.hide||cnt(p)>0||F.pr==p.id;
  const pb=p=>`<button data-a="fpr" data-id="${p.id}" class="${F.pr==p.id?'on':''}">${esc(p.name)}<small>${p.extId?esc(p.extId)+' · ':''}${cnt(p)} open</small></button>`;
  const fs=S.folders.map(f=>{
    const ps=live.filter(p=>p.folderId==f.id),vis=ps.filter(show),n=ps.reduce((a,p)=>a+cnt(p),0);
    if(F.hide&&!vis.length&&F.fo!=f.id)return '';
    return `<div class="fh ${F.fo==f.id&&!F.pr?'on':''}"><button class="chev" data-a="fcol" data-id="${f.id}" title="${CF[f.id]?'Expand':'Collapse'}">${CF[f.id]?'▸':'▾'}</button><button class="fn" data-a="ffo" data-id="${f.id}">${esc(f.name)}</button><span class="cn">${n}</span></div><div class="fp ${CF[f.id]?'cl':''}">${vis.map(pb).join('')||'<small class="mu">No projects</small>'}</div>`}).join('');
  const lone=live.filter(p=>!folder(p.folderId)&&show(p)).map(pb).join('');
  return `<div class="side${PS?' sheet':''}"><div class="sh"><b>Projects</b><button data-a="psheet">Done</button></div><label class="hid"><input type="checkbox" data-a="fhide" ${F.hide?'checked':''}> Hide empty</label><button data-a="fpr" data-id="" class="${!F.pr&&!F.fo?'on':''}">All projects</button>${fs}${lone}<button data-a="fpr" data-id="none" class="${F.pr=='none'?'on':''}">No project</button></div>`;
}
function tPanel(){
  const td=today(),mod=d=>d.getHours()*60+d.getMinutes();
  const es=S.entries.filter(e=>e.date==td&&inSel(task(e.taskId)));
  const run=S.timer&&ymd(new Date(S.timer.start))==td&&inSel(task(S.timer.taskId))?S.timer:null;
  const segs=es.filter(e=>e.start&&e.end).map(e=>({a:mod(new Date(e.start)),b:mod(new Date(e.end)),t:task(e.taskId),c:''}));
  if(run)segs.push({a:mod(new Date(run.start)),b:mod(new Date()),t:task(run.taskId),c:'rn'});
  const runM=run?(Date.now()-new Date(run.start))/60000:0;
  const tot=es.reduce((a,e)=>a+e.mins,0)+runM,bill=es.filter(e=>(task(e.taskId)||{}).billable).reduce((a,e)=>a+e.mins,0)+(run&&task(run.taskId).billable?runM:0);
  const wk=monday(new Date()),wm=S.entries.filter(e=>e.date>=wk&&inSel(task(e.taskId))).reduce((a,e)=>a+e.mins,0)+runM;
  const open=S.tasks.filter(t=>inSel(t)&&stOf(t)=='active').length;
  const lo=Math.min(480,...segs.map(g=>Math.floor(g.a/60)*60)),hi=Math.max(1080,...segs.map(g=>Math.ceil((g.b||g.a+1)/60)*60)),sp=hi-lo,step=Math.ceil(sp/60/5);
  const ticks=[];for(let h=lo/60;h<=hi/60;h+=step)ticks.push(h);
  const hl=h=>(h%12||12)+(h<12||h==24?'am':'pm');
  const pc=x=>(x-lo)/sp*100,st=(n,l)=>`<div><b>${n}</b><span>${l}</span></div>`;
  return `<div class="pn"><div class="pst">${st(dur(tot),'Today')+st(dur(bill),'Billable today')+st(dur(wm),'This week')+st(open,'Active tasks')}</div>
  <div class="vt"><div class="vh"><b>Timeline</b><span class="meta">dark = billable · grey = non-billable</span></div><div class="vtl">${ticks.map(h=>`<em style="--a:${pc(h*60)}%">${hl(h)}</em>`).join('')}${segs.map(g=>`<i class="${g.c||(g.t.billable?'':'nb')}" title="${esc(g.t.title)} ${pad(Math.floor(g.a/60))}:${pad(g.a%60)}–${pad(Math.floor(g.b/60))}:${pad(g.b%60)}" style="--a:${pc(g.a)}%;--s:${Math.max(.4,(g.b-g.a)/sp*100)}%"></i>`).join('')}</div></div></div>`;
}
function vTasks(){
  const ts=S.tasks.filter(inSel).filter(t=>F.st=='all'||(F.st=='notdone'?stOf(t)!='done':stOf(t)==F.st)).filter(t=>!F.pri||t.priority==F.pri).sort(byPri);
  const td=today(),npr=F.pr&&F.pr!='none'?F.pr:'';
  const gk=t=>stOf(t)=='done'?3:t.due&&t.due<td?0:t.due==td?1:2,GL=['Overdue','Due today','Later & no date','Done'];
  const tile=t=>{
    const run=S.timer&&S.timer.taskId==t.id,p=proj(t.projectId),fo=p&&folder(p.folderId),c=cat(t.catId),s=sub(t.catId,t.subId),m=taskMins(t.id);
    const dn=stOf(t)=='done',dc=t.due&&!dn?(t.due<td?'over':t.due==td?'tod':''):'';
    return `<div class="item ${dn?'done':''} ${run?'on':''}"><button class="pl" data-a="tm" data-id="${t.id}" title="${run?'Stop timer':'Start timer'}">${run?'■':'▶'}</button>
      <div class="g"><div class="tt">${chip(t)}<button class="lnk" data-a="viewtask" data-id="${t.id}">${esc(t.title)}</button>${['backlog','hold'].includes(stOf(t))?`<span class="bk">${SL[stOf(t)]}</span>`:''}${t.billable?'<span class="bl">Billable</span>':''}</div>
      <div class="meta">${p?`<span>${fo?esc(fo.name)+' › ':''}${esc(p.name)}${p.extId?' ('+esc(p.extId)+')':''}</span>`:''}${c?`<span>${esc(c.name)}${s?' / '+esc(s.name):''}</span>`:''}${t.due?`<span class="${dc}">${t.waitUntil&&t.waitUntil>td?'Next':'Due'} ${esc(t.due)}${dc=='over'?' (overdue)':dc=='tod'?' (today)':''}</span>`:''}${recText(t.rec)?`<span>${recText(t.rec)}</span>`:''}</div></div>
      <span class="num meta">${m?dur(m):''}</span><input type="checkbox" class="ck" data-a="done" data-id="${t.id}" ${dn?'checked':''} title="${t.waitUntil&&dn?'Undo (back to this occurrence)':'Mark done'}"></div>`};
  const groups=GL.map((l,i)=>{const g=ts.filter(t=>gk(t)==i);return g.length?`<div class="gh${i==0?' o':''}">${l} · ${g.length}</div>`+g.map(tile).join(''):''}).join('');
  return clockBar()+`<div class="tm3">${PS?'<div class="sbk" data-a="psheet"></div>':''}${tSide()}
    <div class="mtop"><button class="scope" data-a="psheet">${esc(scopeName())} ▾</button><button class="pri" data-a="newtask" data-pr="${npr}">+ New task</button></div>
    <div class="ar-h">${heroTimer()}</div>${tPanel()}
    <div class="ar-l"><div class="bar"><button class="pri dk" data-a="newtask" data-pr="${npr}">+ New task</button>
    <select data-f="st" aria-label="Status">${[['active','Active'],['backlog','Backlog'],['hold','On Hold'],['done','Done'],['notdone','Not done'],['all','All statuses']].map(([v,l])=>opt(v,l,F.st==v)).join('')}</select>
    <select data-f="pri" aria-label="Priority">${opt('','Any priority',!F.pri)+['P1','P2','P3','P4'].map(v=>opt(v,v,F.pri==v)).join('')}</select><span class="meta sp dk">${ts.length} task${ts.length==1?'':'s'}</span></div>`+
    (ts.length?groups:`<div class="empty">No tasks here. Add one to get started.</div>`)+`</div></div>`;
}

function tFilt(){
  const q=TF.q.trim().toLowerCase();
  return S.entries.filter(e=>{
    const t=task(e.taskId)||{};
    return (!TF.from||e.date>=TF.from)&&(!TF.to||e.date<=TF.to)
      &&(!TF.pr||(TF.pr=='none'?!t.projectId:t.projectId==TF.pr))
      &&(!TF.bill||(TF.bill=='y')==!!t.billable)&&(!TF.task||e.taskId==TF.task)&&(!TF.cat||t.catId==TF.cat)&&(!TF.sub||t.subId==TF.sub)
      &&(!q||((e.note||'')+' '+(t.title||'')).toLowerCase().includes(q))});
}
function vTime(){
  const td=today(),wk=monday(new Date()),mo=td.slice(0,7);
  const sum=f=>S.entries.filter(f).reduce((a,e)=>a+e.mins,0);
  const fe=tFilt(),fm=fe.reduce((a,e)=>a+e.mins,0),fb=fe.filter(e=>(task(e.taskId)||{}).billable).reduce((a,e)=>a+e.mins,0),on=Object.values(TF).some(v=>v);
  const es=[...fe].sort((a,b)=>(b.start||b.date).localeCompare(a.start||a.date)).slice(0,200).reverse();
  const tfOpen=!(S.opt&&S.opt.tfHide),nAct=Object.values(TF).filter(v=>v).length,range=TF.from||TF.to?(TF.from==TF.to?(TF.from==td?'today':TF.from):(TF.from||'…')+' to '+(TF.to||'…')):'all dates';
  const subs=((cat(TF.cat)||{}).subs)||[];
  return `<div class="stats"><div><b>${dur(sum(e=>e.date==td))}</b><span>Today</span></div>
    <div><b>${dur(sum(e=>e.date>=wk))}</b><span>This week</span></div>
    <div><b>${dur(sum(e=>e.date.slice(0,7)==mo))}</b><span>This month</span></div>
    <div><b>${dur(fm)}</b><span>${on?'Matching filters':'All time'} (${fe.length} entries)</span></div><div><b>${dur(fb)}</b><span>Billable${on?' (filtered)':''}</span></div></div>
    <div class="card"><button class="tg" data-a="togtf" aria-expanded="${tfOpen}">${tfOpen?'▾':'▸'} Filters</button>${tfOpen?'':`<span class="meta"> · ${range}${nAct>(TF.from||TF.to?(TF.from&&TF.to?2:1):0)?', plus other filters':''}</span>`}`+(tfOpen?`<div class="two">`+
    fld('From',`<input type="date" data-t="from" value="${esc(TF.from)}">`)+
    fld('To',`<input type="date" data-t="to" value="${esc(TF.to)}">`)+
    fld('Project',`<select data-t="pr">${opt('','All projects',!TF.pr)+opt('none','No project',TF.pr=='none')+S.projects.map(p=>opt(p.id,p.name,p.id==TF.pr)).join('')}</select>`)+
    fld('Task',`<select data-t="task">${opt('','All tasks',!TF.task)+S.tasks.map(t=>opt(t.id,t.title,t.id==TF.task)).join('')}</select>`)+
    fld('Category',`<select data-t="cat">${opt('','All categories',!TF.cat)+S.cats.map(c=>opt(c.id,c.name,c.id==TF.cat)).join('')}</select>`)+
    fld('Subcategory',`<select data-t="sub"${TF.cat?'':' disabled'}>${opt('','All',!TF.sub)+subs.map(x=>opt(x.id,x.name,x.id==TF.sub)).join('')}</select>`)+
    fld('Billable',`<select data-t="bill">${opt('','All',!TF.bill)+opt('y','Billable',TF.bill=='y')+opt('n','Non-billable',TF.bill=='n')}</select>`)+`</div>`+fld('Search task or note',`<input data-t="q" value="${esc(TF.q)}">`)+
    `<div class="acts"><button data-a="tftoday">Today</button><button data-a="clrtf"${on?'':' disabled'}>Clear filters</button></div>`:'')+`</div>
    <div class="bar"><button class="pri" data-a="newtime">+ Add time</button>${fe.length>200?`<span class="meta">Showing the latest 200 of ${fe.length}</span>`:''}</div>`+
  (es.length?`<div class="scroll"><table><tr><th>Date</th><th>Time</th><th>Task</th><th>Project</th><th>Category</th><th>Billable</th><th>Duration</th><th>Note</th><th></th></tr>`+
    es.map(e=>{const t=task(e.taskId),p=t&&proj(t.projectId),c=t&&cat(t.catId),sc=t&&sub(t.catId,t.subId);
      return `<tr><td>${e.date}</td><td>${e.start?hm(e.start)+'–'+hm(e.end):'manual'}</td><td>${t?`<button class="lnk" data-a="viewtask" data-id="${t.id}">${esc(t.title)}</button>`:'(deleted task)'}</td><td>${esc(p?p.name:'')}</td><td>${esc(c?c.name+(sc?' / '+sc.name:''):'')}</td><td>${t&&t.billable?'Yes':''}</td><td class="num">${dur(e.mins)}</td><td>${esc(e.note)}</td><td><button class="x" data-a="delentry" data-id="${e.id}" title="Delete">✕</button></td></tr>`}).join('')+`</table></div>`
   :`<div class="empty">${on?'No entries match these filters.':'No time logged yet. Start a timer on a task or add time manually.'}</div>`);
}

/* ---------- hero timer, task screen, focus mode ---------- */
function clockHTML(on){
  return `<div class="hero-clock${on?' on':''}"${on?' data-clock':''}>${on?clock(Date.now()-new Date(S.timer.start)):'00:00:00'}</div>`;
}
function liveStat(base,label,run){
  const m=run?(Date.now()-new Date(S.timer.start))/60000:0;
  return `<div><b${run?` data-live="${base}"`:''}>${dur(base+m)}</b><span>${label}</span></div>`;
}
function heroTimer(){
  const r=S.timer;
  if(!r)return `<div class="hero">${clockHTML(0)}<div class="hm"><div class="hlab">No timer running</div><div class="meta">Press ▶ on a task to start tracking.</div></div></div>`;
  const t=task(r.taskId),p=t&&proj(t.projectId),fo=p&&folder(p.folderId),c=t&&cat(t.catId),s=t&&sub(t.catId,t.subId);
  const bits=[p?(fo?fo.name+' › ':'')+p.name+(p.extId?' ('+p.extId+')':''):'',c?c.name+(s?' / '+s.name:''):''].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('');
  return `<div class="hero on">${clockHTML(1)}<div class="hm"><div class="hlab">● Tracking</div>
    <div class="hname">${t?`<button class="lnk" data-a="viewtask" data-id="${t.id}">${esc(t.title)}</button>`:'Task'}</div>
    <div class="meta">${bits}</div>
    <div class="hact"><button class="pri" data-a="stop">■ Stop</button>${t?`<button data-a="focusgo" data-id="${t.id}">⛶ Focus</button>`:''}</div></div></div>`;
}
function detailTimer(t,run){
  return `<div class="hero${run?' on':''}">${clockHTML(run)}<div class="hm"><div class="hlab">${run?'● Tracking':S.timer?'Another task is being timed':'Not tracking'}</div>
    ${!run&&S.timer?'<div class="meta">Starting here stops that timer.</div>':''}
    <div class="hact"><button class="pri" data-a="tm" data-id="${t.id}">${run?'■ Stop':'▶ Start'}</button><button data-a="focus">⛶ Focus mode</button></div></div></div>`;
}
function setProp(id,k,el){
  const t=task(id);if(!t)return;
  let re=false;
  if(k=='title'){const v=el.value.trim();if(!v){el.value=t.title;return}t.title=v}
  else if(k=='projectId'||k=='subId'||k=='due'||k=='priority')t[k]=el.value;
  else if(k=='catId'){t.catId=el.value;t.subId='';re=true}
  else if(k=='status'){setStatus(t,el.value);re=true}
  else if(k=='completedAt'){const v=el.value||t.completedAt||today();t.completedAt=v;el.value=v;t.completedTs=''}
  else if(k=='billable')t.billable=el.checked;
  else if(k=='rtype'){t.rec={type:el.value,n:(t.rec&&t.rec.n)||1};if(el.value=='none'){t.waitUntil='';t.prevDue=''}re=true}
  else if(k=='rn'){t.rec=t.rec||{type:'none',n:1};t.rec.n=Math.max(1,+el.value||1);el.value=t.rec.n}
  save();if(re)render();
}
function vTaskDetail(t){
  const es=S.entries.filter(e=>e.taskId==t.id).sort((a,b)=>(b.start||b.date).localeCompare(a.start||a.date));
  const td=today(),wk=monday(new Date());
  const sum=f=>es.filter(f).reduce((a,e)=>a+e.mins,0);
  const run=!!(S.timer&&S.timer.taskId==t.id),dn=stOf(t)=='done',r=t.rec||{type:'none',n:1};
  const P=k=>`data-p="${k}" data-id="${t.id}"`;
  return `<div class="bar"><button data-a="backtask">← Back</button>
    <button data-a="done" data-id="${t.id}">${dn?'↺ Undo done':'✓ Mark done'}</button>
    <button data-a="addtime" data-id="${t.id}">+ Time</button>
    <button class="x sp" data-a="deltask" data-id="${t.id}" title="Delete">✕</button></div>
  <input class="tin" ${P('title')} value="${esc(t.title)}" aria-label="Task title">
  ${detailTimer(t,run)}
  <div class="stats">${liveStat(sum(()=>true),'Total time spent',run)+liveStat(sum(e=>e.date==td),'Today',run)+liveStat(sum(e=>e.date>=wk),'This week',run)+`<div><b>${es.length}</b><span>Entries</span></div>`}</div>
  <div class="card"><h2 style="margin:0 0 10px">Properties</h2>
    <div class="two">${fld('Status',`<select ${P('status')}>${STATUSES.map(([v,l])=>opt(v,l,stOf(t)==v)).join('')}</select>`)}${t.status=='done'&&stOf(t)=='done'&&!recOn(t)?fld('Completed',`<input type="date" ${P('completedAt')} value="${esc(t.completedAt||'')}">`):''}</div>
    ${fld('Project',`<select ${P('projectId')}>${projOpts(t.projectId)}</select>`)}
    <div class="two">${fld('Category',`<select ${P('catId')}>${catOpts(t.catId)}</select>`)}${fld('Subcategory',`<select ${P('subId')}>${subOpts(t.catId,t.subId)}</select>`)}</div>
    <div class="two">${fld('Due date',`<input type="date" ${P('due')} value="${esc(t.due)}">`)}${fld('Priority',`<select ${P('priority')}>${opt('','None',!t.priority)+['P1','P2','P3','P4'].map(v=>opt(v,v,t.priority==v)).join('')}</select>`)}</div>
    <div class="two">${fld('Repeats',`<select ${P('rtype')}>${['none','daily','weekly','monthly','yearly'].map(v=>opt(v,v=='none'?'Does not repeat':v[0].toUpperCase()+v.slice(1),r.type==v)).join('')}</select>`)}${fld('Every (number)',`<input type="number" min="1" ${P('rn')} value="${r.n||1}"${r.type=='none'?' disabled':''}>`)}</div>
    <div class="cks"><label class="cc"><input type="checkbox" ${P('billable')} ${t.billable?'checked':''}> Billable</label></div>
    <div class="meta">Created ${esc(createdOf(t))}${t.status=='done'&&t.completedTs&&ldt(t.completedTs).slice(0,10)==t.completedAt?' · Completed '+esc(ldt(t.completedTs)):''}</div></div>
  <h2>Notes</h2>
  <textarea rows="7" data-ch="tnotes" data-id="${t.id}" placeholder="Add notes…">${esc(t.notes||'')}</textarea>
  <h2>Time log</h2>`+
  (es.length||run?`<div class="scroll"><table><tr><th>Date</th><th>Start</th><th>End</th><th>Duration</th><th>Note</th><th></th></tr>`+
    (run?`<tr><td>${ymd(new Date(S.timer.start))}</td><td>${hm(S.timer.start)}</td><td>running…</td><td class="num">in progress</td><td></td><td></td></tr>`:'')+
    es.map(e=>`<tr><td>${e.date}</td><td>${e.start?hm(e.start):'manual'}</td><td>${e.end?hm(e.end):''}</td><td class="num">${dur(e.mins)}</td><td><input data-ch="enote" data-id="${e.id}" value="${esc(e.note)}" placeholder="Add note" style="width:100%;min-width:160px"></td><td><button class="x" data-a="delentry" data-id="${e.id}" title="Delete">✕</button></td></tr>`).join('')+`</table></div>`
   :`<div class="empty">No time logged on this task yet.</div>`);
}
function vFocus(t){
  const run=!!(S.timer&&S.timer.taskId==t.id),td=today();
  const es=S.entries.filter(e=>e.taskId==t.id),sum=f=>es.filter(f).reduce((a,e)=>a+e.mins,0);
  const p=proj(t.projectId),fo=p&&folder(p.folderId),c=cat(t.catId),s=sub(t.catId,t.subId);
  const bits=[p?(fo?fo.name+' › ':'')+p.name+(p.extId?' ('+p.extId+')':''):'',c?c.name+(s?' / '+s.name:''):'',t.due?'Due '+t.due:''].filter(Boolean).map(x=>`<span>${esc(x)}</span>`).join('');
  return `<div class="focus" role="dialog" aria-label="Focus mode">
    <div class="ftop"><button data-a="unfocus">← Exit focus</button></div>
    <div class="fin">
      <div class="fname">${chip(t)}${esc(t.title)}</div>
      <div class="meta fmeta">${bits}</div>
      ${clockHTML(run)}
      <button class="fbtn pri" data-a="tm" data-id="${t.id}">${run?'■ Stop':'▶ Start'}</button>
      <div class="stats">${liveStat(sum(e=>e.date==td),'Today',run)+liveStat(sum(()=>true),'Total',run)}</div>
      <textarea rows="5" data-ch="tnotes" data-id="${t.id}" placeholder="Notes…" aria-label="Notes">${esc(t.notes||'')}</textarea>
    </div></div>`;
}

function vProjDetail(p){
  const ts=S.tasks.filter(t=>t.projectId==p.id).sort(byPri);
  const es=S.entries.filter(e=>{const t=task(e.taskId);return t&&t.projectId==p.id});
  const td=today(),wk=monday(new Date()),mo=td.slice(0,7);
  const sum=f=>es.filter(f).reduce((a,e)=>a+e.mins,0);
  const total=sum(()=>true),fo=folder(p.folderId),sumB=es.filter(e=>(task(e.taskId)||{}).billable).reduce((a,e)=>a+e.mins,0);
  const g={};
  es.forEach(e=>{const t=task(e.taskId),c=cat(t.catId),sc=sub(t.catId,t.subId),k=c?c.name+(sc?' / '+sc.name:''):'Uncategorized';g[k]=(g[k]||0)+e.mins});
  const bar=m=>total?`<div class="bar2"><i style="width:${Math.round(m/total*100)}%"></i></div>`:'';
  const cnt=k=>ts.filter(t=>stOf(t)==k).length;
  const st=(n,l)=>`<div><b>${n}</b><span>${l}</span></div>`;
  return `<div class="bar"><button data-a="backproj">← Projects</button><button class="pri" data-a="newtask" data-pr="${p.id}">+ Task</button><button data-a="editproj" data-id="${p.id}">Edit project</button><button data-a="arch" data-id="${p.id}">${p.archived?'Unarchive':'Archive'}</button></div>
  <h2 style="margin-top:0">${esc(p.name)}${p.extId?`<span class="bk">ID ${esc(p.extId)}</span>`:''}${p.archived?'<span class="bk">Archived</span>':''}</h2>
  ${p.desc?`<p style="white-space:pre-wrap;margin:0 0 8px">${esc(p.desc)}</p>`:''}
  <div class="meta" style="margin-bottom:10px"><span>${p.extId?'External ID: '+esc(p.extId):'No external ID'}</span><span>${fo?'Folder: '+esc(fo.name):'No folder'}</span></div>
  <div class="stats">${st(dur(total),'Total logged')+st(dur(sumB),'Billable')+st(dur(sum(e=>e.date==td)),'Today')+st(dur(sum(e=>e.date>=wk)),'This week')+st(dur(sum(e=>e.date.slice(0,7)==mo)),'This month')+st(cnt('active'),'Active')+st(cnt('hold'),'On Hold')+st(cnt('backlog'),'Backlog')+st(cnt('done'),'Done')}</div>
  <h2>Tasks</h2>`+
  (ts.length?`<div class="scroll"><table><tr><th>Priority</th><th>Task</th><th>Status</th><th>Due</th><th>Billable</th><th>Logged</th><th></th></tr>`+
    ts.map(t=>{const m=taskMins(t.id);return `<tr><td>${esc(t.priority||'')}</td><td><button class="lnk" data-a="viewtask" data-id="${t.id}">${esc(t.title)}</button></td><td>${SL[stOf(t)]}</td><td>${esc(t.due||'')}</td><td>${t.billable?'Yes':''}</td><td class="num">${m?dur(m)+bar(m):''}</td><td><button data-a="edit" data-id="${t.id}">Edit</button></td></tr>`}).join('')+`</table></div>`
   :`<div class="empty">No tasks in this project yet.</div>`)+
  `<h2>Time by category</h2>`+
  (Object.keys(g).length?Object.entries(g).sort((a,b)=>b[1]-a[1]).map(([k,m])=>`<div class="item"><div class="g">${esc(k)}${bar(m)}</div><span class="num">${dur(m)}</span></div>`).join('')
   :`<div class="empty">No time logged on this project yet.</div>`);
}

function vProjects(){
  const pd=PV&&proj(PV);if(PV&&!pd)PV='';if(pd)return vProjDetail(pd);
  const row=p=>{const open=S.tasks.filter(t=>t.projectId==p.id&&stOf(t)!='done').length,m=S.entries.filter(e=>{const t=task(e.taskId);return t&&t.projectId==p.id}).reduce((a,e)=>a+e.mins,0);
    return `<div class="item"><div class="g"><div class="tt">${esc(p.name)}${p.archived?'<span class="bk">Archived</span>':''}</div>${p.desc?`<div class="meta">${esc(p.desc.slice(0,140))}${p.desc.length>140?'…':''}</div>`:''}<div class="meta"><span>${p.extId?'External ID: '+esc(p.extId):'No external ID'}</span><span>${open} open tasks</span><span class="num">${dur(m)} logged</span></div></div>
    <button data-a="viewproj" data-id="${p.id}">View</button><button data-a="editproj" data-id="${p.id}">Edit</button><button data-a="arch" data-id="${p.id}">${p.archived?'Unarchive':'Archive'}</button><button class="x" data-a="delproj" data-id="${p.id}" title="Delete">✕</button></div>`};
  const un=S.projects.filter(p=>!folder(p.folderId)&&!p.archived),ar=S.projects.filter(p=>p.archived);
  return `<div class="bar"><button class="pri" data-a="newproj">+ New project</button><button data-a="newfolder">+ New folder</button>${ar.length?`<button data-a="toggarch">${PA?'Hide':'Show'} archived (${ar.length})</button>`:''}</div>`+
    S.folders.map(f=>`<div class="row"><h2 style="flex:1;margin:10px 0 4px">${esc(f.name)}</h2><button data-a="editfolder" data-id="${f.id}">Rename</button><button class="x" data-a="delfolder" data-id="${f.id}" title="Delete">✕</button></div>`+
      (S.projects.filter(p=>p.folderId==f.id&&!p.archived).map(row).join('')||'<div class="meta" style="margin-bottom:8px">No projects in this folder.</div>')).join('')+
    (un.length?(S.folders.length?'<h2>No folder</h2>':'')+un.map(row).join(''):'')+
    (PA&&ar.length?'<h2>Archived</h2>'+ar.map(row).join(''):'')+
    (!S.projects.length?'<div class="empty">No projects yet. Projects group tasks and carry an external ID for reporting.</div>':'');
}

function signHTML(){return `<h2>Sign-off text</h2><div class="meta" style="margin-bottom:8px">One is picked at random for the bottom of each time receipt.</div>
  ${signList().map((x,i)=>`<div class="row"><input data-ch="sign" data-id="${i}" value="${esc(x)}"><button class="x" data-a="delsign" data-id="${i}" title="Delete">✕</button></div>`).join('')}
  <div class="row"><input id="newsign" placeholder="New sign-off"><button data-a="addsign" class="pri">Add</button></div>
  <div class="bar"><button data-a="signreset">Restore the default list</button></div>
  `}
let SP='cats';
const SETP=[['cats','Categories'],['clock','Clock in / out'],['store','Data storage'],['backup','Backup'],['upd','Updates']];
function vSettings(){
  const pg={cats:vSetCats,clock:()=>`<h2>Clock in / out</h2><label class="cc"><input type="checkbox" data-ch="anim" ${S.opt&&S.opt.anim===false?'':'checked'}> Play time clock animations</label><div class="meta" style="margin-bottom:8px">Turn off to clock in and out instantly. The end-of-day receipt still appears when you clock out.</div>
  `+signHTML(),store:vStorage,backup:()=>`<h2>Backup</h2><div class="bar"><button data-a="backup">Download backup (JSON)</button>
  <label>Restore: <input type="file" accept=".json" data-ch="restore"></label></div>
  <div class="meta" id="sst"></div><div class="meta">Download a backup now and then.</div>
  `,upd:vUpdates}[SP]||vSetCats;
  return `<div class="st"><nav class="sn">${SETP.map(([k,l])=>`<button data-a="spage" data-id="${k}" class="${SP==k?'on':''}">${l}${k=='upd'&&UPD.avail?' <span class="dot"></span>':''}</button>`).join('')}</nav><div class="sc">${pg()}</div></div>`;
}
function vSetCats(){
  const o={...(S.opt||{}),catsHide:false},shut=o.catShut||{},tg=(a,id,open,label)=>`<button class="tg" data-a="${a}" data-id="${id}" aria-expanded="${open}">${open?'▾':'▸'} ${label}</button>`;
  return `<h2 style="margin-top:0">Categories (${S.cats.length})</h2>`+(o.catsHide?'':`<div class="meta" style="margin-bottom:8px">Two levels: a category and its subcategories. Renaming applies to existing tasks.</div>`+
  S.cats.map(c=>`<div class="card"><div class="row">${tg('togcat',c.id,!shut[c.id],'')}<input data-ch="cname" data-id="${c.id}" value="${esc(c.name)}"><button class="x" data-a="delcat" data-id="${c.id}" title="Delete">✕</button></div>
    <div class="subs"${shut[c.id]?' hidden':''}>${c.subs.map(s=>`<div class="row"><input data-ch="sname" data-id="${c.id}" data-sid="${s.id}" value="${esc(s.name)}"><button class="x" data-a="delsub" data-id="${c.id}" data-sid="${s.id}" title="Delete">✕</button></div>`).join('')}
    <div class="row"><input id="ns_${c.id}" placeholder="New subcategory"><button data-a="addsub" data-id="${c.id}">Add</button></div></div></div>`).join('')+
  `<div class="row"><input id="newcat" placeholder="New category"><button data-a="addcat" class="pri">Add category</button></div>`);
}
function vUpdates(){
  const last=UPD.last?new Date(UPD.last).toLocaleString():'never';
  return `<h2 style="margin-top:0">Updates</h2>
  <div class="meta" style="margin-bottom:8px">Docket build ${BUILD}. It checks for a new version about once a day. Last checked: ${esc(last)}.</div>
  ${UPD.avail?`<div class="card">A new version is available. <button class="pri" data-a="updgo">Reload to update</button></div>`:UPD.msg?`<div class="meta" style="margin-bottom:8px">${esc(UPD.msg)}</div>`:''}
  <div class="bar"><button data-a="updcheck" ${UPD.busy?'disabled':''}>${UPD.busy?'Checking…':'Check for updates'}</button></div>`;
}

/* ---------- export ---------- */
function buildRows(){
  const r=allRows(),keep=r[0].map((h,i)=>X.hide[h]?-1:i).filter(i=>i>=0);
  return r.map(x=>keep.map(i=>x[i]));
}
function allRows(){
  if(X.mode=='shifts')return shiftRows();
  const es=S.entries.filter(e=>(!X.from||e.date>=X.from)&&(!X.to||e.date<=X.to))
    .filter(e=>{const t=task(e.taskId);return (!X.pr||(t&&t.projectId==X.pr))&&(!X.bill||(X.bill=='y')==!!(t&&t.billable))})
    .sort((a,b)=>(a.date+(a.start||'')).localeCompare(b.date+(b.start||'')));
  const info=e=>{const t=task(e.taskId)||{},p=proj(t.projectId)||{},f=folder(p.folderId)||{},c=cat(t.catId)||{},s=sub(t.catId,t.subId)||{};
    return {t,p,f,c,s}};
  const h2=m=>(m/60).toFixed(2);
  if(X.mode=='events'){
    return [['Date','Start','End','Minutes','Hours','Task','Priority','Status','Due Date','Created','Billable','Project ID','Project','Folder','Category','Subcategory','Note','Clock In','Clock Out'],
      ...[...es.map(e=>{const i=info(e);return {k:e.date+(e.start||''),r:[e.date,ldt(e.start),ldt(e.end),+e.mins.toFixed(2),h2(e.mins),i.t.title||'',i.t.priority||'',i.t.id?SL[stOf(i.t)]:'',i.t.due||'',i.t.id?createdOf(i.t):'',i.t.billable?'Yes':'No',i.p.extId||'',i.p.name||'',i.f.name||'',i.c.name||'',i.s.name||'',e.note||'',...clk(e)]}}),...gapRows()].sort((a,b)=>a.k.localeCompare(b.k)).map(x=>x.r)];
  }
  const per=d=>X.mode=='day'?d:X.mode=='week'?isoWeek(new Date(d+'T00:00')):X.mode=='month'?d.slice(0,7):d.slice(0,4);
  const g={};
  es.forEach(e=>{const i=info(e),p=per(e.date),k=[p,i.p.id,i.t.catId,i.t.subId,X.bytask?e.taskId:''].join('|');
    (g[k]=g[k]||{p,i,n:0,m:0,b:0});g[k].n++;g[k].m+=e.mins;if(i.t.billable)g[k].b+=e.mins});
  idleIn().forEach(gp=>{const p=per(gp.date),k=[p,'~idle','','',X.bytask?'~idle':''].join('|');
    (g[k]=g[k]||{p,i:{t:X.bytask?{title:NOTASK}:{},p:{name:NOTASK},f:{},c:{},s:{}},n:0,m:0,b:0});g[k].n++;g[k].m+=gp.mins});
  const head=['Period','Project ID','Project','Folder','Category','Subcategory',...(X.bytask?['Task','Priority','Status','Due Date','Billable']:[]),'Entries','Minutes','Hours','Billable Minutes','Billable Hours'];
  return [head,...Object.values(g).sort((a,b)=>a.p.localeCompare(b.p)||(a.i.p.name||'').localeCompare(b.i.p.name||'')).map(r=>
    [r.p,r.i.p.extId||'',r.i.p.name||'',r.i.f.name||'',r.i.c.name||'',r.i.s.name||'',...(X.bytask?[r.i.t.title||'',r.i.t.priority||'',r.i.t.id?SL[stOf(r.i.t)]:'',r.i.t.due||'',r.i.t.billable?'Yes':'No']:[]),r.n,+r.m.toFixed(2),h2(r.m),+r.b.toFixed(2),h2(r.b)])];
}
function vExport(){
  const rows=buildRows(),M=[['events','Each timer / event'],['day','Summary by day'],['week','Summary by week'],['month','Summary by month'],['year','Summary by year'],['shifts','Clock in / out log']];
  return `<div class="card"><div class="two">
    ${fld('Report',`<select data-x="mode">${M.map(([v,l])=>opt(v,l,X.mode==v)).join('')}</select>`)}
    ${fld('Project',`<select data-x="pr">${opt('','All projects',!X.pr)+S.projects.map(p=>opt(p.id,p.name,p.id==X.pr)).join('')}</select>`)}
    ${fld('From',`<input type="date" data-x="from" value="${esc(X.from)}">`)}
    ${fld('To',`<input type="date" data-x="to" value="${esc(X.to)}">`)}
    ${fld('Billable',`<select data-x="bill">${opt('','All tasks',!X.bill)+opt('y','Billable only',X.bill=='y')+opt('n','Non-billable only',X.bill=='n')}</select>`)}</div>
    ${X.mode!='events'&&X.mode!='shifts'?`<label><input type="checkbox" data-x="bytask" ${X.bytask?'checked':''}> Break down by task</label>`:''}
    <div class="cols"><span class="meta">Columns</span><button data-a="colall">All</button><button data-a="colnone">None</button>${allRows()[0].map(h=>`<label class="cc"><input type="checkbox" data-col="${esc(h)}" ${X.hide[h]?'':'checked'}> ${esc(h)}</label>`).join('')}</div>
    <div class="acts"><span class="meta" style="margin-right:auto">${rows.length-1} rows · ${rows[0].length} columns</span><button class="pri" data-a="csv" ${rows[0].length?'':'disabled'}>Download CSV</button></div></div>
    <h2>Preview</h2>`+(!rows[0].length?`<div class="empty">Select at least one column.</div>`:rows.length>1?`<div class="scroll"><table>${rows.slice(0,11).map((r,i)=>`<tr>${r.map(c=>i?`<td>${esc(c)}</td>`:`<th>${esc(c)}</th>`).join('')}</tr>`).join('')}</table></div>`
    :`<div class="empty">No time entries match these filters.</div>`);
}

/* ---------- render ---------- */
let IR={range:'30',pr:'',from:'',to:''};
function insRange(td){
  const addD=(str,n)=>{const x=new Date(str+'T00:00');x.setDate(x.getDate()+n);return ymd(x)},now=new Date(),y=now.getFullYear(),m=now.getMonth(),mon=monday(now),r=IR.range;
  const cap=x=>x>td?td:x;
  if(r=='today')return[td,td];
  if(r=='yesterday'){const d=addD(td,-1);return[d,d]}
  if(r=='week')return[mon,td];
  if(r=='lastweek')return[addD(mon,-7),addD(mon,-1)];
  if(r=='month')return[ymd(new Date(y,m,1)),td];
  if(r=='lastmonth')return[ymd(new Date(y,m-1,1)),ymd(new Date(y,m,0))];
  if(r=='custom'){let a=IR.from||addD(td,-29),b=IR.to||td;if(a>b)[a,b]=[b,a];return[a,b]}
  if(r=='all')return['',td];
  return[addD(td,-(+r-1)),td];
}
function vInsights(){
  const td=today(),[from0,to]=insRange(td);
  const selT=t=>!IR.pr||(t&&t.projectId==IR.pr);
  let from=from0;
  const all=S.entries.filter(e=>selT(task(e.taskId)));
  if(!from)from=all.map(e=>e.date).sort()[0]||td;
  const inR=d=>d&&d>=from&&d<=to;
  const es=all.filter(e=>inR(e.date)),isB=e=>(task(e.taskId)||{}).billable;
  const tot=es.reduce((a,e)=>a+e.mins,0),bill=es.filter(isB).reduce((a,e)=>a+e.mins,0),ad=new Set(es.map(e=>e.date)).size;
  const ts=S.tasks.filter(selT),open=ts.filter(t=>stOf(t)=='active');
  const over=open.filter(t=>t.due&&t.due<td).sort((a,b)=>a.due.localeCompare(b.due));
  const wkEnd=ymd(new Date(Date.now()+7*864e5)),soon=open.filter(t=>t.due&&t.due>=td&&t.due<=wkEnd).length;
  const doneN=ts.reduce((a,t)=>a+(inR(t.completedAt)?1:0)+(t.hist||[]).filter(inR).length,0);
  const made=ts.filter(t=>inR(t.created)).length,undated=ts.filter(t=>t.status=='done'&&!t.completedAt).length;
  const dl=[];for(let d=new Date(from+'T00:00');ymd(d)<=to;d.setDate(d.getDate()+1))dl.push(ymd(d));
  const wk=dl.length>45,bk={},keys=[],key=d=>wk?monday(new Date(d+'T00:00')):d;
  dl.forEach(d=>{const k=key(d);if(!bk[k]){bk[k]={b:0,n:0};keys.push(k)}});
  es.forEach(e=>{const x=bk[key(e.date)];if(!x)return;if(isB(e))x.b+=e.mins;else x.n+=e.mins});
  const mx=Math.max(1,...keys.map(k=>bk[k].b+bk[k].n));
  const grp=f=>{const g={};es.forEach(e=>{const t=task(e.taskId)||{},k=f(t,e);(g[k.id]=g[k.id]||{l:k.l,s:k.s||'',m:0}).m+=e.mins});return Object.values(g).sort((a,b)=>b.m-a.m)};
  const byP=grp(t=>{const p=proj(t.projectId);return{id:p?p.id:'-',l:p?p.name:'No project',s:p&&p.extId||''}});
  const byC=grp(t=>{const c=cat(t.catId);return{id:c?c.id:'-',l:c?c.name:'Uncategorised'}});
  const byT=grp((t,e)=>({id:e.taskId,l:t.title||'(deleted task)',s:(proj(t.projectId)||{}).name||''})).slice(0,8);
  const hb=(rows,fmt,sum)=>{const m=Math.max(1,...rows.map(r=>r.m));return rows.length?rows.map(r=>`<div class="hb"><div class="hl" title="${esc(r.l)}">${esc(r.l)}${r.s?`<small>${esc(r.s)}</small>`:''}</div><div class="ht"><i style="width:${r.m/m*100}%"></i></div><div class="hv num">${fmt(r.m)}${sum?`<small>${Math.round(r.m/sum*100)}%</small>`:''}</div></div>`).join(''):'<div class="meta">Nothing to show yet.</div>'};
  const pr=['P1','P2','P3','P4',''].map(v=>({l:v||'No priority',m:open.filter(t=>(t.priority||'')==v).length})).filter(r=>r.m);
  const prows=S.projects.filter(p=>!p.archived&&(!IR.pr||p.id==IR.pr)).map(p=>{
    const pe=es.filter(e=>(task(e.taskId)||{}).projectId==p.id),m=pe.reduce((a,e)=>a+e.mins,0),b=pe.filter(isB).reduce((a,e)=>a+e.mins,0),pt=S.tasks.filter(t=>t.projectId==p.id);
    return {p,m,b,o:pt.filter(t=>stOf(t)=='active').length,ov:pt.filter(t=>stOf(t)=='active'&&t.due&&t.due<td).length,d:pt.filter(t=>stOf(t)=='done').length}}).sort((a,b)=>b.m-a.m);
  const SC={backlog:'var(--mu)',active:'var(--ac)',hold:'var(--am)',done:'var(--ok)'};
  const bySt=STATUSES.filter(([k])=>k!='done').map(([k,l])=>({k,l,n:ts.filter(t=>stOf(t)==k).length})),stTot=bySt.reduce((a,r)=>a+r.n,0);
  const stCard=stTot?`<div class="sbar" role="img" aria-label="Tasks by status">${bySt.filter(r=>r.n).map(r=>`<i style="flex:${r.n};background:${SC[r.k]}" title="${r.l}: ${r.n}"></i>`).join('')}</div>
    <div class="slg">${bySt.map(r=>`<div><b style="background:${SC[r.k]}"></b>${r.l}<span>${r.n}<small>${Math.round(r.n/stTot*100)}%</small></span></div>`).join('')}</div>
    <div class="meta" style="margin-top:8px">Snapshot of tasks that aren't done in the selected projects, not limited to the date range.</div>`:'<div class="meta">Nothing to show yet.</div>';
  const shAll=allShifts().filter(s=>inR(ymd(new Date(s.start)))).sort((a,b)=>b.start.localeCompare(a.start));
  const shC=shAll.reduce((a,s)=>a+shiftMins(s),0),shT=shAll.reduce((a,s)=>a+taskMinsIn(s,selT),0),shB=shAll.reduce((a,s)=>a+taskMinsIn(s,t=>selT(t)&&t&&t.billable),0);
  const shCard=`<div class="card w"><div class="hact" style="margin:0 0 8px;justify-content:space-between;align-items:center"><h3 style="margin:0">Clock in / out</h3><button data-a="addshift">+ Add shift</button></div>${shAll.length?`<div class="tw" style="max-height:340px;overflow:auto"><table class="tbl"><tr><th>Date</th><th>In – Out</th><th>Clocked</th><th>Task time</th><th>Utilization</th><th></th></tr>${shAll.map(s=>{const c=shiftMins(s),t=taskMinsIn(s,selT);return `<tr><td>${ymd(new Date(s.start))}</td><td>${hm(s.start)} – ${s.end?hm(s.end):'now'}</td><td>${dur(c)}</td><td>${dur(t)}</td><td>${utilOf(c,t)}%</td><td style="white-space:nowrap">${s.end?`<button class="lnk" data-a="receipt" data-id="${s.id}">Receipt</button> `:''}<button class="lnk" data-a="editshift" data-id="${s.id}">Edit</button></td></tr>`}).join('')}</table></div>`:'<div class="meta">No clocked-in time in this range.</div>'}<div class="meta" style="margin-top:8px">Utilization = time on tasks ÷ time clocked in. Manually added time counts toward the shift on its date (split across shifts when there are several that day).</div></div>`;
  const st=(n,l)=>`<div><b>${n}</b><span>${l}</span></div>`;
  return `<div class="bar"><select data-i="range">${[['today','Today'],['yesterday','Yesterday'],['week','This week'],['lastweek','Last week'],['month','This month'],['lastmonth','Last month'],['7','Last 7 days'],['30','Last 30 days'],['90','Last 90 days'],['365','Last year'],['all','All time'],['custom','Custom']].map(([v,l])=>opt(v,l,IR.range==v)).join('')}</select>
    <select data-i="pr">${opt('','All projects',!IR.pr)+S.projects.filter(p=>!p.archived).map(p=>opt(p.id,p.name,IR.pr==p.id)).join('')}</select>${IR.range=='custom'?`<input type="date" data-i="from" value="${esc(from)}" aria-label="From"><input type="date" data-i="to" value="${esc(to)}" aria-label="To">`:''}<span class="meta sp">${from==to?from:from+' to '+to}</span></div>
  <div class="stats">${st(dur(tot),'Time logged')+(shC?st(utilOf(shC,shB)+'%','Billable of clocked-in'):st(tot?Math.round(bill/tot*100)+'%':'–','Billable of time logged'))+st(dur(ad?tot/ad:0),'Avg per active day')+st(ad,'Active days')+st(open.length,'Active tasks')+st(over.length,'Overdue')+st(soon,'Due in 7 days')+st(doneN,'Completed')+st(made,'Created')+st(dur(shC),'Clocked in')+st(shC?utilOf(shC,shT)+'%':'–','Utilization')}</div>
  <div class="ins"><div class="card w"><h3>Time ${wk?'per week':'per day'}</h3><div class="ch">${keys.map(k=>{const x=bk[k];return `<div title="${wk?'Week of ':''}${k}: ${dur(x.b+x.n)}"><i style="height:${x.b/mx*100}%"></i><i class="nb" style="height:${x.n/mx*100}%"></i></div>`}).join('')}</div><div class="cx"><span>${keys[0]}</span><span>Peak ${dur(mx>1?mx:0)}</span><span>${keys[keys.length-1]}</span></div><div class="lg"><span><b></b>Billable</span><span><b class="nb"></b>Non-billable</span></div></div>
  <div class="card"><h3>Time by project</h3>${hb(byP,dur,tot)}</div>
  <div class="card"><h3>Time by category</h3>${hb(byC,dur,tot)}</div>
  <div class="card"><h3>Top tasks by time</h3>${hb(byT,dur,tot)}</div>
  <div class="card"><h3>Tasks by status</h3>${stCard}</div>
  <div class="card"><h3>Active tasks by priority</h3>${hb(pr,n=>n,0)}</div>
  <div class="card"><h3>Overdue</h3>${over.length?over.slice(0,6).map(t=>`<div class="hb" style="grid-template-columns:1fr auto"><div class="hl">${chip(t)} <button class="lnk" data-a="viewtask" data-id="${t.id}">${esc(t.title)}</button></div><div class="hv due-t">${esc(t.due)}</div></div>`).join('')+(over.length>6?`<div class="meta">+ ${over.length-6} more</div>`:''):'<div class="meta">Nothing overdue.</div>'}</div>
  ${shCard}
  <div class="card w"><h3>Projects</h3><div class="tw"><table class="tbl"><tr><th>Project</th><th>Time</th><th>Billable</th><th>Active</th><th>Overdue</th><th>Done</th></tr>${prows.map(r=>`<tr><td>${esc(r.p.name)}${r.p.extId?` <span class="meta">${esc(r.p.extId)}</span>`:''}</td><td>${dur(r.m)}</td><td>${r.m?Math.round(r.b/r.m*100)+'%':'–'}</td><td>${r.o}</td><td>${r.ov||'–'}</td><td>${r.d}</td></tr>`).join('')||'<tr><td>No projects yet</td></tr>'}</table></div></div></div>
  ${undated?`<div class="meta" style="margin-top:8px">${undated} task${undated>1?'s':''} completed before completion dates were tracked, so ${undated>1?'they are':'it is'} not counted under Completed.</div>`:''}`;
}
