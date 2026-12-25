'use strict';
// Report measures are project-specific descriptive observations; no diagnostic scoring.
function raw(id){const v=state.items[id];return valid(v)?v:null}
function observed(ids,source=state.items){const vals=ids.map(id=>source[id]).filter(v=>Number.isInteger(v)&&v>=1&&v<=5);return {n:vals.length,total:ids.length,value:vals.length===ids.length?vals.reduce((a,b)=>a+b,0)/ids.length:null,ids}}
const fmt=v=>v===null?'未完成':Number(v.toFixed(2)).toString();
const yes=v=>v!==null&&v>=4, no=v=>v!==null&&v<=2;
const allHigh=ids=>ids.every(id=>yes(raw(id)));const allLow=ids=>ids.every(id=>no(raw(id)));
function rawPhrase(v){return v===null?'尚未作答':v<=2?'本轮较少认同':v>=4?'本轮较认同':'选择了中间档'}
function rep(tag,text,cls){return make(tag,text,cls)}
const chapterArt=Object.freeze({"01":["cat-v9-deep-report-evidence.png",480,439],"03":["cat-v9-deep-report-emotion.png",480,525],"08":["cat-v9-deep-report-synthesis.png",480,525]});
function reportArt(file,w,h,cls){const image=rep('img',null,cls);image.src='../assets/'+file;image.width=w;image.height=h;image.alt='';image.setAttribute('aria-hidden','true');image.decoding='async';return image}
function chapter(root,no,title,sub){
 const section=rep('section',null,'report-module report-chapter chapter-'+no);section.id='deep-chapter-'+no;const head=rep('div',null,'module-head');head.append(rep('span',no,'module-number'));const copy=rep('div');copy.append(rep('h3',title),rep('p',sub));head.append(copy);if(chapterArt[no]){head.classList.add('has-report-art');head.append(reportArt(...chapterArt[no],'report-chapter-art'))}section.append(head);root.append(section);return section
}
function sourceLinks(target,refs){const detail=rep('details',null,'raw-evidence report-sources');detail.append(rep('summary','研究线索与出处'));const p=rep('p',null,'source-evidence');refs.forEach(([label,url],i)=>{if(i)p.append(document.createTextNode(' · '));const a=rep('a',label);a.href=url;a.target='_blank';a.rel='noopener noreferrer';p.append(a)});detail.append(p);target.append(detail)}
function measureDescription(m){return m.value===null?'已记录 '+m.n+' 项，共 '+m.total+' 项；完整后再呈现方向。':'本轮记录了全部 '+m.total+' 项。'}
const preferenceWords={
 '结构组织偏好':['不特别强调清晰结构','对结构未明显偏向','在意清晰的结构与秩序'],
 '探索理解兴趣':['较少主动拆解声音','探索兴趣在中间位置','乐于研究陌生编曲'],
 '动作冲动':['较少想随音乐动','动作意愿在中间位置','常想跟着音乐动'],
 '节拍把握自评':['不常觉得自己能抓准节拍','对节拍把握未明显偏向','常觉得自己能抓住节拍'],
 '注意沉浸':['较少因听歌忘记周围','沉浸感在中间位置','容易把注意放进音乐里'],
 '音乐忆旧':['较少借音乐唤起往事','忆旧体验在中间位置','音乐常唤起过往时光'],
 '角色叙事':['较少主动关注角色故事','对角色故事未明显偏向','愿意了解角色与故事'],
 '虚拟音色':['较少特别关注虚拟音色','对虚拟音色未明显偏向','容易被虚拟音色吸引'],
 '情绪接近与整理':['较少借音乐辨认整理感受','偶尔借音乐整理感受','常借音乐辨认整理感受'],
 '暂时转移与切换':['较少借音乐转换注意','偶尔借音乐切换注意','常借音乐暂时切换注意']
};
function reportPosition(value,title){
 if(value===null)return {phrase:'还没有完整观察',ends:['较少','较多']};
 const v=preferenceWords[title]||['这组说法较少被认同','这组回答落在中间位置','这组说法较多被认同'];
 const phrase=value<=2?v[0]:value<3?'略靠近：'+v[0]:value===3?v[1]:value<4?'略靠近：'+v[2]:v[2];
 return {phrase,ends:[v[0],v[2]]};
}
function preferenceTrack(value,title){
 const box=rep('div',null,'preference-track'); if(value===null){box.append(rep('p','等待完整作答','preference-missing'));return box}
 const words=reportPosition(value,title);const track=rep('div',null,'preference-line');const marker=rep('i',null,'preference-marker');marker.style.left=(Math.max(1,Math.min(5,value))-1)*25+'%';track.append(marker);track.setAttribute('role','img');track.setAttribute('aria-label',words.phrase+'；位置反映本轮回应，不表示优劣。');
 const ends=rep('div',null,'preference-ends');ends.append(rep('span',words.ends[0]),rep('span',words.ends[1]));box.append(track,ends);return box;
}
function measureDetails(metric,caption='数据细节'){
 const details=rep('details',null,'raw-evidence preference-details');details.append(rep('summary',caption),rep('p',metric.value===null?'已答 '+metric.n+' 项，共 '+metric.total+' 项；该组完整才计算均值。':'本轮原始均值 '+fmt(metric.value)+'（1–5 回应刻度）；已答 '+metric.n+' 项，共 '+metric.total+' 项。'),rep('p','数值只描述这一组原始回答的位置，不是得分、能力水平、健康程度或人群排名。'));return details;
}
function evidenceList(root,ids,heading='查看原始作答'){
 const details=rep('details',null,'raw-evidence');details.append(rep('summary',heading));
 const list=rep('ul');for(const id of ids){const item=fullItems.find(it=>it.id===id);if(!item)continue;const row=rep('li');row.append(rep('span',item.text),rep('b',raw(id)===null?'未答':optionNames[raw(id)-1]+'（'+raw(id)+'）'));list.append(row)}details.append(list);root.append(details)
}
function oneReading(title,id,detail=''){
 const item=rep('article',null,'one-reading');const v=raw(id);item.append(rep('h4',title));
 const choices=rep('div',null,'five-dots preference-five');choices.setAttribute('role','img');choices.setAttribute('aria-label',v===null?'未答':'本轮选择：'+optionNames[v-1]+'；没有优劣方向。');
 for(let i=1;i<=5;i++){const dot=rep('i',null,v===i?'selected':'');choices.append(dot)}
 item.append(rep('b',v===null?'尚未作答':optionNames[v-1],'reading-value'),choices);
 if(detail)item.append(rep('p',detail));return item;
}
function pairedMetric(title,metric,desc){
 const card=rep('article',null,'metric-ticket');card.append(rep('h4',title),rep('p',reportPosition(metric.value,title).phrase,'preference-phrase'),preferenceTrack(metric.value,title));if(metric.value===null)card.append(rep('p',measureDescription(metric),'metric-caption'));card.append(rep('p',desc),measureDetails(metric));return card;
}
function grid(root,cls='reading-grid'){const g=rep('div',null,cls);root.append(g);return g}
function note(root,txt,cls='report-note'){root.append(rep('p',txt,cls))}
function buildAnalysis(){
 return{
  structure:observed(['reg1','reg2']),exploration:observed(['reg7','epi1','epi2']),
  movement:observed(['reg5','mot1']),beatSelf:observed(['reg9','mot2']),
  immersion:observed(['abs1','abs3']),memory:observed(['nost2','nost3']),
  story:observed(['vs2','vs4']),timbre:observed(['vs3','vs5']),closure:observed(['nfc1','nfc2']),
  approach:observed(['p1','p2','p3'],state.interview.process),
  redirect:observed(['p4','p5','p6'],state.interview.process)
 }
}
function meaning(v){return v===null?'完整作答后再呈现方向。':'位置来自本轮相关回答；同一位置也可能包含不同具体选择。'}
function buildInsights(m){
 const list=[];function add(title,body,probe,ids){list.push({title,body,probe,ids})}
 const v=(x)=>m[x].value;
 if(allHigh(['reg1','reg2','reg7','epi1','epi2']))add('秩序与新鲜感可以共存','你既认同结构清楚与重复中有变化，也认同主动拆解编曲。音乐对你来说可能同时提供审美秩序与探索空间；这是两类选择的并存。','下次听一首熟悉的歌，观察哪处变化最想让你回放。',['reg1','reg2','reg7','epi1','epi2']);
 if(allHigh(['nfc1','nfc2','reg7','epi1','epi2']))add('日常的明确感，与音乐里的未知','你较认同日常规则清楚的说法，也认同听歌时研究陌生声音。两个不同情境的自评并不冲突。','试着记录一次日常想要确定答案、却在听歌时享受不确定的时刻。',['nfc1','nfc2','reg7','epi1','epi2']);
 if(allHigh(['reg5','mot1'])&&allLow(['reg9','mot2']))add('身体愿意跟拍，节拍把握是另一件事','你较认同身体会跟随节奏，却较少认同自己能迅速抓住节拍。动作愉悦与节拍自评是两个方面。','听一段喜欢的鼓点，感受“想跟着动”和“踩得准”分别如何。',['reg5','mot1','reg9','mot2']);
 if(yes(raw('ac3'))&&yes(raw('ac5')))add('高能鼓点与安静留白都能入选','快密鼓点、慢静留白这两条原始回答都较认同；偏好可以随场景变化。','为运动和睡前各选一首歌，看看你是否会切换声音风景。',['ac3','ac5']);
 if(allHigh(['mf3','abs1','abs3']))add('音乐能帮专注，也可能带走注意','你认可音乐帮助自己做事，也认同专心听时容易忘了周围。两种用途可能发生在不同场景。','对比工作时的背景音乐与主动聆听时的歌曲，看看目的有何不同。',['mf3','abs1','abs3']);
 if(allHigh(['nost2','nost3','ac3']))add('怀旧也可以很有活力','忆旧相关自评与快速鼓点偏好都较认同，并不意味着回忆只靠慢歌触发。','想一首快节拍却能把你带回过去的歌，记下触发了什么片段。',['nost2','nost3','ac3']);
 if(allHigh(['vs2','vs4','abs2']))add('角色故事与脑内画面同时入场','你认同关注虚拟角色的故事或想象处境，也认可听歌时会浮现画面；叙事和想象都是这次明确的回应。','下次听一首角色歌，区分声音本身与已知剧情各带来的体验。',['vs2','vs4','abs2']);
 if(allHigh(['vs3','vs5'])&&!allHigh(['vs2','vs4'])&&v('story')!==null)add('被音色吸引，不必绑定角色故事','你对虚拟声音与合成质感的两题均较认同，而角色叙事的两题没有同时达到较认同。两类偏好并不需要绑定。','尝试仅听声音再了解角色设定，看看哪个先让你喜欢。',['vs3','vs5','vs2','vs4']);
 return list.slice(0,3)
}
function scoredObserved(ids){
 const complete=ids.map(id=>{let v=raw(id);return v===null?null:(REVERSED.has(id)?6-v:v)});
 const vals=complete.filter(v=>v!==null);return {n:vals.length,total:ids.length,value:vals.length===ids.length?vals.reduce((a,b)=>a+b,0)/ids.length:null,ids}
}
const allSignedHigh=ids=>ids.every(id=>raw(id)!==null&&(REVERSED.has(id)?6-raw(id):raw(id))>=4);
function contextCard(title,items,caption,link){
 const ids=items.map(x=>x[0]),m=scoredObserved(ids),c=rep('article',null,'context-card');
 c.append(rep('h4',title),rep('b',reportPosition(m.value,title).phrase,'preference-phrase'),preferenceTrack(m.value,title));if(m.value===null)c.append(rep('p',measureDescription(m),'context-caption'));c.append(rep('p',caption));
 const facts=rep('ul',null,'context-facts');for(const [id,label] of items){const li=rep('li');li.append(rep('span',label),rep('b',raw(id)===null?'未答':optionNames[raw(id)-1]));facts.append(li)}
 c.append(facts);if(link)c.append(rep('p',link,'context-link-note'));c.append(measureDetails(m));return c;
}
function contextComparison(root,title,left,right,notes){
 const card=rep('article',null,'context-compare');card.append(rep('h4',title));const row=rep('div',null,'context-compare-metrics');
 for(const [label,value] of [left,right]){const d=rep('div');d.append(rep('span',label),rep('b',reportPosition(value,label).phrase),preferenceTrack(value,label));row.append(d)}
 const detail=rep('details',null,'raw-evidence preference-details');detail.append(rep('summary','数据细节'),rep('p',left[0]+'：'+fmt(left[1])+'；'+right[0]+'：'+fmt(right[1])+'。原始回应刻度；只是并列观察，不作优劣或相关性判断。'));
 card.append(row,rep('p',notes),detail);root.append(card);
}
function renderTaggedQuotes(target,topicIds){
 for(const o of openItems){
  const val=state.open[o.id],tag=state.interview.openTags[o.id],topic=openEvidenceTags.find(t=>t.id===tag);
  if(typeof val!=='string'||!val.trim()||!topic||!topicIds.includes(tag))continue;
  const box=rep('blockquote',null,'written-evidence module-quote');box.append(rep('b','你为这段原话标记：'+topic.name),rep('small',o.label),rep('p',val.trim()),rep('small','按你自己的主题标记放在这一部分；可以与上面的原始选择对照。没有自动语义分析。'));target.append(box)
 }
}
function renderFullReport(){
 const root=q('#full-dims'),methods=q('#full-methods');root.replaceChildren();methods.replaceChildren();
 const m=buildAnalysis();
 note(root,'接下来的图是听歌方式与本轮回应的记录，不是考试。更靠某一端只是这次更认同一种感受，另一端同样合理；原始数值可在各处“数据细节”查看。','report-note preference-intro');
 const insight=chapter(root,'01','值得留意的组合','从真实回答配对，不把每个人都套入预设类型。每一条都可以反查原始作答。');
 const insights=buildInsights(m),cards=grid(insight,'insight-grid');
 if(insights.length)for(const obs of insights){const c=rep('article',null,'insight-card');c.append(rep('h4',obs.title),rep('p',obs.body),rep('p','下次听歌试试：'+obs.probe,'self-probe'));evidenceList(c,obs.ids,'这条观察来自哪些回答？');cards.append(c)}
 else{
   note(insight,'本轮尚没有满足预先设定的强组合条件。以下先留住具体作答，不为了制造好听的结论而把不同回答拼成一种性格。');
   const chosen=[],candidates=fullItems.filter(it=>yes(raw(it.id))||no(raw(it.id))).sort((a,b)=>Math.abs(raw(b.id)-3)-Math.abs(raw(a.id)-3));
   for(const item of candidates){if(chosen.length>=3)break;if(!chosen.some(x=>x.section===item.section))chosen.push(item)}
   for(const item of chosen){const c=rep('article',null,'insight-card');c.append(rep('h4',item.section),rep('p',item.text),rep('p',optionNames[raw(item.id)-1]+' · 本轮实际选择','self-probe'));cards.append(c)}
   if(!chosen.length)note(insight,'已有回答没有明确靠向一端时，先保留中间位置；缺失的回答不会被代填。');
 }
 if(typeof renderCompactLabEvidence==='function')renderCompactLabEvidence(root);
 const s=chapter(root,'02','你的秩序和探索坐标','结构组织偏好与探索理解兴趣是两条独立方向，可以同时存在。');
 const overview=grid(s,'axis-overview'),plot=rep('div',null,'structure-plot'),chart=rep('div',null,'plot-grid');
 const x=m.structure.value,y=m.exploration.value;const axisX=rep('span','对结构的关注 →','axis-x'),axisY=rep('span','探索理解的兴趣 ↑','axis-y');
 chart.append(rep('span','较少','axis-one x-one'),rep('span','较多','axis-five x-five'),rep('span','较多','axis-five y-five'),rep('span','较少','axis-one y-one'),rep('span','居中','axis-mid x-mid'),rep('span','居中','axis-mid y-mid'));
 if(x!==null&&y!==null){const dot=rep('i',null,'plot-point');dot.style.left=(x-1)*25+'%';dot.style.top=(5-y)*25+'%';chart.append(dot);chart.setAttribute('role','img');chart.setAttribute('aria-label',reportPosition(x,'结构组织偏好').phrase+'；'+reportPosition(y,'探索理解兴趣').phrase+'。两种关注方向独立，没有优劣。')}else{chart.append(rep('span','完整作答后显示坐标','plot-missing'))}
 plot.append(axisY,chart,axisX);overview.append(plot);
 const measures=rep('div',null,'axis-readings');measures.append(pairedMetric('结构组织偏好',m.structure,'听歌时是否更在意清晰结构、重复中的变化。'),pairedMetric('探索理解兴趣',m.exploration,'听歌时是否会主动留意并研究不熟悉的编曲。'));overview.append(measures);
 if(x!==null&&y!==null){note(s,allHigh(['reg1','reg2','reg7','epi1','epi2'])?'你同时认同清楚的结构、重复中的变化，与理解陌生编曲的乐趣；熟悉感和探索不是互斥选项。':yes(x)||yes(y)?'结构与探索中，至少有一个是这次更常被认同的方向；展开原始回应可看见组内不同选择。':'这次两种关注没有呈现特别明确的认同方向，保留各自的位置即可。')}
 const extra=grid(s);extra.append(oneReading('过度规律会腻','reg3'),oneReading('标准安全会失去兴趣','epi3'),oneReading('易懂与复杂的平衡','epi4'),oneReading('留意隐藏节拍与层次','reg4'),oneReading('重视整体美感与秩序','reg8'));
 evidenceList(s,['reg1','reg2','reg7','epi1','epi2','reg3','epi3','epi4','reg4','reg8']);renderTaggedQuotes(s,['explore']);sourceLinks(s,[['Graf & Landwehr · PIA 理论','https://doi.org/10.1177/1088868315574978']]);
 const f=chapter(root,'03','音乐在你的日常里做什么','五种功能分别保留原题作答，不把音乐的不同用途合成一种喜爱程度。');
 const uses=[['情绪调节','mf1'],['缓解压力或孤独感','mf2'],['专注或做事','mf3'],['陪伴和共鸣','mf4'],['忆旧','mf5']],useGrid=grid(f,'five-use-grid');uses.forEach(([label,id])=>useGrid.append(oneReading(label,id)));
 const rated=uses.filter(([,id])=>raw(id)!==null).sort((a,b)=>raw(b[1])-raw(a[1]));if(rated.length===5&&raw(rated[0][1])>=4&&raw(rated[0][1])>raw(rated[1][1]))note(f,'在这五条用途里，你最认同「'+rated[0][0]+'」这一条。其他用途也可能在不同时间出现。');else if(rated.length===5&&rated.every(([,id])=>raw(id)<=3))note(f,'这一轮没有特别突出的音乐用途，这不代表音乐不重要。');else if(rated.length<5)note(f,'五条用途尚未完整作答，不做最认可用途判断。');else note(f,'这些用途可能并列，看看上面的具体选择，不硬分唯一主调。');
 renderTaggedQuotes(f,['use','resonance']);evidenceList(f,uses.map(x=>x[1]));sourceLinks(f,[['BMRQ 音乐奖赏研究','https://doi.org/10.1525/mp.2013.31.2.118'],['B-MMR 情绪调节','https://doi.org/10.1525/mp.2012.30.1.97'],['Schäfer 等 · 音乐功能','https://doi.org/10.3389/fpsyg.2013.00511']]);
 const r=chapter(root,'04','身体律动与节拍自评','想跟着动、自己觉得踩得准，以及喜欢快慢声音，是不同体验。');const rg=grid(r);
 rg.append(pairedMetric('动作冲动',m.movement,'这两条关注身体愿不愿意跟着音乐动。'),pairedMetric('节拍把握自评',m.beatSelf,'这是对自己节拍把握的主观认同，不是实际能力。'),oneReading('偏爱快速、密集鼓点','ac3'),oneReading('偏爱安静、慢与留白','ac5'));
 if(yes(raw('ac3'))&&yes(raw('ac5')))note(r,'快速密集与慢静留白都被认同：不同歌曲、不同场景可以有不同用法。');renderTaggedQuotes(r,['movement']);evidenceList(r,['reg5','mot1','reg9','mot2','ac3','ac5']);sourceLinks(r,[['Witek 等 · 律动与动作愉悦','https://doi.org/10.1371/journal.pone.0094446']]);
 const mem=chapter(root,'05','沉浸与音乐记忆','音乐可以让注意聚在声音里，也可以带出过往；这两件事分别读。');const mg=grid(mem);
 mg.append(pairedMetric('注意沉浸',m.immersion,'关注忘记周围、音乐占据注意的感受。'),pairedMetric('音乐忆旧',m.memory,'关注勾起某段时光与旧日回忆的自评。'),oneReading('脑内浮现画面','abs2'),oneReading('2015–2021 年歌曲的重要性','nost1'));
 if(allHigh(['abs1','abs3','nost2','nost3']))note(mem,'你既认可沉浸当下，也认可音乐唤起旧时光；这不要求解释成同一种情绪。');renderTaggedQuotes(mem,['feeling','context']);evidenceList(mem,['abs1','abs2','abs3','nost1','nost2','nost3']);sourceLinks(mem,[['Janata · 音乐自传体记忆','https://doi.org/10.1093/cercor/bhp008'],['Barrett 等 · 音乐怀旧','https://doi.org/10.1037/a0019006']]);
 const sound=chapter(root,'06','声音、角色与文化入口','声学偏好各自独立；虚拟角色故事和合成声音不绑定为固定人格。');const sg=grid(sound);
 sg.append(oneReading('较高音调','ac1'),oneReading('电子、合成音色','ac2'),oneReading('快节奏密集鼓点','ac3'),oneReading('明亮高频','ac4'),oneReading('舒缓安静留白','ac5'),oneReading('虚拟歌手的亲近感','vs1'),pairedMetric('角色叙事',m.story,'关注角色故事与处境想象。'),pairedMetric('虚拟音色',m.timbre,'关注虚拟声音与非人质感。'),oneReading('动漫游戏等的发现入口','list4'),oneReading('日系或 ACG 偏好','list5'),oneReading('制作及细节质感','reg6'));
 renderTaggedQuotes(sound,['identity']);evidenceList(sound,['ac1','ac2','ac3','ac4','ac5','vs1','vs2','vs3','vs4','vs5','list4','list5','reg6']);
 const interview=chapter(root,'07','你自己写下的音乐经历','开放访谈是你提供的具体证据；这段不会被伪装成机器自动理解你的潜意识。');
 const iv=state.interview,pg=grid(interview,'interview-process-summary');pg.append(pairedMetric('情绪接近与整理',m.approach,'原创建议用法三条的频率；完整才计算。'),pairedMetric('暂时转移与切换',m.redirect,'原创建议用法三条的频率；完整才计算。'));
 if(yes(m.approach.value)&&yes(m.redirect.value))note(interview,'过去四周，接近整理与暂时转移在两组用法中都较常出现，具体做法也可能不同。两种做法可以在不同场合切换，不判定哪一个更健康。');
 else if(yes(m.approach.value))note(interview,'你较常提到借音乐辨认、整理与表达当下感受；暂时转移注意也是单独的用法，具体记录可展开看。');
 else if(yes(m.redirect.value))note(interview,'你较常提到用音乐暂时转移注意；具体做法也可能不同，无须把这一用法当作健康或病态的标签。');
 const processEvidence=rep('details',null,'raw-evidence');processEvidence.append(rep('summary','过去四周六条用法 · 查看具体频率'));
 const processList=rep('ul'),frequency=['从未','偶尔','有时','经常','很常见'];
 for(const item of interviewProcess){const value=iv.process[item.id],row=rep('li');row.append(rep('span',item.text),rep('b',valid(value)?frequency[value-1]+'（'+value+'）':'未答'));processList.append(row)}processEvidence.append(processList);interview.append(processEvidence);
 const eventRows=[['那次经历',iv.event.scene],['听前',iv.event.before],['听后',iv.event.after]];
 const chosen=interviewTags.filter(t=>iv.tags.includes(t.id));
 for(const [label,value] of eventRows)if(typeof value==='string'&&value.trim()){const card=rep('blockquote',null,'written-evidence');card.append(rep('b',label),rep('p',value.trim()));interview.append(card)}
 if(chosen.length){const p=rep('p',null,'chosen-tags');p.append(rep('b','你自己标记的用途 '));chosen.forEach(t=>p.append(rep('span',t.name)));interview.append(p);for(const tag of chosen.filter(t=>t.mf&&raw(t.mf)!==null)){const v=raw(tag.mf);note(interview,'「'+tag.name+'」是你为这次事件选择的标签，对应一般用途题在本轮'+rawPhrase(v)+'。'+(yes(v)?'这两条自述方向一致。':no(v)?'单次事件与日常偏好可能不同，保留这份差异。':'两者都值得作为具体情境观察。'))}}
 if(interviewOutcomes.includes(iv.outcome))note(interview,'你自己选择的听后变化：'+iv.outcome+'。');
 let taggedCount=0;
 openItems.forEach(o=>{const v=state.open[o.id];if(typeof v==='string'&&v.trim()){if(openEvidenceTags.some(t=>t.id===state.interview.openTags[o.id]))taggedCount++;else{const c=rep('blockquote',null,'written-evidence');c.append(rep('b',o.label),rep('p',v.trim()));interview.append(c)}}});
 if(taggedCount)note(interview,taggedCount+' 段原话已按你自己的主题标记呈现在相应报告章节。上面未标记的其他原话在这里保留。');
 if(!eventRows.some(x=>typeof x[1]==='string'&&x[1].trim())&&!chosen.length&&!interviewOutcomes.includes(iv.outcome)&&!openItems.some(o=>typeof state.open[o.id]==='string'&&state.open[o.id].trim()))note(interview,'这次没有填写访谈文字或标签。报告仍可使用完整作答的选择题组合，不补写你未提供的经历。');
 sourceLinks(interview,[['B-MMR 相关研究','https://doi.org/10.1525/mp.2012.30.1.97'],['HUMS 相关研究','https://doi.org/10.1111/camh.12109']]);
 const daily=chapter(root,'08','日常自评与听歌情境','这些条目是少量原创日常说法。先看具体作答，再和音乐用途并置；不同领域的相似/差异可以观察，不是相关性、因果、能力或人格类型。');
 const dayGrid=grid(daily,'context-domain-grid');
 const configs=[
 ['感官与新奇体验',[['ss1','新奇刺激'],['ss2','冒险体验'],['ss3','单调会无聊'],['ss4','不喜欢过度刺激']],'新奇、风险、单调和刺激耐受不是同一件事；同时保留每个具体选择。'],
 ['深入思考兴趣',[['nc1','喜欢深入思考'],['nc2','复杂问题想清很愉快'],['nc3','尽量避免费脑'],['nc4','更喜欢简单任务']],'探索性自评，描述相关说法的认同，不能当作智力或认知能力。'],
 ['共情相关自评',[['es_emp1','受他人情绪影响'],['es_emp2','察觉没说出口的感受'],['es_emp3','电影听歌易被感动']],'情绪感染、情感线索注意、艺术感动是这组三类自评。'],
 ['系统化相关自评',[['es_sys1','寻找背后规律'],['es_sys2','留意细节与模式'],['es_sys3','弄清系统机制']],'与共情分别读，不把两者放成互斥类型。'],
 ['明确性偏好',[['nfc1','不喜欢不确定情境'],['nfc2','希望规则答案明确']],'仅记录对两条日常明确性说法的认同。'],
 ['归属需要',[['bel1','归属感的重要性'],['bel2','是否属于群体']],'归属需要与音乐陪伴可能同现，但不能断言其中一个导致另一个。'],
 ['孤独感自评',[['lon1','常感到孤独'],['lon2','缺少可以倾诉的人'],['lon3','有人仍感到疏离']],'自评保留为当前感受，不能诊断心理状态；也不猜测你的音乐使用原因。'],
 ['照护动机自评',[['care1','可爱幼小事物唤起保护'],['care2','主动照顾别人']],'保护感受和实际照顾行为用两种具体回答呈现。']
 ];
 for(const [title,items,caption] of configs)dayGrid.append(contextCard(title,items,caption));
 const contextual=rep('div',null,'context-comparisons');contextual.append(rep('h4','把日常和听歌侧面放在一起'));const cg=grid(contextual,'context-compare-grid');
 const cognitionIds=['nc1','nc2','nc3','nc4'],systemIds=['es_sys1','es_sys2','es_sys3'],empathyIds=['es_emp1','es_emp2','es_emp3'],sensoryIds=['ss1','ss2','ss3','ss4'];
 contextComparison(cg,'思考兴趣 × 声音探索',['思考兴趣',scoredObserved(cognitionIds).value],['探索理解',m.exploration.value],allSignedHigh(cognitionIds)&&allHigh(['reg7','epi1','epi2'])?'你在日常深入思考与音乐探索的具体条目都较认同；两组自述提供相似的兴趣线索，不代表前者造成后者。':'并列查看两种情境的实际读数，不计算相关性。');
 contextComparison(cg,'寻找规律 × 结构组织',['系统化相关自评',scoredObserved(systemIds).value],['结构组织',m.structure.value],allSignedHigh(systemIds)&&allHigh(['reg1','reg2'])?'日常找规律说法与音乐结构偏好在本轮均获得明确认同。可以观察结构变化时哪一处最吸引你。':'两种任务关注点不同，保持独立记录。');
 contextComparison(cg,'共情 × 音乐陪伴',['共情相关自评',scoredObserved(empathyIds).value],['陪伴或共鸣',raw('mf4')],allSignedHigh(empathyIds)&&yes(raw('mf4'))?'你同时较认同这组感受说法与音乐陪伴用途；这里只描述共同出现，不归因个人关系或心理需求。':'音乐陪伴是一条用途选择，不作为共情能力指标。');
 contextComparison(cg,'归属需要 × 音乐陪伴',['归属需要',scoredObserved(['bel1','bel2']).value],['陪伴或共鸣',raw('mf4')],allHigh(['bel1','bel2','mf4'])?'归属需要和音乐陪伴的具体题目在本轮均较认同。它们可共同记录，关系有待具体情境观察。':'不同方向也可以并存。不要据此推断社会缺失。');
 contextComparison(cg,'孤独感 × 音乐缓压',['孤独感自评',scoredObserved(['lon1','lon2','lon3']).value],['缓解压力或孤独感',raw('mf2')],allHigh(['lon1','lon2','lon3','mf2'])?'这些日常感受与音乐缓压用途都被认同。具体的听前/听后变化可以由选填访谈说明，不推断临床状态。':'一条音乐用途不能说明孤独感原因或程度。');
 contextComparison(cg,'新奇刺激 × 律动参与',['感官新奇体验',scoredObserved(sensoryIds).value],['动作冲动',m.movement.value],allSignedHigh(sensoryIds)&&allHigh(['reg5','mot1'])?'新奇刺激和动作参与的具体条目都较认同。你可以比较高刺激场景以及平时安静听歌时的感受。':'感官寻求、律动参与和快速音乐偏好并非同义，分别保留。');
 daily.append(contextual);
 const personal=rep('details',null,'context-comparisons raw-evidence optional-report-depth');personal.append(rep('summary','延伸阅读：五组日常性格说法'));
 note(personal,'原项目题组含少量日常性格描述，但这里仅把两道相反表述和实际答案并列。没有正式人格量表的效度检验，不推断你固定外向、情绪稳定或其他类型。');
 const pp=grid(personal,'context-personality-grid');const traits=[
 ['社交表达',[['bf_ex1','安静少言'],['bf_ex2','外向社交']]],
 ['合作信任',[['bf_ag1','挑剔苛刻'],['bf_ag2','信任合作']]],
 ['做事条理',[['bf_co1','仔细有条理'],['bf_co2','容易拖延']]],
 ['情绪敏感',[['bf_ne1','焦虑情绪起伏'],['bf_ne2','情绪稳定']]],
 ['新体验与想象',[['bf_op1','艺术与新奇兴趣'],['bf_op2','想象创造有限']]]
 ];for(const [title,items] of traits)pp.append(contextCard(title,items,'两条日常说法的实际回应并列保留；不当作正式人格测量。'));
 daily.append(personal);evidenceList(daily,['ss1','ss2','ss3','ss4','nc1','nc2','nc3','nc4','es_emp1','es_emp2','es_emp3','es_sys1','es_sys2','es_sys3','lon1','lon2','lon3','bel1','bel2','care1','care2','nfc1','nfc2','bf_ex1','bf_ex2','bf_ag1','bf_ag2','bf_co1','bf_co2','bf_ne1','bf_ne2','bf_op1','bf_op2'],'核对本区涉及的全部原题');
 const appendix=chapter(root,'09','逐题证据与日常自评','这里保留所有 74 题原始作答，包含聆听集中、反复播放、收藏整理、声音制作、日常人格等。日常人格相关题目为少量原创自评，不是正式 Big Five 量表。');
 const mastery=grid(appendix);mastery.append(oneReading('集中听歌','list1'),oneReading('反复循环','list2'),oneReading('整理收藏','list3'));
 const allEvidence=rep('details',null,'raw-evidence optional-report-depth');allEvidence.append(rep('summary','查看全部逐题原始回应'));for(const sec of sections)evidenceList(allEvidence,sec.items.map(it=>it.id),sec.title.replace(/^\d+\.\s*/, '')+' · '+'已答 '+sec.items.filter(it=>raw(it.id)!==null).length+' 项，共 '+sec.items.length+' 项');appendix.append(allEvidence);
 const legacy=rep('details',null,'raw-evidence');legacy.append(rep('summary','导出兼容：旧版 22 个均值（探索性，不作主报告）'));const oldList=rep('ul');const legacyScores=computeScores();
 for(const [key,ids] of Object.entries(KEYS)){const li=rep('li');li.append(rep('span',(LABELS[key]||key)+' · '+ids.filter(id=>raw(id)!==null).length+'/'+ids.length+' 项'),rep('b',legacyScores[key]===null?'未答':fmt(legacyScores[key])));oldList.append(li)}legacy.append(rep('p','这里只为兼容早期导出保留均值和反向题算法。旧版部分作答的均值只按已答题计算，与主图要求多题组合全部完成不同。异质条目可能被粗略合并，不把它们解读为单一稳定能力或人格。'),oldList);appendix.append(legacy);
 const boundary=rep('section',null,'report-boundary');boundary.append(rep('h3','方法与边界'),rep('p','报告优先展示本轮回应的方向与具体听歌情境，原始数值可在数据细节核对。多题组合必须全部作答才计算等权均值，单题及自报行为分别展示；原始回应刻度不是优劣、人群排名或概率。小量自评题未经过正式量表验证，没有人群常模，不能借单人回答估计信度、相关显著性或得出因果、诊断与潜意识判断。研究作为概念启发，非原量表复刻。'));
 const links=rep('p',null,'source-evidence');for(const [label,url] of [['完整方法','../METHODS.md'],['研究参考','../REFERENCES.md']]){const a=rep('a',label,'return-sticker');a.href=url;links.append(a)}boundary.append(links);methods.append(boundary);
 const finale=rep('section',null,'report-cast-finale');const copy=rep('div');copy.append(rep('h3','今天的收听手记，到这里就好。'),rep('p','不用给自己打分。把想留住的声音、喜欢的瞬间和仍想探索的问题带走，下次听歌再见。'));finale.append(reportArt('cat-v9-deep-report-finale.png',768,512,'report-finale-art'),copy);methods.append(finale);
 // Presentation-only progressive reading: intact evidence elements stay available.
 for(const section of root.querySelectorAll('.report-chapter')){
   const no=section.id.slice(-2);if(!['04','05','06','07','08','09'].includes(no))continue;
   const detail=rep('details',null,'deep-mobile-chapter-body');detail.open=true;
   const heading=section.querySelector('.module-head h3');
   const disclosureLabel=rep('summary','展开本章');detail.append(disclosureLabel);detail.addEventListener('toggle',()=>{disclosureLabel.textContent=detail.open?'收起本章':'展开本章'});
   for(const node of [...section.children].slice(1))detail.append(node);
   section.append(detail);
 }
}

