// Shared question definitions for the music preference mini-site.

// Extracted from questionnaire.html so the survey page and export share one source.

const sections = [
  { id:'listening', title:'1. 聆听方式', items:[
    { id:'list1', text:'我经常戴耳机专注地听歌，很少只把音乐当背景音。' },
    { id:'list2', text:'同一首歌我会反复单曲循环很久。' },
    { id:'list3', text:'我会认真整理自己的歌单/「红心」收藏。' },
    { id:'list4', text:'我常因为动漫、游戏或视频而发现新歌。' },
    { id:'list5', text:'总体而言，我更偏好日系 / ACG 音乐。' },
  ]},
  { id:'bigfive', title:'2. 日常性格（大五简化版）', items:[
    { id:'bf_ex1', text:'我通常比较安静、话不多。', reversed:true, key:'extraversion' },
    { id:'bf_ex2', text:'我性格外向、喜欢社交。', key:'extraversion' },
    { id:'bf_ag1', text:'我容易对别人挑剔、苛刻。', reversed:true, key:'agreeableness' },
    { id:'bf_ag2', text:'我愿意信任别人、乐于合作。', key:'agreeableness' },
    { id:'bf_co1', text:'我做事比较仔细、有条理。', key:'conscientiousness' },
    { id:'bf_co2', text:'我比较懒散、容易拖延。', reversed:true, key:'conscientiousness' },
    { id:'bf_ne1', text:'我容易焦虑、情绪起伏比较大。', key:'neuroticism' },
    { id:'bf_ne2', text:'我情绪比较稳定、不容易烦恼。', reversed:true, key:'neuroticism' },
    { id:'bf_op1', text:'我对艺术、思想和新奇的事物有强烈兴趣。', key:'openness' },
    { id:'bf_op2', text:'我的想象力与创造力比较有限。', reversed:true, key:'openness' },
  ]},
  { id:'ss', title:'3. 感觉寻求', items:[
    { id:'ss1', text:'我喜欢新奇、刺激的体验。' },
    { id:'ss2', text:'我愿意尝试冒险或有风险的事情。' },
    { id:'ss3', text:'单调、可预测的生活会让我觉得无聊。' },
    { id:'ss4', text:'我不太喜欢太吵闹或太刺激的东西。', reversed:true },
  ]},
  { id:'nc', title:'4. 认知需求', items:[
    { id:'nc1', text:'我喜欢需要深入思考的问题。' },
    { id:'nc2', text:'把复杂的问题想清楚，会让我感到愉快。' },
    { id:'nc3', text:'我尽量避免花时间动脑。', reversed:true },
    { id:'nc4', text:'我更喜欢简单直接、不用费脑的任务。', reversed:true },
  ]},
  { id:'es', title:'5. 共情与系统化', items:[
    { id:'es_emp1', text:'别人的情绪很容易影响我。' },
    { id:'es_emp2', text:'我能察觉别人没有说出口的感受。' },
    { id:'es_emp3', text:'看电影或听歌时，我容易被感动。' },
    { id:'es_sys1', text:'我喜欢找出事物背后的规律。' },
    { id:'es_sys2', text:'我会注意并分析细节、分类和模式。' },
    { id:'es_sys3', text:'我喜欢弄清楚一个系统或机制是怎么运作的。' },
  ]},
  { id:'abs', title:'6. 吸收与沉浸', items:[
    { id:'abs1', text:'听音乐时，我常忘记周围发生的事。' },
    { id:'abs2', text:'听歌时，我会在脑中浮现画面或故事。' },
    { id:'abs3', text:'有些音乐会让我完全沉浸、忘记时间。' },
  ]},
  { id:'mf', title:'7. 音乐的功能', items:[
    { id:'mf1', text:'我听音乐主要是为了调节情绪。' },
    { id:'mf2', text:'我用音乐来缓解压力或孤独。' },
    { id:'mf3', text:'我需要音乐来集中注意力或做事。' },
    { id:'mf4', text:'我听音乐是为了陪伴和情感共鸣。' },
    { id:'mf5', text:'我会用音乐来回忆、重温过去的时光。' },
  ]},
  { id:'vs', title:'8. 虚拟歌手 / 虚拟角色', items:[
    { id:'vs1', text:'我对虚拟歌手或虚拟主播有亲近感。' },
    { id:'vs2', text:'我会关心虚拟角色的故事和设定。' },
    { id:'vs3', text:'比起真人歌手，我更容易被某些虚拟声音吸引。' },
    { id:'vs4', text:'听虚拟歌手唱歌时，我会想象她/他的性格与处境。' },
    { id:'vs5', text:'我觉得虚拟歌手的「非人」音色本身就是魅力所在。' },
  ]},
  { id:'ac', title:'9. 音色与声学取向（探索性）', items:[
    { id:'ac1', text:'我喜欢音调高、声音偏「少女 / 幼态」的歌。' },
    { id:'ac2', text:'我喜欢声音被明显处理过（电音、变声、合成感）的歌。' },
    { id:'ac3', text:'我喜欢节奏很快、鼓点密集的歌。' },
    { id:'ac4', text:'我喜欢声音明亮、高频丰富的歌。' },
    { id:'ac5', text:'我偏爱慢、安静、留白多的歌。', reversed:true },
  ]},
  { id:'aes', title:'10. 规律、节奏与美感/理智感', items:[
    { id:'reg1', text:'我特别享受音乐里「重复但有变化」的结构。' },
    { id:'reg2', text:'我喜欢结构清楚、旋律走向可预期的歌。' },
    { id:'reg3', text:'一首歌如果太规则、太重复，我会觉得无聊。', reversed:true },
    { id:'reg4', text:'我常常在音乐里注意到隐藏的节拍、乐句和层次，并因此感到愉悦。' },
    { id:'reg5', text:'我喜欢能跟着打拍子、身体会自然跟着动的歌。' },
    { id:'reg6', text:'编曲的细节和制作质感会显著影响我喜欢一首歌的程度。' },
    { id:'reg7', text:'我享受「理解」一首歌——它的结构、和声、制作是怎么做的。' },
    { id:'reg8', text:'打动我的往往是音乐整体的「美/秩序感」，歌词或情绪通常放得更轻。' },
    { id:'epi1', text:'听音乐时我常有一种「解谜 / 发现规律」的快感。' },
    { id:'epi2', text:'新奇的音色和编曲会让我想反复听、研究它。' },
    { id:'epi3', text:'太「标准、安全」的歌会让我失去兴趣。' },
    { id:'epi4', text:'我喜欢的音乐往往在「容易听懂」和「有点复杂」之间取得平衡。' },
    { id:'reg9', text:'我能很快感觉到歌曲的节拍和律动。' },
  ]},
  { id:'misc', title:'11. 补充（简短）', items:[
    { id:'lon1', text:'我常常感到孤独。' },
    { id:'lon2', text:'我觉得自己缺少可以倾诉的人。' },
    { id:'lon3', text:'即使身边有人，我也常感到与他人疏离。' },
    { id:'bel1', text:'归属感对我很重要。' },
    { id:'bel2', text:'我很在意自己是否属于某个群体。' },
    { id:'mot1', text:'听到节奏感强的音乐，我很难不跟着动。' },
    { id:'mot2', text:'我天生对节拍和节奏比较敏感。' },
    { id:'nfc1', text:'我不喜欢不确定的情境。' },
    { id:'nfc2', text:'我希望事情有明确的规则和答案。' },
    { id:'care1', text:'看到可爱、幼小的事物，我会想保护它。' },
    { id:'care2', text:'我常常主动照顾别人。' },
  ]},
  { id:'nost', title:'12. 怀旧', items:[
    { id:'nost1', text:'2015–2021 年的歌对我特别重要。' },
    { id:'nost2', text:'某些歌一响起，我就能立刻想起某段时光。' },
    { id:'nost3', text:'我常常听老歌怀念过去。' },
  ]},
];

