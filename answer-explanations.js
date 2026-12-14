/* Shared explanation renderer: presentation only; no scoring changes. */
(function(){
'use strict';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
window.renderAnswerExplanations=function(q){
 const raw=String(q.explanation??'');
 const lines=raw.split(/\r?\n/);
 const source=lines.filter(s=>/^Source:/i.test(s.trim())).join(' ');
 const body=lines.filter(s=>!/^Source:/i.test(s.trim())).join('\n');
 let content='';
 if(q.type!=='prescription'&&Array.isArray(q.option_explanations)&&q.option_explanations.length===q.choices.length){
  const keys=Array.isArray(q.correct)?q.correct:[q.correct];
  content='<div class="answer-rationale-list">'+q.option_explanations.map((r,i)=>{
   const ok=keys.includes(i);
   return '<div class="answer-rationale-row"><span aria-hidden="true" class="answer-rationale-icon '+(ok?'is-correct':'is-incorrect')+'">'+(ok?'✓':'✕')+'</span><div class="answer-rationale-content"><div class="answer-rationale-label '+(ok?'is-correct':'is-incorrect')+'">'+String.fromCharCode(65+i)+'. '+(ok?'Correct':'Incorrect')+'</div><div class="answer-rationale-choice">'+esc(q.choices[i])+'</div><p>'+esc(r)+'</p></div></div>';
  }).join('')+'</div>';
 }else if(q.type==='prescription'&&Array.isArray(q.rx_answer_key)&&q.rx_answer_key.length){
  let remainder=body;
  content='<div class="answer-rationale-list">'+q.rx_answer_key.map(m=>{
   const original=m.medication+': '+m.explanation;
   remainder=remainder.replace(original,'');
   return '<div class="answer-rationale-row"><div class="answer-rationale-content"><div class="answer-rationale-label">'+esc(m.medication)+'</div><p>'+esc(m.explanation)+'</p></div></div>';
  }).join('')+'</div>';
  if(remainder.trim())content+='<p class="answer-rationale-note">'+esc(remainder.trim())+'</p>';
 }else{content='<div class="answer-rationale-note">'+esc(body)+'</div>';}
 return '<section class="answer-rationale" aria-label="Answer explanations"><h4>Answer explanations</h4>'+content+(source?'<div class="answer-rationale-source">'+esc(source)+'</div>':'')+'</section>';
};
})();
