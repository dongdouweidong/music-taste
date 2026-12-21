const DIMS = {
  A: {
    name: '形式美感', label: 'FORM', emoji: '🎼', short: '形式', tone: 'a', vibe: '耳朵的细节控',
    desc: '旋律和伴奏有没有对上？段落有没有呼吸？耳朵的细节雷达在这里。',
    serious: '旋律、伴奏与段落安排；理论线索是音乐期待与加工流畅。',
  },
  B: {
    name: '探索与理解', label: 'EXPLORATION', emoji: '🔭', short: '探索', tone: 'b', vibe: '新声音雷达',
    desc: '新声音、声音层次、拆歌结构——你的探索雷达有多爱冒险。',
    serious: '新异声音、声音层次和歌曲构造；邻近好奇与信息寻求研究。',
  },
  C: {
    name: '节奏与动作', label: 'RHYTHM', emoji: '🥁', short: '节奏', tone: 'c', vibe: '身体先营业',
    desc: '身体先动、速度能量、踩拍自信——你的节奏小马达。',
    serious: '身体反应、速度/能量偏好与自评节拍把握；三项可以不一致，频道均值只作索引。',
  },
  D: {
    name: '情感与记忆', label: 'EMOTION & MEMORY', emoji: '🌙', short: '情感', tone: 'd', vibe: '音乐创可贴',
    desc: '情绪创可贴、歌词共鸣、旧时光回放——声音怎么碰到你。',
    serious: '情绪调节、歌词/旋律共鸣与自传体记忆；不把情绪调节当作量表来源。',
  },
  E: {
    name: '情境与身份', label: 'CONTEXT & IDENTITY', emoji: '🎫', short: '情境', tone: 'e', vibe: '歌单即我',
    desc: '场景、共同经历、歌单身份——音乐怎么把你和世界连起来。',
    serious: '故事与场景、共同经历与自我身份；作为自我/社会身份的启发，不测量流派偏好。',
  },
};
const ORDER = ['A', 'B', 'C', 'D', 'E'];

