# Neko 电台 | Neko Radio

一份关于音乐偏好的自我观察网站：静态网页，没有帐号登录，也不上传歌单或答卷。

[打开电台](https://dongdouweidong.github.io/music-taste/) · [研究方法](METHODS.md) · [学术参考](REFERENCES.md)

## 三种探索方式

- [歌单画像](portrait/)：导入用户明确授权的歌单文件，分析收藏结构；若有有效的声学属性，查看偏好分布、覆盖范围、曲目对照及不确定性。
- [音乐人格](questionnaire/)：统一 44 题音乐偏好问卷、四个相对偏好维度和 16 种音乐人格类型。结果是自我观察，不是经外部验证的人格诊断。
- [听觉探索](experience/)：访谈可独立使用，听觉实验目前尚待接入合法授权的试听材料。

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

本版 V19，保留原 /music-taste/ 地址。旧入口兼容跳转；日夜切换及问卷底部返回入口已更新。
