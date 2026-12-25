/* Meow listening lab: original synthetic matched excerpts, all local. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else if(root)root.MusicListeningLab=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const LEGACY='meow-listen-lab-v1', VERSION='meow-listen-lab-v2', BPM=104, BEAT=60/BPM, BEATS=8, DURATION=BEATS*BEAT+.20, NOTE=.16, TARGET_RMS=.11, MAX_SAMPLE=.45;
  const AXES={
    liking:{name:'喜欢',prompt:'这段声音有多合你心意？',low:'完全不喜欢',high:'非常喜欢'},
    interest:{name:'探索兴趣',prompt:'你有多想弄清这段声音的变化？',low:'完全没兴趣',high:'非常有兴趣'}
  };
  const CONTRASTS={
    motif:{name:'重复组织与变化',base:'固定乐句重复',variant:'音符重新排列',short:'结构'},
    timing:{name:'节奏位置与离拍',base:'规则起音',variant:'部分起音移到弱拍',short:'节奏'}
  };
  const PITCHES=[[60,64,65,67],[62,65,69,71],[55,59,62,64]];
  const rhythmPitches=[
    [60,62,64,67,65,64,62,60],
    [67,65,62,64,67,69,65,62],
    [57,60,62,65,64,62,60,57]
  ];
  const offbeats=[[0,1.5,2,3.5,4,5.5,6,7],[0,1,2.5,3,4.5,5,6.5,7],[0,.5,2,3,4.5,5,6.5,7]];
  const rearranged=[
    [0,1,2,3,2,0,3,1,1,3,0,2,0,2,1,3],
    [0,2,1,3,3,1,0,2,2,0,3,1,1,2,0,3],
    [0,3,1,2,1,0,2,3,3,2,0,1,2,1,0,3]
  ];
  const repeated=Array.from({length:16},(_,i)=>i%4);
  const makeEvents=(notes,beats)=>notes.map((midi,i)=>({midi,onsetBeats:beats[i],durationSec:NOTE}));
  function legacyStimuli(){
    let out=[];
    for(let i=0;i<3;i++){
      const pair='M'+(i+1), grid=Array.from({length:16},(_,j)=>j*.5), notes=PITCHES[i];
      out.push({id:pair+'a',pair,contrast:'motif',condition:'base',events:makeEvents(repeated.map(i=>notes[i]),grid)});
      out.push({id:pair+'b',pair,contrast:'motif',condition:'variant',events:makeEvents(rearranged[i].map(i=>notes[i]),grid)});
    }
    for(let i=0;i<3;i++){
      const pair='R'+(i+1), grid=Array.from({length:8},(_,j)=>j), notes=rhythmPitches[i];
      out.push({id:pair+'a',pair,contrast:'timing',condition:'base',events:makeEvents(notes,grid)});
      out.push({id:pair+'b',pair,contrast:'timing',condition:'variant',events:makeEvents(notes,offbeats[i])});
    }
    return out;
  }

  // Six original mini-scenes; fixed accompaniment within each matched pair.
  const SCENES=[
    {pair:'M1',contrast:'motif',bpm:116,voice:'keys',notes:[60,64,67,69],bass:[48,48,45,45],chords:[[60,64,67],[60,64,67],[57,60,64],[57,60,64]],beat:'soft'},
    {pair:'M2',contrast:'motif',bpm:96,voice:'bell',notes:[67,69,72,76],bass:[43,43,48,48],chords:[[55,59,62],[55,59,62],[60,64,67],[60,64,67]],beat:'air'},
    {pair:'M3',contrast:'motif',bpm:126,voice:'pluck',notes:[62,65,67,69],bass:[50,50,46,48],chords:[[62,65,69],[62,65,69],[58,62,65],[60,64,67]],beat:'dance'},
    {pair:'R1',contrast:'timing',bpm:110,voice:'bass',notes:[57,60,64,62,60,64,67,64],bass:[45,45,43,43],chords:[[57,60,64],[57,60,64],[55,59,62],[55,59,62]],beat:'dance'},
    {pair:'R2',contrast:'timing',bpm:92,voice:'keys',notes:[65,69,67,64,62,64,67,69],bass:[41,41,45,45],chords:[[53,57,60],[53,57,60],[57,60,64],[57,60,64]],beat:'soft'},
    {pair:'R3',contrast:'timing',bpm:122,voice:'bell',notes:[72,74,76,79,77,76,74,72],bass:[48,48,43,43],chords:[[60,64,67],[60,64,67],[55,59,62],[55,59,62]],beat:'air'}
  ];
  const v2Order=[
    [0,1,2,3,0,2,1,3,2,0,3,1,3,1,0,2],
    [0,1,3,2,1,0,2,3,2,3,1,0,3,2,0,1],
    [0,2,1,3,2,3,0,1,1,0,3,2,3,1,2,0]
  ];
  const v2Timing=[[0,.5,2,3.5,4,5.5,6,7],[0,1.5,2,2.5,4,4.5,6,7],[0,1,2.5,3,4.5,5,6.5,7]];
  function stimuli(){
    return SCENES.flatMap((scene,i)=>{
      const motif=scene.contrast==='motif',beat=60/scene.bpm,grid=Array.from({length:motif?16:8},(_,j)=>j*(motif?.5:1));
      const base=motif?repeated.map(j=>scene.notes[j]):scene.notes;
      const variant=motif?v2Order[i].map(j=>scene.notes[j]):scene.notes;
      return ['base','variant'].map((condition,k)=>({...scene,id:scene.pair+(k?'b':'a'),condition,
        durationSec:8*beat+.24,events:(k?variant:base).map((midi,j)=>({midi,onsetBeats:k&&!motif?v2Timing[i-3][j]:grid[j],durationSec:(motif?.43:.42)*beat}))}));
    });
  }
  function randomSeed(){
    if(typeof crypto==='object'&&crypto.getRandomValues){return crypto.getRandomValues(new Uint32Array(1))[0]||1}
    return (Math.random()*4294967295)>>>0||1;
  }
  function rng(seed){
    let t=seed>>>0||1;return()=>{t+=0x6D2B79F5;let z=t;z=Math.imul(z^z>>>15,z|1);z^=z+Math.imul(z^z>>>7,z|61);return ((z^z>>>14)>>>0)/4294967296};
  }
  function shuffle(xs,rand){
    const ys=xs.slice();for(let i=ys.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[ys[i],ys[j]]=[ys[j],ys[i]]}return ys;
  }
  function makeOrder(seed,definitions=stimuli()){
    const rand=rng(seed), groups=definitions.reduce((o,s)=>{(o[s.pair]??=[]).push(s);return o},{});
    let first=[],second=[];
    for(const alternatives of Object.values(groups)){const j=rand()<.5?0:1;first.push(alternatives[j]);second.push(alternatives[1-j])}
    first=shuffle(first,rand);second=shuffle(second,rand);
    if(first[first.length-1].pair===second[0].pair)[second[0],second[1]]=[second[1],second[0]];
    return first.concat(second).map(s=>s.id);
  }
  function legacySynthesize(stimulus,sampleRate=48000){
    const sample=new Float32Array(Math.ceil(DURATION*sampleRate));
    const TAU=2*Math.PI, attack=.008, release=.035;
    for(const e of stimulus.events){
      const start=Math.round(e.onsetBeats*BEAT*sampleRate), len=Math.floor(e.durationSec*sampleRate), freq=440*2**((e.midi-69)/12);
      for(let j=0;j<len&&start+j<sample.length;j++){
        const t=j/sampleRate, env=Math.min(1,t/attack,Math.max(0,(e.durationSec-t)/release));
        const wave=Math.sin(TAU*freq*t)+.16*Math.sin(TAU*freq*2*t)+.06*Math.sin(TAU*freq*3*t);
        sample[start+j]+=env*wave;
      }
    }
    let squares=0,peak=0;
    for(const n of sample){squares+=n*n;peak=Math.max(peak,Math.abs(n))}
    const rms=Math.sqrt(squares/sample.length), scale=Math.min(rms?.035/rms:0,peak?.16/peak:0);
    for(let j=0;j<sample.length;j++)sample[j]*=scale;
    return sample;
  }

  function synthesizeRaw(s,sampleRate=48000){
    const beat=60/s.bpm, sr=sampleRate, out=new Float32Array(Math.ceil(s.durationSec*sr)),tw=2*Math.PI;
    function note(midi,at,seconds,level,voice){
      const start=Math.round(at*beat*sr),len=Math.floor(seconds*sr),f=440*2**((midi-69)/12);
      for(let j=0;j<len&&start+j<out.length;j++){
        let t=j/sr,q=tw*f*t, env=Math.min(1,t/.009,Math.max(0,(seconds-t)/.045)),wave;
        if(voice==='keys')wave=(Math.sin(q)+.35*Math.sin(2*q)+.14*Math.sin(3*q))*Math.exp(-3*t);
        else if(voice==='bell')wave=(Math.sin(q)+.23*Math.sin(2.01*q)*Math.exp(-7*t)+.16*Math.sin(3.98*q)*Math.exp(-12*t))*Math.exp(-3.6*t);
        else if(voice==='pluck')wave=(Math.sin(q)+.36*Math.sin(2*q)+.18*Math.sin(3*q)+.09*Math.sin(4*q))*Math.exp(-8*t);
        else if(voice==='bass')wave=(Math.sin(q)+.23*Math.sin(2*q)+.12*Math.sin(3*q))*Math.exp(-2*t);
        else wave=(Math.sin(q)+.10*Math.sin(2*q))*Math.exp(-.6*t);
        out[start+j]+=level*env*wave;
      }
    }
    // A fixed metrical frame, chord movement and bass behind each lead.
    for(let b=0;b<8;b++){
      if(b%2===0){
        note(s.bass[b/2],b,beat*1.65,.40,'bass');
        for(const m of s.chords[b/2])note(m,b+.06,beat*1.6,.115,'pad');
      }
      if(s.beat==='dance'||b%2===0){
        const at=Math.round(b*beat*sr);
        for(let j=0;j<Math.floor(.14*sr)&&at+j<out.length;j++){
          let t=j/sr;out[at+j]+=.23*Math.min(1,t/.003)*Math.exp(-33*t)*Math.sin(tw*(44*t+1.3*(1-Math.exp(-24*t))));
        }
      }
      // Deterministic original high percussion, never sampled music.
      const rand=rng(2300+b),at=Math.round((b+(s.beat==='air'?.75:.5))*beat*sr);
      let prev=0;
      for(let j=0;j<Math.floor(.058*sr)&&at+j<out.length;j++){
        const t=j/sr,n=rand()*2-1, d=n-prev;prev=n;
        out[at+j]+=(s.beat==='dance'?.065:.035)*Math.min(1,t/.002)*Math.exp(-60*t)*d;
      }
    }
    for(const e of s.events)note(e.midi,e.onsetBeats,e.durationSec,.72,s.voice);
    return out;
  }
  function levelStats(out){
    let square=0,peak=0;for(const n of out){square+=n*n;peak=Math.max(peak,Math.abs(n))}
    return {rms:Math.sqrt(square/out.length),peak};
  }
  function synthesize(s,sampleRate=48000){
    if(!s.voice)return legacySynthesize(s,sampleRate);
    const out=synthesizeRaw(s,sampleRate),x=levelStats(out);
    const peer=stimuli().find(a=>a.pair===s.pair&&a.condition!==s.condition);
    const y=peer?levelStats(synthesizeRaw(peer,sampleRate)):x;
    const target=Math.min(TARGET_RMS,x.peak?MAX_SAMPLE*x.rms/x.peak:0,y.peak?MAX_SAMPLE*y.rms/y.peak:0);
    const scale=x.rms?target/x.rms:0;
    for(let j=0;j<out.length;j++)out[j]*=scale;
    return out;
  }
  const validScore=x=>Number.isInteger(x)&&x>=1&&x<=5;
  const validResponse=r=>!!r&&r.listenedComplete===true&&validScore(r.liking)&&validScore(r.interest)&&!r.skipped;
  const round=x=>Math.round(x*100)/100;
  function summarize(pairs,axis){
    const deltas=pairs.map(p=>p.delta[axis]),n=deltas.length;
    return {n,mean:n?round(deltas.reduce((a,b)=>a+b,0)/n):null,positive:deltas.filter(d=>d>0).length,negative:deltas.filter(d=>d<0).length,ties:deltas.filter(d=>d===0).length}
  }
  // Deterministic, descriptive case-deletion check. Not a sampling CI or reliability estimate.
  function leaveOnePairCheck(pairs,axis){
    const selected=Array.isArray(pairs)&&['liking','interest'].includes(axis)?pairs.filter(p=>p&&p.complete===true&&typeof p.pair==='string'&&Number.isInteger(p.delta?.[axis])&&p.delta[axis]>=-4&&p.delta[axis]<=4):[];
    const distinct=new Set(selected.map(p=>p.pair)),n=distinct.size;
    if(selected.length!==3||n!==3)return {available:false,n,required:3};
    const deltas=selected.map(p=>p.delta[axis]),sum=deltas.reduce((a,b)=>a+b,0),sign=Math.sign(sum);
    const omissionMeans=selected.map((p,i)=>({excluded:p.pair,mean:(sum-deltas[i])/2}));
    const signs=omissionMeans.map(x=>Math.sign(x.mean));
    const range=[Math.min(...omissionMeans.map(x=>x.mean)),Math.max(...omissionMeans.map(x=>x.mean))];
    const zeroCount=signs.filter(s=>s===0).length,reverseCount=sign===0?0:signs.filter(s=>s===-sign).length;
    const classification=deltas.every(x=>x===0)?'all-zero':sign===0?'mixed-zero':reverseCount?'reverses':zeroCount?'may-disappear':'same-direction';
    return {available:true,n,required:3,fullMean:round(sum/3),omissionMeans,range,classification,reverseCount,zeroCount};
  }
  function analyze(ratings={},order=[],selfProfile=null,instrument=VERSION){
    const definitions=instrument===LEGACY?legacyStimuli():stimuli(),pairIds=[...new Set(definitions.map(s=>s.pair))];
    const pairs=pairIds.map(pair=>{
      const a=definitions.find(s=>s.pair===pair&&s.condition==='base'),b=definitions.find(s=>s.pair===pair&&s.condition==='variant');
      const aa=ratings[a.id],bb=ratings[b.id],complete=validResponse(aa)&&validResponse(bb);
      return {pair,contrast:a.contrast,base:validResponse(aa)?{liking:aa.liking,interest:aa.interest}:null,variant:validResponse(bb)?{liking:bb.liking,interest:bb.interest}:null,complete,
        delta:complete?{liking:bb.liking-aa.liking,interest:bb.interest-aa.interest}:null};
    });
    const groups={};
    for(const key of Object.keys(CONTRASTS)){
      const selected=pairs.filter(p=>p.contrast===key&&p.complete);
      groups[key]={complete:selected.length,total:pairs.filter(p=>p.contrast===key).length,liking:summarize(selected,'liking'),interest:summarize(selected,'interest'),sensitivity:{liking:leaveOnePairCheck(selected,'liking'),interest:leaveOnePairCheck(selected,'interest')}};
    }
    const profile={};
    for(const k of ['structure','exploration'])if(Number.isFinite(selfProfile?.[k])&&selfProfile[k]>=1&&selfProfile[k]<=5)profile[k]=round(selfProfile[k]);
    const cleanRatings={};
    for(const s of definitions){
      const v=ratings[s.id];if(!v)continue;
      cleanRatings[s.id]={listenedComplete:v.listenedComplete===true,skipped:v.skipped===true,liking:validScore(v.liking)?v.liking:null,interest:validScore(v.interest)?v.interest:null,plays:Number.isInteger(v.plays)?Math.min(Math.max(v.plays,0),999):0,
        volumeHistory:Array.isArray(v.volumeHistory)?v.volumeHistory.filter(x=>Number.isFinite(x)&&x>=0&&x<=(instrument===LEGACY?.65:2)).slice(0,100):[]};
    }
    return {instrument,responded:definitions.filter(s=>validResponse(ratings[s.id])).length,total:definitions.length,groups,pairs,ratings:cleanRatings,order:order.filter(id=>definitions.some(s=>s.id===id)),selfProfile:profile};
  }
  function sanitizeVersion(raw,instrument){
    if(!raw||typeof raw!=='object'||Array.isArray(raw)||raw.instrument!==instrument||!Number.isInteger(raw.seed)||raw.seed<0||raw.seed>4294967295)return null;
    const order=makeOrder(raw.seed,instrument===LEGACY?legacyStimuli():stimuli()),ratings=analyze(raw.ratings&&typeof raw.ratings==='object'&&!Array.isArray(raw.ratings)?raw.ratings:{},order,null,instrument).ratings;
    const phase=['intro','trial','result','skipped'].includes(raw.phase)?raw.phase:'intro';
    const cursor=Number.isInteger(raw.cursor)?Math.max(0,Math.min(order.length-1,raw.cursor)):0;
    const volume=Number.isFinite(raw.volume)?Math.min(instrument===LEGACY?.65:2,Math.max(0,raw.volume)):(instrument===LEGACY?.35:1);
    return {instrument,seed:raw.seed,order,ratings,phase,cursor,volume};
  }
  const sanitizeSnapshot=raw=>sanitizeVersion(raw,VERSION);
  const sanitizeLegacySnapshot=raw=>sanitizeVersion(raw,LEGACY);
  function resultFromSnapshot(raw,profile=null){
    const snapshot=sanitizeSnapshot(raw)||sanitizeLegacySnapshot(raw);if(!snapshot)return null;
    const result=analyze(snapshot.ratings,snapshot.order,profile,snapshot.instrument);result.seed=snapshot.seed;return result;
  }
  function exportPayload(result){
    return result.instrument===LEGACY?{...result,stimuli:legacyStimuli(),stimulusTiming:{bpm:BPM,durationSec:DURATION,noteSec:NOTE}}:{...result,stimuli:stimuli(),stimulusTiming:{beats:8,targetRms:TARGET_RMS,maxSample:MAX_SAMPLE,maxGain:2,sampleRate:'device',version:VERSION}};
  }
  const signed=x=>x===null?'未计算':(x>0?'+':'')+x.toFixed(2);
  function directionLabel(value,c,axis){
    if(value===null)return '等待完整配对';
    if(value===0)return '两种版本总体接近';
    return (axis==='liking'?'更喜欢':'更想探索')+'「'+(value>0?c.variant:c.base)+'」';
  }
  function directionText(summary,contrast,axis){
    if(summary.n===0)return '没有完整配对，暂不判断。';
    const c=CONTRASTS[contrast],name=axis==='liking'?'喜欢':'探索兴趣';
    if(summary.n===1)return '目前只有一组完整配对，其他片段尚不能比较。';
    const pattern=summary.positive===summary.n?'本轮各组都朝变化版。':summary.negative===summary.n?'本轮各组都朝基准版。':summary.ties===summary.n?'每组都没有区别。':'逐组并不一样：'+summary.positive+' 组朝变化版、'+summary.negative+' 组朝基准版、'+summary.ties+' 组没有区别。';
    return pattern;
  }
  function labDirectionBand(summary,c,axis){
    const box=el('div',null,'ml-direction-band');
    if(summary.mean===null){box.append(el('p','等待完整配对','ml-muted'));return box}
    const line=el('div',null,'ml-direction-line'),mark=el('i',null,'ml-direction-mark');mark.style.left=(Math.max(-4,Math.min(4,summary.mean))+4)/8*100+'%';line.append(mark);line.setAttribute('role','img');line.setAttribute('aria-label',directionLabel(summary.mean,c,axis)+'；位置反映真实比较方向，没有优劣。');
    const ends=el('div',null,'ml-direction-ends');ends.append(el('span',c.base),el('span',c.variant));box.append(line,ends);return box;
  }
  function profilePhrase(k,value){
    const label=k==='structure'?'清晰结构与秩序':'主动探索陌生编曲';
    return (value<=2?'较少主动关注':value<3?'略少关注':value===3?'未明显偏向':value<4?'略多关注':'较在意')+label;
  }
  function profileDetails(profile){
    const detail=el('details',null,'ml-pending-table');detail.append(el('summary','数据细节 · 问卷原始回应'));
    for(const k of ['structure','exploration'])if(Object.hasOwn(profile,k))detail.append(el('p',(k==='structure'?'结构组织':'探索理解')+'原始均值：'+profile[k].toFixed(2)+'（1–5 回应刻度）'));
    detail.append(el('p','问卷回应与试听差值是不同记录，不相加，也不衡量表现。','ml-muted'));return detail;
  }
  const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!=null)n.textContent=String(txt);if(cls)n.className=cls;return n;};
  function button(text,fn,kind=''){const b=el('button',text,'ml-btn '+kind);b.type='button';if(fn)b.addEventListener('click',fn);return b;}
  function sensitivityLabel(check){
    if(!check.available)return '未满三对，不作删一检查';
    return {
      'all-zero':'三对均同分',
      'mixed-zero':'均值为零，逐对不同',
      'reverses':'删去一对可能反向',
      'may-disappear':'删去一对方向可能消失',
      'same-direction':'删去任一对方向仍同'
    }[check.classification]||'尚无检查';
  }
  function sensitivityDescription(check){
    if(!check.available)return '这组未完成三对匹配，因此不执行删一检查，保留实际配对差。';
    if(check.classification==='all-zero')return '三个配对的评分差都等于零，删去任何一对也仍为零。';
    if(check.classification==='mixed-zero')return '三对的平均差是零，但具体配对未必同分；删一后可出现不同均值。';
    if(check.classification==='reverses')return '删除至少一对后，剩余两对的平均差方向会与原均值相反'+(check.zeroCount?'，另有删除方式使均值变为零':'')+'。本轮结论对选择哪些片段敏感。';
    if(check.classification==='may-disappear')return '删除至少一对后，剩余两对的平均差会变为零；原来的方向不能由剩余两对单独维持。';
    return '在这三对材料中，无论删去哪一对，另外两对的平均差方向都相同。这不要求每个单独配对方向一致，也不表示偏好可推广到其他音乐。';
  }
  function oppositePairs(pairs){return pairs.filter(p=>p.complete&&p.delta.liking*p.delta.interest<0).length}
  function drawEvidenceSummary(host,result,opts={}){
    const groups=Object.keys(CONTRASTS).filter(key=>result.groups[key].complete>0);
    if(!groups.length)return false;
    const all=result.pairs.filter(p=>p.complete),headline=el('p','本轮实听 · 已完成 '+all.length+' 对匹配比较','ml-eyebrow');
    host.append(headline,el('h3',result.instrument===LEGACY?'旧版试听 · 单独记录':'耳朵给出的证据'),el('p','自评是日常描述，下面是陌生音序的实际听觉回应。先看喜欢和好奇的方向，再看它是否因某一对片段而改变；不换算成人格结论。','ml-muted'));
    const list=el('div',null,'ml-evidence-grid');
    for(const key of groups){
      const g=result.groups[key],c=CONTRASTS[key],pairs=result.pairs.filter(p=>p.contrast===key&&p.complete),card=el('article',null,'ml-evidence-card');
      card.append(el('p','已完成 '+g.complete+' 对','ml-kicker'),el('h4',c.name),el('p','两种声音各有吸引人的地方；看这轮实际更靠哪一边。','ml-muted'));
      for(const axis of ['liking','interest']){
        const s=g[axis],check=g.sensitivity?.[axis]||leaveOnePairCheck(pairs,axis),row=el('div',null,'ml-evidence-row'),text=el('div');
        text.append(el('span',AXES[axis].name,'ml-evidence-axis'),el('strong',directionLabel(s.mean,c,axis),'ml-evidence-delta'));
        row.append(text,el('span',sensitivityLabel(check),'ml-evidence-tag'));
        card.append(row);
      }
      const count=oppositePairs(pairs);card.append(el('p','本轮 '+count+' 对出现喜欢与探索兴趣反向。'+(count?'这几段里，两种感受并不总是同向。':'两项差值没有出现反向，也可能同分。'),'ml-muted'));
      const link=el('a','查看逐对数据与删一计算 →','ml-evidence-link');link.href='#'+(opts.idPrefix||'full-lab-')+key;card.append(link);list.append(card);
    }
    host.append(list);
    if(Object.keys(result.selfProfile).length){
      const line=['structure','exploration'].filter(k=>Object.hasOwn(result.selfProfile,k)).map(k=>profilePhrase(k,result.selfProfile[k])).join('；');
      const box=el('p',null,'ml-evidence-profile');box.append(el('strong','对照平时的自评：'),document.createTextNode(line+'。问卷回应与本轮实听观察分别记录。'));host.append(box);
    }
    host.append(el('p','删一检查只描述这三对材料的平均差如何变化，不是置信区间、信度、能力等级或心理诊断；生活情境和不同音乐可能给出不同结果。','ml-muted ml-evidence-limit'));return true;
  }
  function drawSensitivity(section,g,key,pairs){
    const detail=el('details',null,'ml-sensitivity');
    detail.append(el('summary','删去一对后，方向还一样吗？'));
    detail.append(el('p','在同一主题的三对均完整时，计算“原总差值 − 被删除一对的差值”，再除以2；对喜欢及探索兴趣分别执行。三次剩余均值的最小和最大只是计算所得范围，不是置信区间。','ml-muted'));
    const blocks=el('div',null,'ml-sensitivity-grid');
    for(const axis of ['liking','interest']){
      const c=g.sensitivity?.[axis]||leaveOnePairCheck(pairs,axis),box=el('article',null,'ml-sensitivity-card');
      box.append(el('h4',AXES[axis].name),el('strong',sensitivityLabel(c),'ml-sensitivity-label'),el('p',sensitivityDescription(c),'ml-muted'));
      if(c.available){
        const stats=el('div',null,'ml-sensitivity-values');
        stats.append(el('div','原三对均值 '+signed(c.fullMean),'ml-sensitivity-original'),el('div','删一后的均值范围 '+signed(c.range[0])+' 至 '+signed(c.range[1]),'ml-muted'));
        const list=el('ul');for(const o of c.omissionMeans){const row=el('li');row.append(el('span','去掉 '+o.excluded),el('b',signed(o.mean)));list.append(row)}
        stats.append(list);box.append(stats);
      }
      blocks.append(box)
    }
    detail.append(blocks);section.append(detail);
  }
  function drawReport(host,result,opts={}){
    host.replaceChildren();
    host.append(el('p',(result.instrument===LEGACY?'旧版试听（仅供回顾，不与新版合并）':'本轮声音地图')+' · '+'已留下 '+result.responded+' 段听觉回应，共 '+result.total+' 段','ml-eyebrow'),el('h2','哪些声音，让你想再听一遍？'),el('p','比较限于本次原创合成片段。喜欢和好奇可能不同向；图中的位置只是这轮声音回应，不是考试，也没有哪种偏好更好。原始数值和计算可在数据细节核对。','ml-muted'));
    for(const key of Object.keys(CONTRASTS)){
      const g=result.groups[key], c=CONTRASTS[key], section=el('section',null,'ml-card');
      if(typeof opts.idPrefix==='string')section.id=opts.idPrefix+key;
      section.append(el('h3',c.name),el('p','两种声音：'+c.base+'　｜　'+c.variant+'　·　已完成 '+g.complete+' 对','ml-muted'));
      const pairs=result.pairs.filter(p=>p.contrast===key);
      const complete=pairs.filter(p=>p.complete);
      if(complete.length){
        const summary=el('div',null,'ml-summaries');
        for(const axis of ['liking','interest']){
          const s=g[axis],box=el('div',null,'ml-summary');
          box.append(el('p',AXES[axis].name,'ml-kicker'),el('div',directionLabel(s.mean,c,axis),'ml-outcome'),labDirectionBand(s,c,axis),el('p',directionText(s,key,axis)));const raw=el('details',null,'ml-pending-table ml-mean-detail');raw.append(el('summary','数据细节'),el('p','平均回应差（变化版减基准版）：'+signed(s.mean)+'。数值只反映本轮两种声音的相对回应。','ml-muted'));box.append(raw);
          summary.append(box);
        }
        section.append(summary);
        const plotWrap=el('div',null,'ml-difference-plot');
        plotWrap.append(el('h4','喜欢和好奇，落在什么方向？'));
        const layout=el('div',null,'ml-chart-layout'),axes=el('div',null,'ml-chart'),plane=el('div',null,'ml-chart-plane');
        axes.setAttribute('role','img');axes.setAttribute('aria-label','横向喜欢、纵向探索兴趣。左与下朝基准版，右与上朝变化版；中央表示没有区别。'+complete.map(p=>p.pair+'：'+directionLabel(p.delta.liking,c,'liking')+'，'+directionLabel(p.delta.interest,c,'interest')).join('；'));
        // Labels share the same plotting plane and coordinate transform as the points.
        for(const [label,n] of [['基准',0],['接近',50],['变化',100]]){
          const xt=el('span',label,'ml-tick ml-x-tick'),yt=el('span',label,'ml-tick ml-y-tick');
          xt.style.left=n+'%';yt.style.top=(100-n)+'%';plane.append(xt,yt);
        }
        const marks={};
        for(const p of complete){const coordinate=p.delta.liking+','+p.delta.interest;(marks[coordinate]??=[]).push(p)}
        const legend=el('div',null,'ml-chart-legend');
        legend.append(el('p','两个坐标，两个感受','ml-kicker'),el('p','↔ 喜欢：左侧偏基准版，右侧偏变化版。','ml-axis-x'),el('p','↕ 好奇：下方偏基准版，上方偏变化版。','ml-axis-y'),el('p','中央表示两种声音的回应相同；同一位置的配对合在一个点里。','ml-muted'));
        const list=el('ul',null,'ml-point-key');
        let index=0;
        const step=n=>(n>0?'+':'')+n;
        for(const same of Object.values(marks)){
          const x=same[0].delta.liking,y=same[0].delta.interest,num=String(++index),ids=same.map(p=>p.pair).join(' · ');
          const point=el('span',num,'ml-point');point.dataset.x=x;point.dataset.y=y;
          point.style.left=((x+4)/8*100)+'%';point.style.top=((4-y)/8*100)+'%';point.title=ids+'：'+directionLabel(x,c,'liking')+'；'+directionLabel(y,c,'interest');plane.append(point);
          const li=el('li'),badge=el('span',num,'ml-key-badge'),detail=el('div');
          const values=el('div',null,'ml-key-values');values.append(el('span',directionLabel(x,c,'liking')),el('span',directionLabel(y,c,'interest')));detail.append(el('strong',ids),values);li.append(badge,detail);list.append(li);
        }
        axes.append(plane);legend.append(list);
        const opposite=complete.filter(p=>p.delta.liking*p.delta.interest<0).length;
        legend.append(el('p',opposite>0?'其中 '+opposite+' 组的喜欢与兴趣方向相反。至少在这次材料里，两种感受有时会分开。':'已完成的 '+complete.length+' 组在两种回应中方向相同或接近。两项仍分别记录不同感受。','ml-muted'));
        layout.append(axes,legend);plotWrap.append(layout);section.append(plotWrap);
      }else{
        const pending=el('div',null,'ml-pending');
        pending.append(el('strong','尚无完整配对'),el('p','听完同一组的两段声音并留下喜欢与好奇回应，就能画出它们的相对位置。','ml-muted'));
        section.append(pending);
      }
      const table=el('table',null,'ml-pair-table'),cap=el('caption','逐对评分与差值（1–5；变化版 − 基准版）');
      table.append(cap);const head=el('thead'),tr=el('tr');['配对','喜欢：基准／变化','差值','兴趣：基准／变化','差值'].forEach(t=>{const cell=el('th',t);cell.scope='col';tr.append(cell)});head.append(tr);table.append(head);
      const body=el('tbody');
      for(const p of result.pairs.filter(p=>p.contrast===key)){
        const row=el('tr'),first=el('th',p.pair);first.scope='row';row.append(first);
        for(const axis of ['liking','interest']){
          row.append(el('td',(p.base?p.base[axis]:'—')+' / '+(p.variant?p.variant[axis]:'—')),el('td',p.complete?((p.delta[axis]>0?'+':'')+p.delta[axis]):'—','ml-pair-delta'));
        }body.append(row);
      }table.append(body);
      if(complete.length){const raw=el('details',null,'ml-pending-table');raw.append(el('summary','数据细节 · 逐对原始回应'),table);section.append(raw)}else{const raw=el('details',null,'ml-pending-table');raw.append(el('summary','数据细节 · 已记录的逐对回应'),table);section.append(raw)}
      drawSensitivity(section,g,key,complete);host.append(section);
    }
    if(Object.keys(result.selfProfile).length){
      const s=el('section',null,'ml-card');s.append(el('h3','和你平时的自评放在一起'));
      if('structure'in result.selfProfile)s.append(el('p',profilePhrase('structure',result.selfProfile.structure)));
      if('exploration'in result.selfProfile)s.append(el('p',profilePhrase('exploration',result.selfProfile.exploration)));s.append(profileDetails(result.selfProfile));
      s.append(el('p','自评反映通常的聆听方式；上述差值反映这几段陌生音序。两者是不同情境，方向不同也很自然。','ml-muted'));host.append(s);
    }
    const details=el('details',null,'ml-card'),summary=el('summary','实验怎么做的？');
    details.append(summary,el('p',result.instrument===LEGACY?'旧版：6组匹配对，一共12段。每段约4.8秒，104 BPM；单声道合成音序。同版独立计算。':'新版：6组匹配对，共12段，速度92–126 BPM，约4.0–5.5秒。每对使用同样的原创伴奏、音色、音高集合或顺序、音符数量和音长，结构组重新排列音符，节奏组改变部分起音位置。PCM目标RMS为0.11、峰值限制0.45；音量200%时数字样本峰值≤0.90，不是物理响度保证。素材间风格、和声及速度不同，不能把不同对的差异当同一个刺激。'),el('p','隐藏条件名、打乱顺序，确保同一配对不相邻；对比只纳入两段均播放完且两个评分齐全的配对。本实验没有群体常模、没有验证信度，不适合推断人格、潜意识、听觉能力或一般音乐爱好。设备、音量、当时注意力、顺序和素材单一均可能影响结果。'),el('p','这些声音是本机合成的原创音序，不来自你的收藏。独立试玩的记录只留在当前页面；集成完整版时也可在当前浏览器本地续答。通过清除本机全部回答删除保存记录，数据不自动上传。'));
    const refs=el('p','概念参考：');
    for(const [label,href] of [['Graf & Landwehr：美感的愉悦与兴趣双过程（2015）','https://doi.org/10.1177/1088868315574978'],['Witek 等：切分、运动欲与律动愉悦（2014）','https://doi.org/10.1371/journal.pone.0094446'],['Greb 等：日常选歌中的情境作用（2019）','https://doi.org/10.3389/fpsyg.2019.00390']]){
      const a=el('a',label);a.href=href;a.target='_blank';a.rel='noopener noreferrer';refs.append(a,document.createElement('br'))}
    details.append(refs,el('p','这些研究启发对比设计，但本工具不复制其刺激、原量表或样本统计结果。','ml-muted'));host.append(details);
    const nav=el('div',null,'ml-nav');
    nav.append(button('保存本次数据（JSON）',()=>{
      const payload=exportPayload(result);
      const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'})),a=el('a');a.href=url;a.download='meow-listening-lab.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1500);
    },'ml-secondary'));
    if(typeof opts.onFinish==='function')nav.append(button(opts.finishText||'回到完整问卷结果',()=>opts.onFinish(result),'ml-primary'));
    else if(typeof opts.onRestart==='function')nav.append(button('重新体验',opts.onRestart,'ml-primary'));
    host.append(nav);
  }
  function mount(host,options={}){
    if(!host||typeof host.replaceChildren!=='function')throw new TypeError('mount target invalid');
    const defs=new Map(stimuli().map(s=>[s.id,s]));
    let seed=Number.isInteger(options.seed)?options.seed>>>0:randomSeed(),order=[],ratings={},cursor=0,ctx=null,gain=null,source=null,playSerial=0,playing=false,volume=1,phase='intro',disposed=false;
    const root=el('div',null,'meow-lab');root.setAttribute('aria-label','自选听觉观察');host.replaceChildren(root);
    let live=null,analyser=null,frame=0,playStart=0,playDuration=0,bars=[],clockNode=null,clipProgress=null;
    function snapshot(){return sanitizeSnapshot({instrument:VERSION,seed,order,ratings,phase,cursor,volume})}
    function notify(){
      if(disposed||typeof options.onProgress!=='function')return;
      try{options.onProgress(snapshot())}catch{}
    }
    function announce(msg){if(live)live.textContent=msg}
    function refreshVisual(elapsed=0,total=playDuration){
      if(clipProgress){clipProgress.max=total||1;clipProgress.value=Math.max(0,Math.min(total,elapsed))}
      if(clockNode)clockNode.textContent=elapsed.toFixed(1)+' / '+total.toFixed(1)+' 秒';
    }
    function resetVisual(elapsed=0){cancelAnimationFrame(frame);frame=0;for(const b of bars)b.style.height='2px';refreshVisual(elapsed)}
    function animate(){
      if(!playing||!ctx||!analyser)return;
      refreshVisual(Math.min(playDuration,ctx.currentTime-playStart));
      const spectrum=new Uint8Array(analyser.frequencyBinCount);analyser.getByteFrequencyData(spectrum);
      const nyquist=ctx.sampleRate/2;
      bars.forEach((bar,i)=>{const low=55*2**(i*.55),high=55*2**((i+1)*.55),a=Math.min(spectrum.length-1,Math.floor(low/nyquist*spectrum.length)),b=Math.min(spectrum.length, Math.max(a+1,Math.ceil(high/nyquist*spectrum.length)));let value=0;for(let k=a;k<b;k++)value=Math.max(value,spectrum[k]);bar.style.height=(2+value/255*60).toFixed(1)+'px'});
      frame=requestAnimationFrame(animate);
    }
    function stop(){
      resetVisual();playSerial++;const s=source;source=null;playing=false;
      if(s)try{s.onended=null;s.stop();}catch{}
    }
    function audioClose(){
      stop();if(ctx){const c=ctx;ctx=null;gain=null;analyser=null;try{c.close().catch(()=>{})}catch{}}
    }
    function reset(){
      audioClose();ratings={};cursor=0;order=makeOrder(seed);phase='intro';renderIntro()
    }
    function report(){
      audioClose();phase='result';const result=analyze(ratings,order,options.selfProfile);
      result.seed=seed;
      notify();
      const finish=typeof options.onFinish==='function'?()=>options.onFinish(result,snapshot()):undefined;
      drawReport(root,result,{onFinish:finish,finishText:options.finishText,onRestart:()=>{seed=randomSeed();reset()}});
      const h=root.querySelector('h2');h.tabIndex=-1;focusLabHeading(h,h);
    }
    function skipAll(){
      audioClose();phase='skipped';const result=analyze(ratings,order,options.selfProfile);result.seed=seed;result.skipped=true;
      notify();if(typeof options.onSkip==='function')options.onSkip(result,snapshot());
      else{root.replaceChildren(el('h2','已跳过听觉观察'),el('p','这项体验不是完整版问卷的必答部分。'),button('重新开始',()=>{seed=randomSeed();reset()},'ml-primary'))}
    }
    // Avoid focus-induced duplicate jumps on mobile; retain deliberate trial transition.
    function focusLabHeading(h,anchor){
      if(window.matchMedia('(max-width:600px), (max-width:980px) and (max-height:500px)').matches){
        h.focus({preventScroll:true});
        requestAnimationFrame(()=>{if(h.isConnected&&document.activeElement===h)anchor.scrollIntoView({behavior:'instant',block:'start',inline:'nearest'})});
      }else h.focus();
    }
    function renderIntro(){
      root.replaceChildren();
      root.append(el('p','选填 · 本机合成 · 个人内对照','ml-eyebrow'),el('h2','耳朵的微型实验室'),el('p','听一轮迷你试听：12段约4–6秒的原创音乐，有键盘、拨弦、铃音与节拍等不同声音场景。分别选「喜欢」和「探索兴趣」，最后看看你在哪些片段更有感觉。没有标准答案。'));
      const safety=el('div',null,'ml-notice');safety.append(el('strong','请先将设备音量调低'),el('p','先降低系统音量，再主动播放。默认音量为100%，可在0–200%之间调整。觉得不舒服就停止或跳过；数字峰值保留余量，但实际响度仍由设备和系统音量决定。'));root.append(safety);
      root.append(el('p','大致3分钟，含约1分钟声音播放，其余为评分与可选复听。无需联网。完整问卷内的记录可在浏览器本地续答，独立试玩只留页面内存；不主动上传。','ml-muted'));
      const nav=el('div',null,'ml-nav');nav.append(button('开始试听',()=>{cursor=0;phase='trial';renderTrial()},'ml-primary'),button(options.skipText||'跳过，不影响完整报告',skipAll,'ml-secondary'));root.append(nav);notify();
    }
    function entry(){
      return ratings[order[cursor]]??=( {listenedComplete:false,liking:null,interest:null,plays:0,skipped:false,volumeHistory:[]} );
    }
    async function play(playBtn,stopBtn,choiceContainer,nextBtn){
      if(disposed||phase!=='trial'||playing)return;
      const token=++playSerial,id=order[cursor];
      playing=true;playBtn.disabled=true;stopBtn.disabled=false;announce('正在准备播放。');
      try{
        if(!ctx){const C=window.AudioContext||window.webkitAudioContext;if(!C)throw Error('此浏览器不支持 Web Audio');ctx=new C();gain=ctx.createGain();gain.gain.value=volume;analyser=ctx.createAnalyser();analyser.fftSize=2048;analyser.smoothingTimeConstant=.65;analyser.minDecibels=-76;analyser.maxDecibels=-12;gain.connect(analyser);analyser.connect(ctx.destination)}
        const activeCtx=ctx;
        if(activeCtx.state==='suspended')await activeCtx.resume();
        if(disposed||phase!=='trial'||token!==playSerial||order[cursor]!==id||ctx!==activeCtx)return;
        const r=entry(),def=defs.get(id);
        const data=synthesize(def,ctx.sampleRate),buf=ctx.createBuffer(1,data.length,ctx.sampleRate);buf.copyToChannel(data,0);
        const s=ctx.createBufferSource();s.buffer=buf;s.connect(gain);source=s;playing=true;r.plays++;r.volumeHistory.push(volume);
        r.skipped=false;playBtn.disabled=true;stopBtn.disabled=false;announce('正在播放。可以随时停止。');notify();
        s.onended=()=>{if(token!==playSerial||disposed||phase!=='trial')return;source=null;playing=false;resetVisual(playDuration);r.listenedComplete=true;r.skipped=false;playBtn.disabled=false;stopBtn.disabled=true;playBtn.textContent='再听一遍';announce('已经听完，可以为这段声音评分。');updateControls(choiceContainer,nextBtn);notify()};
        playDuration=buf.duration;playStart=ctx.currentTime;refreshVisual(0);s.start();animate();
      }catch(err){
        if(token!==playSerial||disposed||phase!=='trial')return;
        stop();playBtn.disabled=false;stopBtn.disabled=true;announce('未能播放这段声音。你可以再次尝试或跳过这段。');
      }
    }
    function updateControls(controls,next){
      const r=entry(),enabled=r.listenedComplete===true&&!r.skipped;
      for(const input of controls.querySelectorAll('button'))input.disabled=!enabled;
      next.disabled=!validResponse(r);
    }
    function renderTrial(){
      stop();root.replaceChildren();const r=entry();
      const top=el('div',null,'ml-trialhead');top.append(el('p','片段 '+String(cursor+1).padStart(2,'0')+' / '+order.length,'ml-eyebrow'),el('p',Object.values(ratings).filter(validResponse).length+' 段已评分','ml-muted'));root.append(top);
      const progress=el('progress');progress.max=order.length;progress.value=cursor+1;progress.setAttribute('aria-label','试听进度');root.append(progress);
      const h=el('h2','请先听这一段');h.tabIndex=-1;root.append(h);
      const player=el('div',null,'ml-player'),visual=el('div',null,'ml-player-art');visual.setAttribute('aria-hidden','true');bars=[];for(let j=0;j<15;j++){const bar=el('i');bar.style.height='2px';visual.append(bar);bars.push(bar)}
      const monitor=el('div',null,'ml-monitor');monitor.append(el('p','实时频谱 · 低频 → 高频','ml-meter-label'),visual);clipProgress=el('progress',null,'ml-clip-progress');clipProgress.setAttribute('aria-label','当前片段播放进度');clockNode=el('p',null,'ml-clock');playDuration=defs.get(order[cursor]).durationSec;refreshVisual();monitor.append(clipProgress,clockNode);player.append(monitor);
      const buttons=el('div',null,'ml-player-buttons'),controls=el('div',null,'ml-ratings'),nav=el('div',null,'ml-nav');
      const playBtn=button(r.listenedComplete?'再听一遍':'播放 '+playDuration.toFixed(1)+' 秒',()=>play(playBtn,stopBtn,controls,next),'ml-primary'),stopBtn=button('停止',()=>{stop();playBtn.disabled=false;stopBtn.disabled=true;announce('已停止。可重新播放，或选择跳过这段。');notify()},'ml-secondary');stopBtn.disabled=true;
      buttons.append(playBtn,stopBtn);
      const volumeLabel=el('label',null,'ml-volume'),range=el('input'),volumeValue=el('strong','音量 '+Math.round(volume*100)+'%');range.type='range';range.min='0';range.max='2';range.step='.05';range.value=volume;range.setAttribute('aria-label','音量');
      range.addEventListener('input',()=>{volume=Number(range.value);volumeValue.textContent='音量 '+Math.round(volume*100)+'%';if(gain&&ctx){const t=ctx.currentTime;gain.gain.cancelScheduledValues(t);gain.gain.setTargetAtTime(volume,t,.025)}if(playing){const x=entry();x.volumeHistory.push(volume)}notify()});
      const ticks=el('div',null,'ml-volume-ticks');for(const n of [0,50,100,150,200])ticks.append(el('span',n+'%'));volumeLabel.append(volumeValue,range,ticks);buttons.append(volumeLabel);player.append(buttons);root.append(player);
      live=el('p',r.listenedComplete?'已听完，可以评分。':'试听完毕后开放评分。','ml-live');live.setAttribute('role','status');root.append(live);
      for(const axis of ['liking','interest']){
        const group=el('div',null,'ml-rating');group.setAttribute('role','group');group.setAttribute('aria-label',AXES[axis].prompt);
        group.append(el('h3',AXES[axis].prompt));const row=el('div',null,'ml-rating-row');
        for(let value=1;value<=5;value++){
          const b=button(value,()=>{
            if(!r.listenedComplete)return;r[axis]=value;r.skipped=false;
            for(const x of row.children)x.setAttribute('aria-pressed',String(Number(x.dataset.value)===value));
            updateControls(controls,next);notify();
          },'ml-number');b.dataset.value=value;b.setAttribute('aria-label',AXES[axis].name+' '+value+' / 5');b.setAttribute('aria-pressed',String(r[axis]===value));row.append(b)
        }
        group.append(row);const labels=el('div',null,'ml-ends');labels.append(el('span',AXES[axis].low),el('span',AXES[axis].high));group.append(labels);controls.append(group);
      }root.append(controls);
      const previous=button('上一段',()=>{if(cursor>0){cursor--;renderTrial()}},'ml-secondary');previous.disabled=cursor===0;
      const next=button(cursor===order.length-1?'完成并看观察结果':'下一段',()=>{if(!validResponse(r))return;if(cursor===order.length-1)report();else{cursor++;renderTrial()}},'ml-primary');
      const skipClip=button('跳过这段',()=>{r.skipped=true;r.liking=null;r.interest=null;if(cursor===order.length-1)report();else{cursor++;renderTrial()}},'ml-secondary');
      const early=button('结束并看已完成部分',report,'ml-secondary');
      nav.append(previous,next,skipClip,early,button('退出试听',skipAll,'ml-text'));root.append(nav);
      updateControls(controls,next);focusLabHeading(h,top);notify();
    }
    const restored=sanitizeSnapshot(options.restoreSnapshot);
    if(restored){
      seed=restored.seed;ratings=restored.ratings;order=restored.order;cursor=restored.cursor;
      volume=restored.volume;
      phase=restored.phase;
      if(phase==='result')report();
      else if(phase==='trial'||(phase==='skipped'&&Object.keys(ratings).length)){phase='trial';renderTrial()}
      else{phase='intro';renderIntro()}
    }else {reset();if(sanitizeLegacySnapshot(options.restoreSnapshot))root.prepend(el('p','旧版片段已更换；此轮为新的原创片段，旧版评分不带入。','ml-notice'))}
    return {
      dispose(){disposed=true;audioClose();root.replaceChildren()},
      suspend(){if(disposed)return;const wasPlaying=playing;audioClose();if(wasPlaying&&phase==='trial'){const buttons=root.querySelectorAll('.ml-player-buttons button');if(buttons[0])buttons[0].disabled=false;if(buttons[1])buttons[1].disabled=true;announce('本页已暂停播放，可主动复听。');notify()}},
      snapshot,
      getResult(){const r=analyze(ratings,order,options.selfProfile);r.seed=seed;r.phase=phase;return r}
    };
  }
  return {VERSION,LEGACY,BPM,BEAT,BEATS,DURATION,NOTE,stimuli,makeOrder,synthesize,analyze,leaveOnePairCheck,sensitivityLabel,sensitivityDescription,directionText,mount,drawReport,drawEvidenceSummary,validResponse,sanitizeSnapshot,sanitizeLegacySnapshot,resultFromSnapshot,exportPayload};
});
