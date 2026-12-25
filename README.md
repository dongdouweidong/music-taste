# Neko 电台 | Neko Radio

一份关于音乐偏好的自我观察网站：静态网页，没有帐号登录，也不上传歌单或答卷。

[打开电台](https://dongdouweidong.github.io/music-taste/) · [研究方法](METHODS.md) · [学术参考](REFERENCES.md)

## 三种探索方式

- [歌单画像](portrait/)：导入用户明确授权的歌单文件，分析收藏结构；若有有效的声学属性，查看偏好分布、覆盖范围、曲目对照及不确定性。
- [音乐人格](questionnaire/)：统一 44 题音乐偏好问卷、四个相对偏好维度和 16 种音乐人格类型。结果是自我观察，不是经外部验证的人格诊断。
- [听觉探索](experience/)：访谈可独立使用；[个人试听台](experience/lab/)可在本机播放一至两个获准使用的片段，不上传。自己选的片段不构成正式盲听实验；九片段实验尚未开放。

## 让智能体分析

[智能体入口](agent/) 提供一键复制说明，[智能体执行说明](agent/start.txt) 独立呈现机器可读的操作流程。用户提供已授权的歌单后，有执行能力的智能体可运行与网页相同的分析核心：

```sh
node agent/playlist.cjs --input playlist.csv
```

[下载执行包](agent/playlist-agent-v1.1.0.zip) · [字段与版本合同](agent/agent.json) · [歌单导出指引](AGENT.md)

支持 CSV/TSV、具名 JSON、扩展 M3U/M3U8；网页也支持 Apple Music/iTunes XML。只提供曲名与艺人信息时仅分析收藏结构，不虚构声学数据。

## 研究与隐私

- [声学方法](METHODS.md) · [歌单模型](PORTRAIT-MODEL.md) · [研究模型](RESEARCH-MODEL.md) · [设计说明](DESIGN-RATIONALE.md)。
- 研究结果区分实际观察、模型解释与待验证的假设，不声称个体人格或进化机制已得到因果验证。
- 用户资料留在本机。发布的静态文件不含个人歌单、答卷、访谈原始记录、私有音频、环境配置或测试记录。
- 角色与场景为项目原创生成插画；ZCOOL KuaiLe 字体子集采用 SIL Open Font License，许可文件见 assets/。

## 版本与项目管理

[版本记录](CHANGELOG.md) · [路线图](ROADMAP.md) · [发布检查](RELEASE-GATE.md)

本版 V22，[说明与来源](about/) 集中收录隐私、研究边界、来源与读数说明；歌单、问卷与聆听体验报告强化结论优先的层级，补充证据细节默认收起。沿用 /music-taste/ 地址和旧入口跳转。站点首页新增[智能体发现入口](llms.txt)；听众仍只需复制一句话、附上选定的歌单文件，不需要阅读执行规范。站点版本与分析包独立：当前本地分析包仍为 1.1.0。
