
'use strict';
/* V11 mobile presentation only. Existing model and report nodes stay intact. */
(()=> {
  const mq=matchMedia('(max-width:600px), (max-width:980px) and (max-height:500px)');
  const state=new WeakMap();
  function element(tag,cls,text){const el=document.createElement(tag);if(cls)el.className=cls;if(text!=null)el.textContent=text;return el}
  function fold(root,first,stop,label,id,swaps){
    if(!first||!first.parentNode)return null;
    const wrap=element('details','mobile-fold'),head=element('summary',null,label);wrap.id=id;wrap.append(head);
    first.parentNode.insertBefore(wrap,first);let node=first;
    while(node&&node!==stop){const next=node.nextSibling;wrap.append(node);node=next}
    swaps.push(wrap);return wrap;
  }
  function undo(root){
    const s=state.get(root);if(!s)return;
    for(const wrap of s.swaps){if(!wrap.isConnected)continue;for(const child of [...wrap.children].slice(1))wrap.before(child);wrap.remove()}
    s.nav?.remove();s.axes?.remove();s.lede?.remove();for(const [el,text] of (s.texts||[]))el.textContent=text;for(const [el,old] of s.ids){if(old)el.id=old;else el.removeAttribute('id')}
    state.delete(root);
  }
  function portraitReport(root){
    if(!root||root.classList.contains('portrait-v14'))return;
    if(!mq.matches){undo(root);return}
    if(state.has(root)&&state.get(root).nav?.isConnected)return;
    const model=root.querySelector('.v9-b-summary.b-model'),collection=root.querySelector('.collection-portrait'),raw=root.querySelector('.b-raw-details');
    if(!model)return;
    const swaps=[],ids=[],texts=[];for(const label of [model.querySelector('.eyebrow'),collection?.querySelector('.eyebrow')]){if(label&&label.textContent.includes('/')){texts.push([label,label.textContent]);label.textContent=label.textContent.split('/').pop().trim()}}function id(el,value){if(!el)return;ids.push([el,el.getAttribute('id')]);el.id=value;}
    id(model,'b-mobile-model');id(collection,'b-mobile-collection');id(raw,'b-mobile-raw');
    const chart=model.querySelector('.b-model-chart');
    id(chart,'b-mobile-chart');
    const h4=[...model.children].filter(el=>el.tagName==='H4');
    const mainHeading=chart?h4.find(el=>el.nextElementSibling?.classList.contains('v9-b-takeaway')):null;
    let lede=element('p','v12-report-lede mobile-v11-only');
    if(mainHeading){
      const plain=mainHeading.textContent.trim().replace('是条件关联较大的组合，但方向未获稳定支持','看起来有联系，但这批收藏还不能确认稳定方向');
      lede.textContent=plain+'。这是收藏里的声音观察，不评价你或歌曲好坏。';
      const stop=model.querySelector(':scope>.b-model-statgrid')||chart;
      fold(root,mainHeading,stop,'共同变化：为什么这样判断','b-mobile-relationship',swaps);
    }else lede.textContent='这份歌单能看见收藏的构成；共同有效的声音数据还不足，暂不判断多项声音关系。';
    root.insertBefore(lede,model);
    const stable=h4.find(el=>el.textContent.trim()==='结论有多稳定？');
    const shrink=h4.find(el=>el.textContent.trim()==='同一艺人的多首收藏：分层收缩');
    if(stable)fold(root,stable,shrink,'稳定性与敏感性 · 查看真实区间','b-mobile-stability',swaps);
    if(shrink){const stop=model.querySelector('.b-model-coverage')||null;fold(root,shrink,stop,'同一艺人的多首收藏 · 分层收缩','b-mobile-shrink',swaps)}
    for(const [index,grid] of [...model.querySelectorAll(':scope>.b-model-statgrid')].entries()){
      fold(root,grid,grid.nextSibling,index===0&&chart?'共同样本与解释率 · 详细数据':'艺人分布与有效样本 · 详细数据','b-mobile-stats-'+index,swaps)
    }
    let axes=null;
    if(chart){
      const labels=[...chart.querySelectorAll('svg .model-plot-text')].map(n=>n.textContent.trim());
      if(labels.length>=2){
        axes=element('div','mobile-chart-axes');
        axes.append(element('span',null,'横轴：'+labels[0]),element('span',null,'纵轴：'+labels[1]));
        chart.querySelector('svg').after(axes);
      }
    }
    for(const [i,pair] of [...model.querySelectorAll('.v9-b-song')].entries()){
      const label=pair.querySelector('span'),small=pair.querySelector('small');
      if(label){texts.push([label,label.textContent]);label.textContent=i===0?'更接近这批收藏的典型声音':'与这批收藏的典型声音差异较大'}
      if(small)fold(root,small,small.nextSibling,'展开原始距离与说明','b-mobile-distance-'+i,swaps);
    }
    const nav=element('nav','mobile-report-nav mobile-v11-only');nav.setAttribute('aria-label','歌单报告章节');
    const links=[[chart?'声音空间':'声音模型',chart?'b-mobile-chart':'b-mobile-model'],['收藏地图','b-mobile-collection']];if(stable)links.push(['稳定性与敏感性','b-mobile-stability']);links.push(['原始数据','b-mobile-raw']);
    for(const [label,target] of links){
      const actual=document.getElementById(target);const anchor=element('a',null,label);
      anchor.href='#'+(actual?target:'b-mobile-model');anchor.addEventListener('click',()=>{const node=document.querySelector(anchor.getAttribute('href'));if(node?.tagName==='DETAILS')node.open=true});
      nav.append(anchor);
    }
    root.insertBefore(nav,model);
    state.set(root,{nav,swaps,axes,ids,lede,texts});
  }
  window.NekoMobileB={portraitReport};
  const onChange=()=>{const root=document.querySelector('#portrait');if(root?.querySelector('.v9-b-summary'))portraitReport(root)};
  if(mq.addEventListener)mq.addEventListener('change',onChange);else if(mq.addListener)mq.addListener(onChange);
})();