const ITEMS = [
  {
    dim: 'A', facet: '旋律与伴奏的协调', alias: '配器嗑到了',
    a: '旋律和伴奏严丝合缝地咬在一起，我会被那种“刚好对上”的感觉击中，忍不住再听一遍。',
    b: '一段好听到犯规的旋律就能把我带走；伴奏是漂亮的加菜，主旋律才是我的开关。',
    aHigh: true,
  },
  {
    dim: 'B', facet: '对陌生声音的好奇', alias: '新声音雷达',
    a: '听到没听过的声音或奇怪的声音处理，我会忍不住再听两秒，看看它还能玩出什么花样。',
    b: '我更偏爱熟悉的声音，那种一开口就知道“对了”的安心感，会让我越听越上头。',
    aHigh: true,
  },
  {
    dim: 'C', facet: '身体跟着节奏动', alias: '节拍体质',
    a: '节奏一响，我的脚趾、脑袋或肩膀总有一个先开始营业。',
    b: '节奏一响，我更愿意安静下来，把注意力交给旋律和歌词，让画面在脑子里自己动。',
    aHigh: true,
  },
  {
    dim: 'D', facet: '用音乐安抚情绪', alias: '音乐创可贴',
    a: '情绪上来时，我常常先找一首歌，让音乐陪我把情绪慢慢顺平。',
    b: '情绪上来时，我更愿意先自己消化一会儿，等心稳了，再挑一首歌当作安慰或庆祝。',
    aHigh: true,
  },
  {
    dim: 'E', facet: '故事、场景或时刻的联结', alias: '场景收藏家',
    a: '一首歌如果长在我喜欢的故事、场景或时刻里，我会自动给它加上好几层柔光滤镜。',
    b: '一首歌只要能靠声音本身击中我，就算不知道它背后的故事，也能直接住进我心里。',
    aHigh: true,
  },
  {
    dim: 'A', facet: '段落清楚、主题有变化', alias: '结构控',
    a: '我喜欢一首歌像一段随手拐弯的散步：不按套路出牌，突然打开一片新风景才最惊喜。',
    b: '我喜欢段落清楚、主题会回来又变化的歌；熟悉的东西再次出现时，还带着一点新意，最上头。',
    aHigh: false,
  },
  {
    dim: 'B', facet: '留意声音的不同层次', alias: '层次挖掘机',
    a: '我听歌更容易被最上面那条主旋律勾走，其他声音像给旋律加的一层漂亮滤镜。',
    b: '我会忍不住听主旋律下面发生了什么：鼓、贝斯、和声一层层叠起来，才是我最大的快乐。',
    aHigh: false,
  },
  {
    dim: 'C', facet: '对速度与能量的偏好', alias: '高能上头',
    a: '我更容易被慢慢铺开的歌击中；安静、留白多一点，反而让我更想靠近。',
    b: '我更容易被速度和能量拉走；鼓点一推、节奏一响，整个人像被按了开机键。',
    aHigh: false,
  },
  {
    dim: 'D', facet: '歌词与旋律的共鸣', alias: '歌词共鸣体',
    a: '我听歌更先被声音本身吸引，歌词像后来才慢慢长出来的注释；合口味就多一层彩蛋。',
    b: '歌词和旋律一合拍，我会觉得它在替我说出那些自己说不清的话。',
    aHigh: false,
  },
  {
    dim: 'E', facet: '与人、群体或共同经历的联结', alias: '共同记忆派',
    a: '一首歌只要本身够好听，谁分享给我、在哪个圈子流行，都不会影响我喜欢它。',
    b: '一首歌如果连着某个人、某个群体或一段共同经历，它会自动变成我私人收藏里的纪念品。',
    aHigh: false,
  },
  {
    dim: 'A', facet: '整体结构的完整与衔接', alias: '整首完整派',
    a: '我喜欢整体结构完整、衔接自然的歌；从头到尾都站得住，会让我更服气。',
    b: '我也爱那些像随手剪下来的高光片段：哪怕结构不完整，一个小段落就够我记很久。',
    aHigh: true,
  },
  {
    dim: 'B', facet: '弄清歌曲如何搭建', alias: '拆歌狂',
    a: '我更喜欢直接沉进去听，太早拆解一首歌会打断那种魔法。',
    b: '我喜欢拆开看一首歌怎么搭起来：先放什么、后来加了什么，想明白就很快乐。',
    aHigh: false,
  },
  {
    dim: 'C', facet: '自评的节拍把握', alias: '踩点自信',
    a: '我很容易跟上歌曲的节拍，身体会自然踩到点上。',
    b: '我更享受不数拍、跟着感觉晃的状态；踩不踩得准不重要，氛围到了就行。',
    aHigh: true,
  },
  {
    dim: 'D', facet: '音乐唤起过去记忆', alias: '回忆点唱机',
    a: '我听歌更享受当下这一刻，像把过去留在身后，让音乐把我带去新的地方。',
    b: '有些歌一响，我会被瞬间带回某个过去的时刻，连空气都跟着变了。',
    aHigh: false,
  },
  {
    dim: 'E', facet: '歌单与自我身份', alias: '歌单即我',
    a: '我的歌单像随手存下的宝藏，轻松自在，不需要替我做什么自我介绍。',
    b: '我的歌单像一份会发声的自我介绍，它替我装着我是谁、我属于哪里。',
    aHigh: false,
  },
];

const OPTIONS = ['完全 A', '偏 A', '都像我', '偏 B', '完全 B'];
const MEASUREMENT_NOTE = '每个分项只有 1 题；1 格差异可能只是猫毛级噪声。它记的是这一轮的你，不是永久设定。';
const CAT_FILTER = '你看起来随和，耳朵却有一套自己的小秩序：该细腻的时候很细腻，该上头的时候绝不含糊。你可以在热闹里跟着拍手，也可以在深夜里为一个小细节循环很久。你喜欢的往往是某一秒钟刚好对上你的感觉，流派标签只是后来才贴上去的。';
const CAT_FILTER_NOTE = '这一段是猫猫滤镜（娱乐向），夸夸不参与计分；认真结论看分项得分和方法。';

const QUIZ_PROMPTS = {
  A: '猫猫先检查耳朵的审美雷达：你更吃哪种漂亮？',
  B: '猫猫的探索雷达亮了：说说你对新声音的胃口。',
  C: '猫猫尾巴开始摇了：这题听身体的，别想太多。',
  D: '猫猫把声音调软了：这题和情绪、记忆有关。',
  E: '猫猫戴上小墨镜：这题问的是你跟歌的关系。',
};

