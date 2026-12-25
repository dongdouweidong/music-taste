(()=>{"use strict";
const KEY="neko_experience_interview_v1", SCHEMA="neko.interview.v1";
const items=[["p1","放松或舒缓"],["p2","调动精力"],["p3","帮助自己专注"],["p4","陪伴某种情绪"],["p5","探索没听过的音乐"],["p6","与别人一起听或交流"]];
const freq=["从不","很少","少数时候","约一半时候","多数时候","几乎每次"];
const tagList=["放松","提振精神","情绪陪伴","专注","探索","运动","社交","回忆"];
const fields=[["scene","当时的场景"],["before","听之前的感受"],["after","听之后的感受"],["outcome","整体变化"],["open1","反复听的歌或片段"],["open2","改变听歌习惯的场合"]];
const outcomes=["更平静","更有精神","更能专注","情绪更强烈","没明显变化","其他或说不清"];
const $=id=>document.getElementById(id), now=()=>new Date().toISOString();
const clean=(v,n=3000)=>typeof v==="string"?v.trim().slice(0,n):"";
function blank(){return {id:(globalThis.crypto?.randomUUID?.()||"local-"+Date.now()+"-"+Math.random().toString(36).slice(2)),createdAt:now(),process:{},event:{scene:"",before:"",after:""},tags:[],outcome:"",open:{open1:"",open2:""}}}
function sanitize(raw){if(!raw||typeof raw!=="object")return null;const d=blank();d.id=clean(raw.id,100)||d.id;d.createdAt=clean(raw.createdAt,50)||d.createdAt;
for(const [k] of items){const v=raw.process?.[k];if(Number.isInteger(v)&&v>=0&&v<=5)d.process[k]=v}
for(const k of ["scene","before","after"])d.event[k]=clean(raw.event?.[k],1000);
d.tags=tagList.filter(t=>Array.isArray(raw.tags)&&raw.tags.includes(t));d.outcome=outcomes.includes(raw.outcome)?raw.outcome:"";for(const k of ["open1","open2"])d.open[k]=clean(raw.open?.[k]);return d}
function summarize(d){let count=Object.keys(d.process).length, observations=[];
for(const [k,label] of items){if(d.process[k]!=null)observations.push({text:"你说最近"+freq[d.process[k]]+"用音乐来"+label+"。",evidence_ids:["process."+k]})}
if(d.tags.length)observations.push({text:"这次经历中，你自己选择了："+d.tags.join("、")+"。",evidence_ids:["tags"]});
if(d.outcome)observations.push({text:"你记录的整体变化是："+d.outcome+"。",evidence_ids:["outcome"]});
if(d.event.before&&d.event.after)observations.push({text:"你记录了听歌前后的感受：“"+d.event.before+"” → “"+d.event.after+"”。",evidence_ids:["event.before","event.after"]});else if(d.event.before)observations.push({text:"你记录的听歌前感受：“"+d.event.before+"”。",evidence_ids:["event.before"]});else if(d.event.after)observations.push({text:"你记录的听歌后感受：“"+d.event.after+"”。",evidence_ids:["event.after"]});
if(d.event.scene)observations.push({text:"这次听歌发生在你描述的场景：“"+d.event.scene+"”。",evidence_ids:["event.scene"]});
for(const k of ["open1","open2"])if(d.open[k])observations.push({text:(k==="open1"?"你记下的歌曲或片段":"你记下的习惯变化")+"：“"+d.open[k]+"”。",evidence_ids:["open."+k]});
const written=Object.values(d.event).filter(Boolean).length+Object.values(d.open).filter(Boolean).length;
return {schema:"neko.experience.result.v1",kind:"interview",instance_id:d.id,instrument:"neko_interview_v1",created_at:d.createdAt,reported_at:now(),status:count===6&&written===5&&d.outcome?"complete":"partial",coverage:{frequency_answered:count,frequency_total:6,text_fields_answered:written,text_fields_total:5,tags_selected:d.tags.length,outcome_answered:!!d.outcome},evidence:d,observations,limitations:["仅据本次自述；不推断人格、因果或临床状态。","本工具不是经验证的心理量表。未回答不代表不存在。"]}}
function any(d){return !!d&&(Object.keys(d.process).length||Object.values(d.event).some(Boolean)||d.tags.length||d.outcome||Object.values(d.open).some(Boolean))}
let blocked=false,corrupt=false,store={schema:SCHEMA,draft:blank(),lastResult:null};
try{const value=localStorage.getItem(KEY);if(value){const x=JSON.parse(value);if(x.schema!==SCHEMA||!x.draft)throw Error("format");let draft=sanitize(x.draft);if(!draft)throw Error("draft");store.draft=draft;const d=sanitize(x.lastResult?.evidence);if(x.lastResult?.schema==="neko.experience.result.v1"&&x.lastResult.kind==="interview"&&any(d)){store.lastResult=summarize(d);store.lastResult.reported_at=clean(x.lastResult.reported_at,50)||store.lastResult.reported_at}}}catch(e){corrupt=e instanceof SyntaxError||e.message==="format"||e.message==="draft";blocked=!corrupt}
function persist(){if(corrupt)return false;try{localStorage.setItem(KEY,JSON.stringify(store));blocked=false;return true}catch(e){blocked=true;return false}}
if(document.body.dataset.page==="hub"){$("interview-status").textContent=corrupt?"本地访谈记录无法读取；可进入处理。":blocked?"当前浏览器暂不可读取本地保存。":store.lastResult?"已有小结果，可回看。":any(store.draft)?"已有草稿，可继续。":"尚未开始";return}
if(document.body.dataset.page!=="interview")return;
const msg=t=>{$("status").textContent=t};
function saved(){msg(persist()?"已保存在此浏览器。":corrupt?"旧访谈记录格式异常，尚未覆盖；可导出当前结果或确认清除后重建。":"无法本地保存，本页仍可继续；关闭前请导出结果。")}
function fill(){let d=store.draft;for(const [k] of items)$(k).value=d.process[k]??"";for(const [k] of fields)$(k).value=k in d.event?d.event[k]:k in d.open?d.open[k]:d.outcome;for(const node of $("tags").querySelectorAll("input"))node.checked=d.tags.includes(node.value);$("view-last").hidden=!store.lastResult}
function collect(){let d=store.draft;d.process={};for(const [k] of items){let v=$(k).value;if(v!=="")d.process[k]=Number(v)}for(const [k] of fields){if(k in d.event)d.event[k]=$(k).value;else if(k in d.open)d.open[k]=$(k).value;else d.outcome=$(k).value}d.tags=[...$("tags").querySelectorAll("input:checked")].map(n=>n.value);store.draft=sanitize(d)}
function make(tag,text){const el=document.createElement(tag);el.textContent=text;return el}
for(const [k,label] of items){const row=make("div","");row.className="freq";const lab=make("label",label);lab.htmlFor=k;row.append(lab);const sel=document.createElement("select");sel.id=k;const none=make("option","未回答");none.value="";sel.append(none);for(let i=0;i<freq.length;i++){let opt=make("option",freq[i]);opt.value=String(i);sel.append(opt)}row.append(sel);$("frequency").append(row)}
for(const t of tagList){const lab=make("label","");const inp=document.createElement("input");inp.type="checkbox";inp.value=t;lab.append(inp,document.createTextNode(t));$("tags").append(lab)}
fill();if(corrupt)msg("旧访谈记录无法读取，未覆盖。");else if(blocked)msg("当前浏览器不能读取本地记录。");else if(any(store.draft))msg("已恢复本地草稿。");
$("questions").addEventListener("input",()=>{collect();saved()});$("save").onclick=()=>{collect();saved()};
let displayed=null;function show(r){displayed=r;$("questions").hidden=true;$("result").hidden=false;document.body.classList.add("interview-results-active");$("coverage").textContent="仅据本次自述，未回答不代表没有这种倾向。";const rank=o=>o.evidence_ids.includes("outcome")?0:o.evidence_ids.includes("tags")?1:2;const brief=r.observations.filter(o=>Array.from(o.text).length<=90).slice().sort((a,b)=>rank(a)-rank(b)).slice(0,3);$("observations").replaceChildren(...brief.map(o=>make("li",o.text)));if(!brief.length)$("observations").append(make("li","你的文字记录已整理，可展开回看。"));$("observations-full").replaceChildren(make("li","已回答 "+r.coverage.frequency_answered+"/6 道使用频率问题；填写 "+r.coverage.text_fields_answered+" 项文字。这里只表示记录覆盖范围，不是成绩。"),...r.observations.map(o=>make("li",o.text)));for(const id of ["all-observations","original-evidence","interview-exports"])$(id).open=false;const ev=$("evidence");ev.replaceChildren();for(const [k,label] of items)if(r.evidence.process[k]!=null)ev.append(make("dt",label),make("dd",freq[r.evidence.process[k]]));for(const [k,label] of fields){const v=r.evidence.event[k]||r.evidence.open[k]||(k==="outcome"?r.evidence.outcome:"");if(v)ev.append(make("dt",label),make("dd",v))}if(r.evidence.tags.length)ev.append(make("dt","用途"),make("dd",r.evidence.tags.join("、")));$("view-last").hidden=false;$("result-title").focus()}
$("finish").onclick=()=>{collect();if(!any(store.draft)){msg("还没有填写内容。可以先回答任意一题，或稍后再来。");return}store.lastResult=summarize(store.draft);saved();show(store.lastResult)};
$("view-last").onclick=()=>{if(store.lastResult)show(store.lastResult)};
$("edit").onclick=()=>{document.body.classList.remove("interview-results-active");$("result").hidden=true;$("questions").hidden=false;fill();$("frequency").querySelector("select").focus()};
$("reset").onclick=()=>{if(!confirm("只清除这个浏览器里的独立访谈草稿和小结果？其他问卷、歌单或实验记录不会受影响。"))return;try{localStorage.removeItem(KEY);corrupt=blocked=false;msg("已清除本访谈记录。")}catch(e){msg("无法清除浏览器存储；仅清空了当前页面。")}store={schema:SCHEMA,draft:blank(),lastResult:null};displayed=null;document.body.classList.remove("interview-results-active");$("result").hidden=true;$("questions").hidden=false;fill()};
function download(name,text,type){const url=URL.createObjectURL(new Blob([text],{type}));const a=document.createElement("a");a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500)}
$("export-text").onclick=()=>{if(displayed&&confirm("文字结果包含自己的文字回答；分享前请先检查。继续导出？"))download("neko-interview.txt",["Neko 电台 · 聆听小记录",...displayed.observations.map(x=>x.text),...displayed.limitations].join("\n\n"),"text/plain;charset=utf-8")};
$("export-json").onclick=()=>{if(displayed&&confirm("结构化文件包括你的原始文字回答；请确认再分享给其他人或智能体。继续导出？"))download("neko-interview.json",JSON.stringify(displayed,null,2),"application/json;charset=utf-8")};
})();