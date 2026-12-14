"use strict";
// Sourced blueprint weights; allocation recommendations are an independent study heuristic.
const STUDY_BLUEPRINT=[['restorative','Restorative dentistry',24,'var(--blueprint-restorative)'],['prosthodontics','Prosthodontics',19,'var(--blueprint-prosthodontics)'],['oral-pathology','Oral pathology, pain & TMD',13,'var(--blueprint-oral-pathology)'],['periodontics','Periodontics',10,'var(--blueprint-periodontics)'],['oral-surgery','Oral surgery',9,'var(--blueprint-oral-surgery)'],['endodontics','Endodontics',8,'var(--blueprint-endodontics)'],['orthodontics','Orthodontics',6,'var(--blueprint-orthodontics)'],['medical-emergencies','Medical emergencies',6,'var(--blueprint-medical-emergencies)'],['prescriptions','Prescriptions',5,'var(--blueprint-prescriptions)']];
function byId(id){return document.getElementById(id)}
function readAttempts(){try{const data=JSON.parse(localStorage.getItem('dlosce_history_new500_v1')||'[]');return Array.isArray(data)?data:[]}catch{return[]}}
function strengthFactors(){const attempts=readAttempts(), factors={},note=[];let adapted=0;
 const modules=new Map();
 for(const row of attempts){
   const id=row.base||row.id;
   if(!id)continue;
   if(!modules.has(row.module))modules.set(row.module,new Map());
   const families=modules.get(row.module);
   if(!families.has(id))families.set(id,{sum:0,count:0});
   const stats=families.get(id);
   stats.sum+=Number.isFinite(row.score)?row.score:Number(row.correct);
   stats.count++;
 }
 for(const [slug] of STUDY_BLUEPRINT){
 const families=modules.get(slug);
 if(families?.size>=5){
 let total=0;
 for(const stats of families.values())total+=stats.sum/stats.count;
 const accuracy=total/families.size;
 factors[slug]=accuracy<.7?1.30:accuracy<.8?1.16:accuracy>=.9?.93:1; if(factors[slug]!==1)adapted++;
 }else factors[slug]=1;
 }
 return {factors,adapted};
}
function refreshPlan(){const weeks=Number(byId('weeks').value),days=Number(byId('days').value),hours=Number(byId('hours').value),total=weeks*days*hours,adaptive=byId('adapt').checked,{factors,adapted}=strengthFactors();
 byId('total-hours').textContent=Number.isInteger(total)?String(total):total.toFixed(1); byId('plan-description').textContent=`${weeks} weeks · ${days} days/week · ${hours} hours/day`;
 const scored=STUDY_BLUEPRINT.map(([slug,name,weight,color])=>({slug,name,weight,color,adjusted:weight*(adaptive?factors[slug]:1)})), sum=scored.reduce((a,x)=>a+x.adjusted,0);
 byId('allocation').innerHTML=scored.map(x=>{const percent=x.adjusted/sum*100,allotted=total*percent/100;return `<div class="allocation-row"><span class="allocation-name">${x.name}</span><div class="allocation-track" aria-label="${x.name}: ${allotted.toFixed(1)} hours"><div class="allocation-fill" style="width:${percent/24*100}%;background:${x.color}"></div></div><span class="allocation-time">${allotted.toFixed(1)} h</span></div>`}).join('');
 byId('adapt-note').textContent=adaptive&&adapted?`Adjusted ${adapted} subject(s) using local results with at least five distinct underlying cases attempted. The new bank uses distinct cases; results do not predict exam performance. Budget image interpretation, 3D controls and prescription drills throughout the week.`:adaptive?'No reliable module-level adjustment is available yet: attempt at least five distinct underlying cases in a subject. Until then, hours follow official blueprint proportions. Schedule short image, 3D and prescription drills throughout the week.':'Hours follow the published blueprint proportions; practice actual visual interpretation, 3D controls and prescription tasks in short sessions throughout the week.';
 try{localStorage.setItem('dlosce_study_plan',JSON.stringify({weeks,days,hours,adaptive}))}catch{}
}
function initChecklist(){let saved=[];try{saved=JSON.parse(localStorage.getItem('dlosce_readiness')||'[]')}catch{}const boxes=Array.from(document.querySelectorAll('#readiness input[type="checkbox"]'));boxes.forEach((box,i)=>{box.checked=Boolean(saved[i]);box.addEventListener('change',saveChecklist)});saveChecklist(false)}
function saveChecklist(persist=true){const boxes=Array.from(document.querySelectorAll('#readiness input[type="checkbox"]'));let completed=0;let values=boxes.map(box=>{box.closest('label').classList.toggle('done',box.checked);if(box.checked)completed++;return box.checked});byId('check-progress').textContent=`${completed} of ${boxes.length} complete. Checkmarks are stored in this browser only; this is not an official passing criterion.`;if(persist){try{localStorage.setItem('dlosce_readiness',JSON.stringify(values))}catch{}}}
window.addEventListener('DOMContentLoaded',()=>{try{const v=JSON.parse(localStorage.getItem('dlosce_study_plan')||'{}');if(['2','4','6','8'].includes(String(v.weeks)))byId('weeks').value=String(v.weeks);if([3,4,5,6,7].includes(Number(v.days)))byId('days').value=String(v.days);if([.5,1,1.5,2,3,4].includes(Number(v.hours)))byId('hours').value=String(v.hours);if(typeof v.adaptive==='boolean')byId('adapt').checked=v.adaptive}catch{}['weeks','days','hours','adapt'].forEach(id=>byId(id).addEventListener('change',refreshPlan));refreshPlan();initChecklist()});

// Keep ordinary fragment links usable for bookmarks and browser navigation.
window.addEventListener('DOMContentLoaded',()=>{
 const nav=document.querySelector('.guide-nav');
 const pages=Array.from(document.querySelectorAll('.recommendations-main > .guide-section'));
 function selectGuide(){
   const target=document.getElementById(location.hash.slice(1));
   const current=target?.closest('.guide-section')||pages[0];
   pages.forEach(section=>section.hidden=section!==current);
   nav.querySelectorAll('a').forEach(link=>{
     if(link.hash==='#'+current.id)link.setAttribute('aria-current','page');
     else link.removeAttribute('aria-current');
   });
   const detail=target?.closest('details');
   if(detail)detail.open=true;
   if(location.hash)requestAnimationFrame(()=>{
     if(detail)detail.scrollIntoView({block:'start',behavior:'instant'});
     else window.scrollTo({top:0,behavior:'instant'});
   });
 }
 selectGuide();
 window.addEventListener('hashchange',selectGuide);
});
