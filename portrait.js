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
// Structural input guards: never independently verify recordings or infer a sample rate.
const PROFILE_SCHEMA='neko-portrait-profile-v2',KNOWN_ACOUSTIC_METHOD='neko-spectrum-rms-pcm16-v1';
const GENERIC_MAX_CENTROID_HZ=1000000,GENERIC_MAX_DYNAMIC_DB=1000;
function observation(f,key,group){
 if(!own(f,key))return {reason:'not_provided'};
 if(group==='modern'){
   const v=newRhythmValue(f,key);return validNumber(v)&&(!['spectral_flatness','pulse_clarity'].includes(key)||v<=1)?{v}:{reason:'invalid_rhythm_fields'};
 }
 const v=f[key];if(!validNumber(v))return {reason:'not_nonnegative_finite'};
 if(['spectral_flatness','pulse_clarity'].includes(key)&&v>1)return {reason:'outside_unit_interval'};
 if(group==='other'){
   const known=f.acoustic_method===KNOWN_ACOUSTIC_METHOD,declared=own(f,'acoustic_sample_rate_hz'),sr=f.acoustic_sample_rate_hz;
   const srOk=Number.isSafeInteger(sr)&&sr>0&&sr<=2*GENERIC_MAX_CENTROID_HZ;
   if(known&&declared&&sr!==22050)return {reason:'contradictory_acoustic_method'};
   if(key==='spectral_centroid_hz'){
     if(declared&&!srOk)return {reason:'invalid_sample_rate'};
     const cap=known?11025:declared?sr/2:GENERIC_MAX_CENTROID_HZ;
     if(v>cap)return {reason:known||declared?'above_nyquist':'outside_supported_numeric_range'};
   }
   if(key==='dynamic_range_db'&&v>(known?120.1:GENERIC_MAX_DYNAMIC_DB))return {reason:known?'outside_declared_pcm16_range':'outside_supported_numeric_range'};
 }
 return {v};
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
  const metrics=[],missingMetrics=[],specs=[],comparable=[],featureQuality=[];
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
    const quality={key,group,total:songs.size,eligible:source.length,provided:0,valid:0,invalid:0,unprovided:0,invalidReasons:{}};
    const observations=[];
    for(const {song,feature} of source){
      const check=observation(feature,key,group);
      if(check.reason==='not_provided'){quality.unprovided++;continue;}
      quality.provided++;
      if(check.reason){quality.invalid++;quality.invalidReasons[check.reason]=(quality.invalidReasons[check.reason]||0)+1;continue;}
      quality.valid++;observations.push({id:song.id,name:song.name,v:check.v});
    }
    quality.notEligible=songs.size-source.length;
    featureQuality.push(quality);
    observations.sort((a,b)=>a.v-b.v||byId(a,b));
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
  return {profileSchema:PROFILE_SCHEMA,size:songs.size,artists:counts.size,top,covered,recurrence,albumStructure,rhythm,metrics,missingMetrics,featureQuality,contrast,skipped,repeats,missing,model:modelApi.model(ordered,comparable)};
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
  let bundle=null;
  const picker=document.createElement('section');picker.id='playlist-local-picker';picker.hidden=true;
  picker.setAttribute('aria-label','文件内的歌单');panel.before(picker);
  function clearPicker(){bundle=null;picker.replaceChildren();picker.hidden=true}
  function showList(idx,demo=false){
    const snap=bundle;if(!snap||!Number.isInteger(idx)||idx<0||idx>=snap.playlists.length)return;
    const chosen=snap.playlists[idx];result.replaceChildren();const p=profile(chosen.data);render(p,demo);
    const summary=result.querySelector('.summary');if(summary&&!demo){const note=document.createElement('p');note.className='playlist-source-note';note.textContent=(snap.playlists.length>1?'当前歌单「'+chosen.name+'」。':'')+'识别为'+snap.format+'。'+chosen.notes.join('');summary.after(note)}
    if(!demo){
      const listInfo=document.createElement('details');listInfo.className='playlist-track-index';listInfo.id='b-v14-tracks';const title=document.createElement('summary');title.textContent='查看歌单中的曲目（'+p.size+' 首）';listInfo.append(title);
      let started=false;listInfo.addEventListener('toggle',()=>{if(!listInfo.open||started)return;started=true;const seen=new Set(),tracks=chosen.data.songs.filter(t=>{if(seen.has(t.id))return false;seen.add(t.id);return true}),ol=document.createElement('ol'),more=document.createElement('button');more.type='button';more.className='copy-pill';let cursor=0;const add=()=>{const frag=document.createDocumentFragment(),end=Math.min(tracks.length,cursor+50);for(;cursor<end;cursor++){const t=tracks[cursor],li=document.createElement('li');li.textContent=[t.name,t.artists.join('、'),t.album].filter(Boolean).join(' · ');frag.append(li)}ol.append(frag);more.hidden=cursor>=tracks.length;more.textContent='再显示 '+Math.min(tracks.length-cursor,50)+' 条'};more.addEventListener('click',add);listInfo.append(ol,more);add()});
      result.append(listInfo);
    }
    status.textContent=demo?'已读入虚构歌单。':'歌单已在本机读取。';
  }
  function chooseBundle(incoming,demo=false){
    bundle=incoming;picker.replaceChildren();picker.hidden=incoming.playlists.length<2;
    if(!picker.hidden){const lab=document.createElement('label'), sel=document.createElement('select');sel.id='playlist-local-choice';lab.htmlFor=sel.id;lab.textContent='文件里有 '+incoming.playlists.length+' 份歌单，选择要看的那份：';const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='请选择歌单';sel.append(placeholder);for(let i=0;i<incoming.playlists.length;i++){const opt=document.createElement('option');opt.value=String(i);opt.textContent=incoming.playlists[i].name;sel.append(opt)}
      const cancel=document.createElement('button');cancel.type='button';cancel.className='copy-pill';cancel.textContent='清除这份文件';cancel.addEventListener('click',()=>{reset();input.focus({preventScroll:true})});picker.append(lab,sel,cancel);sel.addEventListener('change',()=>{if(bundle!==incoming)return;if(sel.value===''){panel.hidden=true;result.replaceChildren();status.textContent='请选择文件内的一份歌单。';return}showList(Number(sel.value),demo)});
    }
    if(picker.hidden)showList(0,demo);else status.textContent='文件已在本机读取，请选择要查看的歌单。';
    if(!picker.hidden){picker.scrollIntoView({behavior:'instant',block:'start'});picker.querySelector('select').focus({preventScroll:true})}
  }
  function render(p,demo) {
    panel.hidden=false;
    result.classList.add('portrait-v14');
    line('div',demo?'03  /  虚构歌单 · 示例报告':'03  /  本机读取 · 个人报告').className='signal';
    line('h2',demo?'虚构的七十二首 · 声音空间':'你的歌单画像');
    line('p','这张画像来自 '+p.size+' 首有效收藏，共 '+p.artists+' 位艺人或组合。').className='summary';
    if(p.skipped||p.repeats||p.missing) line('p','跳过 '+p.skipped+' 条不完整记录和 '+p.repeats+' 条重复记录。'+p.missing+' 首缺少艺人署名。');
    const percent=n=>(100*n/p.size).toFixed(1)+'%';
    function append(parent,tag,txt,cls=''){const el=document.createElement(tag);el.className=cls;el.textContent=txt;parent.append(el);return el}
    const overview=line('article','');overview.className='v14-portrait-overview';overview.id='b-v14-overview';
    append(overview,'h3','先看这份收藏的轮廓');
    const knownTracks=p.size-p.missing;
    const recurring=p.recurrence.multi.n+p.recurrence.mixed.n;
    if(knownTracks){
      append(overview,'p','本次 '+p.size+' 首有效收藏中，'+recurring+' 首与其他收藏共享至少一位艺人署名；'+p.recurrence.single.n+' 首的每位署名艺人均只在这份歌单出现一首。'+(p.missing?'另有 '+p.missing+' 首缺少艺人署名，暂不判断。':''));
      if(p.top.length){
        const topN=p.top[0][1],ties=p.top.filter(x=>x[1]===topN).length;
        append(overview,'p',(ties>1?'同样多次出现的艺人之一是':'本文件中参与曲目最多的艺人是')+'「'+p.top[0][0]+'」（'+topN+' 首）。前 '+p.top.length+' 位署名艺人合计参与 '+p.covered+' 首；合作曲合计只算一首。');
      }
    }else append(overview,'p','本次可浏览 '+p.size+' 首有效曲目；没有可靠艺人署名，暂不计算反复收藏或艺人集中情况。');
    const al=p.albumStructure;
    if(al.unknown<p.size){
      append(overview,'p','能按明确专辑编号归组的收藏中，'+al.multi+' 首属于本歌单内收录多首的专辑，'+al.single+' 首属于本歌单内仅收录一首的专辑。'+(al.unknown?'另有 '+al.unknown+' 首专辑编号未知。':'')+(al.largest&&al.largest.n>1?'例如《'+al.largest.name+'》收录 '+al.largest.n+' 首。':''));
    }
    append(overview,'small','这里只描述文件里实际收藏的曲目，不代表播放次数、认识顺序或喜好程度。','v14-portrait-note');
    const nav=line('nav','');nav.className='v14-portrait-nav';nav.setAttribute('aria-label','歌单报告章节');
    const words={
      spectral_centroid_hz:{name:'明亮度',low:'频谱偏低',high:'频谱偏高',lower:'频谱能量重心更偏低频',higher:'频谱能量重心更偏高频'},
      spectral_flatness:{name:'音色纹理',low:'能量较集中',high:'能量较均匀',lower:'各频率的能量分布更集中',higher:'各频率的能量分布更均匀'},
      dynamic_range_db:{name:'动态起伏',low:'强弱变化小',high:'强弱变化大',lower:'强弱变化跨度更小',higher:'强弱变化跨度更大'},
      pulse_clarity:{name:'频谱重复线索',low:'重复线索较弱',high:'重复线索较强',lower:'检测到的谱变化重复线索更弱',higher:'检测到的谱变化重复线索更强'},
      spectral_event_rate_per_sec:{name:'频谱变化事件频率',low:'检测事件较少',high:'检测事件较多',lower:'每秒检测到的谱变化事件更少',higher:'每秒检测到的谱变化事件更多'},
      spectral_event_repetition_per_min:{name:'频谱事件重复频度',low:'重复次数较少',high:'重复次数较多',lower:'每分钟检测到的重复事件次数更少',higher:'每分钟检测到的重复事件次数更多'},
      rhythm_span_fraction:{name:'事件时段占比',low:'覆盖时段占比小',high:'覆盖时段占比大',lower:'首末检测事件的时段占比更小',higher:'首末检测事件的时段占比更大'}
    };
    const summary=line('article','');summary.className='v9-b-summary b-model';summary.id='b-v14-sound';
    const m=p.model,hasSound=p.metrics.length>0;
    if(!hasSound)summary.className='v9-b-summary playlist-metadata-summary';
    if(hasSound)append(summary,'div',demo?'MODEL LAB / 虚构歌单演示':'MODEL LAB / 收藏内部声音模型','eyebrow');
    if(hasSound)append(summary,'h3','本次有数据的声音观察');
    else{append(summary,'div','声音资料 · 无可用数值','eyebrow');append(summary,'h3','这份歌单还没有可用的声音测量');}
    const short=k=>words[k]?.name||k,fmt=x=>Number.isFinite(x)?x.toFixed(2):'—',pct=x=>Number.isFinite(x)?(100*x).toFixed(1)+'%':'—';
    const corrfmt=x=>!Number.isFinite(x)?'—':(x!==0&&Math.abs(x)<.0005?x.toExponential(2):Math.abs(x)<1&&Math.abs(x)>.9995?x.toPrecision(6):x.toFixed(3));
    const meta=m.meta;
    const quality=p.featureQuality||[];
    if(quality.length){
      const rejected=quality.reduce((n,q)=>n+q.invalid,0);
      if(rejected)append(summary,'p','数据检查：有 '+rejected+' 个已提供的指标值因格式、范围或声明不一致被排除；不是 '+rejected+' 首不同歌曲，也不是把无效读数计为零。','v14-coverage-notice');
      const qualityDetails=append(summary,'details','','v14-evidence');append(qualityDetails,'summary','展开声音字段的有效、无效与缺失计数');
      const names={not_nonnegative_finite:'非有限或负值',outside_unit_interval:'超出 0–1',invalid_rhythm_fields:'节奏字段或状态不符',contradictory_acoustic_method:'采样率与方法声明冲突',invalid_sample_rate:'采样率无效',above_nyquist:'超过 Nyquist 上限',outside_supported_numeric_range:'超出支持数值范围',outside_declared_pcm16_range:'超出声明 PCM16 范围'};
      for(const q of quality){const label=short(q.key)+(q.group==='legacy'?'（旧字段）':q.group==='modern'?'（新方法）':'');const reasons=Object.entries(q.invalidReasons||{}).map(([k,n])=>(names[k]||k)+' '+n).join('；');
        append(qualityDetails,'p',label+'：有效 '+q.valid+' / '+q.total+' 首；适用 '+q.eligible+'，提供 '+q.provided+'，无效 '+q.invalid+'，适用但未提供 '+q.unprovided+'，未进入此字段范围 '+q.notEligible+'。'+(reasons?'排除原因：'+reasons+'。':''));}
      append(qualityDetails,'small','每项按曲目独立计数，零值在符合方法时可有效；已通过字段结构检查也不等于核验原音频。','v14-portrait-note');
    }
    if(hasSound)append(summary,'p','只描述本次提供的已收藏曲目；缺少未收藏、曝光与好恶评价，不能估计总体偏好概率、人格或因果效应。','v9-b-summary-note');
    if(!hasSound){
      append(summary,'p','这不妨碍你现在查看收藏地图和曲目清单。仅凭曲名、艺人或平台标签，不能判断音色、节奏或个人偏好；未提供声音数据不代表音乐缺少相应特征。');
      const guide=append(summary,'details','','v14-evidence');append(guide,'summary','以后怎样补充声音数据？');append(guide,'p','如另有用户授权且可合法分析的本地音频，可以按曲目编号补充实测字段。此步骤不是导入歌单的要求。');const a=append(guide,'a','查看本机声音提取与导出指南');a.href='../AGENT.md';
    }else if(!m.available){
      append(summary,'h4','目前无法估计多变量关系');
      append(summary,'p','现有声音字段可作单项观察，但共同数据不足以可靠比较多项声音关系。若下方有两曲对照，仍可按它们实际提供的字段阅读。','v9-b-takeaway');
      const insufficient=append(summary,'details','','v14-evidence');append(insufficient,'summary','查看所需共同样本与各项覆盖');append(insufficient,'p','需要同一批至少 20 首曲目具备至少三种有效、有变化的声学指标；每项增加需至少 5 首，已知艺人至少 8 位，艺人均衡后的曲目权重有效数至少 max(12, 指标数×3)。不足就不凭空补值。');
      const cover=append(insufficient,'ul','','b-model-coverage');
      for(const [k,n] of Object.entries(m.coverage))append(cover,'li',short(k)+'：'+n+' / '+p.size+' 首有效');
      append(summary,'p','可继续查看实际收藏结构、艺人分布与原始观测；缺少合法本地音频特征时，按读取指南补充，不代表没有相应的音乐特性。','v9-b-summary-note');
    } else {
      const a=m.strongest,k1=short(a.keys[0]),k2=short(a.keys[1]),st=m.intervals.hasOwnProperty('partial')&&m.intervals.available;
      const stable=m.bootstrapStable===true,scope=m.scope;
      const sen=m.sensitivity,sd=m.sensitivityDirections;
      const dir=x=>x===null?'无法估计':x==='zero'?'方向为零':x==='positive'?'同向':'反向';
      const direction=dir(sd.balanced);
      const strength=Math.abs(a.partial)>=.3?'较明显':Math.abs(a.partial)>=.15?'较弱':'很弱';
      const sensitive=m.interpretationStatus==='weight_or_group_sensitive';
      const zeroSensitivity=sd.unweighted==='zero'||sd.leaveLargest==='zero';
      const checkable=sd.unweighted!==null&&sd.leaveLargest!==null;
      append(summary,'p','本次共同有效 '+scope.jointValid+' / '+scope.totalSongs+' 首；其中 '+scope.modeledKnownArtists+' 首有已知艺人署名并实际进入多变量模型。'+(scope.modeledKnownArtists<scope.totalSongs?'其余曲目未进入模型；这个子集可能不代表全歌单。':'仍未建立总体代表性。')+(scope.lowCoverage?' 低覆盖提示：实际建模比例 '+pct(scope.fraction)+'，不足一半；这只是展示警示阈值，不是统计显著性。':''),'v14-coverage-notice');
      append(summary,'h4',k1+'与'+k2+'：'+(sensitive?'方向随比较口径改变':m.interpretationStatus==='conditional_resampling_consistent'?(zeroSensitivity?'重采样方向较一致，但另有口径方向为零':checkable?'本次共同数据中方向相对一致':'重采样方向较一致，仍有口径未能检验'):'方向未获稳定支持'));
      append(summary,'p','在本次模型同时考虑其他可用指标之后，艺人均衡的分析中，'+k1+'与'+k2+'呈'+direction+'变化。'+(stable?'重新抽取艺人组时方向较一致。':'重新抽取艺人组时，当前方向未获稳定支持。')+' 每首歌同权：'+dir(sd.unweighted)+'；移除最大的共享艺人组：'+dir(sd.leaveLargest)+'。'+(sensitive?'这些口径方向相反，即使重采样方向一致，也不能把一个方向概括成全歌单规律。':zeroSensitivity?'至少一个替代口径方向为零，不宜概括成稳定的正反向规律。':checkable?'仍只描述本次共同样本，不代表整体偏好。':'至少一个口径不足以检验，不能保证方向在其他比较方式下不变。')+' 这些关系不是因果或者喜好评分。','v9-b-takeaway');
      const technical=document.createElement('details');technical.className='v14-evidence';append(technical,'summary','展开样本、模型读数与敏感性证据');
      append(technical,'p','在同时考虑 '+m.keys.map(short).join('、')+' 后，'+k1+'与'+k2+'的正则化条件关联为 '+corrfmt(a.partial)+'（'+strength+'，'+direction+'）；艺人均衡相关为 '+corrfmt(a.r)+'。关联在 −1 至 +1 之间，绝对值越大代表该线性条件关系越明显；区别于音乐评分。');
      const stats=append(technical,'div','','b-model-statgrid');
      for(const [label,value,note] of [['实际建模的曲目',scope.modeledKnownArtists+' / '+scope.totalSongs,'共同有效 '+scope.jointValid+' 首；缺已知艺人排除 '+m.unknownExcluded+' 首'],['艺人连通组及曲目权重有效数',m.components+' 组 / '+fmt(m.nEff),'已知艺人 '+m.artists+' 位；最大连通组权重 '+pct(m.largest)],['维度1 / 2 解释率',pct(m.share[0])+' / '+pct(m.share[1]),'两轴合计 '+pct(m.share[0]+m.share[1])],['矩阵收缩强度',fmt(m.lambda),'向单位阵收缩，抑制不稳定关系']]){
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
        const c=append(pair,'div','','v9-b-song '+cls);append(c,'span',label);append(c,'strong',x.name);const distance=append(c,'details','','v14-evidence');append(distance,'summary','查看组合距离');append(distance,'p','正则化距离² '+fmt(x.d2)+' · 不是喜好或好坏');
      }
      summary.append(technical);append(technical,'h4','结论有多稳定？');
      if(st){
        append(technical,'p','按 '+m.components+' 个共享艺人连通组重采样，'+m.intervals.replicates+' / '+m.intervals.attempted+' 次可估。条件关联的内部重采样 95% 区间 '+corrfmt(m.intervals.partial[0])+' 至 '+corrfmt(m.intervals.partial[1])+'；方向一致率 '+pct(m.intervals.signAgreement)+'。这是本次选出的关联、固定特征选择和加权预处理的内部稳定性，不是总体置信区间。');
        append(technical,'p','首轴重采样一致性（绝对余弦） '+fmt(m.intervals.cosine[0])+' 至 '+fmt(m.intervals.cosine[1])+'；越接近 1，方向越相似。'+(m.axisUnstable?'当前首轴方向不够稳定。':'当前首轴方向相对稳定。'),'v9-b-summary-note');
      }else{
        append(technical,'p','独立艺人组数量、最大组件权重或可用重采样次数不足，不绘制不可靠的区间；下方只作敏感性对比。','v9-b-summary-note');
      }
      append(technical,'p','敏感性：每首歌等权 '+(sen.unweighted?'条件关联 '+corrfmt(sen.unweighted.partial)+'、首轴一致性 '+fmt(sen.unweighted.cosine):'无法估计')+'；去掉最大共享艺人组 '+(sen.leaveLargest?'条件关联 '+corrfmt(sen.leaveLargest.partial)+'、首轴一致性 '+fmt(sen.leaveLargest.cosine):'样本不足')+'。与主模型 '+corrfmt(a.partial)+' 相比，方向或幅度改变说明可能由艺人结构驱动。','v9-b-summary-note');
      const sh=m.shrink;
      append(technical,'h4','同一艺人的多首收藏：分层收缩');
      if(sh.available&&!m.axisUnstable){
        append(technical,'p','只用 '+sh.g+' 位各至少 2 首的单艺人收藏（共 '+sh.n+' 首）在相对稳定的声音维度1上拟合。组内波动 '+fmt(sh.sigma2)+'，组间差异 '+fmt(sh.tau2)+'。'+(sh.tau2===0?'当前组间差异无法与组内波动区分，收缩到共同均值。':'少量曲目支持的极端均值会更多拉向共同均值，更多曲目支持时保留更多差异。')+' 这是简化经验贝叶斯点估计，不是艺人打分。');
        const list=append(technical,'div','','b-model-shrink');
        for(const x of sh.estimates){const c=append(list,'article','');append(c,'b',x.name+'（'+x.n+' 首）');append(c,'span','原组均值 '+fmt(x.raw)+' → 收缩 '+fmt(x.estimate));append(c,'small','保留差异权重 '+pct(x.weight)+' · 共同均值 '+fmt(sh.grand));}
      }else append(technical,'p','当前单艺人重复曲目共 '+sh.n+' 首、'+sh.g+' 位重复艺人；'+(sh.reason==='axis_unstable'?'首轴不够稳定，因此不解释个别艺人的分层分数。':'重复艺人/曲数不足，不估计组间收缩。'),'v9-b-summary-note');
      const cover=append(technical,'details','','b-model-coverage');append(cover,'summary','查看有效样本及稳健预处理');
      for(const [k,n] of Object.entries(m.coverage))append(cover,'p',short(k)+'：'+n+' / '+p.size+' 有效'+(m.keys.includes(k)?' · 纳入共同完整样本':' · 未进入本次多变量模型'));
      append(cover,'p','共同样本内的对数或原始尺度，再按艺人均衡加权中位数/MAD的 6 倍稳健尺度截尾：'+m.rules.map((r,i)=>short(m.keys[i])+' '+r.clipped+' 首').join('、')+'；MAD 为零时按最大绝对偏差缩放，不截尾。原始明细仍使用实际原值。');
    }
    if(meta.known){
      const metaDetails=append(summary,'details','','v14-evidence');append(metaDetails,'summary','展开艺人覆盖和构成读数');
      const stats=append(metaDetails,'div','','b-model-statgrid');
      for(const [label,value,note] of [['有效艺人数（均匀性）',fmt(meta.simpson),'按每曲艺人分额，逆集中度'],['有效艺人数（多样性）',fmt(meta.entropyEffective),'按每曲艺人分额，指数熵'],['已知艺人的收藏',meta.known+' / '+p.size,'缺失艺人 '+(p.size-meta.known)+' 首']]){
        const c=append(stats,'div','','b-model-stat');append(c,'span',label);append(c,'strong',value);append(c,'small',note);
      }
      append(metaDetails,'p','例如，如果 10 位艺人的收藏分量完全相同，两种有效艺人数都为 10；少数人集中时会小于实际艺人数。这里只计算已收藏曲目的构成，与探索意愿无必然关系。','v9-b-summary-note');
    }
    if(hasSound){const guide=append(summary,'a','模型公式、证据边界和参考论文 ↗','v9-b-research-link');guide.href='../PORTRAIT-MODEL.md'}
    const research=append(summary,'a','这些观察怎样连接音乐偏好研究？ ↓','v9-b-research-link');research.href='#b-research';
    if(p.contrast){
      const c=p.contrast,card=line('article','');card.className='v14-contrast-card';card.id='b-v14-contrast';
      append(card,'div','实际曲目对照','eyebrow');append(card,'h3','两首真实曲目，哪里不一样？');
      append(card,'p','按覆盖较多且数值有变化的「'+short(c.primary)+'」选出'+(c.fallback?'观测的两端（中间两位置同值，改用最小和最大有区别的观测）':'两首位于较低与较高四分位附近的实际曲目')+'。该指标有 '+c.n+' 首有效观测。不是挑选最好或最差歌曲，也不是散点图中心／远端组合。');
      const pair=append(card,'div','','v14-contrast-titles');
      for(const [letter,track] of [['A',c.first],['B',c.second]]){
        const tile=append(pair,'div','','v14-contrast-song');append(tile,'span','曲目 '+letter,'v14-contrast-letter');append(tile,'strong',track.name);if(track.artists)append(tile,'small',track.artists);
      }
      const list=append(card,'div','','v14-contrast-rows');
      const extras=c.rows.filter(row=>row.key!==c.primary).sort((a,b)=>Number(!!(b.a&&b.b&&b.a.v!==b.b.v))-Number(!!(a.a&&a.b&&a.a.v!==a.b.v)));
      const shown=[c.rows[0],...extras].slice(0,3);
      for(const row of shown){
        const section=append(list,'section','','v14-contrast-row');append(section,'h4',short(row.key));append(section,'small','本次有效观测 '+row.n+' / '+p.size+' 首','v14-portrait-note');
        const sides=append(section,'div','','v14-contrast-values');
        for(const [letter,obs] of [['A',row.a],['B',row.b]]){
          const box=append(sides,'div','','v14-contrast-side');append(box,'span',letter,'v14-contrast-letter');
          if(obs){append(box,'strong',obs.value+(row.unit?' '+row.unit:''));append(box,'small','从较小值起第 '+(obs.from===obs.to?obs.from:obs.from+'–'+obs.to)+' / '+row.n+' 位'+(obs.ties>1?'（同值）':''))}
          else append(box,'small','该曲目未提供有效观测','v14-portrait-note');
        }
        if(row.a&&row.b){const w=words[row.key];append(section,'p',row.a.v===row.b.v?'两曲在这个指标上的观测相同。':w?'曲目 '+(row.a.v<row.b.v?'A':'B')+' 的'+w.lower+'；另一首的'+w.higher+'。':'两首曲目的观测不同。')}
        else append(section,'p','至少一首缺少此指标，不能比较。','v14-portrait-note');
      }
      append(card,'small','位置仅在各项本次有效收藏内，从较小观测值排序；不是喜好、质量或能力评分。'+(c.rows.length>shown.length?'其余指标可看原始明细。':''),'v14-portrait-note');
    }
    const collection=line('article','');collection.className='collection-portrait';collection.id='b-v14-collection';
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
    const detailed=line('details','');detailed.className='b-raw-details';detailed.id='b-v14-raw';append(detailed,'summary','原始指标与收藏艺人明细（可展开）');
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
      right('p','如果你也有可合法分析的本地音频，可按同一曲目编号补充实测数据；这一步不是导入歌单的要求。');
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
    function renderMissing(m,add=right){const row=add('div',m.label,'measure measure-unavailable');const badge=document.createElement('b');const q=p.featureQuality?.find(x=>x.key===m.key&&x.group===m.group);badge.textContent=q?.invalid?'无有效读数':'缺少数据';row.append(badge);add('small','有效声音：0 / '+p.size+' 首 · 0.0%。'+(q?.invalid?'已提供但无效 '+q.invalid+' 个指标值被排除。':'')+'不会以零代替，也不推断其读数。','metric-coverage');}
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
    const destinations=[['收藏轮廓','b-v14-overview'],['声音观察','b-v14-sound']];if(p.contrast)destinations.push(['两曲对照','b-v14-contrast']);destinations.push(['收藏地图','b-v14-collection'],['原始明细','b-v14-raw']);if(!demo)destinations.push(['曲目清单','b-v14-tracks']);
    for(const [label,id] of destinations){const a=append(nav,'a',label);a.href='#'+id;a.addEventListener('click',()=>{const target=document.getElementById(id);if(target?.tagName==='DETAILS')target.open=true})}
    globalThis.NekoMobileB?.portraitReport(result);
    panel.focus({preventScroll:true});
    panel.scrollIntoView({behavior:'instant',block:'start'});
  }
  function reset() {
    generation++;
    clearPicker();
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
      const incoming=await globalThis.NekoPlaylistCompat.readFile(file);
      if(generation!==version)return;
      clear.hidden=false;
      chooseBundle(incoming,demo);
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

