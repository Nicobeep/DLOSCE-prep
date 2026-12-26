'use strict';
const MODULES=[['restorative','Restorative Dentistry',24],['prosthodontics','Prosthodontics',19],['oral-pathology','Oral Pathology, Pain & TMD',13],['periodontics','Periodontics',10],['oral-surgery','Oral Surgery',9],['endodontics','Endodontics',8],['orthodontics','Orthodontics',6],['medical-emergencies','Medical Emergencies',6],['prescriptions','Prescriptions',5]];
let DB=[], bankPromise, navigation=0, rxReady=false;
const $=s=>document.querySelector(s); const escapeHTML=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function loadHistory(){try{return JSON.parse(localStorage.getItem('dlosce_history_new500_v1')||'[]')}catch{return []}}
function saveAttempt(q,score,selected,kind){let h=loadHistory();h.push({id:q.id,base:q.base,module:q.module,correct:score>=0.999,score,selected,kind,date:new Date().toISOString()});localStorage.setItem('dlosce_history_new500_v1',JSON.stringify(h.slice(-5000)))}
// Share one request across rapid navigation. Script loading works from file://.
function loadBank(){
 if(bankPromise)return bankPromise;
 const url=$('#modules').dataset.bank;
 bankPromise=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src=url;
   script.onload=()=>resolve(window.DLOSCE_QUESTIONS);
   script.onerror=()=>reject(new Error('Bank unavailable'));
   document.head.append(script);
 }).catch(async error=>{
   if(location.protocol==='file:')throw error;
   const response=await fetch('questions.json',{cache:'no-cache'});
   if(!response.ok)throw error;
   return response.json();
 }).then(data=>{
   if(!Array.isArray(data)||!data.length)throw new Error('Empty question bank');
   DB=window.DLOSCE_QUESTIONS=data;
   updateQuestionCountOptions();
 }).catch(error=>{bankPromise=null;throw error});
 return bankPromise;
}
async function switchTab(t){
 const ticket=++navigation;
 const notice=$('#question-load-status');
 notice.hidden=true;
 if(!DB.length && ['practice','mock','dashboard','prescriptions'].includes(t)){
   notice.textContent='Loading questions…';
   notice.hidden=false;
   try{await loadBank()}
   catch(error){
     if(ticket===navigation)notice.textContent='Cannot load questions. Check questions-data.js and select the tab to retry.';
     return;
   }
   if(ticket!==navigation)return;
   notice.hidden=true;
 }
 document.querySelectorAll('.view').forEach(x=>x.hidden=x.id!==t);
 if(t==='home')drawHome();
 if(t==='dashboard')renderDashboard();
 if(t==='prescriptions'&&!rxReady){initializeRxSimulator();rxReady=true}
 if(t==='practice'||t==='mock'){
   $('#'+t+'-config').hidden=false;
   $(t==='practice'?'#quiz':'#mock-quiz').hidden=true;
 }
 if (t !== 'home' || location.hash) location.hash=t;
}
function init(){
 document.querySelectorAll('[data-tab]').forEach(el=>{
   if(['practice','mock','prescriptions','dashboard'].includes(el.dataset.tab)){
     el.addEventListener('pointerdown',()=>loadBank().catch(()=>{}),{once:true});
   }
   el.addEventListener('click',e=>{
   e.preventDefault();switchTab(el.dataset.tab);
   });
 });
 const sort=$('#subject-sort');
 window.addEventListener('pageshow',e=>{if(e.persisted&&!$('#home').hidden)drawHome()});
 sort.addEventListener('change',drawHome);
 window.addEventListener('storage',e=>{
   if(!$('#home').hidden && (!e.key||e.key==='dlosce_history_new500_v1'))drawHome();
 });
 drawHome();
  const chooser=$('#module');if(chooser)chooser.innerHTML='<option value="all">All modules</option>'+MODULES.map(m=>`<option value="${m[0]}">${m[1]}</option>`).join('');
 const subject=new URLSearchParams(location.search).get('module');
 if(subject && MODULES.some(([id])=>id===subject))chooser.value=subject;
 const hash=location.hash.slice(1);
 if(['pdf-library','practice','mock','dashboard','anatomy','prescriptions'].includes(hash))switchTab(hash);
 else if(subject&&!hash)switchTab('practice');
}
function updateQuestionCountOptions(){
 const configure=(id,values)=>{
   const el=$(id);if(!el)return;
   const current=Number(el.value)||values[0];
   const available=values.filter(n=>n<=DB.length);
   el.innerHTML=available.map(n=>'<option value="'+n+'">'+n+'</option>').join('');
   el.value=String(available.find(n=>n>=current)||available[available.length-1]);
 };
 configure('#practice-count',[10,25,50,75,100,150,250,500]);
 configure('#mock-count',[25,50,75,100,150,200]);
}
function seededShuffle(arr){for(let i=arr.length-1;i>0;i--){let j=Math.floor(Math.random()*(i+1));[arr[i],arr[j]]=[arr[j],arr[i]]}return arr}
let lastDashboard;
function renderDashboard(){
 const target=$('#dashboard-summary');
 if(!target)return;
 let raw;
 try{raw=localStorage.getItem('dlosce_history_new500_v1')||'[]'}catch{raw='[]'}
 if(lastDashboard?.bank===DB && lastDashboard.raw===raw && lastDashboard.target===target){
   window.DLOSCEArchive?.refresh(lastDashboard.rows);
   return;
 }
 const valid=new Map(DB.map(q=>[q.id,q]));
 let rowsInStorage;
 try{rowsInStorage=JSON.parse(raw)}catch{}
 const h=Array.isArray(rowsInStorage)?rowsInStorage.filter(x=>x&&valid.has(x.id)):[];
 const grouped=new Map();
 for(const x of h){
   if(!grouped.has(x.module))grouped.set(x.module,[]);
   grouped.get(x.module).push(x);
 }
 const attempts=h.length,seen=new Set(h.map(x=>x.id));
 const score=h.reduce((a,x)=>a+(Number.isFinite(x.score)?x.score:Number(x.correct)),0);
 const families=new Set(h.map(x=>valid.get(x.id)?.base||x.id));
 const maxFamilies=new Set(DB.map(q=>q.base||q.id)).size;
 const coverage=DB.length?100*seen.size/DB.length:0;
 const accuracy=attempts?100*score/attempts:null;
 function stat(label,value,caption,detail){
   const fill=Math.max(0,Math.min(100,value??0));
   return `<div class="dashboard-stat">
     <dt>${label}</dt>
     <dd class="progress-dial">
       <svg aria-hidden="true" viewBox="0 0 180 180" fill="none" stroke-width="13">
         <circle cx="90" cy="90" r="82" stroke="#eeeae1"/>
         ${fill>0?`<circle cx="90" cy="90" r="82" stroke="#19756e" pathLength="100" stroke-linecap="round" stroke-dasharray="${fill} 100"/>`:''}
       </svg>
       <b>${value===null?'—':Math.round(fill)+'%'}</b>
       <span>${caption}</span>
     </dd>
     <dd class="dashboard-stat-detail">${detail}</dd>
   </div>`;
 }
 target.innerHTML=`<dl class="dashboard-stats">
   ${stat('Coverage',coverage,`${seen.size} of ${DB.length} questions`,`${families.size} of ${maxFamilies} case families`)}
   ${stat('Accuracy',accuracy,'Average credit',attempts?`Across ${attempts} graded ${attempts===1?'attempt':'attempts'}`:'No graded attempts yet')}
 </dl>`;
 const rows=MODULES.map(([id,name])=>{
   const total=DB.filter(q=>q.module===id).length;
   const taken=grouped.get(id)||[];
   const seen=new Set(taken.map(x=>x.id)).size;
   const credits=taken.map(x=>Number.isFinite(x.score)?x.score:Number(!!x.correct));
   return {id,name,total,seen,attempts:taken.length,recent:credits.slice(-10),
     coverage:total?100*seen/total:0,
     score:taken.length?100*credits.reduce((n,v)=>n+v,0)/taken.length:null};
 });
 renderSubjects(rows);
 lastDashboard={target,bank:DB,raw,rows:h};
 window.DLOSCEArchive?.refresh(h);
}
function resetHistory(){if(confirm('Delete all locally stored practice results AND submitted-session reviews on this browser?')){localStorage.removeItem('dlosce_history_new500_v1');if(window.DLOSCEArchive)window.DLOSCEArchive.clear();renderDashboard()}}
function exportHistory(){let blob=new Blob([JSON.stringify(loadHistory(),null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='dlosce-progress.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
// The prescription simulator shares its cases with questions.json via DB.
// Queue persists across refreshes and cycles through scenarios before repeating.
const RX_QUEUE_KEY='dlosce_rx_rotation_new500_v1';
let rxGraded=false;
function rxItems(){return DB.filter(q=>q.type==='prescription'&&Array.isArray(q.fields))}
function rxTitle(q){return q.stem.split('. ')[0].replace(/^Original /,'')}
function pickRxCase(){
 const ids=rxItems().map(q=>q.id);
 if(!ids.length)return '';
 let queue=[],last='';
 try{queue=JSON.parse(localStorage.getItem(RX_QUEUE_KEY)||'[]');last=localStorage.getItem(RX_QUEUE_KEY+'_last')||''}catch{}
 queue=Array.isArray(queue)?queue.filter(id=>ids.includes(id)):[];
 if(!queue.length)queue=seededShuffle([...ids]);
 if(queue.length>1&&queue[queue.length-1]===last){
   const i=queue.findIndex(x=>x!==last);
   if(i>=0)[queue[i],queue[queue.length-1]]=[queue[queue.length-1],queue[i]];
 }
 const id=queue.pop();
 try{localStorage.setItem(RX_QUEUE_KEY,JSON.stringify(queue));localStorage.setItem(RX_QUEUE_KEY+'_last',id)}catch{}
 return id;
}
function initializeRxSimulator(){
 const selector=$('#rx-case'),cases=rxItems();
 if(!selector)return;
 selector.innerHTML=cases.map(q=>'<option value="'+escapeHTML(q.id)+'">'+escapeHTML(rxTitle(q))+'</option>').join('');
 if(!cases.length){$('#rx-content').textContent='No prescription scenarios available.';return}
 selector.value=pickRxCase();renderRx();
}
function nextRxCase(){
 const selector=$('#rx-case');if(!selector)return;
 const current=selector.value;
 let next=pickRxCase();
 if(next===current&&rxItems().length>1)next=pickRxCase();
 selector.value=next||current;renderRx();
}
function renderRx(){
 const selector=$('#rx-case'),output=$('#rx-content');
 if(!selector||!output)return;
 const cases=rxItems(),q=cases.find(x=>x.id===selector.value);
 if(!q){output.textContent='Choose a scenario to begin.';return}
 rxGraded=false;
 const patient=typeof window.renderExamPatientBox==='function'?window.renderExamPatientBox(q):'';
 const fields=q.fields.map((f,i)=>'<label class="rx-field">'+escapeHTML(f.label)+'<select id="rx-'+i+'" aria-label="'+escapeHTML(f.label)+'"><option value="">Select...</option>'+f.choices.map((v,j)=>'<option value="'+j+'">'+escapeHTML(v)+'</option>').join('')+'</select></label>').join('');
 output.innerHTML='<div class="exam-shell"><div class="exam-layout exam-rx-layout">'+patient+'<div class="exam-question-panel"><div class="rx-scenario"><span class="tag">Original simulated prescription · '+(cases.findIndex(x=>x.id===q.id)+1)+' of '+cases.length+'</span><h3>'+escapeHTML(rxTitle(q))+'</h3><p>'+escapeHTML(q.question_prompt||q.stem)+'</p></div><div class="rx-grid">'+fields+'</div><p class="rx-controls"><button onclick="gradeRx()">Grade prescription</button> <button class="secondary" type="button" onclick="nextRxCase()">Different case</button></p><div id="rx-grade" role="status" aria-live="polite"></div></div></div></div>';
}
function gradeRx(){
 if(rxGraded)return;
 const q=rxItems().find(x=>x.id===$('#rx-case')?.value);
 if(!q)return;
 const fields=q.fields.map((_,i)=>$('#rx-'+i));
 if(fields.some(x=>!x||x.value==='')){$('#rx-grade').textContent='Complete all fields before grading.';return}
 const picks=fields.map(x=>Number(x.value));
 const correct=picks.filter((v,i)=>v===q.fields[i].correct).length;
 const score=correct/q.fields.length;rxGraded=true;
 fields.forEach(el=>el.disabled=true);
 saveAttempt(q,score,picks,'prescription-simulator');
 const reviewId=window.DLOSCEArchive?window.DLOSCEArchive.save({kind:'prescription-simulator',date:new Date().toISOString(),items:[{id:q.id,selected:picks,flagged:false}]}):null;
 $('#rx-grade').innerHTML='<div class="feedback '+(score>=1?'':'bad')+'"><strong>'+correct+' of '+q.fields.length+' fields correct</strong><ul>'+q.fields.map((f,i)=>'<li>'+escapeHTML(f.label)+': '+(picks[i]===f.correct?'Correct':'Expected '+escapeHTML(f.choices[f.correct]))+'</li>').join('')+'</ul>'+window.renderAnswerExplanations(q)+'<small>Educational simulation only; verify patient-specific indications, contraindications, and current prescribing guidance.</small><p><button type="button" class="secondary" onclick="nextRxCase()">Try another scenario</button></p></div>';
 if(reviewId)$('#rx-grade').innerHTML+='<p><button type="button" data-review-action="open" data-session-id="'+escapeHTML(reviewId)+'">Revisit this submitted prescription</button></p>';
 if(!$('#dashboard').hidden)renderDashboard();
}
window.addEventListener('DOMContentLoaded',init);

// Keep metric changes independent of the session archive and local storage.
function renderSubjects(rows){
 const list=$('#weakness'),controls=$('.metric-switch');
 if(!list)return;
 function draw(metric){
   const open=new Set(Array.from(list.querySelectorAll('details[open]'),d=>d.id));
   const coverage=metric==='coverage';
   const sorted=[...rows].sort((a,b)=>(a[metric]??Infinity)-(b[metric]??Infinity));
   list.innerHTML=sorted.map(x=>{
     const value=x[metric], name=escapeHTML(x.name);
     const result=value===null?'—':Math.round(value)+'%';
     const points=x.recent.map(v=>Math.round(v*100));
     const history=points.length?'<div class="recent-scores"><small>Recent credit · newest last</small><div>'+points.map(v=>
       '<span class="'+(v===100?'full':v?'partial':'miss')+'">'+v+'%</span>').join('')+'</div></div>':'<small>Start practice to see your first result.</small>';
     return `<li><details id="progress-${x.id}" ${open.has('progress-'+x.id)?'open':''}>
       <summary><span class="subject-name">${name}</span>
       <span class="subject-track" aria-hidden="true"><i style="width:${value??0}%"></i></span>
       <strong>${result}</strong><small>${x.seen} / ${x.total} practiced · ${x.attempts} ${x.attempts===1?'attempt':'attempts'}</small></summary>
       <div class="subject-more"><div><b>${x.total-x.seen} unpracticed</b> · ${x.score===null?'No score yet':Math.round(x.score)+'% average credit'}
       ${history}</div><a class="btn" href="index.html?module=${encodeURIComponent(x.id)}#practice">Practice ${name} →</a></div>
     </details></li>`;
   }).join('');
   list.dataset.metric=metric;
   controls?.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.metric===metric)));
   const note=$('#weakness-note');
   if(note)note.textContent=coverage?'Coverage counts each question once. Least practiced subjects appear first.':'Accuracy shows average credit across all attempts, lowest first. A dash means no attempts yet.';
 }
 if(controls)controls.onclick=e=>{if(e.target.dataset.metric)draw(e.target.dataset.metric)};
 draw(controls?.querySelector('[aria-pressed="true"]')?.dataset.metric||'score');
}

// Inline icons keep the dashboard usable without a network connection.
const bookIcon='M3 6Q8 4 12 7Q16 4 21 6V20Q16 18 12 21Q8 18 3 20ZM12 7V21';
function drawHome(){
 const grid=$('#modules'),summary=JSON.parse(grid.dataset.summary);
 const ids=new Set(JSON.parse(grid.dataset.ids));
 const saved=loadHistory();
 const history=Array.isArray(saved)?saved.filter(x=>x&&ids.has(x.id)):[];
 const credit=x=>Number.isFinite(x.score)?x.score:Number(!!x.correct);
 const seen=new Set(history.map(x=>x.id));
 const overall=history.length?history.reduce((n,x)=>n+credit(x),0)/history.length:null;
 function ring(label,ratio){
   const pct=ratio===null?'—':Math.round(100*ratio)+'%';
   return `<span class="mini-stat"><span><svg aria-hidden="true" viewBox="0 0 120 120">
    <circle cx="60" cy="60" r="53" stroke="#bfdfd3"/>
    ${ratio? `<circle cx="60" cy="60" r="53" stroke="#08765f" pathLength="100" stroke-dasharray="${100*ratio} 100" stroke-linecap="round" transform="rotate(-90 60 60)"/>`:''}
    </svg><b>${pct}</b></span>${label}</span>`;
 }
 $('.study-rings').innerHTML=ring('Coverage',seen.size/ids.size)+ring('Accuracy',overall);
 const rows=MODULES.map(([id,name,weight])=>{
   const [total]=summary[id]||[0];
   const items=history.filter(x=>x.module===id);
   const count=new Set(items.map(x=>x.id)).size;
   const accuracy=items.length?items.reduce((n,x)=>n+credit(x),0)/items.length:Infinity;
   return {id,name,weight,total,count,accuracy,coverage:total?count/total:0};
 });
 const order=$('#subject-sort').value;
 rows.sort((a,b)=>order==='weight'?b.weight-a.weight:a[order]-b[order]||b.weight-a.weight);
 grid.innerHTML=rows.map(({id,name,weight,total,count,coverage})=>{
   const title=escapeHTML(name);
   return `<article class="module-card">
     <div class="module-info"><div><h3>${title}</h3><span title="Blueprint weight" aria-label="${weight}% of blueprint">${weight}%</span></div>
     <div class="home-track" aria-hidden="true"><i style="width:${100*coverage}%"></i></div>
     <p>${count}/${total} questions practiced</p></div>
     <div class="module-actions"><a href="${id}.html" aria-label="${title} notes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${bookIcon}"/></svg>Notes</a>
     <a href="index.html?module=${id}#practice" aria-label="Practice ${title}">Practice <span aria-hidden="true">→</span></a></div>
   </article>`;
 }).join('');
}

// Extra reading on the home screen
(function () {
  const grid = document.querySelector('#home #modules');
  if (!grid) return;
  const library = document.createElement('section');
  library.id = 'pdf-library';
  library.setAttribute('aria-label', 'PDF library');
  library.className = 'view';
  library.hidden = true;
  library.innerHTML = '<h2>PDF Library</h2><div role="status">Loading PDFs…</div>';
  grid.closest('.view').after(library);
  const status = library.querySelector('[role=status]');
  const categories = [
    ['restorative', /Anatomical Structures|Common Radiographic Findings/],
    ['prosthodontics', /Impression Errors/],
    ['oral-pathology', /Developmental|Radiographic Pathologies|Soft Tissue Lesions|TMD/],
    ['periodontics', /Periodontal/],
    ['oral-surgery', /Extraction|Fractures|Implant Placement|Surgical Procedures|Tooth Trauma/],
    ['endodontics', /Endodontic/],
    ['orthodontics', /Space Maintainers/],
    ['medical-emergencies', /Medical/],
    ['prescriptions', /Analgesics|Antibiotics/]
  ];
  Promise.all(['pdf-list.json','pdf-pages.json'].map(url => fetch(url).then(r => r.json())))
    .then(([paths,counts]) => {
    const groups = new Map([...MODULES,['other','Other resources']].map(([id,name]) => [id,{name,items:[]}]));
    for (const path of paths) {
      if (!/^pdfs\/.+\.pdf$/i.test(path) || path.split('/').includes('..')) continue;
      const name = path.split('/').pop().replace(/\.pdf$/i,'').replace(/^DLOSCE® Cheat ?Sheet -\s*/i,'');
      const id = categories.find(([,pattern]) => pattern.test(name))?.[0] || 'other';
      groups.get(id).items.push({name,path});
    }
    for (const group of groups.values()) {
      if (!group.items.length) continue;
      const heading = document.createElement('h3');
      heading.textContent = group.name;
      const list = document.createElement('ul');
      library.append(heading,list);
      for (const {path,name} of group.items.sort((a,b) => a.name.localeCompare(b.name))) {
      const row = document.createElement('li');
      const link = document.createElement('a');
      link.href = path.split('/').map(encodeURIComponent).join('/');
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      const cover = new Image();
      cover.alt = '';
      cover.loading = 'lazy';
      cover.onerror = () => cover.remove();
      cover.src = link.href + '.jpg';
      const title = document.createElement('strong');
      title.textContent = name;
      const meta = document.createElement('small');
      const pages = counts[name];
      meta.textContent = pages ? 'PDF · ' + pages + (pages === 1 ? ' page' : ' pages') : 'PDF';
      link.append(cover,title,meta);
      row.append(link);
      list.append(row);
      }
    }
    status.textContent = library.querySelector("li") ? '' : 'No PDFs yet.';
  }).catch(() => {status.textContent = 'Unable to load PDFs. Please reload the page.';});
})();
