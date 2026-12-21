// Listening mini-experiment logic.
const STORE_KEY = 'music_pref_listen_v1';
const DIMS = [
  { k: 'liking', q: '你喜欢这段音乐吗？', lo: '一点也不', hi: '非常喜欢' },
  { k: 'familiarity', q: '你熟悉这段音乐吗？（以前听过吗）', lo: '完全陌生', hi: '非常熟悉' },
  { k: 'interest', q: '它让你觉得有趣 / 想探究吗？', lo: '没兴趣', hi: '很有趣' },
  { k: 'beauty', q: '它让你觉得很美吗？', lo: '一点也不', hi: '很美' },
  { k: 'move', q: '它让你想跟着节奏动吗？', lo: '不想动', hi: '很想动' },
];

const trialEl = document.getElementById('trial');
const pairEl = document.getElementById('pair');
const resultEl = document.getElementById('result');
const introEl = document.getElementById('intro');
const progressWrap = document.getElementById('progressWrap');

let state = {
  pid: '',
  order: [],
  i: 0,
  ratings: {},
  pairs: [],
  pairI: 0,
  startedAt: null,
};

function shuffle(a) {
  const arr = a.slice();
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function setProgress(done, total, label) {
  progressWrap.classList.remove('hidden');
  document.getElementById('progressText').textContent = label;
  document.getElementById('progressBar').style.width = Math.round((done / total) * 100) + '%';
}

// ---------- trial ----------
function scaleBlock(dim, clipId, current) {
  const box = document.createElement('div');
  box.className = 'qblock';
  box.innerHTML = `<div class="qt">${dim.q}</div><div class="likert"></div><div class="choose" style="justify-content:space-between;margin-top:6px"><span class="note">${dim.lo} · 1</span><span class="note">7 · ${dim.hi}</span></div>`;
  const sc = box.querySelector('.likert');
  for (let v = 1; v <= 7; v++) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = v; b.dataset.value = v;
    if (state.ratings[clipId] && state.ratings[clipId][dim.k] === v) b.classList.add('sel');
    b.addEventListener('click', () => {
      sc.querySelectorAll('button').forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      if (!state.ratings[clipId]) state.ratings[clipId] = {};
      state.ratings[clipId][dim.k] = v;
      const r = state.ratings[clipId];
      const next = document.getElementById('btnNext');
      if (next) next.disabled = !DIMS.every((d) => r[d.k] != null);
    });
    sc.appendChild(b);
  }
  return box;
}