const FACET_REPORT = {
  '旋律与伴奏的协调': {
    text: '猫猫一眼就看出来：你的耳朵很吃“配器刚好对上”这一套。旋律和伴奏咬得紧，你会被那种完整感击中；两边各玩各的，你也很容易走神。你是会偷偷听伴奏在干嘛的人，喵。',
    next: '下次选一首主旋律和伴奏配合很紧的歌：先只听旋律，再只听伴奏，看看哪一边先让你心软。',
  },
  '对陌生声音的好奇': {
    text: '你的耳朵是探险型。没听过的音色、奇怪的声音处理、突然冒出来的采样，都会让你想多听两秒。新声音对你是零食，不是雷区，喵。',
    next: '找一首音色陌生的歌，先听 30 秒，记下你最想再听一遍的那个声音。',
  },
  '身体跟着节奏动': {
    text: '你的身体比脑子诚实。鼓点一响，脚趾、肩膀、脑袋总有一个先开始营业。猫猫怀疑你听歌的时候很难完全坐得住。',
    next: '选一首节奏明确的歌，先让身体跟着晃 30 秒，再决定要不要继续听。',
  },
  '用音乐安抚情绪': {
    text: '音乐是你的情绪急救箱。心里下雨的时候，你会先找一首歌，让旋律陪你慢慢把毛顺好。你未必每次都靠它解决情绪，但它会在旁边陪着你。',
    next: '情绪起来时先不选歌，等 30 秒，再挑一首你平时会拿来安抚自己的歌，比较前后的心情。',
  },
  '故事、场景或时刻的联结': {
    text: '你对歌的滤镜，一半来自声音，一半来自故事。一首歌只要长在某个让你心软的场景里，就会自动多出好几层柔光。',
    next: '选一首你在某个场景里第一次听到的歌，回想那个场景，再听一遍。',
  },
  '段落清楚、主题有变化': {
    text: '你喜欢有“回家”又有“出门”的歌：主题会回来，但每次回来都带点新东西。歌曲像一栋有回声的房子，你爱听它在一间间房间里走动。',
    next: '选一首主题明显回归、编配又有变化的歌，标出它第一次和第二次回来的位置。',
  },
  '留意声音的不同层次': {
    text: '你的耳朵自带分层开关。主旋律在唱歌，你却在偷偷数鼓、贝斯、和声和那些藏在角落的小声音。别人听歌，你像在剥一颗好多层的糖。',
    next: '选一首层次多的歌，先只听主旋律，再只追其中一层声音（鼓、贝斯或合成器）。',
  },
  '对速度与能量的偏好': {
    text: '你的耳朵像踩了油门。快节奏、高能量、鼓点密一点，才更容易让你醒过来；慢歌是夜宵，快歌才是正餐，喵。',
    next: '找两首内容相近但速度不同的歌，各听 30 秒，比较哪一首让你更想继续。',
  },
  '歌词与旋律的共鸣': {
    text: '歌词和旋律一合拍，你会觉得它在替你说心里话。你不一定记得每一句，但某一句落下来的那个瞬间，你会记很久。',
    next: '选一首你熟悉的中文歌，先只看歌词听一遍，再闭眼只听旋律，比较两种感受。',
  },
  '与人、群体或共同经历的联结': {
    text: '歌一旦沾上某个人、某个圈子或某段共同经历，就会自动变成你的私人纪念品。你听的常常是歌，也是那段关系留下的回声。',
    next: '选一首你和某个人分享过的歌，听完记下你们共同经历里的一个细节。',
  },
  '整体结构的完整与衔接': {
    text: '你会在意一首歌从开头到结尾有没有好好呼吸：段落怎么接、情绪怎么落、最后那一下有没有收住。整首站稳了，你才更容易服气。',
    next: '选一首段落过渡清楚的歌，从头听到尾，留意哪个过渡让你最舒服。',
  },
  '弄清歌曲如何搭建': {
    text: '别人听歌，你偶尔在拆歌：这层什么时候进来的？鼓在哪一拍换的？副歌前为什么突然空一下？想明白的时候，你会露出猫猫抓到线头的那种笑。',
    next: '选一首结构清楚的歌，边听边数它进入了哪些声音，试着说出它的搭建顺序。',
  },
  '自评的节拍把握': {
    text: '你觉得自己能跟着拍子走，身体也更愿意回应节奏。那种“踩上了”的瞬间会让你很爽；这是你的自评，猫猫只负责转述，不负责查岗。',
    next: '选一首节拍稳定的歌，跟着打拍子 30 秒，看看自评和实际感觉对不对得上。',
  },
  '音乐唤起过去记忆': {
    text: '你的歌单像一台旧式点唱机。某首歌一响，某个过去的时间就会自动亮灯：那个夏天、那条路、那个人。你听的是旋律，也是过去的空气。',
    next: '选一首很久没听的老歌；如果它把你带回某个时刻，记下那个画面；如果没有，留意你当时在哪里。',
  },
  '歌单与自我身份': {
    text: '你的歌单像一张会发声的名片。你放进去的是歌，也是“我是谁、我属于哪里”的小纸条。别人怎么看不重要，你自己听得懂才重要。',
    next: '从歌单里挑三首最能代表你的歌，看看它们一起指向哪种身份或群体。',
  },
};

