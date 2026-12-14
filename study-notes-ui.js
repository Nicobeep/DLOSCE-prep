/* Study-note images and module navigation; no external dependencies. */
(() => {
 const article=document.querySelector('.module-layout > .article');
 const toc=document.querySelector('.sidebar .toc');
 if(!article) return;
 if(toc){
   const links=[...toc.querySelectorAll('a[href^="#"]')];
   const toggle=document.createElement('button');toggle.type='button';toggle.className='toc-toggle';
   const mobile=matchMedia('(max-width:880px)');
   function collapse(value){toc.dataset.collapsed=String(value);toggle.setAttribute('aria-expanded',String(!value));toggle.textContent='In this module '+(value?'▾':'▴');}
   toc.dataset.enhanced='true';toc.prepend(toggle);collapse(mobile.matches);
   toggle.addEventListener('click',()=>collapse(toc.dataset.collapsed!=='true'));
   mobile.addEventListener('change',e=>collapse(e.matches));
   const sections=links.map(link=>({link,heading:document.getElementById(link.hash.slice(1))})).filter(x=>x.heading);
   for(const {link} of sections){const match=link.textContent.match(/^(.*?)\s+—\s+source page (\d+)$/i);if(match){link.textContent=match[1];const page=document.createElement('span');page.className='toc-page';page.textContent='Source page '+match[2];link.append(page);}link.addEventListener('click',()=>{if(mobile.matches)collapse(true);});}
   let queued=false;function update(){queued=false;let active=sections[0];const offset=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)||0;for(const s of sections){if(s.heading.getBoundingClientRect().top<=offset+45)active=s;}for(const s of sections){if(s===active)s.link.setAttribute('aria-current','location');else s.link.removeAttribute('aria-current');}}
   addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(update);}},{passive:true});addEventListener('resize',update);update();
 }
 const images=[...article.querySelectorAll('img')].filter(img=>!img.closest('a'));
 if(!images.length)return;
 const dialog=document.createElement('dialog');dialog.className='notes-image-dialog';dialog.setAttribute('aria-label','Enlarged study image');
 const bar=document.createElement('div');bar.className='image-dialog-toolbar';const full=document.createElement('a');full.textContent='Open original image';full.target='_blank';full.rel='noopener noreferrer';const close=document.createElement('button');close.type='button';close.textContent='Close ×';bar.append(full,close);
 const large=document.createElement('img');const caption=document.createElement('p');caption.className='image-dialog-caption';dialog.append(bar,large,caption);document.body.append(dialog);
 let last=null;function open(img){if(!img.currentSrc&&!img.getAttribute('src'))return;last=img;large.src=img.currentSrc||img.src;large.alt=img.alt;full.href=large.src;caption.textContent=img.alt||'';dialog.showModal();close.focus();}
 close.addEventListener('click',()=>dialog.close());dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});dialog.addEventListener('close',()=>{large.removeAttribute('src');if(last)last.focus({preventScroll:true});});
 for(const img of images){img.tabIndex=0;img.setAttribute('role','button');img.setAttribute('aria-label','Enlarge '+(img.alt||'study image'));img.addEventListener('click',()=>open(img));img.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();open(img);}});}
})();
