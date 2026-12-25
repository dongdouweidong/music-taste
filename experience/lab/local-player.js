'use strict';
(()=>{
const $=i=>document.getElementById(i),audio=$('audio'),picker=$('files'),canvas=$('spectrum'),ctx=canvas.getContext('2d'),play=$('play'),seek=$('seek'),vol=$('vol'),status=s=>{$('status').textContent=s};
const MAX=32*1024*1024, AC=window.AudioContext||window.webkitAudioContext,fmt=n=>Number.isFinite(n)?Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0'):'0:00',letter=i=>i?'B':'A';
let entries=[],idx=-1,epoch=0,ac=null,gain=null,analyser=null,src=null,bins=null,wave=null,usingNative=!AC,raf=0,lastTime=null,lastWall=0,vote=null,nowPlaying=false,lastPaint=0,playbackEpoch=0,requestedPlayback=0;
const rec=()=>entries[idx], allowed=()=>entries.length===2 && entries.every(t=>!t.failed && t.duration>=2 && t.heard+.01>=Math.min(8,t.duration*.8));
function updateGate(){
 const ok=allowed();$('votes').hidden=!ok;
 $('gate').textContent=!entries.length?'带来两个不同的片段后，就可以开始比较。':entries.length===1?'现在可以试听这一段。要比较个人偏好，请一次选入两个不同片段。':!ok?'各听约 8 秒（短片段听满八成）。'+entries.map((t,i)=>'片段 '+letter(i)+'：'+(t.failed?'不可播放':!t.duration?'待试听':t.duration<2?'不足 2 秒':Math.min(t.heard,Math.min(8,t.duration*.8)).toFixed(1)+' / '+Math.min(8,t.duration*.8).toFixed(1)+' 秒')).join('；')+'。':'两段均已有有效播放记录，可以留下这一次的偏好。';
 if(!ok){vote=null;$('result').hidden=true}
}
function marks(){[...$('tracks').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===idx)))}
function clock(){const d=audio.duration,t=audio.currentTime||0;seek.disabled=!Number.isFinite(d)||d<=0;seek.max=seek.disabled?1:d;seek.value=t;seek.setAttribute('aria-valuetext',fmt(t)+' / '+fmt(d));$('clock').textContent=fmt(t)+' / '+fmt(d)}
function stopMotion(){cancelAnimationFrame(raf);raf=0;ctx?.clearRect(0,0,canvas.width,canvas.height)}
function draw(ts){
 if(!analyser||audio.paused||audio.ended||document.hidden){stopMotion();return}
 const delay=matchMedia('(prefers-reduced-motion: reduce)').matches?250:50;
 if(ctx&&ts-lastPaint>=delay){lastPaint=ts;analyser.getByteFrequencyData(bins);ctx.clearRect(0,0,512,78);ctx.fillStyle=getComputedStyle(canvas).color;
 for(let i=0;i<32;i++){const lo=Math.min(bins.length-1,Math.floor(Math.pow(bins.length,i/32)-1)),hi=Math.max(lo+1,Math.min(bins.length,Math.floor(Math.pow(bins.length,(i+1)/32))));let a=0;for(let k=lo;k<hi;k++)a=Math.max(a,bins[k]);ctx.fillRect(i*16+1,78-74*a/255,12,74*a/255)}}
 raf=requestAnimationFrame(draw)
}
function addSpan(t,a,b){const spans=t.spans;spans.push([a,b]);spans.sort((x,y)=>x[0]-y[0]);const sorted=[];for(const s of spans){const end=sorted.at(-1);if(end&&s[0]<=end[1]+.02)end[1]=Math.max(end[1],s[1]);else sorted.push(s)}t.spans=sorted;t.heard=sorted.reduce((n,s)=>n+s[1]-s[0],0)}
function heard(){clock();const t=rec();if(document.hidden||!t||t.failed||!nowPlaying||audio.seeking||lastTime===null){lastTime=null;return}const cur=audio.currentTime,wall=performance.now(),delta=cur-lastTime;
 if(delta>0&&delta<=Math.max(.65,(wall-lastWall)/1000*1.3+.12)&&vol.valueAsNumber>0&&t.duration>=2&&t.heard<Math.min(8,t.duration*.8)&&!audio.muted){
 let signal=false;if(analyser&&ac?.state==='running'){analyser.getByteTimeDomainData(wave);signal=wave.some(x=>Math.abs(x-128)>1)}
 if(signal){addSpan(t,lastTime,cur);updateGate()}}
 lastTime=cur;lastWall=wall
}
function setNative(){usingNative=true;vol.max=100;vol.value=Math.min(+vol.value,100);audio.volume=+vol.value/100;$('level').textContent=vol.value+'%';const ticks=document.querySelectorAll('.ticks span');[0,25,50,75,'100%'].forEach((x,i)=>ticks[i].textContent=x);$('meter-note').textContent='当前浏览器只支持普通播放（0–100%）。因无法测量实际信号，本次不开放偏好记录。'}
function setGain(){if(usingNative){audio.volume=Math.min(1,+vol.value/100)}else if(gain){gain.gain.setTargetAtTime(+vol.value/100,ac.currentTime,.015)}$('level').textContent=vol.value+'%';vol.setAttribute('aria-valuetext',vol.value+'%')}
async function graph(){if(usingNative){setNative();return}if(!ac){try{const c=new AC(),a=c.createAnalyser(),g=c.createGain();a.fftSize=2048;a.smoothingTimeConstant=.62;a.connect(g);g.connect(c.destination);src=c.createMediaElementSource(audio);src.connect(a);ac=c;analyser=a;gain=g;bins=new Uint8Array(a.frequencyBinCount);wave=new Uint8Array(a.fftSize);setGain()}catch(e){if(src)throw e;setNative();return}}
 if(ac.state!=='running')await ac.resume();if(ac.state!=='running')throw Error('无法开启音频输出');$('meter-note').textContent='左边是低频，右边是高频。柱高取自当前片段，不是装饰动画。'}
