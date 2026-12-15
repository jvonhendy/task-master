/* ---------- modal ---------- */
function modal(title,html,onOk,after,okLabel,extra){
  const d=$('#dlg');
  d.innerHTML=`<h3>${title}</h3>${html}<div class="acts"><button id="cx">Cancel</button>${extra?`<button id="ok2">${extra.label}</button>`:''}<button id="ok" class="pri">${okLabel||'Save'}</button></div>`;
  d.showModal();
  $('#cx').onclick=()=>d.close();
  $('#ok').onclick=()=>{if(onOk()!==false){save();render();d.close()}};
  if(extra)$('#ok2').onclick=()=>{if(onOk()!==false){extra.fn();save();render();d.close()}};
  if(after)after();
}
const del=(msg,fn)=>modal('Delete?',`<p>${msg}</p>`,fn,null,'Delete');

/* ---------- timer ---------- */
function stopTimer(){
  if(!S.timer)return;
  const s=new Date(S.timer.start),e=new Date();
  S.entries.push({id:uid(),taskId:S.timer.taskId,date:ymd(s),start:s.toISOString(),end:e.toISOString(),mins:+((e-s)/60000).toFixed(2),note:''});
  S.timer=null;
}
function tbar(){
  const el=$('#tbar');
  if(!S.timer||(tab=='tasks'&&!TV)||(TV&&S.timer.taskId==TV)){el.innerHTML='';return}
  const t=task(S.timer.taskId);
  el.innerHTML=`<div class="run">● ${esc(t?t.title:'Task')} <b>${clock(Date.now()-new Date(S.timer.start))}</b><button data-a="stop">Stop</button></div>`;
}
function tick(){
  tbar();
  const ck=document.querySelector('[data-ck]');if(ck&&S.clock)ck.textContent=ckText();
  if(!S.timer)return;
  const ms=Date.now()-new Date(S.timer.start),c=clock(ms),m=ms/60000;
  document.querySelectorAll('[data-clock]').forEach(e=>{if(e.textContent!==c)e.textContent=c});
  document.querySelectorAll('[data-live]').forEach(e=>{const v=dur(+e.dataset.live+m);if(e.textContent!==v)e.textContent=v});
}
setInterval(tick,1000);