const FACET_GLOSS = {
  '旋律与伴奏的协调': '你容易被旋律和伴奏贴合的感觉拿捏',
  '对陌生声音的好奇': '你愿意为新声音多停留两秒',
  '身体跟着节奏动': '你的身体会先跟着节奏回应',
  '用音乐安抚情绪': '你常用音乐陪自己顺情绪',
  '故事、场景或时刻的联结': '故事和场景会给歌加滤镜',
  '段落清楚、主题有变化': '你喜欢会回来又变化的段落',
  '留意声音的不同层次': '你能听见旋律下面的声音层',
  '对速度与能量的偏好': '你的耳朵更吃速度与能量',
  '歌词与旋律的共鸣': '歌词和旋律合拍时最容易戳中你',
  '与人、群体或共同经历的联结': '共同经历会给歌加一层纪念感',
  '整体结构的完整与衔接': '你在意整首歌有没有站住',
  '弄清歌曲如何搭建': '你想弄清一首歌怎么搭起来',
  '自评的节拍把握': '你觉得自己能稳稳跟上节拍',
  '音乐唤起过去记忆': '有些歌会把你带回过去的时刻',
  '歌单与自我身份': '你的歌单装着你的自我表达',
};

const REPORT_LOW = { next: '下一次，选两首风格差异明显的歌，各听 30 秒，只留意自己先被什么抓住；猫猫等你回来重听。' };
const REPORT_FLAT = { next: '下一次，选两首风格差异明显的歌，各听 30 秒，只留意自己先被什么抓住；再回来重做一遍，看看猫猫会不会换边。' };

let answers = new Array(ITEMS.length).fill(null), cur = 0;
const $ = (id) => document.getElementById(id);
const screens = { home: $('home'), quiz: $('quiz'), result: $('result') };

function show(name, keepScroll) {
  for (const k in screens) screens[k].classList.toggle('active', k === name);
  $('topMeta').textContent = name === 'result' ? 'A 面 · 15 / 15' : name === 'quiz' ? 'A 面 · ON AIR' : 'B 面 · 主菜';
  if (!keepScroll) window.scrollTo({ top: 0, behavior: 'smooth' });
}
$('start').onclick = () => {
  answers = new Array(ITEMS.length).fill(null); cur = 0;
  show('quiz'); render();
};
const quickStart = $('quickStart');
if (quickStart) quickStart.onclick = () => $('start').click();
$('prev').onclick = () => { if (cur > 0) { cur--; render(); } };
document.querySelectorAll('a[href="#home"], .brand').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    if (screens.quiz.classList.contains('active') || screens.result.classList.contains('active')) show('home');
    else window.scrollTo({ top: 0, behavior: 'smooth' });
  });
});
document.querySelectorAll('a[href="#aside"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    const target = document.getElementById('aside');
    if (!screens.home.classList.contains('active')) {
      show('home', true);
      setTimeout(() => {
        const old = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = 'auto';
        target.scrollIntoView({ block: 'start' });
        document.documentElement.style.scrollBehavior = old;
      }, 60);
    } else {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });
});

function render() {
  const it = ITEMS[cur];
  $('qnum').textContent = '第 ' + String(cur + 1).padStart(2, '0') + ' 格';
  $('qchannel').textContent = DIMS[it.dim].emoji + ' ' + DIMS[it.dim].name + ' · ' + DIMS[it.dim].vibe;
  $('progress').style.width = Math.round((cur / ITEMS.length) * 100) + '%';
  $('poleA').textContent = it.a;
  $('poleB').textContent = it.b;
  $('quizPrompt').textContent = QUIZ_PROMPTS[it.dim];
  $('quiz').dataset.channel = it.dim;
  const box = $('options'); box.innerHTML = '';
  OPTIONS.forEach((label, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'option' + (answers[cur] === i ? ' selected' : '');
    b.setAttribute('aria-pressed', answers[cur] === i ? 'true' : 'false');
    b.innerHTML = '<span>' + label + '</span><span class="k">' + (i + 1) + '</span>';
    b.onclick = () => {
      answers[cur] = i;
      box.querySelectorAll('.option').forEach((x) => x.classList.remove('selected'));
      box.querySelectorAll('.option').forEach((x) => x.setAttribute('aria-pressed', 'false'));
      b.classList.add('selected');
      b.setAttribute('aria-pressed', 'true');
      setTimeout(() => {
        if (cur < ITEMS.length - 1) { cur++; render(); }
        else showResult();
      }, 150);
    };
    box.appendChild(b);
  });
  const pair = $('pair');
  pair.classList.remove('bump');
  void pair.offsetWidth;
  pair.classList.add('bump');
}

