'use strict';
/* Browser-only report presentation. The signed analysis source/CLI is untouched. */
(()=>{
  const root=document.querySelector('#portrait');
  if(!root)return;
  const node=(tag,cls,text)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(text!=null)e.textContent=text;return e};
  function revealHash(){
    if(!location.hash.startsWith('#b-v14-'))return;
    const target=document.getElementById(location.hash.slice(1));
    if(!target||!root.contains(target))return;
    for(let e=target;e&&e!==root;e=e.parentElement)if(e.tagName==='DETAILS')e.open=true;
  }
  function simplify(){
    const overview=root.querySelector('#b-v14-overview');
    const sound=root.querySelector('#b-v14-sound');
    if(!overview||!sound||overview.dataset.nekoClarity)return;
    overview.dataset.nekoClarity='true';
    const collection=root.querySelector('#b-v14-collection');
    const contrast=root.querySelector('#b-v14-contrast');
    const raw=root.querySelector('#b-v14-raw');
    const nav=root.querySelector('.v14-portrait-nav');
    // Keep source facts and original DOM. Evidence is moved, not discarded.
    const evidence=node('details','v22-result-evidence');
    evidence.append(node('summary','', '查看完整分析依据'));
    const content=node('div','v22-evidence-content');evidence.append(content);
    const signal=root.querySelector(':scope > .signal');
    if(signal)signal.textContent=signal.textContent.includes('虚构歌单')?'虚构示例':'歌单画像';
    const title=root.querySelector(':scope > h2');
    if(title&&!title.textContent.includes('虚构'))title.textContent='你的歌单画像';
    const scope=root.querySelector(':scope > .summary');
    const overviewHeading=overview.querySelector(':scope > h3');
    if(overviewHeading)overviewHeading.textContent='收藏轮廓';
    const primary=overview.querySelector(':scope > p');
    if(primary)primary.textContent=primary.textContent.replace(/^本次 \d+ 首有效收藏中，/,'');
    const originalOverview=node('section','v22-evidence-section');originalOverview.append(node('h3','','收藏轮廓的详细依据'));
    for(const child of [...overview.children])if(child!==overviewHeading&&child!==primary&&!child.matches('.v14-portrait-note'))originalOverview.append(child);
    const inputScope=node('section','v22-evidence-section');inputScope.append(node('h3','','输入资料与有效范围'));
    const extras=[...root.children].filter(e=>e!==scope&&(e.matches('.playlist-source-note')||(e.tagName==='P'&&!e.matches('.listening'))));
    for(const extra of extras)inputScope.append(extra);
    // Main sound observation, including essential absence/scope/stability. All
    // numerical, model, plot and track-level evidence lives in one disclosure.
    const soundEvidence=node('section','v22-evidence-section v9-b-summary b-model');soundEvidence.append(node('h3','','声音观察的详细依据'));
    const sh=sound.querySelector(':scope > h3');
    const relation=sound.querySelector(':scope > h4');
    const takeaway=sound.querySelector(':scope > .v9-b-takeaway');
    const coverage=[...sound.querySelectorAll(':scope > .v14-coverage-notice')].find(e=>e.textContent.startsWith('本次共同有效'));
    const absence=sound.classList.contains('playlist-metadata-summary')?sound.querySelector(':scope > p:not(.v14-coverage-notice)'):null;
    if(sh)sh.textContent=absence?'尚无可用声音数据':'声音观察';
    if(coverage&&relation){
      // Model-covered songs may be a biased subset. Keep the coverage warning
      // and scope on the visible face; never turn it into an overall preference.
      const compact=node('p','v22-scope',coverage.textContent.replace(' 低覆盖提示：',' 覆盖不足：').replace('；这只是展示警示阈值，不是统计显著性。','。'));
      sound.insertBefore(compact,relation);
    }
    if(takeaway&&coverage){
      // Keep the first conditional observation separate from its reliability
      // and alternative-weight checks. All remain visible, even when evidence
      // is unstable, direction changes, or alternative checks are unavailable.
      const parts=takeaway.textContent.match(/[^。]+。?/g)||[];
      const first=(parts.shift()||'').trim();
      const compact=node('p','v22-main-finding',first.replace('在本次模型同时考虑其他可用指标之后，艺人均衡的分析中，','同时考虑其他可用指标后，本次艺人均衡模型中，'));
      takeaway.before(compact);
      const reliability=parts.join('').trim().replace(/这些关系不是因果或者喜好评分。$/,'');
      if(reliability)compact.after(node('p','v22-scope v22-model-reliability',reliability));
      (sound.querySelector('.v22-model-reliability')||compact).after(node('p','v22-scope','仅描述本次收藏内部的观察，不是因果、人格或喜好评分。'));
    }
    if(takeaway&&!coverage)takeaway.after(node('p','v22-scope','仅描述本次收藏，不判断人格或喜好强弱。'));
    const keep=new Set([sh,relation,absence,coverage?null:takeaway,...sound.querySelectorAll(':scope > .v22-main-finding,:scope > .v22-scope')]);
    for(const child of [...sound.children]){
      if(keep.has(child))continue;
      // Decorative eyebrow is not substantive; hide within evidence.
      if(child.matches('.eyebrow')){child.hidden=true;soundEvidence.append(child);continue;}
      if(child.matches('a.v9-b-research-link')&&child.getAttribute('href')==='#b-research'){
        child.href='../about/#b-research';child.target='_blank';child.rel='noopener noreferrer';
      }
      soundEvidence.append(child);
    }
    // One disclosure opens all the previously fragmented technical evidence.
    // The lazy, potentially long complete song index remains its own action.
    if(nav)content.append(nav);
    if(inputScope.children.length>1)content.append(inputScope);
    if(originalOverview.children.length>1)content.append(originalOverview);
    if(soundEvidence.children.length>1)content.append(soundEvidence);
    for(const part of [contrast,collection,root.querySelector(':scope > .listening'),raw])if(part)content.append(part);
    for(const detail of content.querySelectorAll('details'))detail.open=true;
    sound.after(evidence);
    revealHash();
  }
  const observer=new MutationObserver(simplify);
  observer.observe(root,{childList:true,subtree:false});
  window.addEventListener('hashchange',revealHash);
  simplify();
})();