function cancelPlayback(collect=true){if(collect&&!document.hidden)heard();requestedPlayback=0;playbackEpoch++;nowPlaying=false;lastTime=null;audio.pause();stopMotion();play.textContent=audio.ended?'再听一次':'播放'}
function choose(i){cancelPlayback();idx=i;const t=rec();audio.src=t.url;audio.load();play.disabled=false;marks();$('deck').hidden=false;$('song').textContent='片段 '+letter(i)+' · '+t.file.name;clock();updateGate()}
function clear(){epoch++;cancelPlayback(false);idx=-1;audio.removeAttribute('src');audio.load();stopMotion();for(const t of entries)URL.revokeObjectURL(t.url);entries=[];vote=null;picker.value='';$('tracks').replaceChildren();$('deck').hidden=true;$('reset').hidden=true;vol.value=100;setGain();updateGate();for(const b of $('votes').querySelectorAll('button'))b.removeAttribute('aria-pressed')}
async function identical(a,b){if(a.size!==b.size)return false;const size=262144;for(let i=0;i<a.size;i+=size){const [x,y]=await Promise.all([a,b].map(async f=>new Uint8Array(await f.slice(i,i+size).arrayBuffer())));if(!x.every((n,k)=>n===y[k]))return false}return true}
picker.onchange=async()=>{const list=[...picker.files];if(!list.length)return;clear();const gen=epoch;
 if(list.length>2||list.some(f=>f.size<=0||f.size>MAX||!(f.type.startsWith('audio/')||/\.(mp3|m4a|aac|ogg|opus|flac|wav|webm)$/i.test(f.name)))){status('请选择 1–2 个非空音频文件，每份不超过 32 MB。');return}
 try{if(list.length===2&&await identical(list[0],list[1])){if(epoch===gen)status('这两份文件的内容完全相同。请选择两个不同片段，或只选一份试听。');return}
 if(gen!==epoch)return;entries=list.map(file=>({file,url:URL.createObjectURL(file),duration:0,spans:[],heard:0,failed:false}));entries.forEach((t,i)=>{const b=document.createElement('button');b.type='button';b.textContent='片段 '+letter(i)+' · '+t.file.name;b.onclick=()=>{if(idx!==i)choose(i)};$('tracks').append(b)});$('reset').hidden=false;choose(0);status('已在本机载入。点播放开始试听，切换片段会暂停。')}catch(e){if(epoch===gen){clear();status('无法读取本地文件。请重新选择。')}}};
$('reset').onclick=()=>{clear();status('本次试听和记录已清空。')};
play.onclick=async()=>{if(!rec()||document.hidden)return;if(requestedPlayback||!audio.paused){cancelPlayback();return}const gen=epoch,i=idx,t=++playbackEpoch;requestedPlayback=t;play.textContent='取消播放';const valid=()=>!document.hidden&&t===requestedPlayback&&t===playbackEpoch&&gen===epoch&&i===idx;try{if(!valid())return;await graph();if(!valid())return;if(audio.ended)audio.currentTime=0;await audio.play();if(!valid()&&(document.hidden||!requestedPlayback))cancelPlayback(false)}catch(e){if(valid()){status('当前片段无法播放，请检查格式或重新点播放。');cancelPlayback(false)}}};
vol.oninput=setGain;seek.oninput=()=>{if(Number.isFinite(audio.duration)){lastTime=null;audio.currentTime=Math.max(0,Math.min(audio.duration,+seek.value));clock()}};
audio.onloadedmetadata=()=>{const t=rec();if(!t||audio.currentSrc!==t.url)return;t.duration=Number.isFinite(audio.duration)?audio.duration:0;t.failed=!t.duration;clock();updateGate()};
audio.onerror=()=>{const t=rec();if(!t||audio.currentSrc!==t.url)return;t.failed=true;play.disabled=true;status('这份文件没有可用的音频解码器，或文件已损坏；不会产生偏好结论。');updateGate()};
audio.onplaying=()=>{if(document.hidden||!requestedPlayback||requestedPlayback!==playbackEpoch){cancelPlayback(false);return}if(audio.paused)return;nowPlaying=true;lastTime=audio.currentTime;lastWall=performance.now();play.textContent='暂停';if(!raf)draw(performance.now())};audio.onpause=()=>{if(!audio.paused&&!audio.ended)return;if(nowPlaying){cancelPlayback();return}lastTime=null;stopMotion();if(!requestedPlayback)play.textContent=audio.ended?'再听一次':'播放'};audio.onended=()=>{cancelPlayback();clock()};
audio.onseeking=()=>{lastTime=null};audio.onseeked=()=>{lastTime=nowPlaying?audio.currentTime:null;lastWall=performance.now()};audio.ontimeupdate=heard;audio.onwaiting=()=>{nowPlaying=false;lastTime=null};audio.ondurationchange=clock;
$('votes').onclick=e=>{const b=e.target.closest('button');if(!b||!allowed())return;vote=+b.dataset.vote;for(const btn of $('votes').querySelectorAll('button'))btn.setAttribute('aria-pressed',String(btn===b));$('result').textContent=['这次你更想重听片段 A。','这次你更想重听片段 B。','今天这两段，你都愿意再放一次。','这次两段没有分出高下。'][vote];$('result').hidden=false};
document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelPlayback(false)});
window.addEventListener('pagehide',()=>{clear()});if(usingNative)setNative();updateGate()
})();
