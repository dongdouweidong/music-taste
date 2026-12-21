# AGENT.md — 给 AI 助手：生成用户的歌单画像文件

你是用户的 AI 助手。目标：在用户的电脑上读取网易云音乐的「我喜欢的音乐」歌单，生成一个 `my_music_profile.json`，交给用户拖进  
**https://dongdouweidong.github.io/music-taste/advanced.html**  
查看结果。

## 最终产物

```json
{
  "songs": [
    { "id": "123", "name": "歌名", "artists": ["歌手"], "album": "专辑" }
  ],
  "features": {
    "123": { "pulse_clarity": 0.68, "spectral_centroid_hz": 2550, "spectral_flatness": 0.41, "dynamic_range_db": 18 }
  }
}
```

`features` 是可选字段。没有它也能生成收藏结构（只显示歌单概览）；有它则多一个「听感底色」。

## 硬约束

- 只读写本机；**不要上传任何用户数据**，不要把数据发给第三方服务。
- 先复制 `webdb.dat` 到临时文件再读；**不要修改原始数据库**。
- 未经用户同意不要安装软件。运行脚本前先说明需要 Python / numpy / ffmpeg。
- 不要自动下载或分发音乐音频；声学特征是可选项，只在用户已有本地音频时计算。
- 如果无法读取数据，如实说明，并让用户决定下一步。

## 步骤

### 1. 找到网易云音乐的数据

Windows 默认路径：

```
%LOCALAPPDATA%\Netease\CloudMusic\Library\webdb.dat
```

如果找不到，搜索名为 `webdb.dat` 的文件；或让用户确认网易云已安装并登录。其他系统请让用户确认数据路径，不要猜测。

### 2. 导出「我喜欢的音乐」

从本页下载脚本（或让用户下载）：

- https://dongdouweidong.github.io/music-taste/tools/export_liked_songs.py

PowerShell 示例：

```powershell
Invoke-WebRequest -Uri "https://dongdouweidong.github.io/music-taste/tools/export_liked_songs.py" -OutFile "export_liked_songs.py"
python export_liked_songs.py --db "<webdb.dat 的完整路径>" --out "liked_songs.json"
```

脚本会：把数据库复制到临时文件 → 在 `web_playlist` 里找 `specialType == 5` 的「我喜欢的音乐」→ 从 `playlistTrackIds` 读取曲目 id → 从 `web_track`/`dbTrack` 取歌名、歌手、专辑。

如果脚本失败，可按下表自己实现（SQLite）：

| 表 | 结构 / 用途 |
|---|---|
| `web_playlist` | `pid`, `playlist`（JSON；`specialType` 为 5 的是「我喜欢的音乐」） |
| `playlistTrackIds` | `id`（歌单 id）, `jsonStr`（JSON，内含 `trackIds: [{id}]`） |
| `web_track` | `tid`, `version`, `track`（JSON，含 `name`, `artists`, `album`） |
| `dbTrack` | `id`, `jsonStr`（JSON，含 `name`, `artists`, `album`） |

### 3. 可选：计算声学特征

只有当用户**已有本地音频文件**时才做。脚本：

- https://dongdouweidong.github.io/music-taste/tools/audio_features.py

```powershell
python audio_features.py --audio "<音频文件夹>" --out "features.json"
```

要求 `numpy`，以及可用的 `ffmpeg`（脚本会找 PATH、`FFMPEG_PATH` 或 `--ffmpeg` 参数）。文件建议用歌曲 id 命名，这样和 `liked_songs.json` 的 id 对得上。  
如果用不了音频，**跳过这一步**，只输出 `songs`。

### 4. 合并成 `my_music_profile.json`

```python
import json
songs = json.load(open("liked_songs.json", encoding="utf-8"))
try:
    features = json.load(open("features.json", encoding="utf-8"))
except FileNotFoundError:
    features = {}
json.dump({"songs": songs, "features": features},
          open("my_music_profile.json", "w", encoding="utf-8"),
          ensure_ascii=False, indent=1)
```

### 5. 交付给用户

1. 告诉用户 `my_music_profile.json` 的完整路径；
2. 让用户打开 https://dongdouweidong.github.io/music-taste/advanced.html ，把文件拖进页面；
3. 如果当前环境具备浏览器控制能力且用户同意，可代为拖入并截图；否则只告诉用户路径即可。

## 完成标准

- `my_music_profile.json` 存在；
- `songs` 非空，每首有 `id`、`name`；
- 如果计算了 `features`，键是歌曲 id；
- 用户已经知道文件在哪里、以及怎么在 advanced.html 里使用。