document.addEventListener('keydown', (e) => {
  if (!screens.quiz.classList.contains('active')) return;
  const n = Number(e.key);
  if (n >= 1 && n <= 5) {
    const b = $('options').children[n - 1];
    if (b) b.click();
  }
});

function highScore(it, value) {
  const pick = value + 1;
  return it.aHigh ? 6 - pick : pick;
}
function scores() {
  const s = { A: [], B: [], C: [], D: [], E: [] };
  ITEMS.forEach((it, i) => {
    if (answers[i] != null) s[it.dim].push(highScore(it, answers[i]));
  });
  const out = {};
  for (const k in s) out[k] = s[k].reduce((a, b) => a + b, 0) / s[k].length;
  return out;
}

function buildResult() {
  const s = scores();
  const display = {};
  ORDER.forEach((k) => { display[k] = Math.round(s[k] * 10) / 10; });
  const order = ORDER.slice().sort((a, b) => display[b] - display[a] || ORDER.indexOf(a) - ORDER.indexOf(b));
  const itemRows = ITEMS.map((it, i) => ({ it, i, score: highScore(it, answers[i]) }));
  const maxItem = Math.max(...itemRows.map((x) => x.score));
  const topItems = itemRows.filter((x) => x.score === maxItem);
  const topLabels = topItems.map((x) => x.it.facet);
  const topAliases = topItems.map((x) => x.it.alias);
  const flat = topItems.length === ITEMS.length;
  const low = maxItem <= 3 && !flat;
  const level = maxItem >= 4 ? '偏高' : maxItem <= 2 ? '偏低' : '居中';
  const names = topLabels.join('、');
  const quoted = topLabels.map((label) => '「' + label + '」');
  const shown = topItems.length === 1 ? quoted[0] : topItems.length === 2 ? quoted[0] + '和' + quoted[1] : quoted[0] + quoted[1] + ' 等 ' + topItems.length + ' 项';
  const titleNames = topItems.length > 3 ? topLabels[0] + '、' + topLabels[1] + ' 等 ' + topItems.length + ' 项' : names;
  let title, lead;
  if (flat) {
    title = '15 项打成平手';
    lead = '15 个分项得分一样（' + maxItem + ' / 5）。猫猫端水成功，喵。';
  } else if (low) {
    title = '这次相对靠前：' + titleNames;
    lead = topItems.length === 1
      ? '这次最高分项是 ' + maxItem + ' / 5；整体读数偏轻，像在悄悄说“都可以”。'
      : '这些分项并列为相对最高，最高得分 ' + maxItem + ' / 5；整体读数偏轻。';
  } else if (topItems.length === 1) {
    title = '这一轮，耳朵最偏心：' + topLabels[0];
    lead = '「' + topLabels[0] + '」拿到 ' + maxItem + ' / 5，是这一轮的最高分。猫猫先把章盖在这里，喵。';
  } else if (topItems.length === 2) {
    title = '这一轮，耳朵同时偏心：' + names;
    lead = '这两项一起拿到 ' + maxItem + ' / 5，并列这一轮最高。猫猫的耳朵有点忙。';
  } else {
    title = '这一轮，耳朵同时偏心：' + titleNames;
    lead = '这些分项一起拿到 ' + maxItem + ' / 5，并列这一轮最高。猫猫的耳朵有点忙。';
  }
  let report, next, facetLine = '';
  if (flat) {
    report = '15 个分项打成平手，猫猫第一次看到这么整齐的耳朵。这个结果没有单独把哪一格推高；换个心情，再来一次。';
    next = REPORT_FLAT.next;
  } else if (low) {
    report = '这次相对最高的是' + shown + '，最高得分 ' + maxItem + ' / 5。猫猫先把这张快照收好，别急着给耳朵盖章；整体读数偏轻，说明这一轮你选得比较“都可以”。';
    next = REPORT_LOW.next;
  } else if (topItems.length === 1) {
    report = FACET_REPORT[topLabels[0]].text;
    next = FACET_REPORT[topLabels[0]].next;
  } else {
    report = '你的耳朵同时被' + shown + '拿捏。';
    const glosses = topItems.slice(0, 3).map((x) => '「' + x.it.facet + '」：' + FACET_GLOSS[x.it.facet] + '。').join('');
    facetLine = glosses + (topItems.length > 3 ? ' 其余 ' + (topItems.length - 3) + ' 个并列分项见下面频道读数。' : '');
    next = '下一次，各选一首分别以「' + topLabels[0] + '」和「' + topLabels[1] + '」为突出点的歌，各听 30 秒，看哪首先让耳朵竖起来。';
  }
  const aliasLine = flat
    ? '猫猫译名：端水大师'
    : '猫猫译名：' + (topItems.length > 3 ? topAliases.slice(0, 3).join(' × ') + ' 等' : topAliases.join(' × '));
  let headline, badge;
  if (flat) {
    headline = '15 项打成平手';
    badge = '十五项端水现场';
  } else if (topItems.length === 1) {
    headline = topLabels[0];
    badge = low ? '这次相对靠前' : '这一轮，耳朵最偏心';
  } else {
    const lines = topItems.length > 3 ? topLabels.slice(0, 2) : topLabels.slice();
    headline = lines.map((label, i) => {
      if (i < lines.length - 1) return label + '、';
      return topItems.length > 3 ? label + ' 等 ' + topItems.length + ' 项' : label;
    }).join('\n');
    badge = low ? '这次相对靠前' : '这一轮，耳朵同时偏心';
  }
  let speech;
  if (flat) speech = '十五个分项端得平平的，猫猫第一次不知道该往哪边偏心。';
  else if (low) speech = '这次声音有点轻，猫猫凑得很近才听清。先把这张快照收好，喵。';
  else speech = '猫猫把耳机贴过来听完啦。这一轮，你的耳朵最吃这一套，喵。';
  return {
    s, display, order, itemRows, maxItem, topItems, topLabels, topAliases, topDims: topItems.map((x) => x.it.dim),
    flat, low, level, title, headline, badge, lead, aliasLine, report, facetLine, next, names, shown, speech,
  };
}