const openItems = [
  { id:'open1', label:'你最喜欢的三首歌（歌名—歌手）' },
  { id:'open2', label:'最近一周最常单曲循环的三首歌' },
  { id:'open3', label:'哪首歌最让你「上头」？你觉得原因是什么？' },
  { id:'open4', label:'你觉得你的音乐偏好反映了你怎样的性格与思维方式？' },
  { id:'open5', label:'你希望从音乐中获得什么？' },
];

const rankItems = ['旋律','节奏 / 律动','编曲 / 音色','人声','歌词'];

const bgFields = [
  { id:'age', label:'年龄', type:'number' },
  { id:'gender', label:'性别（可不填）', type:'text' },
  { id:'hours', label:'每周听歌时长（小时）', type:'number' },
  { id:'training', label:'音乐训练经历（没有就填「无」）', type:'text' },
  { id:'platform', label:'最常用的听歌平台', type:'text' },
];

const KEYS = {
  extraversion:['bf_ex1','bf_ex2'], agreeableness:['bf_ag1','bf_ag2'],
  conscientiousness:['bf_co1','bf_co2'], neuroticism:['bf_ne1','bf_ne2'],
  openness:['bf_op1','bf_op2'], sensation_seeking:['ss1','ss2','ss3','ss4'],
  need_for_cognition:['nc1','nc2','nc3','nc4'], empathizing:['es_emp1','es_emp2','es_emp3'],
  systemizing:['es_sys1','es_sys2','es_sys3'], absorption:['abs1','abs2','abs3'],
  music_functions:['mf1','mf2','mf3','mf4','mf5'], virtual_characters:['vs1','vs2','vs3','vs4','vs5'],
  acoustic_self_report:['ac1','ac2','ac3','ac4','ac5'], nostalgia:['nost1','nost2','nost3'],
  aesthetic_regularity:['reg1','reg2','reg3','reg4','reg8'],
  rhythm_groove:['reg5','reg9'],
  epistemic_music:['reg7','epi1','epi2','epi3','epi4'],
  loneliness:['lon1','lon2','lon3'],
  need_belonging:['bel1','bel2'],
  motor_rhythm:['mot1','mot2'],
  need_for_closure:['nfc1','nfc2'],
  caregiving:['care1','care2'],
};

const LABELS = {
  extraversion:'外向性', agreeableness:'宜人性', conscientiousness:'尽责性', neuroticism:'神经质',
  openness:'开放性', sensation_seeking:'感觉寻求', need_for_cognition:'认知需求',
  empathizing:'共情', systemizing:'系统化', absorption:'吸收/沉浸',
  music_functions:'音乐功能', virtual_characters:'虚拟角色/虚拟歌手', acoustic_self_report:'声学自评',
  nostalgia:'怀旧',
  aesthetic_regularity:'规律/美感',
  rhythm_groove:'节奏/律动',
  epistemic_music:'理智感/探索',
  loneliness:'孤独感',
  need_belonging:'归属需要',
  motor_rhythm:'节奏运动倾向',
  need_for_closure:'认知闭合需要',
  caregiving:'照护动机',
};