function renderTrial() {
  pairEl.classList.add('hidden');
  resultEl.classList.add('hidden');
  trialEl.classList.remove('hidden');
  const c = state.order[state.i];
  setProgress(state.i, state.order.length, `盲听 ${state.i + 1} / ${state.order.length}`);
  trialEl.innerHTML = `
    <div class="trial-head">
      <span class="pill">片段 ${state.i + 1} / ${state.order.length}</span>
      <span class="note">约 ${c.duration || 25} 秒 · 盲听</span>
    </div>
    <div class="audio-row"><audio id="audio" controls preload="metadata" src="${c.file}"></audio></div>
    <p class="note" style="margin-top:8px">听完后给下面 5 项打分（1 = 最弱，7 = 最强）。</p>
    <div id="ratings"></div>
    <div class="actions" style="margin-top:16px">
      <button class="btn" id="btnNext" disabled>下一段 →</button>
    </div>`;
  const ratings = document.getElementById('ratings');
  for (const dim of DIMS) ratings.appendChild(scaleBlock(dim, c.id, state.ratings[c.id]));
  const r = state.ratings[c.id];
  document.getElementById('btnNext').disabled = !(r && DIMS.every((d) => r[d.k] != null));
  document.getElementById('btnNext').addEventListener('click', () => {
    state.i++;
    if (state.i < state.order.length) renderTrial();
    else startPairs();
  });
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- 2AFC ----------
function startPairs() {
  const pool = shuffle(state.order);
  state.pairs = [];
  for (let i = 0; i + 1 < pool.length && state.pairs.length < 8; i += 2) {
    state.pairs.push({ a: pool[i], b: pool[i + 1], chosen: null });
  }
  state.pairI = 0;
  renderPair();
}

function renderPair() {
  trialEl.classList.add('hidden');
  pairEl.classList.remove('hidden');
  const p = state.pairs[state.pairI];
  setProgress(state.pairI, state.pairs.length, `二选一 ${state.pairI + 1} / ${state.pairs.length}`);
  pairEl.innerHTML = `
    <div class="trial-head">
      <span class="pill">二选一 ${state.pairI + 1} / ${state.pairs.length}</span>
      <span class="note">可以反复播放</span>
    </div>
    <div class="card">
      <p style="margin-top:0"><b>如果只能再听一首，你更想选哪一首？</b></p>
      <div class="qblock"><div class="qt">A</div><audio controls preload="metadata" src="${p.a.file}"></audio></div>
      <div class="qblock"><div class="qt">B</div><audio controls preload="metadata" src="${p.b.file}"></audio></div>
      <div class="choose" style="margin-top:14px">
        <button class="btn" id="chooseA">选 A</button>
        <button class="btn rose" id="chooseB">选 B</button>
      </div>
    </div>`;
  const go = (which) => {
    p.chosen = which;
    state.pairI++;
    if (state.pairI < state.pairs.length) renderPair();
    else computeAndShow();
  };
  document.getElementById('chooseA').addEventListener('click', () => go('a'));
  document.getElementById('chooseB').addEventListener('click', () => go('b'));
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

// ---------- statistics ----------
function zs(arr) {
  const m = arr.reduce((a, b) => a + b, 0) / arr.length;
  const sd = Math.sqrt(arr.reduce((a, b) => a + (b - m) ** 2, 0) / arr.length) || 1;
  return arr.map((v) => (v - m) / sd);
}
function solve(A, b) {
  const n = b.length;
  const M = A.map((row, i) => row.concat([b[i]]));
  for (let i = 0; i < n; i++) {
    let p = i;
    for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r;
    [M[i], M[p]] = [M[p], M[i]];
    const d = M[i][i] || 1e-9;
    for (let j = i; j <= n; j++) M[i][j] /= d;
    for (let r = 0; r < n; r++) {
      if (r === i) continue;
      const f = M[r][i];
      for (let j = i; j <= n; j++) M[r][j] -= f * M[i][j];
    }
  }
  return M.map((row) => row[n]);
}

function computeAndShow() {
  pairEl.classList.add('hidden');
  resultEl.classList.remove('hidden');

  const clips = state.order;
  const raw = clips.map((c) => {
    const f = c.features || {};
    return {
      rhythm: (f.pulse_clarity || 0) + (f.onset_rate_per_sec || 0) / 10,
      brightness: (f.spectral_centroid_hz || 2000) / 1000 + (f.high_ratio || 0) * 10,
      texture: (f.spectral_flatness || 0) * 10 + (f.zcr || 0) * 10,
      dynamics: (f.dynamic_range_db || 0) / 10 + (f.rms_std_db || 0) / 10,
    };
  });
  const names = ['rhythm', 'brightness', 'texture', 'dynamics'];
  const z = {};
  for (const k of names) z[k] = zs(raw.map((r) => r[k]));
  const X = clips.map((_, i) => names.map((k) => z[k][i]));
  const yRaw = clips.map((c) => (state.ratings[c.id] && state.ratings[c.id].liking) || 4);
  const yMean = yRaw.reduce((a, b) => a + b, 0) / yRaw.length;
  const ySd = Math.sqrt(yRaw.reduce((a, b) => a + (b - yMean) ** 2, 0) / yRaw.length) || 1;
  const y = yRaw.map((v) => (v - yMean) / ySd);

  const p = names.length;
  const lambda = 0.3;
  const A = [];
  for (let r = 0; r < p; r++) {
    A.push([]);
    for (let c = 0; c < p; c++) {
      let s = 0;
      for (let i = 0; i < X.length; i++) s += X[i][r] * X[i][c];
      A[r].push(s + (r === c ? lambda : 0));
    }
  }
  const b = [];
  for (let r = 0; r < p; r++) {
    let s = 0;
    for (let i = 0; i < X.length; i++) s += X[i][r] * y[i];
    b.push(s);
  }
  const betaArr = solve(A, b);
  const beta = {};
  names.forEach((k, i) => { beta[k] = +betaArr[i].toFixed(3); });

  // familiarity-liking correlation
  const fam = clips.map((c) => (state.ratings[c.id] && state.ratings[c.id].familiarity) || 4);
  const fm = fam.reduce((a, b2) => a + b2, 0) / fam.length;
  let cov = 0, vf = 0, vl = 0;
  for (let i = 0; i < clips.length; i++) {
    cov += (fam[i] - fm) * (yRaw[i] - yMean);
    vf += (fam[i] - fm) ** 2;
    vl += (yRaw[i] - yMean) ** 2;
  }
  const corr = cov / (Math.sqrt(vf * vl) || 1);

  // pairs consistency
  const idx = {};
  clips.forEach((c, i) => { idx[c.id] = i; });
  let hit = 0;
  for (const pr of state.pairs) {
    const ia = idx[pr.a.id], ib = idx[pr.b.id];
    let pred = 0;
    names.forEach((k, j) => { pred += beta[k] * (X[ib][j] - X[ia][j]); });
    const chosenB = pr.chosen === 'b';
    if ((pred > 0) === chosenB) hit++;
  }

  const meta = [
    { k: 'rhythm', label: '节律 / 律动', pos: '更容易被清晰的节拍、律动和推进感带动', neg: '更偏爱舒缓、少律动、平稳的片段' },
    { k: 'brightness', label: '明亮 / 高频', pos: '更偏爱明亮、通透、高频丰富的音色', neg: '更偏爱温暖、偏暗、低频更厚的音色' },
    { k: 'texture', label: '电子 / 颗粒感', pos: '电子、合成、颗粒感强的质感更吸引你', neg: '干净、原声、平滑的质感更吸引你' },
    { k: 'dynamics', label: '动态起伏', pos: '强弱对比大、有起伏的片段更让你喜欢', neg: '响度平稳、紧凑一致的片段更让你喜欢' },
  ];
  const betaHtml = meta.map((m) => {
    const v = beta[m.k];
    const w = Math.min(100, Math.abs(v) * 55);
    const cls = v >= 0 ? 'pos' : 'neg';
    const txt = v > 0.15 ? m.pos : v < -0.15 ? m.neg : '没有明显偏向（斜率接近 0）';
    return `<div class="metric beta"><span>${m.label}<br><span class="note">${txt}</span></span><div class="bar"><i style="width:${w}%;background:${v >= 0 ? 'var(--accent)' : '#b91c1c'}"></i></div><span class="val ${cls}">${v.toFixed(2)}</span></div>`;
  }).join('');

  const sorted = clips.slice().sort((a, b3) => ((state.ratings[b3.id] && state.ratings[b3.id].liking) || 0) - ((state.ratings[a.id] && state.ratings[a.id].liking) || 0));
  const topHtml = sorted.slice(0, 5).map((c, i) => `<div class="q" style="padding:7px 0"><span class="tag">${i + 1}</span>${c.name} — ${(c.artists || []).join(' / ')}</div>`).join('');

  resultEl.innerHTML = `
    <div class="card">
      <h2 style="margin-top:0">你的「声学偏好小档案」</h2>
      <p class="note">下面是 24 段片段上的偏好斜率（标准化；正/负表示该方向特征对你喜欢度的边际影响）。<b>只是探索性小样本（24 段），不是心理诊断，也没有常模。</b></p>
      <div style="margin-top:10px">${betaHtml}</div>
      <p class="note" style="margin-top:10px">熟悉度与喜欢度的相关：<b>${corr.toFixed(2)}</b>${Math.abs(corr) > 0.5 ? '（相关偏高，说明你喜欢的可能部分来自「听过」）' : ''}。</p>
      <p class="note">二选一与评分斜率的一致率：<b>${hit}/${state.pairs.length}</b>。</p>
    </div>
    <div class="card">
      <h2 style="margin-top:0">你最喜欢的 5 段</h2>
      ${topHtml}
      <p class="note" style="margin-top:8px">歌名在这里揭晓；音频仅供本项目试听。</p>
    </div>
    <div class="card">
      <h2 style="margin-top:0">接下来</h2>
      <p>把这份结果导出，发给邀请你参与的人（跟问卷的 JSON 一起）。</p>
      <div class="actions">
        <button class="btn" id="btnExport">导出我的听歌结果</button>
        <button class="btn ghost" id="btnAgain">再玩一次</button>
        <a class="btn ghost" href="survey.html">去填问卷</a>
      </div>
    </div>`;
  document.getElementById('btnExport').addEventListener('click', exportResult);
  document.getElementById('btnAgain').addEventListener('click', () => { localStorage.removeItem(STORE_KEY); location.reload(); });
  window.scrollTo({ top: 0, behavior: 'smooth' });

  window.__result = { beta, corr, hit, pairs: state.pairs.map((pr) => ({ a: pr.a.id, b: pr.b.id, chosen: pr.chosen })) };
  setProgress(1, 1, '完成');
}

function exportResult() {
  const data = {
    instrument: 'music_listen_v1',
    exportedAt: new Date().toISOString(),
    pid: state.pid,
    sample: '24 clips x 25s; blind; 8 2AFC pairs',
    clips: state.order.map((c) => ({
      index: c.index, id: c.id, name: c.name, artists: c.artists, file: c.file,
      features: c.features, ratings: state.ratings[c.id] || null,
    })),
    pairs: state.pairs.map((pr) => ({ a: pr.a.id, b: pr.b.id, chosen: pr.chosen })),
    result: window.__result || null,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `listen_${(state.pid || 'anon').replace(/[^\w\u4e00-\u9fff-]/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- start ----------
document.getElementById('btnStart').addEventListener('click', () => {
  state.pid = document.getElementById('pid').value.trim();
  state.startedAt = new Date().toISOString();
  state.order = shuffle(CLIPS);
  state.i = 0;
  state.ratings = {};
  state.pairs = [];
  state.pairI = 0;
  introEl.classList.add('hidden');
  renderTrial();
});