function renderReadings(r) {
  const top = new Map(r.topItems.map((x) => [x.i, true]));
  const highlight = !r.flat;
  const dots = (score) => {
    let out = '';
    for (let i = 1; i <= 5; i++) out += '<i' + (i <= score ? ' class="on"' : '') + '></i>';
    return out;
  };
  $('readings').innerHTML = ORDER.map((k) => {
    const rows = r.itemRows.filter((x) => x.it.dim === k);
    const html = rows.map((x) => '<div class="facet-line' + (highlight && top.has(x.i) ? ' top' : '') + '"><span class="facet-label">' + x.it.facet + '</span><span class="facet-dots">' + dots(x.score) + '</span><span class="facet-score">' + x.score + '</span></div>').join('');
    return '<article class="channel-card tone-' + DIMS[k].tone + '"><div class="channel-card-head"><span class="channel-card-emoji" aria-hidden="true">' + DIMS[k].emoji + '</span><div class="channel-card-title"><h3>' + DIMS[k].name + '</h3><span class="channel-card-vibe">' + DIMS[k].vibe + '</span></div><div class="channel-card-mean"><b>' + r.display[k].toFixed(1) + '</b><span>频道均值</span></div></div><div class="channel-facets">' + html + '</div></article>';
  }).join('');
}

function renderDefinition() {
  $('definition').innerHTML = ORDER.map((k) => '<div class="item"><span class="def-emoji" aria-hidden="true">' + DIMS[k].emoji + '</span><div><h3>' + DIMS[k].name + ' <small>' + DIMS[k].label + '</small></h3><p>' + DIMS[k].serious + '</p></div></div>').join('');
}

function renderRadar(r) {
  const cx = 180, cy = 180, R = 94;
  const ang = (i) => -Math.PI / 2 + i * 2 * Math.PI / 5;
  const pt = (v, i, radius = R) => {
    const rr = (v / 5) * radius;
    return [cx + Math.cos(ang(i)) * rr, cy + Math.sin(ang(i)) * rr];
  };
  const ring = (v) => ORDER.map((k, i) => pt(v, i).join(',')).join(' ');
  const grid = [1, 2, 3, 4, 5].map((v) => '<polygon class="radar-grid" points="' + ring(v) + '"/>').join('');
  const dataPoints = ORDER.map((k, i) => pt(r.display[k], i).join(',')).join(' ');
  const dots = ORDER.map((k, i) => { const [x, y] = pt(r.display[k], i); return '<circle class="radar-dot" cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="4"/>'; }).join('');
  const labels = ORDER.map((k, i) => {
    const [x, y] = pt(5, i, R + 24);
    const anchor = i === 0 ? 'middle' : (i === 1 || i === 2) ? 'start' : 'end';
    return '<text class="radar-label" x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" text-anchor="' + anchor + '">' + DIMS[k].short + '</text>';
  }).join('');
  $('radar').innerHTML = '<svg class="radar-svg" viewBox="0 0 360 360" role="img" aria-label="五条频道均值雷达图"><title>五条频道均值雷达图</title>' + grid + '<polygon class="radar-poly" points="' + dataPoints + '"/>' + dots + labels + '</svg>';
}

