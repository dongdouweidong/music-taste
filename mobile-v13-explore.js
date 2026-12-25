/* Reshape presentation only; score, survey state and audio remain untouched. */
(()=>{ 'use strict';
 const mq=matchMedia('(max-width:700px), (hover:none) and (pointer:coarse) and (max-width:900px) and (max-height:540px)');
 const $=(s,r=document)=>r.querySelector(s);
 const deep=$('#deep-report-summary'),one=$('#one'),two=$('#two');
 let frame=0;
 function wrapPole(node){if(!node||node.firstElementChild||!mq.matches)return;
  const text=node.textContent, m=/^([AB])[\s\u3000]+([\s\S]+)$/.exec(text);if(!m)return;
  const s=document.createElement('span');s.className='p13-pole-letter';s.textContent=m[1]+' ';node.replaceChildren(s,document.createTextNode(m[2]));
 }
 function restorePole(node){const s=node?.querySelector('.p13-pole-letter');if(s){node.textContent=s.textContent.trim()+'　'+(s.nextSibling?.textContent||'')}}
 // A presentation-only dictionary of exact existing reportPosition bands.
 const copyOriginal=new WeakMap();
 function put(e,s){if(!copyOriginal.has(e))copyOriginal.set(e,e.textContent);e.textContent=s}
 function easyTake(t){
  if(!t)return;
  const lines=t.querySelectorAll(':scope > .eyebrow,:scope > p');
  if(!mq.matches){for(const e of lines)if(copyOriginal.has(e)){e.textContent=copyOriginal.get(e);copyOriginal.delete(e)}return}
  const xs={'不特别强调清晰结构':'听一首歌，你并不特别要求段落清楚、前后呼应','略靠近：不特别强调清晰结构':'听一首歌，段落是否清楚、前后是否呼应，对你似乎没那么要紧','对结构未明显偏向':'听一首歌，你没有特别强调它的段落一定要怎样安排','略靠近：在意清晰的结构与秩序':'听一首歌，你稍偏爱能听出铺垫和呼应的编排','在意清晰的结构与秩序':'听一首歌，你在意段落怎样铺开，又怎样彼此呼应'};
  const ys={'较少主动拆解声音':'遇到陌生的声音时，你不常特意拆开研究','略靠近：较少主动拆解声音':'遇到陌生的声音时，你不一定会特意拆开研究','探索兴趣在中间位置':'至于陌生的声音，这轮并没看出你总想钻研，或总想略过','略靠近：乐于研究陌生编曲':'如果一种编曲听起来陌生，你有点想弄明白它是怎么做的','乐于研究陌生编曲':'如果一种编曲听起来陌生，你往往想弄明白它是怎么做的'};
  const uses={'情绪调节':'用音乐调节自己的心情','缓解压力或孤独':'让音乐帮你缓一缓压力或孤独感','专注或做事':'让音乐陪你专注做事','陪伴和共鸣':'从音乐里找到陪伴和共鸣','忆旧':'听着音乐想起从前的事'};
  lines.forEach(e=>{if(copyOriginal.has(e))return;const s=e.textContent;
   if(e.matches('.eyebrow')){put(e,'这次听见的你');return}
   const a=/^结构与探索：([^；]+)；([^。]+)。/.exec(s);
   if(a&&xs[a[1]]&&ys[a[2]]){put(e,xs[a[1]]+'。'+ys[a[2]]+'。');return}
   const u=/^在本轮五条音乐用途中，最认同的是「([^」]+)」/.exec(s);
   if(u&&uses[u[1]]){put(e,'这次提到听歌的五种用处，你最认同的是'+uses[u[1]]+'。');return}
   const n=/^本版试听完成了 (\d+) 对匹配比较/.exec(s);
   if(n){put(e,'你还听了 '+n[1]+' 组配对片段。想分清「喜欢听」和「还想再听」时，可以看耳朵实验室那一节。');return}
   if(s.startsWith('这轮先留住已有的实际回答。'))put(e,'这次留下的回答还不够拼出整体倾向。展开「按主题读报告」，选「原始回应」就能回看自己选了什么。')
  })
 }

 function sketchHeader(){
  const group=$('.sketch-result-hero>div');if(!group)return;
  const wrapper=$('.p13-sketch-head',group);
  if(!mq.matches){if(wrapper)wrapper.replaceWith(...wrapper.children);return}
  if(wrapper)return;
  const kicker=$('.sketch-result-kicker',group),title=$('h2',group);
  if(!kicker||!title)return;const tw=document.createElement('div');tw.className='p13-sketch-head';group.prepend(tw);tw.append(kicker,title)
 }
 function interviewLabels(){
  const bs=[$('#interview-to-lab-top'),$('#interview-skip-top')];if(!bs.every(Boolean))return;const labels=['继续去试听（访谈选填）','直接看报告'];
  bs.forEach((e,i)=>{if(mq.matches){if(!copyOriginal.has(e))put(e,labels[i]);}else if(copyOriginal.has(e)){e.textContent=copyOriginal.get(e);copyOriginal.delete(e)}})
 }
 const newDetail=(cl,l)=>{const d=document.createElement('details'),s=document.createElement('summary');d.className=cl;s.textContent=l;d.append(s);return d};
 function report(){if(!deep)return;easyTake(deep.querySelector(':scope > .deep-takeaway'));
  const evidence=deep.querySelector(':scope > .p13-evidence'),index=deep.querySelector(':scope > .p13-report-index');
  if(!mq.matches){
   if(evidence){deep.prepend(...[...evidence.children].slice(1));evidence.remove()}
   if(index){const nav=$('.deep-reading-nav',index);if(nav){nav.querySelectorAll('[data-ordinal]').forEach(a=>a.removeAttribute('data-ordinal'));deep.append(nav)}index.remove()}return
  }
  if(evidence||index||!deep.querySelector(':scope > .deep-takeaway'))return;
  const heading=deep.querySelector(':scope > h3'),grid=deep.querySelector(':scope > .deep-summary-grid'),nav=deep.querySelector(':scope > .deep-reading-nav');
  if(!heading||!grid||!nav)return;
  const evidenceF=newDetail('p13-evidence','看看这次用了哪些回答'),navF=newDetail('p13-report-index','按主题读报告');
  nav.querySelectorAll('a').forEach((a,i)=>a.dataset.ordinal=String(i+1).padStart(2,'0'));
  evidenceF.append(heading,grid);navF.append(nav);deep.append(navF,evidenceF);
  navF.addEventListener('click',e=>{const a=e.target.closest('a');if(!a)return;const id=a.hash.slice(1),target=document.getElementById(id);if(!target)return;navF.open=false;requestAnimationFrame(()=>{const h=$('.module-head h3',target);if(h){if(!h.hasAttribute('tabindex'))h.tabIndex=-1;h.focus({preventScroll:true})}target.scrollIntoView({block:'start',behavior:'instant'})})})
 }
 function sync(){frame=0;interviewLabels();sketchHeader();if(mq.matches){wrapPole(one);wrapPole(two)}else{restorePole(one);restorePole(two)} report()}
 function schedule(){if(!frame)frame=requestAnimationFrame(sync)}
 const observer=new MutationObserver(schedule);
 if(deep)observer.observe(deep,{childList:true});
 [one,two].filter(Boolean).forEach(el=>observer.observe(el,{childList:true}));
 mq.addEventListener('change',schedule);sync();
})();
