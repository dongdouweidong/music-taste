'use strict';
(()=>{
 const M=globalThis.NekoPersonaModel, KEY='neko_listening_persona_v1_1',q=s=>document.querySelector(s), make=(tag,text,cls)=>{const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n};
 const empty=()=>({instrument:M.INSTRUMENT,rule:M.RULE,answers:{},cursor:0,phase:'question',createdAt:'',updatedAt:''});
 let state=empty(),storageOK=true,timer=null,token=0;
 try{const raw=localStorage.getItem(KEY);if(raw){const restored=M.cleanState(JSON.parse(raw));if(restored)state=restored;else storageOK=false}}catch{storageOK=false}
 const message=s=>{q('#persona-notice').textContent=s};
 const savedMessage=()=>{q('#persona-save-status').textContent=storageOK?'本轮回答仅留在当前浏览器；共用设备请在完成后清除。不读取旧版问卷或其它模块，也不上传。':'本机当前无法确认保存。请先导出本轮记录；新作答仍可在当前页面继续。'};
 function save(){state.createdAt=state.createdAt||new Date().toISOString();state.updatedAt=new Date().toISOString();try{localStorage.setItem(KEY,JSON.stringify(state));storageOK=true}catch{storageOK=false}savedMessage()}
 function stop(){clearTimeout(timer);timer=null;token++}
 const answered=()=>M.ITEMS.filter(it=>M.valid(state.answers[it.id])).length;
 const firstMissing=()=>M.ITEMS.findIndex(it=>!M.valid(state.answers[it.id]));
 const focus=(node)=>{node.focus({preventScroll:true});const top=document.querySelector('.topbar');const bottom=top?top.getBoundingClientRect().bottom:0;if(node.getBoundingClientRect().top<bottom+8||node.getBoundingClientRect().bottom>innerHeight-12){node.scrollIntoView({block:'start',behavior:'instant'});window.scrollBy({top:-Math.max(0,bottom+10),behavior:'instant'})}};
 function updateProgress(){
  q('#persona-counter').textContent='第 '+(state.cursor+1)+' / 44 题 · 第 '+M.ITEMS[state.cursor].round+' / 4 段';
  q('#persona-answered').textContent='已答 '+answered()+' / 44';
  q('#persona-progress').value=answered();
  q('#persona-prev').disabled=state.cursor===0;
  q('#persona-next').textContent=state.cursor===43?'查看本轮报告 →':'下一题 →';
  q('#persona-skip').disabled=false;q('#persona-jump').hidden=firstMissing()===-1;
 }
 function showQuestion(moveFocus=true){
  stop();state.phase='question';q('#persona-quiz').hidden=false;q('#persona-reading').hidden=true;
  const item=M.ITEMS[state.cursor],p=q('#persona-prompt'),opts=q('#persona-options');p.replaceChildren();opts.replaceChildren();
  q('#persona-question-title').textContent=item.kind==='pair'?'哪一种听歌方式更接近你？':'你对这句话的感受如何？';
  if(item.kind==='pair'){
   const poles=make('div',null,'persona-poles');
   for(const [letter,text] of [['A',item.a],['B',item.b]]){const box=make('div',null,'persona-pole');box.append(make('small',letter),make('p',text));poles.append(box)}
   p.append(poles);q('#persona-question-note').textContent=item.id==='uc4'?'这里仅比较歌词叙事和声音本身，不测外语能力或文化熟悉程度。':'两种都可以喜欢；相对更接近哪一边？不确定可选中间或直接跳过。';
  }else{
   p.append(make('p',item.text,'persona-statement'));q('#persona-question-note').textContent='这一项是独立观察，不影响类型代码。如果不适用，可跳过。';
  }
  const labels=item.kind==='pair'?M.typeOptions:M.obsOptions;
  labels.forEach((name,i)=>{
   const b=make('button',name,'persona-option');b.type='button';b.dataset.choice=String(i+1);b.setAttribute('aria-pressed',String(state.answers[item.id]===i+1));
   b.onclick=()=>{
    if(state.phase!=='question'||M.ITEMS[state.cursor].id!==item.id)return;
    stop();state.answers[item.id]=i+1;save();[...opts.children].forEach(v=>v.setAttribute('aria-pressed',String(v===b)));updateProgress();message('已记录，可随时返回修改。');
    const t=token,at=state.cursor;
    timer=setTimeout(()=>{if(token===t&&at===state.cursor&&state.phase==='question')advance(false)},matchMedia('(prefers-reduced-motion: reduce)').matches?150:390);
   };
   opts.append(b);
  });
  message('');updateProgress();if(moveFocus)focus(q('#persona-counter'));
 }
 function moveTo(i){stop();state.cursor=Math.max(0,Math.min(43,i));state.phase='question';save();showQuestion()}
 function advance(skipped=false){
  stop();if(state.phase!=='question')return;
  if(skipped)state.answers[M.ITEMS[state.cursor].id]=null;
  if(state.cursor<43){moveTo(state.cursor+1);return}
  showReport(true);
 }
 function jumpMissing(){const i=firstMissing();if(i!==-1)moveTo(i)}
 function describeAxis(a,d){
  if(a.status==='incomplete')return '这组还缺 '+(4-a.answered)+' 条具体选择，保留已有证据，不补写缺失内容。';
  if(a.status==='centered')return '这四题都在中点。两种听法各有合适的场合，这次暂不固定方向。';
  if(a.status==='mixed-centered')return '平均位置在中点，但你对不同情境有两个方向的明确选择；请翻开下方原始回应观察差异。';
  const direction=a.letter===d.high?d.highLabel:d.lowLabel;
  if(a.status==='mixed')return '本轮平均靠近「'+direction+'」，但具体选择也有相反方向，因此是场景线索，并非固定听法。';
  return (a.clear?'本轮较清楚地靠近':'本轮略靠近')+'「'+direction+'」；这来自四道相对选择，不是能力或性格的判定。';
 }
 const scenes={
  F:{F:'从前奏进入主段，主题回归和铺垫的照应，可能让你想完整听完。',M:'突然抓人的一句旋律，或值得反复播放的一小段，可能先把你带进歌里。'},
  X:{X:'听到新音色或发现背景层次时，这些变化可能给你多听一次的理由。',K:'熟悉的声音和直接沉浸，可能使你较快进入自己的听歌状态。'},
  G:{G:'通勤或休息时遇到节拍合拍的歌，你可能想主动跟随律动。',Q:'你可能更愿静静留意声音和节拍，不要求身体一定跟着动。'},
  C:{C:'一首歌连到故事、共同经历或喜欢的场景时，可能多一层收藏理由。',S:'哪怕尚不知道歌曲背后的故事，只凭听感本身也可能成为收藏理由。'}
 };
 function makeEvidence(a,d){
  const detail=make('details'),sum=make('summary','展开这四题的具体选择'),list=make('ul',null,'persona-evidence');
  for(const item of a.items){
   const def=d.items.find(x=>x.id===item.id),li=make('li'),label=item.raw===null?'未答或跳过':M.typeOptions[item.raw-1];
   li.append(make('b',label+'：'));
   if(item.raw===null||item.raw===3){li.append(make('span',' A. '+def.a+'　B. '+def.b))}
   else li.append(make('span',item.raw<=2?' A. '+def.a:' B. '+def.b));
   list.append(li);
  }
  detail.append(sum,list);return detail;
 }
 function renderHero(result){
  const host=q('#persona-hero'),card=make('article',null,'persona-hero-card'),text=make('div');
  host.replaceChildren();
  const hasTypeAnswers=result.axes.some(x=>x.answered>0);
  text.append(make('div',result.boundary?'本轮听歌倾向 · '+result.observedCode:result.observedCode,'persona-code'));
  text.append(make('h3',!hasTypeAnswers?'等待你的听歌选择':result.boundary?'你的听歌方式不止一种':result.referenceProfile.name,'persona-hero-name'));
  if(!hasTypeAnswers){text.append(make('p','四个听歌倾向尚无回答，不生成音乐类型预测。你可以继续回答，也可以先看看其他观察。'))}
  else if(!result.boundary){text.append(make('p',result.referenceProfile.portrait))}
  else{
   text.append(make('p','本轮有 '+result.candidateCodes.length+' 种与已清晰倾向相容的参考类型。中点、轻微差异和未答不等于固定类型，也不代表人口中的概率。'));
   if(result.referenceProfile)text.append(make('p','参考类型：'+result.referenceProfile.code+' · '+result.referenceProfile.name,'persona-reference'));
  }
  const placeholder=make('div',null,'persona-role-placeholder');placeholder.setAttribute('aria-label','漫画角色设计概念，独立原画尚未制作');
  placeholder.append(make('strong',!result.boundary&&result.referenceProfile?result.referenceProfile.code:'NEKO'),make('small','角色概念'),make('small','原画待制作'));
  const extra=make('div',null,'persona-hero-meta');
  for(const a of result.axes){
   const d=M.AXES.find(x=>x.key===a.key);
   const short=a.status==='clear'?scenes[a.key][a.letter]:a.status==='slight'?'「'+d.label+'」略靠近'+(a.letter===d.high?d.highLabel:d.lowLabel)+'；'+scenes[a.key][a.letter]:describeAxis(a,d);
   extra.append(make('p',short,'persona-advice'));
  }
  const role=make('details'),roleCode=make('summary','角色设计概念（非正式插画）');
  role.append(roleCode,make('p',!result.boundary&&result.referenceProfile?result.referenceProfile.art:globalThis.NekoQuestionnaireBlueprint.boundaryArt,'persona-muted'));
  extra.append(role);
  if(result.boundary&&hasTypeAnswers){
   const alt=make('details'),list=make('ul',null,'persona-evidence');
   alt.append(make('summary','查看相容类型 · '+result.candidateCodes.length+' 个'));
   result.candidateCodes.forEach(code=>list.append(make('li',code+' · '+M.profiles[code].name)));
   alt.append(make('p','以下仅与当前较清楚的方向相容，不是候选概率或人群分布。','persona-muted'),list);extra.append(alt);
  }
  card.append(text,placeholder,extra);host.append(card);
 }
 function renderAxes(result){
  const host=q('#persona-dimensions');host.replaceChildren(make('h2','四条聆听方向','persona-section-title'));
  for(const a of result.axes){
   const d=M.AXES.find(x=>x.key===a.key),card=make('article',null,'persona-result-card persona-axis-card');
   const labels=make('div',null,'persona-axis-labels');labels.append(make('span',d.lowLabel),make('span',d.highLabel));
   const track=make('div',null,'persona-track'+(a.mean===null?' persona-track-missing':''));
   track.setAttribute('role','img');track.setAttribute('aria-label',d.lowLabel+' 至 '+d.highLabel+'。'+describeAxis(a,d));
   if(a.mean!==null){const mark=make('i',null,'persona-marker');mark.style.setProperty('--qpos',String(50+a.mean*25)+'%');track.append(mark)}
   card.append(make('h3',d.label),labels,track,make('p',describeAxis(a,d),'persona-state'),makeEvidence(a,d));host.append(card);
  }
 }
 function renderObservation(groups){
  const host=q('#persona-observations');host.replaceChildren(make('h2','更具体的听歌观察','persona-section-title'),make('p','下面的认同程度与类型代码独立。音响、音乐用途和日常线索各有依据，不把未答的部分补成结论。','persona-muted'));
  const grid=make('div',null,'persona-result-grid');
  for(const group of groups){
   const card=make('article',null,'persona-result-card'),detail=make('details'),list=make('ul',null,'persona-evidence');
   card.append(make('h3',group.label),make('p',group.note,'persona-muted'));
   let label='已答 '+group.count+' / '+group.total+' 条';
   if(group.mean!==null)label+=' · 这一组本轮'+(group.mean>=3.5?'偏认同':group.mean<=2.5?'偏不认同':'接近中间');
   else if(group.useGroupMean)label+=' · 这一组完整回答后再概括';
   else label+=' · 独立观察';
   card.append(make('p',label,'persona-state'));
   for(const item of group.items){const r=make('li');r.append(make('b',item.raw===null?'未答：':M.obsOptions[item.raw-1]+'：'),make('span',item.text));list.append(r)}
   detail.append(make('summary','查看原始回应'),list);card.append(detail);grid.append(card);
  }
  host.append(grid);
 }
 function showReport(persist=true,moveFocus=true){
  stop();state.phase='reading';if(persist)save();
  q('#persona-quiz').hidden=true;q('#persona-reading').hidden=false;
  q('#persona-report-status').textContent='本轮记录 '+answered()+' / 44 道题。仅依据真实回答，缺失项不会代填。';
  const result=M.classify(state.answers);
  renderHero(result);renderAxes(result);renderObservation(M.summarizeObservations(state.answers));
  q('#persona-report-jump').hidden=firstMissing()===-1;
  if(moveFocus){q('#persona-reading-title').focus({preventScroll:true});window.scrollTo({top:0,behavior:'instant'})}
 }
 q('#persona-prev').onclick=()=>{if(state.cursor>0)moveTo(state.cursor-1)};
 q('#persona-next').onclick=()=>advance(false);
 q('#persona-skip').onclick=()=>advance(true);
 q('#persona-jump').onclick=jumpMissing;q('#persona-report-jump').onclick=jumpMissing;
 q('#persona-view').onclick=()=>showReport(true);
 q('#persona-edit').onclick=()=>{state.phase='question';save();showQuestion()};
 q('#persona-export').onclick=()=>{
  const data=M.exportPayload(state),blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=make('a');link.href=url;link.download='neko-persona-'+new Date().toISOString().slice(0,10)+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
 };
 q('#persona-reset').onclick=()=>{
  if(!confirm('只清除当前44题音乐人格问卷的本机回答并重新开始？旧问卷、歌单、访谈、试听记录均不会删除。'))return;
  stop();try{localStorage.removeItem(KEY);storageOK=true}catch{storageOK=false}
  state=empty();savedMessage();showQuestion();message('本问卷已重新开始。');
 };
 document.addEventListener('keydown',e=>{
  if(state.phase!=='question'||e.repeat||e.altKey||e.ctrlKey||e.metaKey||['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName))return;
  if(/^[1-5]$/.test(e.key)){const b=q('#persona-options').children[Number(e.key)-1];if(b){e.preventDefault();b.click()}}
 });
 window.addEventListener('pagehide',stop);
 savedMessage();if(state.phase==='reading')showReport(false,false);else showQuestion(false);
})();