function showResult() {
  const r = buildResult();
  $('resTitle').textContent = r.headline;
  $('resultBadge').textContent = r.badge;
  $('resAlias').textContent = r.aliasLine;
  $('resLead').textContent = r.lead;
  $('reportText').textContent = r.report;
  $('reportFacet').textContent = r.facetLine;
  $('reportFacet').style.display = r.facetLine ? 'block' : 'none';
  $('nextListen').textContent = r.next;
  $('resultSpeech').textContent = r.speech;
  renderReadings(r);
  renderRadar(r);
  renderDefinition();
  show('result');
  resultMood(r);
  spawnConfetti();
}

function resultMood(r) {
  const box = $('result');
  box.classList.remove('mood-high', 'mood-low', 'mood-flat');
  box.classList.add(r.flat ? 'mood-flat' : r.low ? 'mood-low' : 'mood-high');
}

function spawnConfetti() {
  const layer = $('confetti');
  if (!layer) return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  layer.innerHTML = '';
  const symbols = ['🐾', '♪', '✧', '♡', '✦', '🐱'];
  for (let i = 0; i < 18; i++) {
    const s = document.createElement('span');
    s.className = 'confetti';
    s.textContent = symbols[i % symbols.length];
    s.style.left = (4 + Math.random() * 92) + '%';
    s.style.animationDelay = (Math.random() * 0.7) + 's';
    s.style.fontSize = (14 + Math.random() * 16) + 'px';
    layer.appendChild(s);
  }
  setTimeout(() => { layer.innerHTML = ''; }, 3600);
}

