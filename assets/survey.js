// Survey page logic for the music preference mini-site.
const STORE_KEY = 'music_pref_survey_v2';
const REVERSED = new Set(sections.flatMap((s) => s.items.filter((i) => i.reversed).map((i) => i.id)));
const TOTAL = sections.reduce((n, s) => n + s.items.length, 0);

let state = { background: {}, pid: '', items: {}, rank: {}, open: {} };
try {
  const saved = JSON.parse(localStorage.getItem(STORE_KEY) || 'null');
  if (saved) state = Object.assign(state, saved);
} catch (e) { /* ignore */ }

function el(html) {
  const t = document.createElement('template');
  t.innerHTML = html.trim();
  return t.content.firstElementChild;
}
function save() {
  try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
}
function updateProgress() {
  const answered = Object.values(state.items).filter((v) => v != null).length;
  const pct = TOTAL ? Math.round((answered / TOTAL) * 100) : 0;
  document.getElementById('progressText').textContent = `已答 ${answered} / ${TOTAL}`;
  document.getElementById('progressBar').style.width = pct + '%';
}

function likertRow(id, text, reversed, onChange) {
  const q = el(`<div class="q"><span class="txt">${text}${reversed ? '<span class="rev">（反向）</span>' : ''}</span><div class="likert"></div></div>`);
  const sc = q.querySelector('.likert');
  for (const v of [1, 2, 3, 4, 5]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = v;
    b.dataset.value = v;
    b.addEventListener('click', () => {
      sc.querySelectorAll('button').forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      onChange(v);
    });
    sc.appendChild(b);
  }
  return q;
}

// ---------- background ----------
const bg = document.getElementById('background');
bg.innerHTML = '<h2 style="margin-top:0"><span class="num">00</span>背景</h2><div class="row"></div>';
const bgRow = bg.querySelector('.row');
for (const f of bgFields) {
  const d = el(`<div><label class="fld">${f.label}</label><input type="${f.type}" id="bg_${f.id}"></div>`);
  (f.type === 'number' ? d.querySelector('input') : d.querySelector('input')).value = state.background[f.id] || '';
  d.querySelector('input').addEventListener('input', (e) => { state.background[f.id] = e.target.value; save(); });
  bgRow.appendChild(d);
}
const pidDiv = el('<div><label class="fld">昵称或代号（可选，方便认领结果）</label><input type="text" id="bg_pid"></div>');
pidDiv.querySelector('input').value = state.pid || '';
pidDiv.querySelector('input').addEventListener('input', (e) => { state.pid = e.target.value; save(); });
bgRow.appendChild(pidDiv);

// ---------- sections ----------
const root = document.getElementById('sections');
sections.forEach((sec, idx) => {
  const card = el(`<div class="card section"><h2 style="margin-top:0"><span class="num">${String(idx + 1).padStart(2, '0')}</span>${sec.title.replace(/^\d+\.\s*/, '')}</h2></div>`);
  for (const it of sec.items) {
    const q = likertRow(it.id, it.text, it.reversed, (v) => {
      state.items[it.id] = v;
      save();
      updateProgress();
    });
    if (state.items[it.id] != null) {
      const btn = q.querySelector(`.likert button[data-value="${state.items[it.id]}"]`);
      if (btn) btn.classList.add('sel');
    }
    card.appendChild(q);
  }
  root.appendChild(card);
});

// ---------- rank ----------
const rankCard = document.getElementById('rankCard');
rankCard.innerHTML = '<h2 style="margin-top:0"><span class="num">12</span>一首歌最吸引你的部分（1 = 最不重要，5 = 最重要）</h2>';
for (const r of rankItems) {
  const q = el(`<div class="q"><span class="txt">${r}</span><div class="likert"></div></div>`);
  const sc = q.querySelector('.likert');
  for (const v of [1, 2, 3, 4, 5]) {
    const b = document.createElement('button');
    b.type = 'button'; b.textContent = v; b.dataset.value = v;
    if (state.rank[r] === v) b.classList.add('sel');
    b.addEventListener('click', () => {
      sc.querySelectorAll('button').forEach((x) => x.classList.remove('sel'));
      b.classList.add('sel');
      state.rank[r] = v; save();
    });
    sc.appendChild(b);
  }
  rankCard.appendChild(q);
}

// ---------- open ----------
const openCard = document.getElementById('openCard');
openCard.innerHTML = '<h2 style="margin-top:0"><span class="num">13</span>开放题</h2>';
for (const o of openItems) {
  const q = el(`<div class="q"><label class="fld">${o.label}</label><textarea id="${o.id}"></textarea></div>`);
  q.querySelector('textarea').value = state.open[o.id] || '';
  q.querySelector('textarea').addEventListener('input', (e) => { state.open[o.id] = e.target.value; save(); });
  openCard.appendChild(q);
}

function computeScores() {
  const scores = {};
  for (const [key, ids] of Object.entries(KEYS)) {
    const vals = ids.map((id) => {
      const v = state.items[id];
      if (v == null) return null;
      return REVERSED.has(id) ? 6 - v : v;
    }).filter((v) => v != null);
    scores[key] = vals.length ? +(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2) : null;
  }
  return scores;
}

function renderResult(scores) {
  const rows = Object.entries(LABELS).map(([key, label]) => {
    const v = scores[key];
    const w = v == null ? 0 : ((v - 1) / 4) * 100;
    return `<div class="metric"><span>${label}</span><div class="bar"><i style="width:${w}%"></i></div><span class="val">${v == null ? '—' : v}</span></div>`;
  }).join('');
  const answered = Object.values(state.items).filter((v) => v != null).length;
  document.getElementById('result').innerHTML = `
    <div class="card">
      <h2 style="margin-top:0">你的自评均值</h2>
      <p class="note">下面是你在各个维度上的平均分（1–5，已处理反向题）。这些只是<b>你自己的自评</b>，没有常模，不构成诊断。请把它当成一次自我观察，不把它读成关于「你是什么样的人」的结论。</p>
      ${rows}
      <p class="note" style="margin-top:14px">已答题数：${answered}/${TOTAL}。如果没答完，分数会只按已答题目计算。</p>
    </div>`;
}

document.getElementById('btnCalc').addEventListener('click', () => {
  const answered = Object.values(state.items).filter((v) => v != null).length;
  if (answered < TOTAL) {
    const ok = confirm(`还有 ${TOTAL - answered} 题没有作答，结果会只按已答的题目计算。继续吗？`);
    if (!ok) return;
  }
  const scores = computeScores();
  state.scores = scores;
  save();
  renderResult(scores);
  document.getElementById('result').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
document.getElementById('btnExport').addEventListener('click', () => {
  const data = {
    instrument: 'music_pref_survey_v2',
    exportedAt: new Date().toISOString(),
    pid: state.pid || '',
    background: state.background,
    items: state.items,
    scores: computeScores(),
    rank: state.rank,
    open: state.open,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `survey_${(state.pid || 'anon').replace(/[^\w\u4e00-\u9fff-]/g, '_')}_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
});
document.getElementById('btnClear').addEventListener('click', () => {
  if (!confirm('清空所有已填内容？')) return;
  localStorage.removeItem(STORE_KEY);
  location.reload();
});

updateProgress();
