'use strict';
const modelApi=typeof module!=='undefined'&&module.exports?require('./portrait-model.js'):globalThis.PortraitModel;
function stableAlbumId(value) {
  if(Number.isSafeInteger(value)&&value>0)return String(value);
  return typeof value==='string'&&/^[1-9][0-9]*$/.test(value)?value:'';
}
const byId=(a,b)=>a.id<b.id?-1:a.id>b.id?1:0;
const RHYTHM_METHOD='spectral-change-events-v1';
const RHYTHM_STATUSES=['insufficient_duration','below_pcm_floor','no_closed_excursion','no_detected_events','insufficient_events','localized_events','no_supported_lag','measured'];
const own=(o,k)=>o!=null&&Object.prototype.hasOwnProperty.call(o,k);
const validNumber=(v,min=0,max=Infinity)=>Number.isFinite(v)&&v>=min&&v<=max;
function newRhythmValue(f,key){
  // Structural consistency of file-supplied fields, not audio verification.
  const frames=f.rhythm_analysis_frames,count=f.spectral_event_count,status=f.rhythm_status;
  if(!Number.isSafeInteger(frames)||frames<=100||!validNumber(f.rhythm_analysis_duration_sec)||f.rhythm_analysis_duration_sec<=0
    ||Math.abs(f.rhythm_analysis_duration_sec-frames*512/22050)>.001
    ||!Number.isSafeInteger(count)||count<0||count>Math.floor((frames-1)/2)
    ||!['no_detected_events','insufficient_events','localized_events','no_supported_lag','measured'].includes(status))return undefined;
  if((count===0)!==(status==='no_detected_events')||
    (status==='insufficient_events'&&count>=4)||
    (['localized_events','no_supported_lag','measured'].includes(status)&&count<4))return undefined;
  // The complete FFT windows bound the decoded length, including at most
  // HOP-1 unanalysed trailing samples. The rate is rounded to three decimals.
  // Optional duration_sec is rounded to one decimal; intersect constraints.
  if(key==='spectral_event_rate_per_sec'){
    const rate=f[key];
    if(!validNumber(rate)||(count===0&&rate!==0))return undefined;
    let lo=(frames*512+2048)/22050,hi=(frames*512+2048+511)/22050;
    if(own(f,'duration_sec')){
      const d=f.duration_sec;
      if(!validNumber(d)||d<=0)return undefined;
      const eps=Math.max(1e-10,4*Number.EPSILON*Math.max(hi,d));
      lo=Math.max(lo,d-.05-eps);hi=Math.min(hi,d+.05+eps);
      if(lo>hi)return undefined;
    }
    const minRate=count/hi,maxRate=count/lo;
    return rate+.0005+1e-12>=minRate&&rate-.0005-1e-12<=maxRate?rate:undefined;
  }
  // Closed excursions' event centres are in [1, frames-2], separated by at
  // least one inactive frame. The four-decimal span is a rounded fraction.
  const span=f.rhythm_span_fraction;
  if(count===0||!validNumber(span,0,1)||(count===1&&span!==0))return undefined;
  const den=frames-1,rounding=.00005+1e-12;
  let spanLo=Math.max(2*(count-1)/den,span-rounding,0);
  let spanHi=Math.min((frames-3)/den,span+rounding,1);
  if(count===1)spanLo=spanHi=0;
  if(status==='localized_events'){
    if(spanLo>=.5)return undefined;
    spanHi=Math.min(spanHi,.5);
  }
  if(['no_supported_lag','measured'].includes(status))spanLo=Math.max(spanLo,.5);
  if(spanLo>spanHi)return undefined;
  if(key==='rhythm_span_fraction')return 100*span;
  const pulse=f.pulse_clarity;
  const pulseValid=status==='measured'&&count>=4&&validNumber(pulse,0,1);
  if(key==='pulse_clarity')return pulseValid?pulse:undefined;
  if(key==='spectral_event_repetition_per_min'){
    const repetition=f[key];
    if(!pulseValid||!validNumber(repetition,50,220)||spanLo<=0)return undefined;
    // Repetition is determined by the count and the unrounded first-to-last
    // interval. Spacing regularity itself cannot be verified without events.
    const scale=(60*22050/512)*(count-1)/den;
    const minRepetition=Math.max(50,scale/spanHi),maxRepetition=Math.min(220,scale/spanLo);
    if(minRepetition>maxRepetition)return undefined;
    return repetition+.05+1e-10>=minRepetition&&repetition-.05-1e-10<=maxRepetition?repetition:undefined;
  }
  return undefined;
}
function profile(data) {
  const rows = Array.isArray(data) ? data : data?.songs;
  if (!Array.isArray(rows) || !rows.length) throw Error('没有找到歌曲。请换用导出的歌单文件。');
  const features = !Array.isArray(data.features) && data.features || {};
  const songs = new Map(), counts = new Map();
  let skipped = 0, repeats = 0, missing = 0;
  for (const row of rows) {
    const id = typeof row?.id === 'string' ? row.id.trim() :
      Number.isSafeInteger(row?.id) ? String(row.id) : '';
    if (!id || typeof row.name !== 'string' || !row.name.trim()) { skipped++; continue; }
    if (songs.has(id)) { repeats++; continue; }
    const names = new Set();
    for (const artist of Array.isArray(row.artists) ? row.artists : []) {
      const name = typeof artist === 'string' ? artist : artist?.name;
      if (typeof name === 'string' && name.trim()) names.add(name.trim());
    }
    if (!names.size) missing++;
    for (const name of names) counts.set(name,(counts.get(name)||0)+1);
    songs.set(id,{id,name:row.name.trim(),artists:names,albumId:stableAlbumId(row.albumId),
      album:typeof row.album==='string'?row.album.trim():''});
  }
  if (!songs.size) throw Error('缺少歌曲编号或歌名，请重新导出歌单。');
  const top = [...counts].sort((a,b)=>b[1]-a[1]).slice(0,5);
  const covered = [...songs.values()].filter(song=>top.some(([name])=>song.artists.has(name))).length;
  // Whole-file song partitions: no collaboration can increase the denominator.
  const recurrence={multi:{n:0,example:null},mixed:{n:0,example:null},single:{n:0,example:null},unknown:{n:0,example:null}};
  const albums=new Map();
  const ordered=[...songs.values()].sort(byId);
  for(const song of ordered){
    const repeated=[...song.artists].filter(name=>counts.get(name)>1).length;
    const key=!song.artists.size?'unknown':!repeated?'single':repeated===song.artists.size?'multi':'mixed';
    recurrence[key].n++;
    if(!recurrence[key].example)recurrence[key].example=song.name;
    if(song.albumId){
      const group=albums.get(song.albumId)||{id:song.albumId,n:0,titles:new Set()};
      group.n++;if(song.album)group.titles.add(song.album);albums.set(group.id,group);
    }
  }
  const albumGroups=[...albums.values()];
  const albumMulti=albumGroups.filter(a=>a.n>1).reduce((n,a)=>n+a.n,0);
  const albumSingle=albumGroups.filter(a=>a.n===1).length;
  const biggest=albumGroups.sort((a,b)=>b.n-a.n||byId(a,b))[0];
  const albumStructure={multi:albumMulti,single:albumSingle,unknown:songs.size-albumMulti-albumSingle,
    largest:biggest&&biggest.titles.size===1?{name:[...biggest.titles][0],n:biggest.n}:null};
  const sound = ordered.filter(song=>Object.prototype.hasOwnProperty.call(features,song.id))
    .map(song=>({song,feature:features[song.id]}));
  const modern=sound.filter(({feature:f})=>own(f,'rhythm_method')&&f.rhythm_method===RHYTHM_METHOD);
  const legacy=sound.filter(({feature:f})=>!own(f,'rhythm_method')&&own(f,'pulse_clarity'));
  const unknown=sound.filter(({feature:f})=>own(f,'rhythm_method')&&f.rhythm_method!==RHYTHM_METHOD);
  const statusCounts=Object.fromEntries(RHYTHM_STATUSES.map(status=>[status,0]));let statusUnknown=0;
  for(const {feature:f} of modern){if(RHYTHM_STATUSES.includes(f.rhythm_status))statusCounts[f.rhythm_status]++;else statusUnknown++}
  const rhythm={modern:modern.length,legacy:legacy.length,unknown:unknown.length,statusCounts,statusUnknown};
  const metrics=[],missingMetrics=[],specs=[],comparable=[];
  if(modern.length)specs.push(
    ['频谱重复线索','pulse_clarity','',3,'modern',modern],
    ['频谱变化事件频率','spectral_event_rate_per_sec','次/秒',3,'modern',modern],
    ['频谱事件重复频度','spectral_event_repetition_per_min','次/分',1,'modern',modern],
    ['事件时段占比','rhythm_span_fraction','%',2,'modern',modern]
  );
  if(legacy.length)specs.push(['旧文件律动字段','pulse_clarity','',3,'legacy',legacy]);
  if(!modern.length&&!legacy.length)specs.push(['频谱重复线索','pulse_clarity','',3,'none',[]]);
  specs.push(
    ['明亮度（Hz）','spectral_centroid_hz','Hz',1,'other',sound],
    ['音色纹理','spectral_flatness','',4,'other',sound],
    ['动态起伏（dB）','dynamic_range_db','dB',1,'other',sound]);
  for(const [label,key,unit,precision,group,source] of specs){
    const observations=source.map(({song,feature})=>({id:song.id,name:song.name,v:group==='modern'?newRhythmValue(feature,key):feature?.[key]}))
      .filter(o=>validNumber(o.v)&&(!['spectral_flatness','pulse_clarity'].includes(key)||o.v<=1))
      .sort((a,b)=>a.v-b.v||byId(a,b));
    const values=observations.map(o=>o.v);
    const n=values.length;if(!n){missingMetrics.push({label,key,unit,group,n:0});continue;}
    function quantile(fraction){const ix=(n-1)*fraction,lo=Math.floor(ix),hi=Math.min(n-1,lo+1),w=ix-lo;return Math.min(values[hi],values[lo]+(values[hi]-values[lo])*w)}
    const min=values[0],max=values[n-1],median=quantile(.5),q1=quantile(.25),q3=quantile(.75);
    // Keep useful ordinary precision; preserve tiny nonzero values and avoid
    // identical labels for distinct observed values (including extreme inputs).
    const standard=v=>v>=1e9||(v!==0&&Number(v.toFixed(precision))===0)?v.toExponential(precision):v.toFixed(precision);
    const displayValues=[...new Set([min,max,median,q1,q3])];
    const adaptive=new Set(displayValues.map(standard)).size!==displayValues.length;
    const formatted=v=>adaptive?String(v):standard(v);
    function anchor(value){
      const first=observations.find(o=>o.v===value);
      return {name:first.name,value:formatted(value),ties:observations.filter(o=>o.v===value).length};
    }
    const metric={label,key,unit,group,n,precision,min,max,median,q1,q3,value:formatted(median),range:[formatted(min),formatted(max)],middle:[formatted(q1),formatted(q3)],
      low:anchor(min),high:max===min?null:anchor(max)};
    metrics.push(metric);
    if(group==='modern'||group==='other')comparable.push({metric,observations,formatted});
  }
  // Select two actual observations by ONE well-covered sound axis, not a
  // fabricated overall taste score. All cross-axes use their own reference set.
  const priority=['spectral_centroid_hz','spectral_flatness','dynamic_range_db','pulse_clarity','spectral_event_rate_per_sec','spectral_event_repetition_per_min','rhythm_span_fraction'];
  const order=m=>priority.indexOf(m.metric.key);
  const primary=comparable.filter(m=>m.metric.n>=4&&m.metric.max>m.metric.min)
    .sort((a,b)=>b.metric.n-a.metric.n||order(a)-order(b))[0];
  let contrast=null;
  if(primary){
    const sorted=primary.observations,n=sorted.length;
    let first=sorted[Math.floor((n-1)*.25)],second=sorted[Math.ceil((n-1)*.75)],fallback=false;
    if(first.v===second.v){first=sorted[0];second=sorted.find(o=>o.v===sorted[n-1].v);fallback=true}
    function track(id){const song=songs.get(id);return {id,name:song.name,artists:[...song.artists].join('、')}}
    function locate(entry,id){
      const {observations,metric,formatted}=entry,o=observations.find(o=>o.id===id);
      if(!o)return null;
      let less=0,ties=0;
      for(const v of observations){if(v.v<o.v)less++;else if(v.v===o.v)ties++}
      const from=less+1,to=less+ties;
      return {v:o.v,value:formatted(o.v),from,to,ties,pos:metric.n===1?50:100*((less+(ties-1)/2)/(metric.n-1))};
    }
    const rows=comparable.slice().sort((a,b)=>a===b?0:a===primary?-1:b===primary?1:order(a)-order(b)).map(entry=>{
      const m=entry.metric,a=locate(entry,first.id),b=locate(entry,second.id);
      if(a&&b&&a.v!==b.v&&a.value===b.value){a.value=String(a.v);b.value=String(b.v)}
      return {key:m.key,label:m.label,unit:m.unit,n:m.n,a,b};
    });
    contrast={primary:primary.metric.key,label:primary.metric.label,n,first:track(first.id),second:track(second.id),fallback,rows};
  }
  return {size:songs.size,artists:counts.size,top,covered,recurrence,albumStructure,rhythm,metrics,missingMetrics,contrast,skipped,repeats,missing,model:modelApi.model(ordered,comparable)};
}
if (typeof module !== 'undefined') module.exports = profile;
if (typeof document !== 'undefined') {
  const q = s=>document.querySelector(s);
  const input=q('#fileInput'), zone=q('.dropzone'), status=q('#filePicked'), result=q('#portrait');
  const clear=q('#forget');
  let generation=0;
  function line(tag,text) {
    const node=document.createElement(tag);
    node.textContent=text;
    result.append(node);
    return node;
  }
  const panel=q('#report');
  function render(p,demo) {
    panel.hidden=false;
    line('div',demo?'03  /  虚构歌单 · 示例报告':'03  /  本机读取 · 个人报告').className='signal';
    line('h2',demo?'虚构的七十二首 · 声音空间':'你的歌单画像');
    line('p','这张画像来自 '+p.size+' 首有效收藏，共 '+p.artists+' 位艺人或组合。').className='summary';
    if(p.skipped||p.repeats||p.missing) line('p','跳过 '+p.skipped+' 条不完整记录和 '+p.repeats+' 条重复记录。'+p.missing+' 首缺少艺人署名。');
    const percent=n=>(100*n/p.size).toFixed(1)+'%';
    function append(parent,tag,txt,cls=''){const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el}
    const words={
      spectral_centroid_hz:{name:'明亮度',low:'频谱偏低',high:'频谱偏高',lower:'频谱能量重心更偏低频',higher:'频谱能量重心更偏高频'},
      spectral_flatness:{name:'音色纹理',low:'能量较集中',high:'能量较均匀',lower:'各频率的能量分布更集中',higher:'各频率的能量分布更均匀'},
      dynamic_range_db:{name:'动态起伏',low:'强弱变化小',high:'强弱变化大',lower:'强弱变化跨度更小',higher:'强弱变化跨度更大'},
      pulse_clarity:{name:'频谱重复线索',low:'重复线索较弱',high:'重复线索较强',lower:'检测到的谱变化重复线索更弱',higher:'检测到的谱变化重复线索更强'},
      spectral_event_rate_per_sec:{name:'频谱变化事件频率',low:'检测事件较少',high:'检测事件较多',lower:'每秒检测到的谱变化事件更少',higher:'每秒检测到的谱变化事件更多'},
      spectral_event_repetition_per_min:{name:'频谱事件重复频度',low:'重复次数较少',high:'重复次数较多',lower:'每分钟检测到的重复事件次数更少',higher:'每分钟检测到的重复事件次数更多'},
      rhythm_span_fraction:{name:'事件时段占比',low:'覆盖时段占比小',high:'覆盖时段占比大',lower:'首末检测事件的时段占比更小',higher:'首末检测事件的时段占比更大'}
    };
    const summary=line('article','');summary.className='v9-b-summary b-model';
    const m=p.model;
    append(summary,'div',demo?'MODEL LAB / 虚构歌单演示':'MODEL LAB / 收藏内部声音模型','eyebrow');
    append(summary,'h3','把收藏放进真实的多变量声音空间');
    const short=k=>words[k]?.name||k,fmt=x=>Number.isFinite(x)?x.toFixed(2):'—',pct=x=>Number.isFinite(x)?(100*x).toFixed(1)+'%':'—';
    const corrfmt=x=>!Number.isFinite(x)?'—':(x!==0&&Math.abs(x)<.0005?x.toExponential(2):Math.abs(x)<1&&Math.abs(x)>.9995?x.toPrecision(6):x.toFixed(3));
    const meta=m.meta;
    append(summary,'p','只描述本次提供的已收藏曲目；缺少未收藏、曝光与好恶评价，不能估计总体偏好概率、人格或因果效应。','v9-b-summary-note');
    if(!m.available){
      append(summary,'h4','目前无法估计多变量关系');
      append(summary,'p','需要同一批至少 20 首曲目具备至少三种有效、有变化的声学指标；每项增加需至少 5 首，已知艺人至少 8 位，艺人均衡后的有效样本至少 max(12, 指标数×3)。不足就不凭空补值。','v9-b-takeaway');
      const cover=append(summary,'ul','','b-model-coverage');
      for(const [k,n] of Object.entries(m.coverage))append(cover,'li',short(k)+'：'+n+' / '+p.size+' 首有效');
      append(summary,'p','可继续查看实际收藏结构、艺人分布与原始观测；缺少合法本地音频特征时，按读取指南补充，不代表没有相应的音乐特性。','v9-b-summary-note');
    } else {
      const a=m.strongest,k1=short(a.keys[0]),k2=short(a.keys[1]),st=m.intervals.hasOwnProperty('partial')&&m.intervals.available;
      const stable=st&&(m.intervals.partial[0]>0||m.intervals.partial[1]<0)&&m.intervals.signAgreement>=.85;
      const direction=a.partial>=0?'同向':'反向';
      const strength=Math.abs(a.partial)>=.3?'较明显':Math.abs(a.partial)>=.15?'较弱':'很弱';
      append(summary,'h4',stable?k1+'与'+k2+'在这批收藏里'+direction+'变化':k1+'与'+k2+'是条件关联较大的组合，但方向未获稳定支持');
      append(summary,'p','在同时考虑 '+m.keys.map(short).join('、')+' 后，'+k1+'与'+k2+'的正则化条件关联为 '+corrfmt(a.partial)+'（'+strength+'，'+direction+'）；艺人均衡相关为 '+corrfmt(a.r)+'。'+(stable?'按艺人组重新抽取时方向较一致。':'当前不能把这一方向当作稳固规律。')+' 关联在 −1 至 +1 之间，绝对值越大代表该线性条件关系越明显；方向稳定也不代表影响大。这不是控制实验、因果关系或喜好评分。','v9-b-takeaway');
      const stats=append(summary,'div','','b-model-statgrid');
      for(const [label,value,note] of [['共同有效的曲目',m.n+' / '+p.size,'共同有效 '+m.complete+' 首；缺已知艺人排除 '+m.unknownExcluded+' 首'],['艺人组及有效样本',m.components+' 组 / '+fmt(m.nEff),'已知艺人 '+m.artists+' 位；最大连通组权重 '+pct(m.largest)],['维度1 / 2 解释率',pct(m.share[0])+' / '+pct(m.share[1]),'两轴合计 '+pct(m.share[0]+m.share[1])],['矩阵收缩强度',fmt(m.lambda),'向单位阵收缩，抑制不稳定关系']]){
        const c=append(stats,'div','','b-model-stat');append(c,'span',label);append(c,'strong',value);append(c,'small',note);
      }
      const chart=append(summary,'div','','b-model-chart');
      append(chart,'h4','两条声音维度上的实际曲目');
      const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
      svg.setAttribute('viewBox','0 0 400 286');svg.setAttribute('role','img');
      svg.setAttribute('aria-label','已收藏曲目的二维主成分散点图，维度一解释 '+pct(m.share[0])+'，维度二解释 '+pct(m.share[1])+'，实际中心曲 '+m.central.name+'，实际远端曲 '+m.distant.name);
      const ns='http://www.w3.org/2000/svg',el=(tag,attrs,text='')=>{const x=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))x.setAttribute(k,String(v));if(text)x.textContent=text;svg.append(x);return x};
      const maxAbs=m.points.reduce((v,x)=>Math.max(v,Math.abs(x.x),Math.abs(x.y)),1)*1.09,px=x=>200+167*x/maxAbs,py=y=>134-112*y/maxAbs;
      el('rect',{x:33,y:22,width:334,height:224,rx:8,class:'model-plot-bg'});
      el('line',{x1:33,x2:367,y1:134,y2:134,class:'model-plot-axis'});el('line',{x1:200,x2:200,y1:22,y2:246,class:'model-plot-axis'});
      for(const x of m.points)el('circle',{cx:px(x.x),cy:py(x.y),r:3,class:'model-observation'});
      for(const [point,cls] of [[m.central,'center'],[m.distant,'far']])el('circle',{cx:px(point.x),cy:py(point.y),r:6,class:'model-'+cls});
      el('text',{x:200,y:270,'text-anchor':'middle',class:'model-plot-text'},'声音维度 1 · '+pct(m.share[0]));
      el('text',{x:12,y:134,transform:'rotate(-90 12 134)','text-anchor':'middle',class:'model-plot-text'},'维度 2 · '+pct(m.share[1]));
      chart.append(svg);
      append(chart,'p',m.drawTotal>m.points.length?'显示 '+m.points.length+' 首按曲目 ID 等间隔显示的抽样点及标注曲目；全部 '+m.drawTotal+' 首用于模型。':'每个小点对应一首真实有效曲目。','v9-b-summary-note');
      append(chart,'p','两轴为收藏内部联合变化方向，坐标无外部单位。'+(m.axisUnstable?'首轴方向敏感或组数不足，不能稳定命名轴，只看本样本位置。':'第一维较稳定，主要由 '+m.keys.map((k,j)=>({k,v:m.axes[0][j]})).sort((a,b)=>Math.abs(b.v)-Math.abs(a.v)).slice(0,2).map(x=>short(x.k)+(x.v>=0?' ↑':' ↓')).join('、')+' 共同决定。轴的正负任意，并非音乐品质。'),'v9-b-summary-note');
      const pair=append(summary,'div','','v9-b-pair');
      for(const [x,cls,label] of [[m.central,'pink','● 接近整体组合'],[m.distant,'cyan','● 与整体组合差异较大']]){
        const c=append(pair,'div','','v9-b-song '+cls);append(c,'span',label);append(c,'strong',x.name);append(c,'small','正则化距离² '+fmt(x.d2)+' · 不是喜好或好坏');
      }
      append(summary,'h4','结论有多稳定？');
      if(st){
        append(summary,'p','按 '+m.components+' 个共享艺人连通组重采样，'+m.intervals.replicates+' / '+m.intervals.attempted+' 次可估。条件关联的内部重采样 95% 区间 '+corrfmt(m.intervals.partial[0])+' 至 '+corrfmt(m.intervals.partial[1])+'；方向一致率 '+pct(m.intervals.signAgreement)+'。这是本次选出的关联、固定特征选择和加权预处理的内部稳定性，不是总体置信区间。');
        append(summary,'p','首轴重采样一致性（绝对余弦） '+fmt(m.intervals.cosine[0])+' 至 '+fmt(m.intervals.cosine[1])+'；越接近 1，方向越相似。'+(m.axisUnstable?'当前首轴方向不够稳定。':'当前首轴方向相对稳定。'),'v9-b-summary-note');
      }else{
        append(summary,'p','独立艺人组数量、最大组件权重或可用重采样次数不足，不绘制不可靠的区间；下方只作敏感性对比。','v9-b-summary-note');
      }
      const sen=m.sensitivity;
      append(summary,'p','敏感性：每首歌等权 '+(sen.unweighted?'条件关联 '+corrfmt(sen.unweighted.partial)+'、首轴一致性 '+fmt(sen.unweighted.cosine):'无法估计')+'；去掉最大共享艺人组 '+(sen.leaveLargest?'条件关联 '+corrfmt(sen.leaveLargest.partial)+'、首轴一致性 '+fmt(sen.leaveLargest.cosine):'样本不足')+'。与主模型 '+corrfmt(a.partial)+' 相比，方向或幅度改变说明可能由艺人结构驱动。','v9-b-summary-note');
      const sh=m.shrink;
      append(summary,'h4','同一艺人的多首收藏：分层收缩');
      if(sh.available&&!m.axisUnstable){
        append(summary,'p','只用 '+sh.g+' 位各至少 2 首的单艺人收藏（共 '+sh.n+' 首）在相对稳定的声音维度1上拟合。组内波动 '+fmt(sh.sigma2)+'，组间差异 '+fmt(sh.tau2)+'。'+(sh.tau2===0?'当前组间差异无法与组内波动区分，收缩到共同均值。':'少量曲目支持的极端均值会更多拉向共同均值，更多曲目支持时保留更多差异。')+' 这是简化经验贝叶斯点估计，不是艺人打分。');
        const list=append(summary,'div','','b-model-shrink');
        for(const x of sh.estimates){const c=append(list,'article','');append(c,'b',x.name+'（'+x.n+' 首）');append(c,'span','原组均值 '+fmt(x.raw)+' → 收缩 '+fmt(x.estimate));append(c,'small','保留差异权重 '+pct(x.weight)+' · 共同均值 '+fmt(sh.grand));}
      }else append(summary,'p','当前单艺人重复曲目共 '+sh.n+' 首、'+sh.g+' 位重复艺人；'+(sh.available?'首轴不够稳定，因此不解释个别艺人的分层分数。':'重复艺人/曲数不足，不估计组间收缩。'),'v9-b-summary-note');
      const cover=append(summary,'details','','b-model-coverage');append(cover,'summary','查看有效样本及稳健预处理');
      for(const [k,n] of Object.entries(m.coverage))append(cover,'p',short(k)+'：'+n+' / '+p.size+' 有效'+(m.keys.includes(k)?' · 纳入共同完整样本':' · 未进入本次多变量模型'));
      append(cover,'p','共同样本内的对数或原始尺度，再按艺人均衡加权中位数/MAD的 6 倍稳健尺度截尾：'+m.rules.map((r,i)=>short(m.keys[i])+' '+r.clipped+' 首').join('、')+'；MAD 为零时按最大绝对偏差缩放，不截尾。原始明细仍使用实际原值。');
    }
    if(meta.known){
      const stats=append(summary,'div','','b-model-statgrid');
      for(const [label,value,note] of [['有效艺人数（均匀性）',fmt(meta.simpson),'按每曲艺人分额，逆集中度'],['有效艺人数（多样性）',fmt(meta.entropyEffective),'按每曲艺人分额，指数熵'],['已知艺人的收藏',meta.known+' / '+p.size,'缺失艺人 '+(p.size-meta.known)+' 首']]){
        const c=append(stats,'div','','b-model-stat');append(c,'span',label);append(c,'strong',value);append(c,'small',note);
      }
      append(summary,'p','例如，如果 10 位艺人的收藏分量完全相同，两种有效艺人数都为 10；少数人集中时会小于实际艺人数。这里只计算已收藏曲目的构成，与探索意愿无必然关系。','v9-b-summary-note');
    }
    const guide=append(summary,'a','模型公式、证据边界和参考论文 ↗','v9-b-research-link');guide.href='../PORTRAIT-MODEL.md';
    const research=append(summary,'a','这些观察怎样连接音乐偏好研究？ ↓','v9-b-research-link');research.href='#b-research';
    const collection=line('article','');collection.className='collection-portrait';
    append(collection,'div','COLLECTION MAP / 收藏地图','eyebrow');
    append(collection,'h3','你的收藏根系');
    const repeated=p.recurrence.multi.n+p.recurrence.mixed.n;
    append(collection,'p',p.artists?'有 '+repeated+' 首歌与其他收藏共享至少一位艺人署名；'+p.recurrence.single.n+' 首歌的署名艺人在这份歌单各出现一首。':'这份文件缺少艺人署名；本次无法描述署名复现情况。','collection-summary');
    function partition(parent,rows){
      const chart=append(parent,'div','','partition-track');
      chart.setAttribute('role','img');
      chart.setAttribute('aria-label',rows.map(r=>r.title+' '+r.n+'/'+p.size+' 首，'+percent(r.n)).join('；'));
      const legend=append(parent,'div','','partition-legend');
      for(const r of rows){
        if(r.n){const segment=append(chart,'span','','partition-segment '+r.key);segment.style.setProperty('--share',100*r.n/p.size+'%')}
        const card=append(legend,'div','','partition-item');
        const head=append(card,'div','','partition-title');
        append(head,'i','','partition-key '+r.key);
        append(head,'b',r.title);
        append(card,'strong',r.n+' / '+p.size+' 首 · '+percent(r.n));
        append(card,'small',r.desc);
        if(r.example)append(card,'small','例如：'+r.example,'partition-example');
      }
    }
    const rec=p.recurrence;
    partition(collection,[
      {key:'multi',n:rec.multi.n,title:'多曲相遇',desc:'每位署名艺人均参与了两首及以上收藏。',example:rec.multi.example},
      {key:'mixed',n:rec.mixed.n,title:'交错相遇',desc:'同曲兼有多曲署名艺人与单曲署名艺人。',example:rec.mixed.example},
      {key:'single',n:rec.single.n,title:'一曲相遇',desc:'每位署名艺人在这份收藏均出现一首。',example:rec.single.example},
      {key:'unknown',n:rec.unknown.n,title:'缺少署名',desc:'文件未提供有效艺人署名。'}
    ]);
    append(collection,'p','每首有效歌按已知的完整艺人署名文字归入一类，多人合作也算一首。此图描述收藏构成，不代表播放次数、认识顺序或探索性格。','partition-note');
    if(p.albumStructure.unknown<p.size){
      const a=p.albumStructure;
      const album=append(collection,'section','','album-portrait');
      append(album,'h3','从唱片里收了几首？');
      append(album,'p','按文件中的明确专辑编号归组；标题相同但编号不同，不混为一张唱片。');
      partition(album,[
        {key:'multi',n:a.multi,title:'同张唱片 · 多首',desc:'歌单收录同一专辑编号的两首及以上歌曲。'},
        {key:'single',n:a.single,title:'同张唱片 · 一首',desc:'歌单收录该专辑编号的一首歌。'},
        {key:'unknown',n:a.unknown,title:'编号未知',desc:'没有可靠专辑编号，暂不归组。'}
      ]);
      if(a.largest&&a.largest.n>1)append(album,'p','例如，同一专辑编号下的《'+a.largest.name+'》收录 '+a.largest.n+' 首。');
    }
    if(p.metrics.length) line('p','下面的声音数值来自本次文件提供的数据；浏览器不独立核验原始音频。各项覆盖可能不同，每项均注明有效首数和整份收藏中的占比。').className='listening';
    const detailed=line('details','');detailed.className='b-raw-details';append(detailed,'summary','原始指标与收藏艺人明细（可展开）');
    const columns=append(detailed,'div','','columns');
    function column(title){
      const box=document.createElement('article');
      columns.append(box);
      const add=(tag,txt,cls='')=>{const n=document.createElement(tag);n.className=cls;n.textContent=txt;box.append(n);return n};
      add('h3',title);
      return add;
    }
    const left=column('艺人署名分布');
    for(const [name,n] of p.top){
      const row=left('div',name,'rank');
      const count=document.createElement('b');
      count.textContent=n+' 首';row.append(count);
      left('div','','level').style.setProperty('--share',100*n/p.size+'%');
    }
    left('p',p.top.length?'色带表示参与歌曲占比。以上艺人合计参与 '+p.covered+' 首，占整份歌单的 '+(100*p.covered/p.size).toFixed(1)+'%。合唱曲合计时算一次。':'导出时保留艺人信息，就能看到参与歌曲的分布。');
    const right=column('听感底色');
    if(p.metrics.length)columns.prepend(columns.lastElementChild);
    // More than one rhythm channel benefits from full-width method sections.
    // Reuse the existing responsive grid for per-metric cards.
    if(p.rhythm.modern)columns.style.gridTemplateColumns='minmax(0,1fr)';
    if(!p.metrics.length){
      right('p','收藏画像已经完成。文件没有对应的有效声音数据；如果你有合法持有、可按歌曲编号对应的本地音频，可以选做声音提取后再导入。');
      const guide=right('a','查看本机声音提取指南 ↗','sound-guide');guide.href='../AGENT.md';
    }
    const explanations={
      pulse_clarity:'达条件的频谱变化事件在特定时移的重复线索，0–1 数值不代表听到的节拍、速度或能力。',
      spectral_event_rate_per_sec:'经阈值规则检测的频谱变化事件数除以录音时长；无检测事件可以是有效的零。',
      spectral_event_repetition_per_min:'事件间隔足够规则时，按平均间隔换算的每分钟重复次数；不等于音乐 BPM。',
      rhythm_span_fraction:'首末检测事件之间占分析时段的比例（文件中原比例乘以 100）。不等于声音数据覆盖的歌曲比例。',
      spectral_centroid_hz:'频谱能量重心，以 Hz 记录，不是整体音量。',
      spectral_flatness:'频谱能量分布的平坦程度，不用它判断电子乐分类。',
      dynamic_range_db:'声音强弱变化跨度，以 dB 记录，不是音质分数。'
    };
    const rr=p.rhythm;
    if(rr.unknown)right('p',rr.unknown+' 首文件标注了未识别的频谱变化计算方法；其相关字段不纳入读数。其他有效声学指标仍可查看。');
    function renderMetric(m,add=right){
      const row=add('div',m.label,'measure'+(m.value.length>12?' measure-precise':''));
      const badge=document.createElement('b');badge.textContent=m.value+(m.unit?' '+m.unit:'');row.append(badge);
      add('small','有效声音：'+m.n+' / '+p.size+' 首 · '+percent(m.n),'metric-coverage');
      const strip=add('div','','measure-distribution');
      const pos=v=>m.max===m.min?50:Math.max(0,Math.min(100,100*((v-m.min)/(m.max-m.min))));
      strip.setAttribute('role','img');strip.setAttribute('aria-label',m.label+'，有效 '+m.n+' 首，中位数 '+m.value+'，最小 '+m.range[0]+'，最大 '+m.range[1]);
      const mark=document.createElement('i');mark.className='dist-marker';mark.style.left=pos(m.median)+'%';strip.append(mark);
      const bounds=add('div','','dist-bounds');const mi=document.createElement('span'),ma=document.createElement('span');mi.textContent=m.range[0];ma.textContent=m.range[1];bounds.append(mi,ma);
      const middle=m.n===1?'仅 1 首有效曲目，无法分析分布':m.max===m.min?'全部有效值相同':'显示真实观测的最小值至最大值，不推断偏好。';
      add('small',middle);add('small',m.group==='legacy'?'旧文件未标明计算方法，保留原始字段数值（0–1），不解释为感知节拍或新算法读数。':explanations[m.key]);
      const anchorBox=add('div','','track-anchors');
      function songAnchor(label,anchor){
        const anchorRow=append(anchorBox,'div','','track-anchor');
        append(anchorRow,'span',label);
        append(anchorRow,'b',anchor.name);
        append(anchorRow,'small',anchor.value+(m.unit?' '+m.unit:'')+(anchor.ties>1?' · '+anchor.ties+' 首同值':''));
      }
      if(m.high){songAnchor('本次较低端',m.low);songAnchor('本次较高端',m.high)}
      else songAnchor('有效观测示例',m.low);
    }
    function renderMissing(m,add=right){const row=add('div',m.label,'measure measure-unavailable');const badge=document.createElement('b');badge.textContent='缺少数据';row.append(badge);add('small','有效声音：0 / '+p.size+' 首 · 0.0%。不会以零代替，也不推断其读数。','metric-coverage');}
    for(const group of ['modern','legacy','none','other']){
      const present=p.metrics.filter(m=>m.group===group),missing=p.missingMetrics.filter(m=>m.group===group);
      if(!present.length&&!missing.length)continue;
      if(group==='modern'){
        right('h3','频谱变化事件 · 新方法','rhythm-group');
        right('p',rr.modern+' 首文件声明使用 spectral-change-events-v1；各项按所需字段及状态筛选。浏览器不核验音频或来源声明。未标版本的旧值不混入。');
        const labels={insufficient_duration:'分析时段不足',below_pcm_floor:'信号未越过数字门槛',no_closed_excursion:'变化未形成完整事件',no_detected_events:'未检测到事件',insufficient_events:'事件偏少',localized_events:'事件分布局部',no_supported_lag:'重复时移条件不足',measured:'已给出重复线索'};
        const states=Object.entries(rr.statusCounts).filter(([,n])=>n).map(([k,n])=>labels[k]+' '+n+' 首');
        if(rr.statusUnknown)states.push('状态未知 '+rr.statusUnknown+' 首');
        if(states.length)right('small','文件声明的状态：'+states.join('；')+'。');
        right('small','变化事件是频谱幅度变化越过门槛的完整区段；调幅、拍频和颤音也可产生重复线索，不用于判断音乐速度或听者特质。');
      }else if(group==='legacy'){
        right('h3','旧文件 · 未标计算方法','rhythm-group');
        right('p',rr.legacy+' 首旧文件提供原始律动字段，数值独立呈现，不与新方法混合或换算。');
      }else if(group==='other'&&(rr.modern||rr.legacy||rr.unknown)){
        right('h3','其他声学轮廓','rhythm-group');
      }
      if(rr.modern){
        const grid=right('div','','columns');
        for(const m of [...present,...missing]){
          const card=append(grid,'article','','rhythm-metric-card');
          const add=(tag,txt,cls='')=>append(card,tag,txt,cls);
          if(m.n)renderMetric(m,add);else renderMissing(m,add);
        }
      }else{
        for(const m of present)renderMetric(m);
        for(const m of missing)renderMissing(m);
      }
    }
    if(p.metrics.length) right('p','原始观测的取值范围，中位数仅作浏览；每项单位和覆盖量不同，不可跨指标直接比较。缺失未计零。');
    panel.focus({preventScroll:true});
    panel.scrollIntoView({behavior:'instant',block:'start'});
  }
  function reset() {
    generation++;
    panel.hidden=true;
    input.value='';
    result.replaceChildren();
    status.textContent='';
    clear.hidden=true;
  }
  async function load(files,demo=false) {
    const list=Array.from(files||[]);
    reset();
    const version=generation;
    if (list.length!==1) { status.textContent='请一次选择一份歌单文件。'; return; }
    const file=list[0];

    status.textContent='正在本机读取…';
    try {
      if (file.size>16*1024*1024) throw Error('这份文件超过 16 MB，请分成较小的歌单。');
      const raw=await file.text();
      if (generation!==version) return;
      let data;
      try { data=JSON.parse(raw.replace(/^\uFEFF/,'')); }
      catch { throw Error('文件内容无法识别，请选择导出的歌单文件。'); }
      clear.hidden=false;
      render(profile(data),demo);
      status.textContent=demo?'已读入虚构歌单。':'歌单已在本机读取。';
    } catch(error) {
      if (generation!==version) return;
      result.replaceChildren();
      status.textContent=error instanceof Error && error.constructor===Error ? error.message : '无法读取，请重新选择文件。';
    }
  }
  function tryDemo(){
    // Explicitly fictional observations, generated deterministically. No audio,
    // identities or claims about the user's collection are involved.
    const sample={songs:[],features:{}};
    let seed=814009;
    const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
    const g=()=>Math.sqrt(-2*Math.log(Math.max(1e-12,r())))*Math.cos(6.283185*r());
    for(let artist=0;artist<12;artist++)for(let j=0;j<6;j++){
      const id=String(artist*6+j+1),z=g(),e=g(),ind=g(),rh=g();
      const count=Math.max(70,Math.min(250,Math.round(155+20*rh)));
      sample.songs.push({id,name:'虚构曲目 '+id,artists:['虚构艺人 '+(artist+1)]});
      sample.features[id]={
        spectral_centroid_hz:Math.exp(8+.25*z)-1,
        spectral_flatness:Math.max(0,Math.min(1,.3+.045*z+.003*e)),
        dynamic_range_db:Math.exp(3+.25*ind)-1,
        rhythm_method:RHYTHM_METHOD,rhythm_status:'measured',
        rhythm_analysis_frames:5164,rhythm_analysis_duration_sec:119.908,
        spectral_event_count:count,duration_sec:120,
        spectral_event_rate_per_sec:Math.round(count/120*1000)/1000,
        rhythm_span_fraction:.9,pulse_clarity:Math.max(0,Math.min(1,.6+.09*rh+.015*e))
      };
    }
    load([new File([JSON.stringify(sample)],'demo.json')],true);
  }
  document.querySelectorAll('.demo').forEach(btn=>btn.addEventListener('click',tryDemo));
  if(location.hash==='#demo') window.addEventListener('load',tryDemo,{once:true});
  window.addEventListener('pagehide',reset);
  input.addEventListener('change',()=>load(input.files));
  clear.addEventListener('click',()=>{ reset(); q("#import").scrollIntoView(); input.focus({preventScroll:true}); });
  for (const event of ['dragover','drop']) document.addEventListener(event,e=>e.preventDefault());
  for (const event of ['dragenter','dragover','dragleave','drop']) zone.addEventListener(event,e=>{
    e.preventDefault();
    zone.classList.toggle('is-dragging',event==='dragenter'||event==='dragover');
    if (event==='drop') load(e.dataTransfer.files);
  });
}

