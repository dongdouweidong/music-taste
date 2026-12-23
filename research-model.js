/* Bayesian paired-rating model; no fetch, storage, population prediction or medical inference. */
(function(root,factory){
  const api=factory();
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.MeowResearchModel=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const VERSION='meow-listen-lab-v2', GRID_MAX=12, STEP=.05;
const KEYS=['motif','timing'], AXES=['liking','interest'];
const LABEL={motif:'乐句结构变化',timing:'节奏位置变化',liking:'喜欢',interest:'探索兴趣'};
const PAIRS=KEYS.flatMap((contrast,i)=>Array.from({length:3},(_,j)=>({contrast,pair:(i?'R':'M')+(j+1)})));
const softplus=x=>Math.max(x,0)+Math.log1p(Math.exp(-Math.abs(x)));
const sigmoid=x=>x>=0?1/(1+Math.exp(-x)):Math.exp(x)/(1+Math.exp(x));
const ll=(choice,eta)=>-softplus(choice?-eta:eta);
const score=x=>Number.isInteger(x)&&x>=1&&x<=5;
const usable=(r,k)=>r&&r.listenedComplete===true&&r.skipped!==true&&AXES.every(a=>score(r[a]));
const clamp=x=>Math.min(1,Math.max(0,x));
function getRows(snapshot,axis){
  if(!AXES.includes(axis)||!snapshot||snapshot.instrument!==VERSION||!Array.isArray(snapshot.order)||snapshot.order.length!==12||new Set(snapshot.order).size!==12||!PAIRS.every(({pair})=>snapshot.order.includes(pair+'a')&&snapshot.order.includes(pair+'b')))return null;
  const rows=[], counts={motif:{used:0,ties:0,missing:0},timing:{used:0,ties:0,missing:0}};
  for(const {pair,contrast} of PAIRS){
    const a=snapshot.ratings?.[pair+'a'],b=snapshot.ratings?.[pair+'b'],c=counts[contrast];
    if(!usable(a,axis)||!usable(b,axis)){c.missing++;continue}
    if(a[axis]===b[axis]){c.ties++;continue}
    c.used++;rows.push({pair,contrast,y:Number(b[axis]>a[axis]),order:snapshot.order.indexOf(pair+'b')>snapshot.order.indexOf(pair+'a')?1:-1});
  }
  return {rows,counts};
}
const grid=(limit,step)=>Array.from({length:Math.round(2*limit/step)+1},(_,i)=>-limit+i*step);
function summarize(vals,weights){
  const sum=weights.reduce((a,b)=>a+b,0);
  const normalized=weights.map(w=>w/sum);
  let cum=0,quant=[],mean=0,positive=0,j=0;
  const targets=[.025,.5,.975];
  for(let i=0;i<vals.length;i++){
    const p=normalized[i];mean+=p*vals[i];if(vals[i]>1e-9)positive+=p;else if(Math.abs(vals[i])<=1e-9)positive+=p*.5;
    const prior=cum;cum+=p;
    while(j<3&&cum>=targets[j]){ // interpolate inside grid cell
      quant.push(vals[i]+((targets[j]-prior)/p-.5)*(vals[1]-vals[0]));j++;
    }
  }
  return {mean,low:quant[0],median:quant[1],high:quant[2],positive:clamp(positive),edge:normalized[0]+normalized.at(-1)};
}
/* Conditional on shared order coefficient d, belief in two feature coefficients factorizes.
 * The exact three-dimensional grid weights factor into exp(-d²/(2s_d²)) * W_m(d, beta_m)*W_t(d,beta_t).
 * Integrating each conditional factor and then summing d yields the joint marginals without allocating a cube.
 */
function fit(rows,{prior=1,orderPrior=.5,step=STEP,limit=GRID_MAX,held=null}={}){
  if(!Array.isArray(rows)||rows.some(r=>!KEYS.includes(r?.contrast)||![0,1].includes(r.y)||![-1,1].includes(r.order)))throw new TypeError('Invalid paired data');
  if(!Number.isFinite(prior)||prior<=0||prior>2||!Number.isFinite(orderPrior)||orderPrior<=0||orderPrior>2||!Number.isFinite(step)||step<.005||step>.25||!Number.isFinite(limit)||limit<6||limit>24)throw new RangeError('Grid options');
  const G=grid(limit,step),D=grid(Math.max(6,6*orderPrior),step),n=G.length;
  const pri=G.map(b=>-b*b/(2*prior*prior));
  const subs=KEYS.map(k=>rows.filter(r=>r.contrast===k)), m=[new Float64Array(n),new Float64Array(n)],md=new Float64Array(D.length);
  const weights=[new Float64Array(n),new Float64Array(n)];
  let predNum=0,total=0;
  for(let di=0;di<D.length;di++){
    const d=D[di],dp=Math.exp(-d*d/(2*orderPrior*orderPrior));
    let sums=[0,0], predicted=[0,0];
    for(let k=0;k<2;k++){
      const sub=subs[k],w=weights[k];let sum=0,pred=0;
      for(let bi=0;bi<n;bi++){
        const b=G[bi];let log=pri[bi];for(const r of sub)log+=ll(r.y,b+d*r.order);
        const a=Math.exp(log);w[bi]=a;sum+=a;if(held?.contrast===KEYS[k])pred+=a*sigmoid(b+d*held.order);
      }
      sums[k]=sum;predicted[k]=pred;
    }
    const mass=dp*sums[0]*sums[1];md[di]=mass;total+=mass;
    if(held){const k=KEYS.indexOf(held.contrast);predNum+=dp*predicted[k]*sums[1-k]}
    for(let bi=0;bi<n;bi++){m[0][bi]+=dp*weights[0][bi]*sums[1];m[1][bi]+=dp*weights[1][bi]*sums[0]}
  }
  if(!(total>0&&Number.isFinite(total)))throw new RangeError('Numerical integration failed');
  const out={prior,orderPrior,step,limit,order:summarize(D,md),predicted:held?clamp(predNum/total):null,features:{}};
  for(let k=0;k<2;k++)out.features[KEYS[k]]=subs[k].length?summarize(G,m[k]):null;
  return out;
}
function evaluate(snapshot,axis){
  const data=getRows(snapshot,axis);if(!data)return null;
  const {rows,counts}=data;
  if(!rows.length)return {...data,primary:null,sensitivity:null,validation:null};
  const primary=fit(rows),narrow=fit(rows,{prior:.5}),wide=fit(rows,{prior:2});
  let validation=null;
  if(rows.length>=4&&KEYS.every(k=>counts[k].used>=2)){
    const preds=rows.map((r,i)=>({pair:r.pair,y:r.y,p:fit(rows.filter((_,j)=>i!==j),{held:r}).predicted}));
    validation={n:preds.length,brier:preds.reduce((sum,q)=>sum+(q.p-q.y)**2,0)/preds.length,baseline:.25,predictions:preds};
  }
  return {...data,primary,sensitivity:{narrow,wide},validation};
}
const el=(tag,txt,cls)=>{const n=document.createElement(tag);if(txt!==null&&txt!==undefined)n.textContent=String(txt);if(cls)n.className=cls;return n;};
const pct=x=>Math.round(x*100)+'%';
const num=x=>Math.abs(x)<.005?'0.00':(x>0?'+':'')+x.toFixed(2);
function featureCard(key,result){
  const c=result.counts[key],s=result.primary?.features[key];
  const n=el('div',null,'rm-feature');
  n.append(el('h5',LABEL[key]),el('p',c.used+' 对有差异评分 · '+c.ties+' 对平分 · '+c.missing+' 对缺失','rm-quiet'));
  if(!s){n.append(el('p','暂无可用于此维度的方向比较。平分没有被当作负偏好。','rm-status'));return n}
  const priorChecks=[result.sensitivity.narrow.features[key],result.sensitivity.wide.features[key]];
  const dir=Math.abs(s.positive-.5)<.005?'两版接近':s.positive>.5?'变化版（证据偏向）':'基准版（证据偏向）';
  n.append(el('p','这轮材料中的倾向：'+dir+'，仍须复验。','rm-main'));
  const chart=el('div',null,'rm-ci'),svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 260 48');svg.setAttribute('role','img');svg.setAttribute('aria-label','后验中位数 '+num(s.median)+'，95%可信区间 '+num(s.low)+' 到 '+num(s.high)+'；零为无方向');
  const bound=Math.max(2,Math.ceil(Math.max(Math.abs(s.low),Math.abs(s.high))));const cx=x=>20+220*(x+bound)/(2*bound);
  function line(x1,y1,x2,y2,cl){let z=document.createElementNS(svg.namespaceURI,'line');for(const [k,v] of Object.entries({x1,y1,x2,y2,class:cl}))z.setAttribute(k,v);return z}
  function txt(x,y,t){let z=document.createElementNS(svg.namespaceURI,'text');z.setAttribute('x',x);z.setAttribute('y',y);z.setAttribute('text-anchor','middle');z.textContent=t;return z}
  svg.append(line(20,19,240,19,'rm-track'),line(cx(0),4,cx(0),32,'rm-zero'),line(cx(s.low),19,cx(s.high),19,'rm-range'));
  const dot=document.createElementNS(svg.namespaceURI,'circle');dot.setAttribute('cx',cx(s.median));dot.setAttribute('cy',19);dot.setAttribute('r',5);dot.setAttribute('class','rm-dot');
  svg.append(dot,txt(24,44,'−'+bound),txt(130,44,'0'),txt(236,44,'+'+bound));chart.append(svg);
  const stat=el('div',null,'rm-stat');stat.append(el('b',pct(s.positive)),el('span','后验中 β > 0 的概率'));
  n.append(chart,stat,el('p','中位数 β = '+num(s.median)+'；95% 可信区间 ['+num(s.low)+', '+num(s.high)+']','rm-quiet'));
  n.append(el('p','先验敏感性（β标准差 0.5 / 1 / 2）：'+pct(priorChecks[0].positive)+' / '+pct(s.positive)+' / '+pct(priorChecks[1].positive),'rm-quiet'));
  n.append(el('p',s.low<=0&&s.high>=0?'可信区间跨零：本轮还不能分清稳定的方向。':'本轮区间不跨零，但只有最多三组模板，仍不能推广到其他音乐。','rm-status'));
  return n;
}
function diagram(){
  const d=el('div',null,'rm-map');
  for(const [cls,title,desc] of [
    ['observed','● 已观察：声音与评分','相同模板两种排列；已完成评分，随机的预定顺序。收藏是正例观察，没有未收藏对照。'],
    ['testable','◇ 当前可估：个人偏好参数','配对评分方向，两个特征系数与一个顺序干扰系数；仅对本轮合成材料。'],
    ['unknown','○ 待检验：心理、演化与人格','奖赏／预测、感知运动同步、社会联结等竞争假说；群体回归、独立人格标签和留出验证仍未完成。']
  ]){const box=el('div',null,'rm-map-node '+cls);box.append(el('strong',title),el('p',desc));d.append(box)}
  return d;
}
function mount(host,raw){
  if(!host?.replaceChildren||typeof document==='undefined')return false;
  const snapshot=rootSnapshot(raw);
  if(!snapshot||snapshot.phase!=='result')return false;
  const wrap=el('details',null,'rm-wrap');
  const head=el('summary',null,'rm-head');head.append(el('span','研究模型与证据'),el('small','看你的偏好怎样从实验中浮现'));wrap.append(head);
  let drawn=false;
  function draw(){
    if(drawn||!wrap.open)return;drawn=true;
    const body=el('div',null,'rm-body');
    body.append(el('p','把两组评分方向放进同一个贝叶斯配对模型，检验乐句与节奏的变化是否更吸引你。当前的证据只针对这些合成片段；没有群体常模、人格预测或进化起源结论。下图是证据流程，不是已估计的因果图。','rm-intro'),diagram());
    for(const axis of AXES){
      const r=evaluate(snapshot,axis),block=el('div',null,'rm-axis');
      block.append(el('h4',LABEL[axis]+' · 本轮推断'),el('p','有效 '+r.rows.length+'/6 对；分母仅含两段试听完整且评分不同的配对。','rm-quiet'));
      const cards=el('div',null,'rm-cards');for(const k of KEYS)cards.append(featureCard(k,r));
      block.append(cards);
      if(r.primary){const s=r.primary.order;block.append(el('p','共享顺序系数（预定后播 +1 / 先播 −1）：后验中位数 '+num(s.median)+'；95% 区间 ['+num(s.low)+', '+num(s.high)+']。顺序不是实际复听日志。','rm-quiet'));}
      if(r.validation){block.append(el('p','模型内部校验（不是你的表现）：Brier='+r.validation.brier.toFixed(3)+'；固定 50% 基线 0.250（模型预测误差越小越好，不评价个人），共 '+r.validation.n+' 组。样本极少，仅作内部检验。','rm-status'))}
      else block.append(el('p','至少两类各有两组有效对比，才计算逐对留出预测；目前不满足。','rm-quiet'));
      body.append(block);
    }
    const math=el('details',null,'rm-math');math.append(el('summary','模型、先验、证据限制'),el('p','y = 1 表示变化版评分较高，y = 0 表示基准版较高。平分与缺失分开计数，不纳入条件方向似然。logit P(y=1)=β_structure·I结构 + β_timing·I节奏 + δ·order。两个 β~N(0,1²)，δ~N(0,0.5²)，并将β先验标准差改为0.5和2复算。零不是一类人格。'),el('p','三组结构模板、三组节奏模板限制了可识别性。不同模板共享系数是本轮模型假设；没有参与者群体、模板方差或潜变量的估计。评分差只决定方向，不代表大小。先验、缺失与播放习惯可能影响结果。每个轴拟合独立模型，不作联合显著性或诊断。'),el('p','理论证据：2015年Greenberg等发现共情可增加部分音乐偏好模型的解释量；其表2首样本温和音乐 multiple R 由0.14升至0.15。音乐偏好与人格的关联来自人群研究，并非本站可直接反推。Witek等发现切分程度与律动愉悦可呈倒U形；本轮两种时序并不能验证该形状。更多内容与参考资料见 RESEARCH-MODEL.md。'));
    const link=el('a','研究模型说明与原始论文链接','rm-link');link.href='../RESEARCH-MODEL.md';math.append(link);body.append(math);
    wrap.append(body);
  }
  wrap.addEventListener('toggle',draw);
  host.replaceChildren(wrap);return true;
}
function rootSnapshot(raw){
  const lab=typeof globalThis!=='undefined'?globalThis.MusicListeningLab:null;
  return lab&&typeof lab.sanitizeSnapshot==='function'?lab.sanitizeSnapshot(raw):null;
}
return {VERSION,getRows,fit,evaluate,mount};
});
