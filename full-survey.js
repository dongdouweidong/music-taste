'use strict';
const STORE_KEY='music_pref_survey_v2';
const fullItems=sections.flatMap(sec=>sec.items.map(it=>({...it,section:sec.title.replace(/^\d+\.\s*/, '')})));
const TOTAL=fullItems.length, REVERSED=new Set(fullItems.filter(i=>i.reversed).map(i=>i.id));
let state={background:{},pid:'',items:{},rank:{},open:{},interview:{process:{},event:{},tags:[],outcome:'',openTags:{}},listeningLab:{completed:null,draft:null},stage:'questions'};
try{const saved=JSON.parse(localStorage.getItem(STORE_KEY)||'null');if(saved&&typeof saved==='object')state={...state,...saved};}catch{}
for(const k of ['background','items','rank','open','interview'])if(!state[k]||typeof state[k]!=='object'||Array.isArray(state[k]))state[k]={};
for(const k of ['process','event','openTags'])if(!state.interview[k]||typeof state.interview[k]!=='object'||Array.isArray(state.interview[k]))state.interview[k]={};
if(!Array.isArray(state.interview.tags))state.interview.tags=[];
const priorLab=state.listeningLab&&typeof state.listeningLab==='object'&&!Array.isArray(state.listeningLab)?state.listeningLab:{};
const savedCompleted=MusicListeningLab.sanitizeSnapshot(priorLab.completed);
const legacyCompleted=MusicListeningLab.sanitizeLegacySnapshot(priorLab.legacyCompleted||priorLab.completed);
const legacyDraft=MusicListeningLab.sanitizeLegacySnapshot(priorLab.legacyDraft||priorLab.draft);
const labMode=['review','legacy'].includes(priorLab.mode)?priorLab.mode:'draft';
state.listeningLab={
 completed:savedCompleted&&savedCompleted.phase==='result'?savedCompleted:null,
 draft:MusicListeningLab.sanitizeSnapshot(priorLab.draft),
 legacyCompleted:legacyCompleted&&legacyCompleted.phase==='result'?legacyCompleted:null,
 legacyDraft:legacyDraft||null,
 completedAt:savedCompleted&&typeof priorLab.completedAt==='string'?priorLab.completedAt.slice(0,40):'',
 legacyCompletedAt:typeof priorLab.legacyCompletedAt==='string'?priorLab.legacyCompletedAt.slice(0,40):legacyCompleted&&typeof priorLab.completedAt==='string'&&!savedCompleted?priorLab.completedAt.slice(0,40):'',
 lastAction:['finished','skipped','started'].includes(priorLab.lastAction)?priorLab.lastAction:'',
 mode:labMode
};
const q=s=>document.querySelector(s),make=(tag,text,cls)=>{const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el};
const valid=v=>Number.isInteger(v)&&v>=1&&v<=5;
const answered=()=>fullItems.filter(it=>valid(state.items[it.id])).length;
let cursor=fullItems.findIndex(it=>!valid(state.items[it.id]));if(cursor<0)cursor=TOTAL-1;
if(Number.isInteger(state.resume)&&state.resume>=0&&state.resume<TOTAL)cursor=state.resume;
let autoTimer=null,stage='welcome',labHandle=null;
const deepMobileQuery=window.matchMedia('(max-width:600px), (max-width:980px) and (max-height:500px)');
const deepMobile=()=>deepMobileQuery.matches;
function syncInterviewDisclosure(){
 for(const d of document.querySelectorAll('#full-interview .deep-progressive'))d.open=!deepMobile();
}
function revealReportChapter(hash){
 if(!/^#deep-chapter-0[1-9]$/.test(hash))return;
 const target=document.getElementById(hash.slice(1));
 const detail=target?.querySelector('.deep-mobile-chapter-body');
 if(detail)detail.open=true;
}
function syncReportDisclosure(){
 for(const d of document.querySelectorAll('.deep-mobile-chapter-body'))d.open=!deepMobile();
 if(stage==='reading')revealReportChapter(location.hash);
}
deepMobileQuery.addEventListener?.('change',()=>{if(stage==='interview')syncInterviewDisclosure();if(stage==='reading')syncReportDisclosure()});
window.addEventListener('hashchange',()=>{if(stage==='reading')revealReportChapter(location.hash)});
document.addEventListener('click',e=>{const a=e.target.closest?.('.deep-reading-nav a');if(a)revealReportChapter(a.hash)});

const savedStage=['questions','interview','lab','reading'].includes(state.stage)?state.stage:'questions';
function save(){try{localStorage.setItem(STORE_KEY,JSON.stringify(state));return true}catch{return false}}
function closeLab(){if(labHandle){labHandle.dispose();labHandle=null}}
const optionNames=['非常不同意','比较不同意','一般','比较同意','非常同意'];
const interviewProcess=[
 {id:'p1',text:'我会选择与当下感受相贴合的声音，让自己辨认感受。'},
 {id:'p2',text:'我会留一点时间回想是什么引发当下心情，再继续听。'},
 {id:'p3',text:'我会用一首歌表达一时说不清的感受。'},
 {id:'p4',text:'当压力暂时无法解决时，我会听歌转移注意。'},
 {id:'p5',text:'我希望音乐把注意力拉回眼前的任务。'},
 {id:'p6',text:'我会用音乐暂时搁置难处理的念头。'}
];
const interviewTags=[
 {id:'mood',name:'整理或舒缓情绪',mf:'mf1'},
 {id:'pressure',name:'缓解压力或孤独感',mf:'mf2'},
 {id:'focus',name:'保持专注',mf:'mf3'},
 {id:'companionship',name:'寻求陪伴或共鸣',mf:'mf4'},
 {id:'memory',name:'忆旧',mf:'mf5'},
 {id:'explore',name:'探索声音'},{id:'body',name:'身体运动'},{id:'other',name:'其他'}
];
const openEvidenceTags=[{id:'feeling',name:'情绪与感受'},{id:'context',name:'具体场景或时刻'},{id:'use',name:'音乐用途'},{id:'identity',name:'自我身份'},{id:'resonance',name:'陪伴或共鸣'},{id:'explore',name:'声音探索'},{id:'movement',name:'身体律动'}];
const interviewOutcomes=['更能整理情绪','更能投入原任务','只是短暂缓和','念头仍反复出现','没明显变化','其他'];
// Decorative stage art only; questionnaire state and navigation remain unchanged.
const deepMascots=Object.freeze({
 welcome:'cat-v9-deep-welcome.png',
 questions:'cat-v9-deep-quiz.png',
 interview:'cat-v9-deep-interview.png',
 lab:'cat-v9-deep-lab.png',
 reading:'cat-v9-deep-result.png'
});
// Preload local PNGs; never show the outgoing illustration in a new stage.
const deepMascotPreloads=Object.values(deepMascots).map(file=>{
 const preload=new Image();preload.src='../assets/'+file;return preload;
});
let deepMascotRevision=0;
function setDeepMascot(name){
 const art=q('#deep-host-image'),file=deepMascots[name];
 if(!file)return;
 const revision=++deepMascotRevision,target='../assets/'+file;
 if(art.getAttribute('src')===target&&art.complete&&art.naturalWidth){
  art.classList.remove('is-swapping');return;
 }
 art.classList.add('is-swapping');
 art.src=target;
 const reveal=()=>{if(revision===deepMascotRevision)art.classList.remove('is-swapping')};
 if(typeof art.decode==='function')art.decode().then(reveal,reveal);
 else if(art.complete)reveal();
 else {art.addEventListener('load',reveal,{once:true});art.addEventListener('error',reveal,{once:true});}
}
function activate(name){
 setDeepMascot(name);
 clearTimeout(autoTimer);if(name!=='lab')closeLab();stage=name;state.stage=name;save();
 q('#full-welcome').hidden=name!=='welcome';q('#full-questions').hidden=name!=='questions';q('#full-interview').hidden=name!=='interview';q('#full-lab').hidden=name!=='lab';q('#full-reading').hidden=name!=='reading';
 document.querySelectorAll('#deep-phase-track li').forEach(el=>{if(el.dataset.phase===name)el.setAttribute('aria-current','step');else el.removeAttribute('aria-current')});
}
// Only explicit stage transitions move the viewport; within-stage next/prev preserve the reader’s scroll.
function focusStage(selector){const el=q(selector),name=stage;if(!el)return;el.focus({preventScroll:true});requestAnimationFrame(()=>{if(stage===name&&document.activeElement===el&&el.isConnected)el.scrollIntoView({behavior:'instant',block:'start',inline:'nearest'})})}
function render(){
 if(stage!=='questions')return;
 const item=fullItems[cursor],value=state.items[item.id],n=answered();state.resume=cursor;save();
 q('#full-counter').textContent='第 '+(cursor+1)+' / '+TOTAL+' 题 · 已记录 '+n+' 题';q('#full-progress').value=n;q('#full-progress').max=TOTAL;
 q('#full-section').textContent=item.section;q('#full-question').textContent=item.text;
 const options=q('#full-options');options.replaceChildren();optionNames.forEach((v,i)=>{
  const b=make('button',v,'deep-answer');b.type='button';b.setAttribute('aria-label',v);b.setAttribute('aria-pressed',String(value===i+1));b.onclick=()=>{
   clearTimeout(autoTimer);state.items[item.id]=i+1;save();[...options.children].forEach((x,j)=>x.setAttribute('aria-pressed',String(i===j)));updateQuestionNav();
   const selectedCursor=cursor;if(cursor<TOTAL-1){const delay=window.matchMedia('(prefers-reduced-motion: reduce)').matches?0:280;autoTimer=setTimeout(()=>{if(stage==='questions'&&cursor===selectedCursor)advance()},delay)}
  };options.appendChild(b)
 });
 updateQuestionNav();
}
function updateQuestionNav(){
 const n=answered(),last=cursor===TOTAL-1,missing=TOTAL-n;
 q('#full-counter').textContent='第 '+(cursor+1)+' / '+TOTAL+' 题 · 已记录 '+n+' 题';q('#full-progress').value=n;
 q('#full-prev').disabled=cursor===0;q('#full-next').disabled=last;q('#full-next').hidden=last;
 q('#deep-auto-note').textContent=last?'这是选择题的最后一题。确认选项后，下方进入下一阶段；不会自动跳转。':'选好后自动进入下一题；也可以用下一题浏览未答题，再回来补答。';
 q('#deep-last-actions').hidden=!last;q('#deep-last-title').textContent=missing?'还有 '+missing+' 题未回答':'选择题已全部完成';
 q('#deep-last-note').textContent=missing?'可回到第一道未答题补答，或先进入选填访谈；报告只使用已有回答。':'下一阶段是可跳过的访谈；你仍可回来调整答案。';
 q('#full-missing').hidden=!missing;q('#full-enter-interview').disabled=n===0;
 q('#full-enter-interview').textContent=missing?'保留现有回答 · 进入选填访谈 ↗':'完成选择题 · 进入选填访谈 ↗';q('#full-partial').disabled=n===0;q('#full-partial').hidden=last;
}
function advance(){
 clearTimeout(autoTimer);if(stage!=='questions'||cursor===TOTAL-1)return;
 cursor++;render();q('#full-counter').focus({preventScroll:true});
}
function missingQuestion(){const i=fullItems.findIndex(it=>!valid(state.items[it.id]));if(i>=0)cursor=i;backToQuestions()}
function enterInterview(){if(!answered())return;if(answered()<TOTAL&&!confirm('还有未答题目，报告不会替你补写。保留现有回答，进入选填访谈？'))return;showInterview()}
// Legacy-compatible means; exported only as the original exploratory schema.
function computeScores(){
 const scores={};for(const[key,ids]of Object.entries(KEYS)){const vals=ids.map(id=>{const v=state.items[id];return valid(v)?(REVERSED.has(id)?6-v:v):null}).filter(v=>v!==null);scores[key]=vals.length?+(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(2):null}return scores;
}
function field(container,label,type,value,onChange){
 const d=make('div',null,'extra-field'),l=make('label',label),inp=make(type==='textarea'?'textarea':'input');
 if(type!=='textarea')inp.type=type;
 if(type==='textarea')inp.rows=4;
 inp.value=typeof value==='string'||typeof value==='number'?value:'';
 inp.addEventListener('input',e=>{onChange(e.target.value);save()});l.append(inp);d.append(l);container.append(d);
}
function options(container,names,initial,onPick,cls='interview-choice'){
 const buttons=make('div',null,cls);let value=initial;
 const set=(v)=>{value=v;onPick(v);[...buttons.children].forEach((el,i)=>el.setAttribute('aria-pressed',String(i+1===v)))};
 names.forEach((label,i)=>{const b=make('button',label);b.type='button';b.setAttribute('aria-pressed',String(value===i+1));b.onclick=()=>set(value===i+1?null:i+1);buttons.append(b)});container.append(buttons)
}
function buildInterview(){
 const process=q('#interview-process'),evt=q('#interview-event'),tags=q('#interview-tags'),outcome=q('#interview-outcome'),open=q('#interview-open'),extra=q('#full-extra-content');
 [process,evt,tags,outcome,open,extra].forEach(el=>el.replaceChildren());
 for(const item of interviewProcess){const row=make('div',null,'process-row');row.append(make('p',item.text));options(row,['1 从未','2 偶尔','3 有时','4 经常','5 很常见'],state.interview.process[item.id],v=>{if(v==null)delete state.interview.process[item.id];else state.interview.process[item.id]=v;save()});process.append(row)}
 field(evt,'那次听歌发生在什么场景？（歌名、具体时刻或事情）','textarea',state.interview.event.scene,v=>state.interview.event.scene=v);
 field(evt,'听之前，你是什么状态？','textarea',state.interview.event.before,v=>state.interview.event.before=v);
 field(evt,'听之后，你有什么变化？','textarea',state.interview.event.after,v=>state.interview.event.after=v);
 tags.append(make('p','你自己觉得这次听歌主要是为了什么？可多选，点第二次可取消。'));
 for(const tag of interviewTags){const button=make('button',tag.name,'tag-option');button.type='button';button.setAttribute('aria-pressed',String(state.interview.tags.includes(tag.id)));button.onclick=()=>{if(state.interview.tags.includes(tag.id))state.interview.tags=state.interview.tags.filter(x=>x!==tag.id);else state.interview.tags.push(tag.id);button.setAttribute('aria-pressed',String(state.interview.tags.includes(tag.id)));save()};tags.append(button)}
 outcome.append(make('p','刚才那次听完后，哪种变化最接近？'));const outcomeBtns=make('div',null,'interview-choice');interviewOutcomes.forEach(label=>{const b=make('button',label);b.type='button';b.setAttribute('aria-pressed',String(state.interview.outcome===label));b.onclick=()=>{state.interview.outcome=state.interview.outcome===label?'':label;[...outcomeBtns.children].forEach(x=>x.setAttribute('aria-pressed',String(x.textContent===state.interview.outcome)));save()};outcomeBtns.append(b)});outcome.append(outcomeBtns);
 for(const o of openItems){
  const group=make('div',null,'open-tag-group');field(group,o.label,'textarea',state.open[o.id],v=>state.open[o.id]=v);
  const tagLabel=make('p','为这段自述标记一个主题（可不选；再次点选可取消）');tagLabel.className='privacy-line';group.append(tagLabel);
  const buttons=make('div',null,'interview-choice open-theme-picks');buttons.setAttribute('role','group');buttons.setAttribute('aria-label',o.label+' · 自选主题');
  for(const tag of openEvidenceTags){const button=make('button',tag.name);button.type='button';button.setAttribute('aria-pressed',String(state.interview.openTags[o.id]===tag.id));button.dataset.tag=tag.id;button.onclick=()=>{if(state.interview.openTags[o.id]===tag.id)delete state.interview.openTags[o.id];else state.interview.openTags[o.id]=tag.id;[...buttons.children].forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.tag===state.interview.openTags[o.id])));save()};buttons.append(button)}
  group.append(buttons);open.append(group)
 }
 field(extra,'昵称或代号（可选）','text',state.pid,v=>state.pid=v);
 for(const f of bgFields)field(extra,f.label,f.type,state.background[f.id],v=>state.background[f.id]=v);
 extra.append(make('h3','一首歌里什么最吸引你？'),make('p','1 最不重要，5 最重要。独立选填，不进入组合推断。'));
 for(const name of rankItems){const row=make('div',null,'process-row');row.append(make('p',name));options(row,['1','2','3','4','5'],state.rank[name],v=>{if(v==null)delete state.rank[name];else state.rank[name]=v;save()});extra.append(row)}
}
function showInterview(){
 activate('interview');q('#interview-count').textContent=answered()+' / '+TOTAL+' 题';buildInterview();syncInterviewDisclosure();labInvite();focusStage('#full-interview h2');
}
function selfProfileForLab(){
 const a=buildAnalysis(),p={};
 if(a.structure.value!==null)p.structure=a.structure.value;
 if(a.exploration.value!==null)p.exploration=a.exploration.value;
 return p;
}
function labInvite(){
 const l=state.listeningLab,d=l.draft?MusicListeningLab.resultFromSnapshot(l.draft):null,c=l.completed?MusicListeningLab.resultFromSnapshot(l.completed):null;
 q('#lab-launch').textContent=d?'继续未完成的短试听 ↗':c?'回看本版试听观察 ↗':'进入短试听实验 ↗';
 q('#interview-to-lab-top').textContent=q('#lab-launch').textContent;q('#lab-review').hidden=!(d&&c);q('#lab-legacy-review').hidden=!l.legacyCompleted;
 q('#lab-invite-status').textContent=(d?'已有试听进度：'+d.responded+' / '+d.total+' 段完成评分，可继续或跳过。':c?'本版试听结果已保留，回看不播放音频。':'本版试听尚未开始；跳过不影响选择题观察。')+(l.legacyCompleted?' 旧版已完成观察单独保留。':'')+(l.legacyDraft?' 旧版试听草稿保留在导出中，因音序更新，不混入本版。':'');
}
function labProgress(snapshot){
 if(stage!=='lab'||!snapshot)return;
 state.listeningLab.draft=snapshot;state.listeningLab.lastAction='started';
 const ok=save();
 q('#lab-save-status').textContent=ok?'试听进度留在当前浏览器；刷新后可继续，声音不会自动恢复。':'当前环境未能保存到浏览器，建议本次完成或下载；刷新可能丢失试听。';
 q('#lab-restart').hidden=!(state.listeningLab.completed||Object.keys(snapshot.ratings).length||snapshot.phase==='result');
}
function showLab(choose='resume'){
 if(!answered()){backToQuestions();return}
 closeLab();
 const l=state.listeningLab,isLegacy=choose==='legacy'&&!!l.legacyCompleted,isReview=choose==='review'&&!!l.completed||choose==='resume'&&!l.draft&&!!l.completed;
 l.mode=isLegacy?'legacy':isReview?'review':'draft';activate('lab');
 const host=q('#lab-host');host.classList.remove('meow-lab');
 q('#lab-save-status').textContent='试听进度在当前浏览器本地保存，刷新后不会自动播放。';
 q('#lab-restart').hidden=!(l.completed||l.draft);
 if(isReview||isLegacy){
  host.classList.add('meow-lab');
  if(isLegacy)q('#lab-restart').hidden=false;
  MusicListeningLab.drawReport(host,MusicListeningLab.resultFromSnapshot(isLegacy?l.legacyCompleted:l.completed,selfProfileForLab()),{onFinish:displayResult,finishText:'查看听歌观察报告'});
  focusStage('#lab-back');return;
 }
 labHandle=MusicListeningLab.mount(host,{
  selfProfile:selfProfileForLab(),restoreSnapshot:l.draft,onProgress:labProgress,
  onFinish:(result,snapshot)=>{
   const finished=MusicListeningLab.sanitizeSnapshot(snapshot);
   if(finished&&finished.phase==='result'){l.completed=finished;l.completedAt=new Date().toISOString();l.draft=null;l.lastAction='finished';save()}
   displayResult()
  },
  onSkip:(result,snapshot)=>{
   l.draft=MusicListeningLab.sanitizeSnapshot(snapshot);l.lastAction='skipped';save();displayResult()
  },
  finishText:'生成完整问卷报告',skipText:'跳过试听，生成问卷报告'
 });
 focusStage('#lab-back');
}
function labSkipReport(){state.listeningLab.lastAction='skipped';save();displayResult()}
function restartLab(){
 if(!confirm('新建一轮试听？未完成的试听草稿将重置；此前已完成的观察及 74 题答案仍保留。'))return;
 state.listeningLab.draft=null;state.listeningLab.mode='draft';save();showLab('new')
}
function renderCompactLabEvidence(root){
 const completed=state.listeningLab.completed;if(!completed)return;
 const result=MusicListeningLab.resultFromSnapshot(completed,selfProfileForLab());
 if(!result||!result.pairs.some(p=>p.complete))return;
 const section=make('section',null,'report-module meow-lab v6-evidence-summary');
 if(MusicListeningLab.drawEvidenceSummary(section,result,{idPrefix:'full-lab-'}))root.append(section)
}
function renderLabReport(){
 const area=q('#full-listening-result'),l=state.listeningLab,completed=l.completed;area.replaceChildren();
 if(!completed&&!l.legacyCompleted){area.hidden=true;return}
 area.hidden=false;
 if(completed){area.append(make('p','选填 · 已完成的本版听觉观察','eyebrow'));const body=make('div',null,'meow-lab');MusicListeningLab.drawReport(body,MusicListeningLab.resultFromSnapshot(completed,selfProfileForLab()),{idPrefix:'full-lab-'});area.append(body);if(completed.instrument===MusicListeningLab.VERSION&&completed.phase==='result'&&window.MeowResearchModel){const model=make('div');model.id='research-model-host';if(window.MeowResearchModel.mount(model,completed)!==false)area.append(model)}}
 if(l.legacyCompleted){const old=make('details',null,'deep-legacy-lab');old.append(make('summary','旧版试听记录 · 独立保留'));const body=make('div',null,'meow-lab');MusicListeningLab.drawReport(body,MusicListeningLab.resultFromSnapshot(l.legacyCompleted,selfProfileForLab()),{idPrefix:'legacy-lab-'});old.append(body);area.append(old)}
 area.append(make('p','各版试听观察独立保存，不合并、不改变选择题计分。回看不发声。','privacy-line'));
}
function listeningLabExport(){
 const l=state.listeningLab;
 function one(s){if(!s)return null;const result=MusicListeningLab.resultFromSnapshot(s,selfProfileForLab());return result?{snapshot:s,result:MusicListeningLab.exportPayload(result)}:null}
 return {completed:one(l.completed),draft:one(l.draft),legacy_completed:one(l.legacyCompleted),legacy_draft:one(l.legacyDraft),legacyCompletedAt:l.legacyCompletedAt||null,completedAt:l.completedAt||null,lastAction:l.lastAction||null};
}
function displayResult(){
 const n=answered();if(!n){backToQuestions();return}
 activate('reading');state.scores=computeScores();save();q('#full-lead').textContent=n===TOTAL?'这是你的本轮听歌手记。以下只根据真实回应与选填材料，观察不同听歌场景中的偏好。':'已记录 '+n+' 道选择题，共 '+TOTAL+' 道，本轮尚未完成。报告只展示已有证据，不补写未回答的部分。';renderDeepSummary();
 q('#full-continue').textContent=n===TOTAL?'回看选择题':'继续答题';renderFullReport();syncReportDisclosure();renderLabReport();focusStage('#full-reading h2');
}
function hasInterview(){const i=state.interview;return Object.values(i.process).some(valid)||Object.values(i.event).some(v=>typeof v==='string'&&v.trim())||i.tags.length>0||!!i.outcome||Object.values(state.open).some(v=>typeof v==='string'&&v.trim())||Object.values(state.background).some(v=>typeof v==='string'&&v.trim())||Object.values(state.rank).some(valid)||!!state.pid}
function renderDeepSummary(){const root=q('#deep-report-summary'),n=answered(),l=state.listeningLab,done=l.completed?MusicListeningLab.resultFromSnapshot(l.completed):null,old=l.legacyCompleted?MusicListeningLab.resultFromSnapshot(l.legacyCompleted):null,draft=l.draft?MusicListeningLab.resultFromSnapshot(l.draft):null;root.replaceChildren();root.append(make('h3','这份报告从哪里来？'));const g=make('div',null,'deep-summary-grid');for(const [number,title,value,caption] of [['01','选择题',n===TOTAL?'全部完成':'已记录 '+n+' 道',n===TOTAL?'完整的听歌回应':'只呈现有证据的部分'],['02','声音故事',hasInterview()?'已留记录':'未填写','按自己选择的标签、原话展示'],['03','耳朵实验室',done?'已观察 '+done.pairs.filter(p=>p.complete).length+' 对':old?'旧版已留记录':draft&&draft.responded?'试听草稿 · '+draft.responded+' 段':'尚无本版完成记录',done?'成对观察，非人群常模':'不补写未完成的试听']]){const c=make('article',null,'deep-summary-card');c.append(make('span',number,'eyebrow'),make('h4',title),make('strong',value),make('p',caption));g.append(c)}root.append(g);const analysis=buildAnalysis(),notes=[],x=analysis.structure.value,y=analysis.exploration.value;const uses=[['情绪调节','mf1'],['缓解压力或孤独','mf2'],['专注或做事','mf3'],['陪伴和共鸣','mf4'],['忆旧','mf5']];if(x!==null&&y!==null)notes.push('结构与探索：'+reportPosition(x,'结构组织偏好').phrase+'；'+reportPosition(y,'探索理解兴趣').phrase+'。'+(x>=4&&y>=4?'秩序与好奇心可以同时出现。':'两种关注是独立的，不必选出谁更好。'));if(uses.every(([,id])=>valid(state.items[id]))){const ranked=uses.sort((a,b)=>state.items[b[1]]-state.items[a[1]]);if(state.items[ranked[0][1]]>=4&&state.items[ranked[0][1]]>state.items[ranked[1][1]])notes.push('在本轮五条音乐用途中，最认同的是「'+ranked[0][0]+'」；这说明你如何描述音乐的用途，而不是固定人格。');}if(done&&done.pairs.some(p=>p.complete)){notes.push('本版试听完成了 '+done.pairs.filter(p=>p.complete).length+' 对匹配比较，可在下方查看喜欢和探索兴趣的实际差异。')}if(!notes.length)notes.push('这轮先留住已有的实际回答。还没有足够的对应证据去概括某种倾向，可以在下面逐项核对。');const take=make('div',null,'deep-takeaway');take.append(make('span','一句话听后记','eyebrow'));notes.slice(0,3).forEach(v=>take.append(make('p',v)));root.append(take);const nav=make('nav',null,'deep-reading-nav');nav.setAttribute('aria-label','报告章节快速导航');nav.append(make('span','挑一段先读','eyebrow'));const links=make('div');for(const [id,label] of [['01','听后记'],['02','秩序与探索'],['03','日常用途'],['04','身体律动'],['05','沉浸与记忆'],['06','声音与文化'],['07','你的故事'],['08','日常情境'],['09','原始回应']]){const a=make('a',label);a.href='#deep-chapter-'+id;links.append(a)}nav.append(links);root.append(nav)}
function backToQuestions(){activate('questions');render();focusStage('#full-counter')}
function showWelcome(){const n=answered(),hasData=n>0||hasInterview()||!!state.listeningLab.completed||!!state.listeningLab.draft||!!state.listeningLab.legacyCompleted||!!state.listeningLab.legacyDraft;stage='welcome';setDeepMascot('welcome');q('#full-welcome').hidden=false;q('#welcome-restart').hidden=!hasData;q('#welcome-title').textContent=hasData?'欢迎回到录音室':'欢迎进入录音室';q('#welcome-note').textContent=hasData?'本机已保留 '+n+' / '+TOTAL+' 道选择题'+(hasInterview()?'、选填访谈':'')+((state.listeningLab.completed||state.listeningLab.draft||state.listeningLab.legacyCompleted||state.listeningLab.legacyDraft)?'及试听记录':'')+'。可继续或回看原来进度，也可以主动清空、重新开始。':'选择题开始；访谈和短试听都可以跳过。报告只根据你真正提供的材料生成。';q('#welcome-continue').textContent=hasData?({reading:'回看保存的报告',interview:'继续选填访谈',lab:'继续或回看短试听',questions:'继续选择题'}[savedStage]):'开始探索';q('#welcome-continue').onclick=()=>{if(n&&savedStage==='reading')displayResult();else if(n&&savedStage==='interview')showInterview();else if(n&&savedStage==='lab')showLab(state.listeningLab.mode==='legacy'?'legacy':state.listeningLab.mode==='review'?'review':'resume');else backToQuestions()};}
function clearAll(){closeLab();try{localStorage.removeItem(STORE_KEY)}catch{}location.reload()}
q('#full-next').onclick=advance;q('#full-prev').onclick=()=>{clearTimeout(autoTimer);if(cursor>0)cursor--;render();q('#full-counter').focus({preventScroll:true})};
q('#full-partial').onclick=enterInterview;q('#full-enter-interview').onclick=enterInterview;q('#full-missing').onclick=missingQuestion;
q('#interview-back').onclick=backToQuestions;q('#interview-finish').onclick=displayResult;q('#interview-to-lab-top').onclick=()=>showLab('resume');q('#interview-skip-top').onclick=displayResult;q('#full-continue').onclick=()=>answered()<TOTAL?missingQuestion():backToQuestions();q('#full-review-interview').onclick=showInterview;
q('#lab-launch').onclick=()=>showLab('resume');q('#lab-review').onclick=()=>showLab('review');q('#lab-legacy-review').onclick=()=>showLab('legacy');q('#lab-back').onclick=showInterview;q('#lab-skip-report').onclick=labSkipReport;q('#lab-restart').onclick=restartLab;
q('#full-clear').onclick=()=>{if(confirm('清除本机全部回答、访谈、所有版本试听和读数？此操作无法撤销。'))clearAll()};q('#welcome-restart').onclick=()=>{if(confirm('重新开始将清除本机全部回答、访谈、所有版本试听及报告。是否确认？'))clearAll()};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&labHandle)labHandle.suspend()});window.addEventListener('pagehide',()=>{if(labHandle)labHandle.suspend()});
q('#full-export').onclick=()=>{
 const data={instrument:'music_pref_survey_v2',report_version:'music-diary-v9',exportedAt:new Date().toISOString(),pid:state.pid||'',background:state.background,items:state.items,scores:computeScores(),rank:state.rank,open:state.open,interview:state.interview,listening_lab:listeningLabExport()};
 const url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));const a=make('a');a.href=url;a.download='survey_'+String(state.pid||'anon').replace(/[^\w\u4e00-\u9fff-]/g,'_')+'_'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
};
document.addEventListener('keydown',e=>{if(stage==='questions'&&!e.repeat&&/^[1-5]$/.test(e.key)&&!['INPUT','TEXTAREA'].includes(e.target.tagName)){e.preventDefault();q('#full-options').children[Number(e.key)-1].click()}});
showWelcome();

