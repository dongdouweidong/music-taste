/* Multivariate acoustic collection model: no preference labels or external norms. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.PortraitModel=api;})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const KEYS=['spectral_centroid_hz','spectral_flatness','dynamic_range_db','spectral_event_rate_per_sec','pulse_clarity'];
const logKeys=new Set([KEYS[0],KEYS[2],KEYS[3]]);
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const avg=a=>a.reduce((s,x)=>s+x,0)/a.length;
const median=a=>{const b=a.slice().sort((x,y)=>x-y),n=b.length;return n%2?b[(n-1)/2]:b[n/2-1]/2+b[n/2]/2};
const quant=(a,p)=>{const b=a.slice().sort((x,y)=>x-y),i=(b.length-1)*p,j=Math.floor(i);return b[j]+(b[Math.min(b.length-1,j+1)]-b[j])*(i-j)};
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const cmp=(a,b)=>a<b?-1:a>b?1:0;
const sameSign=(x,y)=>Math.sign(x)===Math.sign(y);
function metadata(songs){
 const counts=new Map();let known=0;
 for(const song of songs){const a=[...new Set(song.artists||[])].filter(x=>typeof x==='string'&&x.length);if(!a.length)continue;known++;for(const name of a)counts.set(name,(counts.get(name)||0)+1/a.length);}
 const shares=known?[...counts.values()].map(x=>x/known):[],hhi=shares.reduce((s,x)=>s+x*x,0);
 return {known,total:songs.length,artists:counts.size,simpson:known?1/hhi:null,entropyEffective:known?Math.exp(-shares.reduce((s,x)=>s+x*Math.log(x),0)):null,hhi:known?hhi:null,largest:known?shares.reduce((s,x)=>Math.max(s,x),0):null};
}
function groups(rows){
 const parent=new Map(),find=x=>{let r=x;while(parent.get(r)!==r)r=parent.get(r);while(parent.get(x)!==x){const q=parent.get(x);parent.set(x,r);x=q}return r};
 const counts=new Map();
 for(const r of rows){for(const name of r.artists){if(!parent.has(name))parent.set(name,name);counts.set(name,(counts.get(name)||0)+1/r.artists.length);}
  for(let i=1;i<r.artists.length;i++){const a=find(r.artists[0]),b=find(r.artists[i]);if(a!==b)parent.set(b,a);}}
 const comp=new Map();let sw=0,sw2=0;
 for(const r of rows){r.w=r.artists.reduce((s,a)=>s+1/r.artists.length/counts.get(a),0);sw+=r.w;sw2+=r.w*r.w;const key=find(r.artists[0]);if(!comp.has(key))comp.set(key,[]);comp.get(key).push(r);}
 const components=[...comp.values()].map(rs=>({rows:rs,w:rs.reduce((s,r)=>s+r.w,0)})).sort((a,b)=>b.w-a.w||cmp(a.rows[0].id,b.rows[0].id));
 return {components,artists:counts.size,nEff:sw*sw/sw2,largest:components[0]?.w/sw||0};
}
function weightedMedian(values,weights){
  const pairs=values.map((x,i)=>({x,w:weights[i]})).sort((a,b)=>a.x-b.x);
  const total=pairs.reduce((s,p)=>s+p.w,0),half=total/2,tol=16*Number.EPSILON*total;let cumulative=0;
  for(let i=0;i<pairs.length;i++){
    cumulative+=pairs[i].w;
    if(cumulative>half+tol)return pairs[i].x;
    if(Math.abs(cumulative-half)<=tol)return i+1<pairs.length?pairs[i].x/2+pairs[i+1].x/2:pairs[i].x;
  }
  return pairs[pairs.length-1].x;
}
function prep(rows,d){
 const rules=[];
 for(let j=0;j<d;j++){
  const xs=rows.map(r=>r.x[j]),ws=rows.map(r=>r.w),m=weightedMedian(xs,ws),mad=weightedMedian(xs.map(x=>Math.abs(x-m)),ws),absMax=xs.reduce((s,x)=>Math.max(s,Math.abs(x-m)),0);
  if(!Number.isFinite(absMax)||absMax===0)return null;
  const robustScale=1.4826*mad,scale=robustScale>0?robustScale:absMax;
  let clipped=0;for(const r of rows){let z=(r.x[j]-m)/scale;if(robustScale>0&&Math.abs(z)>6){z=Math.sign(z)*6;clipped++;}r.z??=[];r.z[j]=z;}
  rules.push({median:m,mad,scale,clipped});
 }
 return rules;
}
function empty(d){return {n:0,w:0,w2:0,s:Array(d).fill(0),ss:Array.from({length:d},()=>Array(d).fill(0))};}
function moments(rows,d,balanced=true){const m=empty(d);for(const r of rows){const w=balanced?r.w:1;m.n++;m.w+=w;m.w2+=w*w;for(let j=0;j<d;j++){m.s[j]+=w*r.z[j];for(let k=0;k<=j;k++)m.ss[j][k]+=w*r.z[j]*r.z[k];}}return m;}
function add(out,m,k=1){out.n+=k*m.n;out.w+=k*m.w;out.w2+=k*m.w2;for(let j=0;j<out.s.length;j++){out.s[j]+=k*m.s[j];for(let i=0;i<=j;i++)out.ss[j][i]+=k*m.ss[j][i];}return out;}
function eigen(A){
 const n=A.length,M=A.map(r=>r.slice()),V=Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>i===j?1:0));
 for(let iter=0;iter<100*n*n;iter++){
  let p=0,q=1,max=0;for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(M[i][j])>max){max=Math.abs(M[i][j]);p=i;q=j;}
  if(max<1e-12)break;
  const phi=0.5*Math.atan2(2*M[p][q],M[q][q]-M[p][p]),c=Math.cos(phi),s=Math.sin(phi);
  const app=M[p][p],aqq=M[q][q],apq=M[p][q];
  M[p][p]=c*c*app-2*s*c*apq+s*s*aqq;M[q][q]=s*s*app+2*s*c*apq+c*c*aqq;M[p][q]=M[q][p]=0;
  for(let k=0;k<n;k++)if(k!==p&&k!==q){const a=M[k][p],b=M[k][q];M[k][p]=M[p][k]=c*a-s*b;M[k][q]=M[q][k]=s*a+c*b;}
  for(let k=0;k<n;k++){const a=V[k][p],b=V[k][q];V[k][p]=c*a-s*b;V[k][q]=s*a+c*b;}
 }
 return Array.from({length:n},(_,i)=>({value:Math.max(0,M[i][i]),v:V.map(r=>r[i])})).sort((a,b)=>b.value-a.value).map(e=>{let k=0;for(let i=1;i<n;i++)if(Math.abs(e.v[i])>Math.abs(e.v[k]))k=i;if(e.v[k]<0)e.v=e.v.map(x=>-x);return e;});
}
function fit(m){
 const d=m.s.length;if(m.n<d+2||m.w<=0)return null;
 const mu=m.s.map(x=>x/m.w),sd=mu.map((x,j)=>Math.sqrt(Math.max(0,m.ss[j][j]/m.w-x*x)));
 if(sd.some(x=>!(x>1e-9)||!Number.isFinite(x)))return null;
 const R=Array.from({length:d},(_,j)=>Array.from({length:d},(_,i)=>i===j?1:clamp((m.ss[Math.max(i,j)][Math.min(i,j)]/m.w-mu[i]*mu[j])/(sd[i]*sd[j]),-1,1)));
 const E=eigen(R),nEff=m.w*m.w/m.w2,lambda=Math.min(.5,d/(nEff+d));
 const inv=Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>E.reduce((s,e)=>s+e.v[i]*e.v[j]/((1-lambda)*e.value+lambda),0)));
 const partial=Array.from({length:d},(_,i)=>Array.from({length:d},(_,j)=>i===j?1:clamp(-inv[i][j]/Math.sqrt(inv[i][i]*inv[j][j]),-1,1)));
 return {mu,sd,R,E,nEff,lambda,inv,partial};
}
function project(f,r){const z=r.z.map((x,j)=>(x-f.mu[j])/f.sd[j]);return {x:dot(z,f.E[0].v),y:dot(z,f.E[1].v),d2:Math.max(0,dot(z,f.inv.map(v=>dot(v,z))))};}
function combos(keys){const out=[];for(let b=1;b<(1<<keys.length);b++){const a=keys.filter((_,i)=>b&(1<<i));if(a.length>=3)out.push(a)}return out.sort((a,b)=>b.length-a.length||cmp(a.map(x=>KEYS.indexOf(x)).join(''),b.map(x=>KEYS.indexOf(x)).join('')));}
function rng(){let x=0x739c1ae3;return()=>{x=(Math.imul(x,1664525)+1013904223)>>>0;return x/4294967296};}
function shrink(rows,f,axisUnstable){
 const by=new Map();for(const r of rows)if(r.artists.length===1){const name=r.artists[0];if(!by.has(name))by.set(name,[]);by.get(name).push(project(f,r).x);}
 const gs=[...by].filter(([,x])=>x.length>=2).map(([name,x])=>{const mean=avg(x);return {name,n:x.length,mean,ss:x.reduce((s,v)=>s+(v-mean)**2,0)}});
 const n=gs.reduce((s,g)=>s+g.n,0),g=gs.length;if(axisUnstable)return {available:false,n,g,reason:'axis_unstable'};if(g<8||n<20)return {available:false,n,g,reason:'insufficient_groups'};
 const grand=avg(gs.map(x=>x.mean)),sigma2=gs.reduce((s,x)=>s+x.ss,0)/(n-g),meanVar=gs.reduce((s,x)=>s+(x.mean-grand)**2,0)/(g-1);
 const tau2=Math.max(0,meanVar-avg(gs.map(x=>sigma2/x.n)));
 const estimates=gs.map(x=>{const den=tau2+sigma2/x.n,weight=den>0?tau2/den:0;return {name:x.name,n:x.n,raw:x.mean,estimate:grand+weight*(x.mean-grand),weight};}).sort((a,b)=>Math.abs(b.raw-grand)-Math.abs(a.raw-grand)||cmp(a.name,b.name));
 return {available:true,n,g,grand,sigma2,tau2,estimates:estimates.slice(0,4)};
}
function model(songs,entries){
 const meta=metadata(songs),songBy=new Map(songs.map(s=>[s.id,s]));
 const values=new Map(),coverage={};for(const k of KEYS){const entry=entries.find(e=>e.metric?.key===k&&(e.metric.group==='other'||e.metric.group==='modern'));const m=new Map();for(const o of entry?.observations||[]){if(Number.isFinite(o.v)&&o.v>=0)m.set(o.id,logKeys.has(k)?Math.log1p(o.v):o.v);}values.set(k,m);coverage[k]=m.size;}
 const available=KEYS.filter(k=>values.get(k).size>=20);
 let selection=null,bestN=0,bestArtists=0,bestEff=0;
 for(const keys of combos(available)){
  const complete=songs.filter(s=>keys.every(k=>values.get(k).has(s.id)));
  const rows=complete.filter(s=>s.artists&&s.artists.size).map(s=>({id:s.id,name:s.name,artists:[...s.artists].sort(cmp),x:keys.map(k=>values.get(k).get(s.id))})).sort((a,b)=>cmp(a.id,b.id));
  bestN=Math.max(bestN,rows.length);if(rows.length<Math.max(20,5*keys.length))continue;
  const info=groups(rows);bestArtists=Math.max(bestArtists,info.artists);bestEff=Math.max(bestEff,info.nEff);
  if(info.artists<8||info.nEff<Math.max(12,3*keys.length))continue;
  const rules=prep(rows,keys.length);if(!rules)continue;
  const d=keys.length,ms=info.components.map(c=>moments(c.rows,d)),total=ms.reduce((s,m)=>add(s,m),empty(d)),f=fit(total);
  if(!f)continue;selection={keys,complete,rows,info,rules,ms,total,f};break;
 }
 if(!selection)return {available:false,meta,coverage,bestN,bestArtists,bestEff,reason:'insufficient'};
 const {keys,complete,rows,info,rules,ms,total,f}=selection,d=keys.length;
 let strongest={i:0,j:1,r:f.R[0][1],partial:f.partial[0][1]};for(let i=0;i<d;i++)for(let j=i+1;j<d;j++)if(Math.abs(f.partial[i][j])>Math.abs(strongest.partial))strongest={i,j,r:f.R[i][j],partial:f.partial[i][j]};
 const main=f.E[0].v,unweighted=fit(moments(rows,d,false)),largestOut=fit(ms.slice(1).reduce((s,m)=>add(s,m),empty(d)));
 const sens=o=>o?{cosine:Math.abs(dot(main,o.E[0].v)),partial:o.partial[strongest.i][strongest.j],r:o.R[strongest.i][strongest.j],axisShare:o.E[0].value/d}:null;
 const sensitivity={unweighted:sens(unweighted),leaveLargest:sens(largestOut)};
 const intervals={available:false,replicates:0,attempted:0};
 const repTarget=Math.min(1000,Math.floor(1800000/ms.length));
 if(ms.length>=8&&info.largest<.4&&repTarget>=200){
  const rand=rng(),partials=[],correlations=[],shares=[],cosines=[];
  for(let rep=0;rep<repTarget;rep++){
   const counts=new Uint32Array(ms.length);for(let j=0;j<ms.length;j++)counts[Math.floor(rand()*ms.length)]++;
   const m=empty(d);for(let j=0;j<ms.length;j++)if(counts[j])add(m,ms[j],counts[j]);
   const b=fit(m);if(!b)continue;
   partials.push(b.partial[strongest.i][strongest.j]);correlations.push(b.R[strongest.i][strongest.j]);shares.push(b.E[0].value/d);cosines.push(Math.abs(dot(main,b.E[0].v)));
  }
  intervals.attempted=repTarget;intervals.replicates=partials.length;
  if(partials.length>=.8*repTarget){intervals.available=true;const ci=a=>[quant(a,.025),quant(a,.975)];intervals.partial=ci(partials);intervals.r=ci(correlations);intervals.share=ci(shares);intervals.cosine=ci(cosines);intervals.signAgreement=partials.filter(x=>sameSign(x,strongest.partial)).length/partials.length;}
 }
 const scope={totalSongs:songs.length,jointValid:complete.length,modeledKnownArtists:rows.length,fraction:rows.length/songs.length,lowCoverage:rows.length/songs.length<.5,lowCoverageRule:'descriptive_display_heuristic_lt_0.5',representativenessEstablished:false};
 const direction=x=>x==null?null:x>0?'positive':x<0?'negative':'zero';
 const sensitivityDirections={balanced:direction(strongest.partial),unweighted:direction(sensitivity.unweighted?.partial),leaveLargest:direction(sensitivity.leaveLargest?.partial)};
 const flip=d=>d!==null&&d!=='zero'&&sensitivityDirections.balanced!=='zero'&&d!==sensitivityDirections.balanced;
 const weightSensitive=flip(sensitivityDirections.unweighted)||flip(sensitivityDirections.leaveLargest);
 const bootstrapStable=intervals.available&&(intervals.partial[0]>0||intervals.partial[1]<0)&&intervals.signAgreement>=.85;
 const interpretationStatus=weightSensitive?'weight_or_group_sensitive':bootstrapStable?'conditional_resampling_consistent':'uncertain';
 const axisUnstable=(f.E[0].value-f.E[1].value)/d<.07||!intervals.available||intervals.cosine[0]<.75;
 const points=rows.map(r=>({...project(f,r),id:r.id,name:r.name})),sorted=points.slice().sort((a,b)=>a.d2-b.d2||cmp(a.id,b.id));
 const central=sorted[0],distant=sorted[sorted.length-1],show=points.length<=200?points:Array.from({length:198},(_,i)=>points[Math.round(i*(points.length-1)/197)]);
 const drawn=new Map([...show,central,distant].map(x=>[x.id,x]));
 return {available:true,meta,coverage,keys,complete:complete.length,n:rows.length,unknownExcluded:complete.length-rows.length,artists:info.artists,
  components:ms.length,largest:info.largest,nEff:f.nEff,lambda:f.lambda,rules,
  share:f.E.map(e=>e.value/d),axes:f.E.map(e=>e.v),strongest:{...strongest,keys:[keys[strongest.i],keys[strongest.j]]},
  scope,sensitivity,sensitivityDirections,bootstrapStable,interpretationStatus,intervals,axisUnstable,
  central,distant,points:[...drawn.values()],drawTotal:points.length,shrink:shrink(rows,f,axisUnstable)};
}
return {model,metadata,eigen,fit,moments,groups,prep,weightedMedian,KEYS};
});

