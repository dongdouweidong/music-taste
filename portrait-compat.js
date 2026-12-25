/* Local playlist exchange. No networking, path reads, execution, or persistent storage. */
(function(g){'use strict';
const MAX=16*1024*1024,CAP=50000,PLAYLIMIT=250,FIELD=2048;
const isObj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const own=(o,k)=>isObj(o)&&Object.prototype.hasOwnProperty.call(o,k);
const get=(o,k)=>own(o,k)?o[k]:undefined;
const trim=x=>typeof x==='string'?x.trim():'';
const nameOf=x=>trim(isObj(x)?get(x,'name'):x);
const clean=x=>{const v=trim(x);if(v.length>FIELD)throw Error('有字段超过 2048 个字符；请检查这是不是歌单而不是整段歌词或网页。');return v};
const idOf=x=>{const v=typeof x==='string'?x.trim():Number.isSafeInteger(x)?String(x):'';return v.length<=1000?v:''};
const arr=x=>Array.isArray(x)?x:[];
const first=(o,ks)=>{for(const k of ks){const v=get(o,k);if(v!==null&&v!==undefined&&v!=='')return v}};
const limitedRows=xs=>{if(!Array.isArray(xs)||xs.length>CAP)throw Error('单份文件最多读取 50,000 条曲目；请分开导出。');return xs};
const linkOnly=s=>/^(?:[a-z][a-z0-9+.-]{1,12}:\/\/|spotify:(?:track|playlist):)/i.test(s)||/^(?:[a-z]:[\\/]|\\\\|\/)/i.test(s);
const bad=msg=>{throw Error(msg)};
const noTracks='没有可识别的歌名。请选择含曲名的歌单导出文件；网页链接、音频文件和纯路径列表不能作为歌单读取。';
const hist=r=>isObj(r)&&(['msPlayed','ms_played','endTime'].some(k=>own(r,k))||own(r,'master_metadata_track_name'));
function delimited(s,sep){
 let rows=[],rec=[],field='',quoted=false,after=false,start=true;
 const endCell=()=>{if(field.length>16384)bad('表格有异常过长的字段。');rec.push(field);if(rec.length>512)bad('表格列数过多。');field='';start=true;after=false};
 const endRow=()=>{endCell();if(rec.some(v=>v.trim()))rows.push(rec);if(rows.length>CAP+1)bad('单份文件最多读取 50,000 条曲目。');rec=[]};
 for(let i=0;i<s.length;i++){const c=s[i];if(quoted){if(c==='"'){if(s[i+1]==='"'){field+='"';i++}else{quoted=false;after=true}}else field+=c;continue}
 if(c===sep){endCell();continue}if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;endRow();continue}
 if(after){if(c===' '||c==='\t')continue;bad('表格的引号格式无效。')}
 if(c==='"'){if(!start)bad('表格字段中的双引号需要成对转义。');quoted=true;start=false;continue}
 field+=c;start=false}
 if(quoted)bad('表格的引号没有闭合。');if(field||rec.length||after)endRow();return rows;
}
const fields={title:['name','title','track name','track title','song name','song','曲名','歌名','歌曲名','歌曲名称','音乐名称','歌曲','名称','標題','曲目名称','曲目名稱','曲目名','歌曲名稱'],artists:['artist','artists','artist name','artist names','artist name(s)','track artist','performer','歌手','歌手名','歌手名称','艺人','艺术家','演唱者','藝人','演出者','演唱'],album:['album','album name','album title','专辑','专辑名','专辑名称','唱片集','專輯','專輯名稱'],id:['track id','trackid','song id','歌曲id','曲目id','id','persistent id'],uri:['track uri','trackuri','spotify uri','uri'],albumId:['album id','albumid','专辑id','專輯id'],source:['platform','source platform','平台','來源平台','来源平台']};
const fold=s=>s.trim().toLowerCase().replace(/[_-]+/g,' ').replace(/\s+/g,' ');const fieldMap=new Map(Object.entries(fields).flatMap(([k,vs])=>vs.map(v=>[fold(v),k])));
function table(s,filename){
 const header=s.split(/[\r\n]/,1)[0],opts=['\t',',',';'].filter(k=>header.includes(k));let actualError=null;
 // A title-only single column must still have an explicit column header.
 if(!opts.length)opts.push('\t');
 for(const sep of opts){let hs;try{hs=delimited(header,sep)[0]||[]}catch(e){continue}
 const keys=hs.map(x=>fieldMap.get(fold(x))||'');if(!keys.includes('title'))continue;if(hs.some(x=>['msplayed','ms played','played at','playedat','endtime','end time','播放时间','播放时长'].includes(fold(x))))bad('这份表格像播放历史，而不是歌单。请导出收藏曲目清单。');
 if(keys.filter(x=>x==='title').length!==1||new Set(keys.filter(Boolean)).size!==keys.filter(Boolean).length)bad('表格有重复的曲名、艺人或编号列，请为每项保留一列。');
 const all=delimited(s,sep);const rows=all.slice(1).map(v=>{if(v.length!==hs.length){actualError='表格有行与表头列数不一致，请检查分隔符或带逗号的引号。';return {}} const o={};keys.forEach((k,i)=>{if(k)o[k]=v[i]});return o});
 if(actualError)bad(actualError);return {format:sep==='\t'?'带表头的表格（制表符）':'带表头的表格',lists:[{name:'这份歌单',rows,style:'table'}]}}
 bad('找不到曲名列。表头需含 曲名／歌曲名称／Track Name／Name；普通网址、路径或无表头文本不能导入。');
}
function m3u(s){
 const rows=[];let label=null,untagged=0;
 for(const l0 of s.split(/\r\n|\n|\r/)){const l=l0.trim();if(!l)continue;
 if(/^#EXT-X-/i.test(l))bad('这是 HLS 播放流，不是可导入的音乐收藏歌单。');
 if(/^#EXTINF:/i.test(l)){const i=l.indexOf(',');label=i<0?'':clean(l.slice(i+1));continue}
 if(l.startsWith('#'))continue;if(label&&!linkOnly(label))rows.push({title:label});else untagged++;label=null;
 }
 if(!rows.length)bad('M3U 需要 #EXTINF 后的显示歌名。不会打开链接、读取文件路径或把文件名猜成曲名。');
 return {format:'扩展 M3U',lists:[{name:'这份歌单',rows,style:'m3u',note:'仅读取 #EXTINF 的显示名称，不拆猜艺人，不打开路径或网址。'+(untagged?'另有 '+untagged+' 条未提供可用歌名。':'')}]};
}
function appleXml(s){
 if(typeof DOMParser==='undefined')bad('该环境不支持本地解析 Apple XML。');
 // Standard plist external declaration is discarded before parsing; all other declarations are refused.
 const safe=s.replace(/<!DOCTYPE\s+plist\s+PUBLIC\s+"-\/\/Apple(?: Computer)?\/\/DTD PLIST 1\.0\/\/EN"\s+"https?:\/\/www\.apple\.com\/DTDs\/PropertyList-1\.0\.dtd"\s*>/i,'');
 if(/<!DOCTYPE|<!ENTITY|<!ATTLIST|<\?xml-stylesheet/i.test(safe))bad('不支持带自定义实体或外部声明的 XML。');
 const dom=new DOMParser().parseFromString(safe,'application/xml');
 if(dom.querySelector('parsererror')||dom.documentElement.localName!=='plist')bad('不是可识别的 Apple Music／iTunes plist 文件。');
 const top=dom.documentElement.firstElementChild;if(!top||top.tagName!=='dict')bad('Apple 文件缺少资料库字典。');
 function pairs(d){if(d?.tagName!=='dict')return new Map();const ch=[...d.children];if(ch.length>2*CAP+2||ch.length%2)bad('Apple 字典结构无效或过大。');const out=new Map();for(let i=0;i<ch.length;i+=2){if(ch[i].tagName!=='key')bad('Apple 字典键无效。');if(out.has(ch[i].textContent))bad('Apple 字典含有重复键。');out.set(ch[i].textContent,ch[i+1])}return out}
 const topMap=pairs(top),tracks=pairs(topMap.get('Tracks')),lookup=new Map();
 const val=(d,k)=>{const n=d.get(k);return n&&['string','integer'].includes(n.tagName)?n.textContent:''};
 for(const [k,entry]of tracks){const m=pairs(entry),name=val(m,'Name');if(!name||m.has('Movie')&&m.get('Movie').tagName==='true'||m.has('Podcast')&&m.get('Podcast').tagName==='true')continue;
 lookup.set(k,{title:name,artists:val(m,'Artist'),album:val(m,'Album'),id:val(m,'Persistent ID')||val(m,'Track ID')||k,albumId:val(m,'Album Persistent ID')||val(m,'Album ID')})}
 const pals=topMap.get('Playlists'),lists=[];
 if(pals&&pals.tagName!=='array')bad('Apple 歌单列表的格式无效。');
 if(pals){if(pals.children.length>PLAYLIMIT)bad('歌单数量过多，请分开导出。');
 for(const pl of pals.children){const m=pairs(pl),items=m.get('Playlist Items');if(!items||items.tagName!=='array')continue;
 if(items.children.length>CAP)bad('歌单曲目过多，请分开导出。');let missing=0;const rows=[];
 for(const it of items.children){const track=lookup.get(val(pairs(it),'Track ID'));if(track)rows.push(track);else missing++}
 if(rows.length)lists.push({name:val(m,'Name')||'未命名歌单',rows,style:'apple',note:missing?'有 '+missing+' 条引用找不到曲目信息，未计入。':''})}
 }else if(lookup.size)lists.push({name:'资料库曲目',rows:[...lookup.values()],style:'apple',note:'文件没有歌单分组，按资料库的曲目清单读取。'});
 if(!lists.length)bad('没有找到含有可关联曲目的 Apple 歌单。');return {format:'Apple Music／iTunes XML',lists};
}
function jsLists(v){
 const qq=arr(v?.cdlist).length?v.cdlist:arr(v?.data?.cdlist).length?v.data.cdlist:null;
 if(qq){if(qq.length>PLAYLIMIT)bad('歌单数量过多，请分开导出。');const lists=qq.filter(x=>Array.isArray(x?.songlist)&&x.songlist.length).map(x=>({name:trim(x.dissname)||trim(x.name)||'未命名歌单',rows:x.songlist,style:'qq',inherited:'qqmusic'}));if(!lists.length)bad(noTracks);return {format:'含 cdlist 的歌单 JSON',lists}}
 if(isObj(v)&&arr(v.playlists).length){if(v.playlists.length>PLAYLIMIT)bad('歌单数量过多，请分开导出。');const lists=v.playlists.map(x=>({name:nameOf(x)||'未命名歌单',rows:Array.isArray(x?.items)?x.items:Array.isArray(x?.tracks)?x.tracks:x?.tracks?.items,style:'collection',inherited:trim(x.platform)||trim(v.platform)})).filter(x=>Array.isArray(x.rows)&&x.rows.length);
 if(!lists.length)bad(noTracks);return {format:'多歌单 JSON',lists}}
 if(isObj(v?.playlist)&&Array.isArray(v.playlist.tracks))return {format:'歌单 JSON',lists:[{name:nameOf(v.playlist)||'这份歌单',rows:v.playlist.tracks,style:'collection',inherited:(v.playlist.tracks.some(t=>isObj(t)&&(Array.isArray(t.ar)||isObj(t.al)))||Array.isArray(v.playlist.trackIds))?'netease':'',fx:v.features}]};
 const rows=Array.isArray(v)?v:Array.isArray(v?.songs)?v.songs:Array.isArray(v?.tracks)?v.tracks:Array.isArray(v?.tracks?.items)?v.tracks.items:Array.isArray(v?.items)?v.items:null;
 if(!rows)bad(noTracks);
 if(rows.some(hist))bad('这份文件像播放历史，而不是歌单。请导出收藏曲目清单，播放次数不会当作收藏。');
 return {format:'歌单 JSON',lists:[{name:nameOf(v)||'这份歌单',rows,style:'json',inherited:trim(v?.platform),fx:get(v,'features')}]};
}
const spotify=/^spotify:track:([0-9A-Za-z]{1,64})$/;
function rowOf(record,style){
 const o=isObj(record)&&own(record,'track')?get(record,'track'):isObj(record)&&own(record,'item')?get(record,'item'):record;
 if(typeof o==='string'){const n=clean(o);return !n||linkOnly(n)?null:{title:n,artists:[],album:'',id:'',source:'',albumId:''}}
 if(!isObj(o)||hist(o)||['episode','artist','show','album','playlist'].includes(o.type)||own(o,'track')||own(o,'episode')||Array.isArray(o.tracks))return null;
 const title=clean(first(o,['title','name','trackName','songName','track_name','songname','song_name']));if(!title||linkOnly(title))return null;
 const a=first(o,['artists','artist','artistName','artistNames','artist_name','ar','singer']);const artists=[];
 for(const x of Array.isArray(a)?a:typeof a==='string'?a.split(';'):isObj(a)?[a]:[]){const n=clean(nameOf(x));if(n&&!artists.includes(n))artists.push(n)}
 const av=first(o,['album','albumName','album_name','albumname','al']);const album=clean(nameOf(av));
 const rawId=idOf(first(o,style==='qq'?['songmid','mid','id','songid','trackId']:['id','trackId','track_id','persistentID','songmid','songid'])),uri=idOf(first(o,['uri','trackUri','trackURI']));const match=spotify.exec(uri)||spotify.exec(rawId);
 let source=clean(first(o,['platform','source'])).toLowerCase();
 if(!source){if(match||o.external_urls?.spotify||o.type==='track'&&typeof o.href==='string'&&o.href.startsWith('https://api.spotify.com/'))source='spotify';else if(style==='apple')source='apple';else if(Array.isArray(o.ar)&&isObj(o.al))source='netease'}
 return {title,artists,album,id:match?match[1]:rawId,source,uri:match?match[0]:'',isSpotify:!!match,albumId:idOf(first(o,['albumId','album_id','albummid','albumid'])||first(av,['id','albumId']))};
}
function normalize(spec){
 const rows=limitedRows(spec.rows),isCanonical=spec.style==='json'&&rows.every(r=>isObj(r)&&own(r,'name')&&own(r,'id')&&!own(r,'platform')&&!own(r,'source')&&!own(r,'ar')&&!own(r,'al')&&!own(r,'uri')&&!own(r,'type')&&!own(r,'external_urls')&&(!own(r,'album')||typeof r.album==='string'))&&!rows.some(hist);
 const songs=[],features=Object.create(null),sourceMap=new Map(),unknownKeys=new Map(),albums=new Map(),ref=[];
 let missing=0,skipped=0,ambiguous=0;const f=isObj(spec.fx)?spec.fx:{};
 for(const raw of rows){const t=rowOf(raw,spec.style);if(!t){skipped++;continue}if(!t.source&&spec.inherited)t.source=spec.inherited;
 let id=t.id?(isCanonical?t.id:JSON.stringify(['source',t.source,t.id])):JSON.stringify(['row',songs.length+1]);if(!t.id)missing++; if(!isCanonical&&t.id&&!t.source){const sig=JSON.stringify([t.title,t.artists,t.album]);if(!unknownKeys.has(t.id))unknownKeys.set(t.id,sig);else if(unknownKeys.get(t.id)!==sig)id=JSON.stringify(['unconfirmed source',t.id,sig])}
 const aid=t.albumId&&(isCanonical?t.albumId:(()=>{const key=JSON.stringify([t.source,t.albumId]);if(!albums.has(key))albums.set(key,String(albums.size+1));return albums.get(key)})());
 songs.push({id,name:t.title,artists:t.artists,album:t.album,...(aid?{albumId:aid}:{})});
 if(t.id){const k=t.id;if(!sourceMap.has(k))sourceMap.set(k,new Set());sourceMap.get(k).add(id);ref.push({id,raw:k,uri:t.uri})}
 }
 if(!songs.length)bad(noTracks);
 for(const t of ref){let q;if(t.uri&&own(f,t.uri))q=get(f,t.uri);else if(own(f,t.raw)){if(sourceMap.get(t.raw).size===1)q=get(f,t.raw);else ambiguous++}
 if(isObj(q))features[t.id]=q}
 return {name:clean(spec.name)||'这份歌单',data:{songs,features},notes:[spec.note,skipped?'未计入 '+skipped+' 条缺少曲名、非音乐或无法识别的条目。':'',missing?'有 '+missing+' 条没有稳定曲目编号，按行保留；不会把同名录音猜成同一首。':'',ambiguous?'跨来源编号有重合，未把有歧义的声音特征分配给曲目。':''].filter(Boolean)};
}
function parse(text,filename=''){
 if(typeof text!=='string'||text.length>MAX)bad('不能读取此文件，或文件超过 16 MB。');
 const s=text.replace(/^\uFEFF/,'').trimStart();if(!s.trim())bad('文件为空。');if(s.includes('\0'))bad('文件不是可识别的文本导出；请使用 UTF-8 或带 BOM 的 UTF-16。');
 let raw;
 if(/^[\[{]/.test(s)){let v;try{v=JSON.parse(s)}catch(e){bad('JSON 格式无效。请打开平台导出的歌单文件，而不是网页或音频。')}raw=jsLists(v)}
 else if(s[0]==='<')raw=appleXml(s);
 else if(/^#EXTM3U(?:\s|$)|^#EXTINF:/i.test(s)||/\.m3u8?$/i.test(filename))raw=m3u(s);
 else raw=table(s,filename);
 if(raw.lists.reduce((n,x)=>n+arr(x.rows).length,0)>CAP)bad('单份文件最多读取 50,000 条曲目；请分开导出。');
 let empty=0;const playlists=[];for(const x of raw.lists){try{playlists.push(normalize(x))}catch(e){if(e.message===noTracks){empty++;continue}throw e}}
 if(!playlists.length)bad(noTracks);
 if(empty)for(const p of playlists)p.notes.push('另有 '+empty+' 份歌单不含可识别的曲目。');
 return {format:raw.format,playlists};
}
async function readFile(f){
 if(!f||!Number.isFinite(f.size)||f.size>MAX)bad('这份文件超过 16 MB，请分成较小的歌单。');
 const u=new Uint8Array(await f.arrayBuffer());let codec=u[0]===255&&u[1]===254?'utf-16le':u[0]===254&&u[1]===255?'utf-16be':'utf-8',s;
 try{s=new TextDecoder(codec,{fatal:true}).decode(u)}catch{bad('文件文字编码不能识别。请用 UTF-8 或带 BOM 的 UTF-16 重新导出。')}
 return parse(s,f.name);
}
const api=Object.freeze({parse,readFile});if(typeof module!=='undefined'&&module.exports)module.exports=api;else g.NekoPlaylistCompat=api;
})(globalThis);