/* ---------- forms ---------- */
function taskForm(id,pre){
  const t=id?task(id):{title:'',projectId:pre||'',catId:'',subId:'',due:'',priority:'',status:'active',billable:false,rec:{type:'none',n:1}};
  const r=t.rec||{type:'none',n:1};let sid=id;
  modal(id?'Edit task':'New task',
    fld('Title',`<input id="f_title" value="${esc(t.title)}">`)+
    fld('Project',`<select id="f_pr">${projOpts(t.projectId)}</select>`)+
    `<div class="two">`+fld('Category',`<select id="f_cat">${catOpts(t.catId)}</select>`)+
    fld('Subcategory',`<select id="f_sub">${subOpts(t.catId,t.subId)}</select>`)+`</div>`+
    `<div class="two">`+fld('Due date',`<input id="f_due" type="date" value="${esc(t.due)}">`)+fld('Priority',`<select id="f_pri">${opt('','None',!t.priority)+['P1','P2','P3','P4'].map(v=>opt(v,v,t.priority==v)).join('')}</select>`)+`</div>`+
    fld('Status',`<select id="f_st">${STATUSES.map(([v,l])=>opt(v,l,stOf(t)==v)).join('')}</select>`)+
    `<div class="two">`+fld('Repeats',`<select id="f_rt">${['none','daily','weekly','monthly','yearly'].map(v=>opt(v,v=='none'?'Does not repeat':v[0].toUpperCase()+v.slice(1),r.type==v)).join('')}</select>`)+
    fld('Every (number)',`<input id="f_rn" type="number" min="1" value="${r.n||1}">`)+`</div>`+`<div class="cks"><label class="cc"><input type="checkbox" id="f_bl" ${t.billable?'checked':''}> Billable</label></div>`,
    ()=>{
      const title=$('#f_title').value.trim();if(!title){$('#f_title').style.borderColor='var(--rd)';return false}
      const o=id?t:{id:uid(),status:'active',created:today(),createdTs:new Date().toISOString()};
      Object.assign(o,{title,projectId:$('#f_pr').value,catId:$('#f_cat').value,subId:$('#f_sub').value,due:$('#f_due').value,priority:$('#f_pri').value,billable:$('#f_bl').checked,
        rec:{type:$('#f_rt').value,n:Math.max(1,+$('#f_rn').value||1)}});
      if(o.rec.type=='none'){o.waitUntil='';o.prevDue=''}
      if(!id)S.tasks.push(o);
      if($('#f_st').value!=stOf(o))setStatus(o,$('#f_st').value);
      sid=o.id;
    },
    ()=>{$('#f_cat').onchange=e=>{$('#f_sub').innerHTML=subOpts(e.target.value,'')}},
    null,{label:'Save and start timer',fn:()=>{if(S.timer&&S.timer.taskId==sid)return;stopTimer();S.timer={taskId:sid,start:new Date().toISOString()}}});
}
function timeForm(taskId){
  const ts=S.tasks.filter(t=>t.status!='done'||t.id==taskId);
  if(!ts.length){modal('Add time','<p>Create a task first.</p>',()=>{},null,'OK');return}
  modal('Add time',
    fld('Task',`<select id="f_task">${ts.map(t=>opt(t.id,t.title,t.id==taskId)).join('')}</select>`)+
    fld('Date',`<input id="f_date" type="date" value="${today()}">`)+
    fld('Duration (90, 1.5h, 1h 30m, 1:30)',`<input id="f_dur">`)+
    `<div class="two">`+fld('Start time (optional)',`<input id="f_st" type="time">`)+fld('End time (optional)',`<input id="f_en" type="time">`)+`</div>`+
    fld('Note',`<input id="f_note">`),
    ()=>{
      const d=$('#f_date').value||today(),st=$('#f_st').value,en=$('#f_en').value;
      let mins=0,s='',e='';
      if(st&&en){
        const a=new Date(d+'T'+st),b=new Date(d+'T'+en);if(b<=a)b.setDate(b.getDate()+1);
        mins=(b-a)/60000;s=a.toISOString();e=b.toISOString();
      }else mins=parseDur($('#f_dur').value);
      if(!mins){$('#f_dur').style.borderColor='var(--rd)';return false}
      S.entries.push({id:uid(),taskId:$('#f_task').value,date:d,start:s,end:e,mins:+mins.toFixed(2),note:$('#f_note').value.trim()});
    });
}
function projForm(id){
  const p=id?proj(id):{name:'',extId:'',desc:'',folderId:''};
  modal(id?'Edit project':'New project',
    fld('Name',`<input id="f_name" value="${esc(p.name)}">`)+
    fld('External ID',`<input id="f_ext" value="${esc(p.extId)}">`)+
    fld('Description',`<textarea id="f_desc" rows="3">${esc(p.desc)}</textarea>`)+
    fld('Folder',`<select id="f_fo">${opt('','No folder',!p.folderId)+S.folders.map(f=>opt(f.id,f.name,f.id==p.folderId)).join('')}</select>`),
    ()=>{
      const name=$('#f_name').value.trim();if(!name){$('#f_name').style.borderColor='var(--rd)';return false}
      const o=id?p:{id:uid()};Object.assign(o,{name,extId:$('#f_ext').value.trim(),desc:$('#f_desc').value.trim(),folderId:$('#f_fo').value});
      if(!id)S.projects.push(o);
    });
}
function folderForm(id){
  const f=id?folder(id):{name:''};
  modal(id?'Rename folder':'New folder',fld('Name',`<input id="f_name" value="${esc(f.name)}">`),()=>{
    const name=$('#f_name').value.trim();if(!name)return false;
    if(id)f.name=name;else S.folders.push({id:uid(),name});
  });
}
