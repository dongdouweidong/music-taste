# AGENT.md · 本机生成歌单画像文件

在用户明确授权后，仅在其设备上操作本地网易云音乐「我喜欢的音乐」歌单。不要上传内容、通行凭据、数据库或音频到任何外部服务；不要读取其他人的账号、替换歌单或分析未授权内容。页面：[歌单画像](advanced.html)。

## 目标

```json
{"songs":[{"id":"123","name":"虚构歌名","artists":["虚构艺人"],"album":"虚构专辑","albumId":"456"}],"features":{"123":{"rhythm_method":"spectral-change-events-v1","rhythm_analysis_frames":4300,"rhythm_analysis_duration_sec":99.846,"rhythm_status":"measured","spectral_event_count":160,"spectral_event_rate_per_sec":1.601,"duration_sec":100.0,"rhythm_span_fraction":0.9,"pulse_clarity":0.68,"spectral_event_repetition_per_min":106.2,"spectral_centroid_hz":2550,"spectral_flatness":0.41,"dynamic_range_db":18}}}
```

普通导出为歌曲数组，直接在歌单画像页选择该文件便能生成收藏地图，无需合并或准备音频。专辑编号（albumId）为可选字段，来自歌曲本身的明确信息；无编号时不以同名专辑猜测身份。声音特征同样为可选项。

## 1. 导出明确授权的「我喜欢的音乐」

Windows 常见数据库目录：`%LOCALAPPDATA%\Netease\CloudMusic\Library\webdb.dat`。如不存在，请让用户确认客户端和路径；不要检索或导出其他歌单代替。用户可检查脚本后本地运行；不抓取账号、令牌或在线服务。

[通用本机导出脚本](tools/export_liked_songs.py) 使用 Python 3 标准库。先建立不冲突的唯一临时副本，再以只读模式查询标记为「我喜欢的音乐」的歌单及其歌曲元数据。按收藏标记或准确歌单名称匹配；两个条件指向不同歌单编号、无匹配或存在其他歧义时停止，临时副本自动清除，不修改原数据库。输出为本地 JSON 数组。

```powershell
# 将上方同站点的导出脚本检查并保存至本机新文件夹后运行：
python export_liked_songs.py --db "<用户授权的 webdb.dat 路径>" --out "liked_songs.json"
```

已有同名输出时选择新文件或由用户显式允许覆盖。工具不会自动安装软件。如数据库被占用，可请用户决定是否关闭应用后再试。导出成功后告诉用户本机 liked_songs.json 的保存位置：无需声音数据时直接导入该文件，流程结束。

## 2. 可选：处理用户合法持有的本地音频

仅在用户实际提供已有本地音频的路径并授权时执行。不要下载音乐、绕过访问限制、兜售或分发音频。用 [通用本机声音特征工具](tools/audio_features.py) 处理已有文件；依赖 Python 3、NumPy 和 FFmpeg（工具会用 PATH 或用户指定位置），需要安装时先征得用户同意。每次在唯一临时目录解码，原文件不修改。

```powershell
# 将上方同站点的声音工具检查并保存至本机新文件夹后运行：
python audio_features.py --audio "<用户授权的音频文件夹>" --out "features-verified.json"
```

仅处理已确认合法持有且确知对应曲目的本地文件；可使用以确切歌曲 id 命名的文件副本，确认每个文件名与对应歌单条目吻合后再合并。不要用歌曲名猜测编号或重命名用户源文件。若无法确认对应、无音频或分析失败，保留缺失数据，不补造。纯数字静音、非有限采样、两道完整分析窗内没有有效信号或过短的文件不提供声音特征；频谱变化事件相关字段还需要足够长的记录并满足特定检测条件，无法计算时留空。新工具附加 rhythm_method= spectral-change-events-v1 及分析帧数、时段和状态。合并时不要改写或编造这些字段，也不要把旧值伪装成新方法。未标版本的旧文件仍可读，但原始律动值独立呈现；每分钟频谱事件重复次数并非音乐 BPM。详见 [方法说明](METHODS.md)。有效录音的数学零值仍保留。无效曲目会单独跳过，不影响其他有效曲目。

## 3. 选做：成功提取声音后合并为本地画像文件

```python
import json
from pathlib import Path
songs = json.loads(Path("liked_songs.json").read_text(encoding="utf-8"))
# 必须来自刚执行、且已确认每个编号对应曲目的那次本机提取。
features_path = Path("features-verified.json")
measured_features = json.loads(features_path.read_text(encoding="utf-8"))
song_ids = {str(s["id"]) for s in songs}
features = {k: v for k, v in measured_features.items() if k in song_ids}
target = Path("my_music_profile.json")
with target.open("x", encoding="utf-8") as out:
    json.dump({"songs": songs, "features": features}, out, ensure_ascii=False, indent=1)
```

如果输出已存在，选择别的文件名。告诉用户导出文件的本机位置；让用户在歌单画像页选中该文件。网页本机读取，不上传。没有有效曲目信息时如实报告，不能编造歌曲、音频特征或错选其他歌单。


Windows 工具只接受本机固定或可移除磁盘上的普通绝对或相对路径，不接受网络映射盘、UNC、设备名、符号链接、目录联接/重解析点、硬链接的输入文件、或非本机 FFmpeg。脚本下载需访问公开站，但脚本运行不上传数据；只使用用户授权、已安装、可信的本地工具。其他系统须确保路径和临时目录确实在本机磁盘，不接受网络挂载。
