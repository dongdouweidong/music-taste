'use strict';
// Pure model, no DOM or persistence. Display classification, not validated personality test.
(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory(require('./persona-blueprint.json'));
 else root.NekoPersonaModel=factory(root.NekoQuestionnaireBlueprint);
})(globalThis,function(spec){
 if(!spec||!Array.isArray(spec.axes)||!Array.isArray(spec.observations)||!Array.isArray(spec.profiles))throw new TypeError('Missing blueprint');
 const AXES=spec.axes,profiles=Object.fromEntries(spec.profiles.map(p=>[p.code,p]));
 const INSTRUMENT='neko-listening-persona-v1.1';
 const RULE='neko-persona-four-axis-v1';
 const valid=v=>Number.isInteger(v)&&v>=1&&v<=5;
 const typeOptions=['完全偏 A','稍偏 A','接近中间','稍偏 B','完全偏 B'];
 const obsOptions=['完全不符合','不太符合','一般','比较符合','很符合'];
 const GROUPS={
  structure:['整体结构','完整两项时描述结构偏好，不比较能力。',true],
  exploration:['声音探索与理解','三项完整才概括理解编曲的自述。',true],
  movement:['身体律动意愿','想跟着动不是节拍能力测验。',true],
  beatSelf:['主观节拍感受','新版两题自评，不等同于客观能力或旧版组。',true],
  immersion:['沉浸方式','只观察听歌时忘记周围或时间的自述。',true],
  memory:['音乐记忆','回忆与当前喜欢可以同时发生。',true],
  uses:['音乐的用途','各项用途独立，不合成心理健康或依赖分。',false],
  tempo:['快慢都可以喜欢','快歌和慢歌为两条独立自评，不互相抵消。',false],
  sound:['音色和制作','这是声音体验的自述，不是实际频谱、音高或音响能力。',false],
  daily:['日常生活线索','四条探索性日常自述；不计算人格或認知量表分。',false]
 };
 const ITEMS=[];
 for(let round=0;round<4;round++){
  let obsIndex=round;
  AXES.forEach((axis,i)=>{
   ITEMS.push({...axis.items[round],kind:'pair',axis:axis.key,round:round+1});
   for(let j=0;j<(i===3?1:2);j++,obsIndex+=4){
    const q=spec.observations[obsIndex];
    if(q)ITEMS.push({...q,kind:'observation',round:round+1});
   }
  });
 }
 if(ITEMS.length!==44||new Set(ITEMS.map(x=>x.id)).size!==44)throw new Error('Question layout mismatch');
 function classify(answers={}){
  if(!answers||typeof answers!=='object'||Array.isArray(answers))throw new TypeError('answers map required');
  for(const q of ITEMS)if(Object.hasOwn(answers,q.id)&&answers[q.id]!=null&&!valid(answers[q.id]))throw new TypeError('Invalid ordinal for '+q.id);
  const axes=AXES.map(a=>{
   const dom=a.items.map(q=>({id:q.id,raw:answers[q.id]??null,signed:answers[q.id]==null?null:q.first===a.high?3-answers[q.id]:answers[q.id]-3}));
   const ds=dom.map(q=>q.signed).filter(v=>v!==null),complete=ds.length===4,sum=complete?ds.reduce((x,y)=>x+y,0):null;
   const pos=ds.filter(x=>x>0).length,neg=ds.filter(x=>x<0).length;
   const letter=sum==null||sum===0?'?':sum>0?a.high:a.low;
   const clear=letter!=='?'&&Math.abs(sum)>=3&&(pos>=2&&neg===0||neg>=2&&pos===0);
   return {key:a.key,letter,clear,status:sum==null?'incomplete':sum===0?(pos&&neg?'mixed-centered':'centered'):clear?'clear':pos&&neg?'mixed':'slight',sum,mean:sum==null?null:sum/4,answered:ds.length,items:dom};
  });
  const observedCode=axes.map(a=>a.letter).join(''),stablePattern=axes.map(a=>a.clear?a.letter:'?').join('');
  const candidateCodes=spec.profiles.filter(p=>[...stablePattern].every((x,i)=>x==='?'||p.code[i]===x)).map(v=>v.code);
  return {instrument:INSTRUMENT,rule:RULE,observedCode,stablePattern,referenceProfile:profiles[observedCode]??null,candidateCodes,boundary:stablePattern!==observedCode||stablePattern.includes('?'),axes,validated:false};
 }
 function summarizeObservations(answers={}){
  return Object.entries(GROUPS).map(([key,[label,note,useGroupMean]])=>{
   const items=spec.observations.filter(v=>v.group===key).map(v=>({id:v.id,sourceId:v.sourceId,text:v.text,method:v.method,raw:valid(answers[v.id])?answers[v.id]:null}));
   const present=items.filter(q=>q.raw!==null),complete=present.length===items.length;
   const mean=useGroupMean&&complete?present.reduce((s,q)=>s+q.raw,0)/present.length:null;
   return {key,label,note,useGroupMean,count:present.length,total:items.length,mean,items};
  });
 }
 // Keep only this instrument and valid/missing ordinals; never read legacy keys.
 function cleanState(input){
  if(!input||input.instrument!==INSTRUMENT||input.rule!==RULE||typeof input!=='object')return null;
  if(!input.answers||typeof input.answers!=='object'||Array.isArray(input.answers))return null;
  const answers={};
  for(const q of ITEMS)if(Object.hasOwn(input.answers,q.id)){
   const v=input.answers[q.id];if(v===null||valid(v))answers[q.id]=v;
  }
  return {instrument:INSTRUMENT,rule:RULE,answers,cursor:Number.isInteger(input.cursor)?Math.max(0,Math.min(43,input.cursor)):0,phase:input.phase==='reading'?'reading':'question',createdAt:typeof input.createdAt==='string'?input.createdAt.slice(0,40):'',updatedAt:typeof input.updatedAt==='string'?input.updatedAt.slice(0,40):''};
 }
 function exportPayload(state){
  const v=cleanState(state);if(!v)throw new TypeError('Invalid instrument state');
  return {instrument:INSTRUMENT,rule:RULE,blueprintDraft:'44-item-reorganization-v1.1',exportedAt:new Date().toISOString(),createdAt:v.createdAt,updatedAt:v.updatedAt,answered:ITEMS.filter(q=>valid(v.answers[q.id])).length,answers:ITEMS.map(q=>({id:q.id,kind:q.kind,value:v.answers[q.id]??null,visited:Object.hasOwn(v.answers,q.id),source:q.source??q.sourceId})),type:classify(v.answers),observations:summarizeObservations(v.answers),boundary:'Self-observation; no validated population norms or personality diagnosis. Changed wording and new scoring are not interchangeable with V2.'};
 }
 return {INSTRUMENT,RULE,ITEMS,AXES,profiles,typeOptions,obsOptions,valid,classify,summarizeObservations,cleanState,exportPayload};
});
