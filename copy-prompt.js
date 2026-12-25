'use strict';
(() => {
  const routes = [["netease","网易云音乐","已有曲目 JSON 可以直接选。没有文件？在客户端打开你要分析的那一张歌单。","请先让我指出网易云音乐里的目标歌单，不要默认选“我喜欢的音乐”。如果我已有歌单 JSON，检查 playlist.tracks 里的曲名、ar 艺人、al 专辑和曲目 id；含曲名而且能直接导入时，不必转换。否则只整理我打开并授权查看的目标歌单列表。区分列表中的曲目和推荐歌曲，保留 Live、翻唱等版本名；不要读缓存或调用内部接口。","netease"],["qq","QQ 音乐","公开网页可能只显示前几首。请在 QQ 音乐打开完整歌单，再核对已整理的数量。","请先让我指出自己的 QQ 音乐目标歌单。已有歌单 JSON 时，若含 cdlist → songlist，按我选择的歌单读取曲名、singer、专辑，以及真实曲目 songmid；能直接导入时不要转换。没有文件时，只整理官方客户端里我允许查看的“歌曲、歌手、专辑”列，不把热门评论或推荐歌曲算进去。若网页只列出一部分，说明还差多少，不要把预览说成全歌单。","qqmusic"],["spotify","Spotify","账户数据包中的 Playlist JSON 可以直接选；不要选播放历史，也不必给智能体整份压缩包。","我用 Spotify。若还没有歌单文件，请指导我本人去账户隐私设置，申请下载 Account data；收到后由我在本机解压并选出 Playlist 类别的 JSON。不要索取或打开整个账号压缩包、Streaming History 或 Your Library。若有多张歌单，只处理我指定的那一张；歌单 JSON 通常能直接交给 Neko 电台，不必再转。若要转表格，请从曲目记录读取标题、艺人、专辑，只用明确的 Spotify 曲目 ID 或 spotify:track: URI，不用歌单或艺人 ID。","spotify",["Spotify 数据说明","https://support.spotify.com/us/article/understanding-your-data/"]],["apple","Apple Music / iTunes","在 Mac「音乐」或 Windows 版 iTunes 里选中歌单，导出播放列表为 XML。无需导出整个资料库。","我用 Apple Music 或 iTunes。先确认我用的系统和软件。在 Mac「音乐」或 Windows 版 iTunes 中，指导我选中指定歌单，使用「文件 → 资料库 → 导出播放列表」，选择 XML；有表头的制表符文本也行。Windows 新版 Apple Music 若看不到对应菜单，不要套用 iTunes 步骤，可请我提供已有导出或可见曲目。优先直接导入单歌单 XML；不要要求整个资料库。若转表格，按 Playlist Items 的 Track ID 对应 Tracks，优先使用真实 Persistent ID，不读取 Location 或打开音频路径。","apple",["Apple：在 Mac 导出","https://support.apple.com/guide/music/save-a-copy-of-your-playlists-mus27cd5060f/mac"],["Apple：Windows 版 iTunes","https://support.apple.com/en-ie/guide/itunes/itns2998/windows"]],["kugou","酷狗音乐","有现成表格就直接导入。没有文件时，在酷狗打开目标歌单，按可见歌名和歌手整理。","请让我先在酷狗音乐打开目标歌单，或提供已经合法导出的曲目清单。只整理歌单里可见的曲名、歌手、已有的专辑。注意不要把页面中的播放量、前置序号、热门榜或相似歌单当作曲目信息。若某些行只是一段文字且无法分清歌名和歌手，请让我确认，不要用连字符一刀切；保留翻唱、DJ 或现场版等版本名。没有验证的一键导出功能不要承诺。","kugou"],["youtube","YouTube Music","先看 Takeout 文件里有没有曲名。只有视频 ID 或网址的文件不能直接生成画像。","我用 YouTube Music。请先让我在本机选出 Google Takeout 中与目标歌单有关的清单，或打开我自己的 YouTube Music 歌单；不要处理整个 Takeout、观看历史或其它 Google 资料。先检查是否真的包含曲名及歌单对应关系。若只有视频 ID、链接或日期，说明不能直接导入，可让我打开目标歌单后，仅整理我授权看到的真实曲名；频道名不自动等于艺人。只有视频 ID 时不要拿它当已核实的录音 ID。","youtube",["Google：下载自己的数据","https://support.google.com/accounts/answer/3024190"]],["other","其他软件 / 本地表格","不需要平台专属工具。已有歌名列的 CSV、TSV 或曲目 JSON 可以直接选。","先问我音乐软件名称、目标歌单和我已经有的文件。请优先检查我选定的曲目表：带表头的 CSV、TSV，或含真实曲名的 JSON。如果是别的格式，先确认它确实是歌单，解释会读哪些字段；能直接导入就不重复生成。没有导出功能时，可以按本人明确提供的曲目整理；只有路径或网址不能当曲名。",""]];
  const el = id => document.getElementById(id);
  const select=el('export-platform'), panel=el('export-guidance'), brief=el('platform-hint'), links=el('platform-sources'), preview=el('prompt-preview'), field=el('promptText'), button=el('copyPrompt'), status=el('copy-status');
  if (!select || !panel || !button || !preview || !field) return;
  const shared='只处理这一张歌单。先请我选择文件或授权查看我已打开的歌单；需要登录或申请下载时由我本人操作。不索取密码、验证码、Cookie 或访问令牌，不读取其他文件、账户数据库或播放记录，不把资料上传给第三方。若无法在本地操作，请指导我在自己的设备上完成，不让我把私人歌单粘贴给在线服务。';
  const output='如需转换，在本机另存 UTF-8 CSV（歌名,艺人,专辑,平台,曲目ID），每首一行，按原顺序保留；字段含逗号或引号按 CSV 规则转义，未知留空。只填原文件或列表明确提供的曲目编号，不能用行号、歌单编号或歌名代替。不要根据标题猜节奏、音色或其他音频数据；本次只导曲目信息。最后告诉我本机文件位置、有效曲目数、跳过几条及原因。若没取全，说清已取得的范围，不改动原歌单和原文件。';
  let generation=0;
  const update = () => {
    ++generation; const r=routes.find(it=>it[0]===select.value);
    panel.hidden=!r; field.value=''; preview.open=false; links.replaceChildren(); status.textContent='';
    if (!r) return;
    brief.textContent=r[2];
    field.value=[r[3],shared,output+(r[4]?' CSV 的“平台”填写 '+r[4]+'，用于区分不同服务的曲目编号。':' 平台已知就写真实平台，未知留空。')].join('\n\n');
    button.textContent='复制'+(r[0]==='other'?'通用':r[0]==='apple'?' Apple':r[0]==='youtube'?' YouTube Music':r[0]==='spotify'?' Spotify':r[1])+'指令';
    for(const item of r.slice(5)){const a=document.createElement('a');a.href=item[1];a.textContent=item[0]+' ↗';a.target='_blank';a.rel='noopener noreferrer';links.append(a);}
  };
  select.addEventListener('change',update);
  button.addEventListener('click',async()=>{
    const text=field.value, which=generation; if(!text)return;
    try{
      if(!navigator.clipboard?.writeText)throw Error('no clipboard');
      await navigator.clipboard.writeText(text);
      if(which!==generation)return;
      status.textContent='已复制，可以粘贴给自己的智能体。';
    }catch{
      if(which!==generation)return;
      preview.open=true;field.focus({preventScroll:true});field.select();field.setSelectionRange(0,field.value.length);
      status.textContent='未能自动复制，全文已选中。电脑按 Ctrl+C（Mac 用 ⌘C），手机长按文字后选择「复制」。';
    }
  });
  update();
})();