function copyText(text, okMessage) {
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(() => alert(okMessage)).catch(() => prompt('复制这段文字：', text));
  } else {
    prompt('复制这段文字：', text);
  }
}
$('again').onclick = () => {
  answers = new Array(ITEMS.length).fill(null); cur = 0;
  show('quiz'); render();
};
$('copy').onclick = () => {
  const r = buildResult();
  let text = '我的聆听报告：' + r.title + '\n' + r.lead + '\n' + r.aliasLine + '\n' + MEASUREMENT_NOTE + '\n' + r.report;
  if (r.facetLine) text += '\n' + r.facetLine;
  text += '\n猫猫滤镜（娱乐向）：' + CAT_FILTER;
  text += '\n下一次听什么：' + r.next + '\n报告用于自我观察，不构成心理诊断。\n你也来试试：' + location.href;
  copyText(text, '已复制，可以叼去给朋友看啦，喵。');
};
$('save').onclick = () => {
  const r = buildResult();
  const data = {
    instrument: 'listening_report_v6',
    version: 6,
    exportedAt: new Date().toISOString(),
    title: r.title,
    lead: r.lead,
    aliasLine: r.aliasLine,
    measurementNote: MEASUREMENT_NOTE,
    reportText: r.report,
    facetNotes: r.facetLine,
    vibeFilter: CAT_FILTER,
    vibeFilterNote: CAT_FILTER_NOTE,
    nextListen: r.next,
    topFacets: r.topItems.map((x) => ({ dim: x.it.dim, facet: x.it.facet, alias: x.it.alias, score: x.score })),
    topFacetScore: r.maxItem,
    flat: r.flat,
    lowProfile: r.low,
    scores: r.s,
    displayedScores: r.display,
    answers: ITEMS.map((it, i) => ({
      dim: it.dim, facet: it.facet, alias: it.alias, a: it.a, b: it.b, aHigh: it.aHigh,
      value: answers[i] == null ? null : answers[i] + 1,
      valueLabel: answers[i] == null ? null : OPTIONS[answers[i]],
      highScore: answers[i] == null ? null : highScore(it, answers[i]),
    })),
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'listening-report.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
};
$('shareCard').onclick = () => {
  const r = buildResult();
  const c = document.createElement('canvas');
  c.width = 1080; c.height = 1440;
  const x = c.getContext('2d');
  if (!x) { alert('这个浏览器无法生成图片。'); return; }
  const bg = '#fff7e6', ink = '#251d23', berry = '#ff5978', berryDeep = '#c92f52', mint = '#a9ead2', butter = '#ffe37a';
  const sans = '"Avenir Next", "Helvetica Neue", Arial, "PingFang SC", "Microsoft YaHei", sans-serif';
  const round = '"YouYuan", "幼圆", "Microsoft YaHei", sans-serif';
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = berry; x.fillRect(0, 0, c.width, 18);
  const wrap = (text, maxWidth, maxLines) => {
    const lines = []; let line = '';
    const noStart = '，。；：！？、）》」』】…—';
    for (const ch of text) {
      if (ch === '\n') { lines.push(line); line = ''; continue; }
      const test = line + ch;
      if (x.measureText(test).width > maxWidth && line) {
        if (noStart.includes(ch)) line = test;
        else { lines.push(line); line = ch; }
      } else line = test;
    }
    if (line) lines.push(line);
    if (lines.length > maxLines) {
      const cut = lines.slice(0, maxLines);
      cut[maxLines - 1] = cut[maxLines - 1].slice(0, -1) + '…';
      return cut;
    }
    return lines;
  };
  const drawLines = (lines, px, y, lineHeight) => lines.forEach((line, i) => x.fillText(line, px, y + i * lineHeight));
  // cat face
  x.save();
  x.translate(922, 112);
  x.fillStyle = butter; x.strokeStyle = ink; x.lineWidth = 7;
  x.beginPath(); x.moveTo(-62, -22); x.lineTo(-78, -80); x.lineTo(-22, -56); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(62, -22); x.lineTo(78, -80); x.lineTo(22, -56); x.closePath(); x.fill(); x.stroke();
  x.beginPath(); x.arc(0, 0, 66, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = ink;
  x.beginPath(); x.arc(-25, -4, 8, 0, Math.PI * 2); x.fill();
  x.beginPath(); x.arc(25, -4, 8, 0, Math.PI * 2); x.fill();
  x.strokeStyle = ink; x.lineWidth = 5;
  x.beginPath(); x.moveTo(-10, 19); x.quadraticCurveTo(0, 28, 10, 19); x.stroke();
  x.restore();

  x.fillStyle = berryDeep; x.font = '600 20px ' + sans;
  x.fillText('喵听电台 / LISTENING REPORT', 86, 88);
  x.fillStyle = ink; x.font = '600 56px ' + round;
  x.fillText('你这样听音乐', 86, 158);
  x.fillStyle = '#7b6b64'; x.font = '21px ' + sans;
  x.fillText('猫猫鉴定书 · 这一轮的你', 86, 196);

  x.font = '800 56px ' + sans; x.fillStyle = ink;
  let lines = wrap(r.headline, 880, 3);
  drawLines(lines, 86, 300, 70);
  x.font = '25px ' + round; x.fillStyle = berryDeep;
  lines = wrap(r.aliasLine, 880, 1);
  drawLines(lines, 86, 500, 32);
  x.font = '26px ' + sans; x.fillStyle = ink;
  lines = wrap(r.lead, 900, 2);
  drawLines(lines, 86, 560, 36);
  x.font = '20px ' + sans; x.fillStyle = '#7b6b64';
  lines = wrap(MEASUREMENT_NOTE, 900, 2);
  drawLines(lines, 86, 642, 29);

  x.fillStyle = ink; x.fillRect(86, 716, 910, 1);
  x.font = '600 19px ' + sans; x.fillStyle = berryDeep;
  x.fillText('FIVE CHANNEL INDEX', 86, 760);
  ORDER.forEach((k, i) => {
    const yy = 818 + i * 70;
    x.font = '24px ' + round; x.fillStyle = ink;
    x.fillText(DIMS[k].name, 86, yy);
    x.fillStyle = '#f1dfca'; x.fillRect(360, yy - 18, 480, 12);
    x.fillStyle = berry; x.fillRect(360, yy - 18, 480 * (r.display[k] / 5), 12);
    x.textAlign = 'right'; x.font = '700 25px ' + sans;
    x.fillText(r.display[k].toFixed(1), 990, yy);
    x.textAlign = 'left';
  });

  x.fillStyle = '#fff0bd'; x.fillRect(86, 1134, 910, 168);
  x.fillStyle = berry; x.fillRect(86, 1134, 5, 168);
  x.font = '600 20px ' + sans; x.fillStyle = berryDeep;
  x.fillText('下一首，猫猫递给你', 112, 1174);
  x.font = '23px ' + sans; x.fillStyle = ink;
  lines = wrap(r.next, 830, 3);
  drawLines(lines, 112, 1216, 31);

  x.fillStyle = ink; x.fillRect(86, 1350, 910, 1);
  x.font = '19px ' + sans; x.fillStyle = '#7b6b64';
  x.fillText('https://dongdouweidong.github.io/music-taste/', 86, 1386);
  x.fillText('报告用于自我观察，不构成心理诊断。', 86, 1414);

  c.toBlob((blob) => {
    if (!blob) { alert('猫猫卡生成失败，请换一个浏览器再试。'); return; }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = '我的聆听报告-猫猫卡.png';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  }, 'image/png');
};
