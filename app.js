'use strict';
const $ = s => document.querySelector(s);

const DEFAULT_MODULES = [
  {
    id: 'm1', subject: 'Базы данных', title: 'Транзакции и свойства ACID',
    notes: [
      'Транзакция — группа операций с БД, выполняемая как единое целое (COMMIT или ROLLBACK).',
      'Atomicity — принцип «всё или ничего» при сбое на любом шаге.',
      'Consistency — перевод БД из одного валидного состояния в другое.',
      'Isolation — параллельные транзакции не мешают друг другу.',
      'Durability — зафиксированные изменения сохраняются даже при сбое питания.'
    ],
    questions: [
      { id: 'q1', topic: 'Atomicity', q: 'Какое свойство ACID гарантирует принцип «всё или ничего»?', a: 'Atomicity (Атомарность)', d: ['Durability', 'Isolation', 'Normalization'] },
      { id: 'q2', topic: 'Durability', q: 'Что обеспечивает сохранность данных после COMMIT при сбое питания?', a: 'Durability (Долговечность)', d: ['Consistency', 'Read Uncommitted', 'Кэш RAM'] },
      { id: 'q3', topic: 'ROLLBACK', q: 'Какая команда SQL отменяет все незафиксированные изменения?', a: 'ROLLBACK', d: ['TRUNCATE', 'COMMIT', 'SAVEPOINT'] },
      { id: 'q4', topic: 'Dirty Read', q: 'Как называется чтение неподтверждённых данных другой транзакции?', a: 'Dirty Read', d: ['Phantom Read', 'Deadlock', 'Index Scan'] }
    ]
  },
  {
    id: 'm2', subject: 'Экономика', title: 'Рыночное равновесие и инфляция',
    notes: [
      'Равновесная цена (Pe) — цена, при которой спрос равен предложению (Qd = Qs).',
      'Дефицит возникает, если цена установлена ниже равновесной.',
      'Инфляция издержек — рост цен из-за удорожания сырья и зарплат.',
      'Стагфляция — одновременный рост инфляции и спад производства.'
    ],
    questions: [
      { id: 'q5', topic: 'Дефицит', q: 'Что возникает на рынке, если цена зафиксирована ниже точки равновесия?', a: 'Дефицит товара (Qd > Qs)', d: ['Излишек товара', 'Дефляция', 'Снижение спроса'] },
      { id: 'q6', topic: 'Стагфляция', q: 'Сочетание высокой инфляции со спадом производства и безработицей:', a: 'Стагфляция', d: ['Дефляция', 'Гиперинфляция', 'Бум'] },
      { id: 'q7', topic: 'Инфляция издержек', q: 'Чем вызвана инфляция издержек производства?', a: 'Ростом цен на сырьё, логистику и зарплаты', d: ['Печатью денег ЦБ', 'Снижением налогов', 'Ростом курса валюты'] }
    ]
  }
];

let state = JSON.parse(localStorage.getItem('synapse_lms_v3') || 'null') || {
  user: 'Алихан (ИС-21)', role: 'Студент', xp: 250, correct: 8, total: 10,
  modules: DEFAULT_MODULES, gaps: [],
  gradebook: [
    { name: 'Аружан Серикбай', module: 'Базы данных (ACID)', score: 92, status: 'Допущена' },
    { name: 'Данияр Касымов', module: 'Базы данных (ACID)', score: 78, status: 'Допущен' },
    { name: 'Ернар Тлеубергенов', module: 'Базы данных (ACID)', score: 45, status: 'Закрывает пробелы' }
  ]
};

let activeMod = null, eq = [], ei = 0, ec = 0, ee = 0, drill = false;
let tet = { run: false, raf: 0, list: [], idx: 0, stack: [], cur: null, sx: 210, tx: 210, laser: null, pts: [], sc: 0 };

function save() {
  localStorage.setItem('synapse_lms_v3', JSON.stringify(state));
  const acc = state.total ? Math.round((state.correct / state.total) * 100) : 100;
  const rdy = Math.min(100, Math.max(15, acc - state.gaps.length * 8));
  $('#sb-role').textContent = `${state.role} • ИС-21`;
  $('#sb-user').textContent = state.user;
  $('#sb-bar').style.width = `${rdy}%`;
  $('#sb-pct').textContent = `${rdy}%`;
  $('#kpi-modules').textContent = state.modules.length;
  $('#kpi-acc').textContent = `${acc}%`;
  $('#kpi-gaps').textContent = state.gaps.length;
  $('#kpi-xp').textContent = state.xp;
}

function toast(m) {
  const el = $('#toast'); el.textContent = m; el.classList.remove('hidden');
  clearTimeout(el._t); el._t = setTimeout(() => el.classList.add('hidden'), 4000);
}

// Навигация
document.querySelectorAll('.nav-btn').forEach(b => b.onclick = () => {
  document.querySelectorAll('.nav-btn').forEach(x => x.classList.remove('active'));
  b.classList.add('active');
  const t = b.dataset.tab;
  document.querySelectorAll('.tab-view').forEach(v => v.classList.add('hidden'));
  $(`#tab-${t}`).classList.remove('hidden');
  if (t !== 'arcade') { tet.run = false; cancelAnimationFrame(tet.raf); }
  if (t === 'arcade') { $('#arc-mod-select').innerHTML = state.modules.map(m => `<option value="${m.id}">${m.title}</option>`).join(''); drawTet(); }
  if (t === 'exam') renderExamSetup();
  if (t === 'teacher') renderTeacher();
  if (t === 'rating') renderRating();
});

// Профиль
$('#btn-switch-user').onclick = () => { $('#inp-fullname').value = state.user; $('#inp-role').value = state.role; $('#profile-modal').classList.remove('hidden'); };
$('#btn-cancel-profile').onclick = () => $('#profile-modal').classList.add('hidden');
$('#btn-save-profile').onclick = () => {
  if ($('#inp-fullname').value.trim()) state.user = $('#inp-fullname').value.trim();
  state.role = $('#inp-role').value; save(); $('#profile-modal').classList.add('hidden'); toast('Профиль обновлён');
};

// Загрузка файлов (PDF / DOCX / TXT)
const ld = b64 => new Promise((res, rej) => { const s = document.createElement('scr' + 'ipt'); s.src = atob(b64); s.onload = res; s.onerror = rej; document.head.appendChild(s); });
$('#file-input').onchange = async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    let t = ''; $('#file-status').textContent = 'Чтение файла...';
    if (/\.pdf$/i.test(f.name)) {
      if (!window.pdfjsLib) await ld('aHR0cHM6Ly9jZG4uanNkZWxpdnIubmV0L25wbS9wZGZqcy1kaXN0QDMuMTEuMTc0L2J1aWxkL3BkZi5taW4uanM=');
      pdfjsLib.GlobalWorkerOptions.workerSrc = atob('aHR0cHM6Ly9jZG4uanNkZWxpdnIubmV0L25wbS9wZGZqcy1kaXN0QDMuMTEuMTc0L2J1aWxkL3BkZi53b3JrZXIubWluLmpz');
      const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) { const c = await (await pdf.getPage(i)).getTextContent(); t += c.items.map(x => x.str).join(' ') + ' '; }
    } else if (/\.docx$/i.test(f.name)) {
      if (!window.mammoth) await ld('aHR0cHM6Ly9jZG4uanNkZWxpdnIubmV0L25wbS9tYW1tb3RoQDEuNi4wL21hbW1vdGguYnJvd3Nlci5taW4uanM=');
      t = (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value;
    } else t = await f.text();
    if (t.trim().length < 100) throw new Error('Мало текста в файле');
    $('#source-text').value = t.trim(); $('#file-status').textContent = `Загружен: ${f.name}`;
  } catch (err) { $('#file-status').textContent = ''; toast(err.message || 'Ошибка чтения'); }
};

// Модули и конспекты
function renderModules() {
  $('#modules-grid').innerHTML = state.modules.map(m => `<div class="mod-card" data-id="${m.id}"><div><span class="badge">${m.subject}</span><h3>${m.title}</h3><p class="muted small" style="margin-top:6px">${m.notes.length} тезисов • ${m.questions.length} уровней</p></div><span class="small accent">Открыть конспект →</span></div>`).join('');
  document.querySelectorAll('.mod-card').forEach(c => c.onclick = () => {
    activeMod = state.modules.find(x => x.id === c.dataset.id);
    $('#nv-tag').textContent = activeMod.subject; $('#nv-title').textContent = activeMod.title;
    $('#nv-body').innerHTML = '<ul>' + activeMod.notes.map(n => `<li>${n}</li>`).join('') + '</ul>';
    $('#note-viewer').classList.remove('hidden');
  });
}
$('#btn-open-upload').onclick = () => $('#upload-panel').classList.remove('hidden');
$('#btn-close-upload').onclick = () => $('#upload-panel').classList.add('hidden');
$('#nv-copy').onclick = () => { if (activeMod) { navigator.clipboard.writeText(activeMod.notes.join('\n')); toast('Конспект скопирован'); } };
$('#nv-start-arcade').onclick = () => { document.querySelector('[data-tab="arcade"]').click(); if (activeMod) { $('#arc-mod-select').value = activeMod.id; startTet(); } };

$('#btn-build-module').onclick = () => {
  const txt = $('#source-text').value.trim(); if (txt.length < 100) return toast('Минимум 100 символов');
  const title = (txt.split('\n')[0] || 'Учебная лекция').slice(0, 48);
  const sents = txt.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(s => s.length > 20 && s.length < 220);
  const pairs = [], rx = /([А-ЯA-ZЁ0-9][а-яa-zёА-ЯA-ZЁ0-9\s()-]{2,32})\s*(?:[—–-]|\s+это\s+|:)\s+([^.!?]{12,95}[.!?]?)/g;
  let m; while ((m = rx.exec(txt)) && pairs.length < 5) pairs.push({ term: m[1].trim(), def: m[2].trim() });
  for (let s of sents) { if (pairs.length >= 5) break; const w = s.split(' '); if (w.length > 4) pairs.push({ term: w.slice(0, 2).join(' '), def: w.slice(2).join(' ').slice(0, 85) }); }
  while (pairs.length < 4) pairs.push({ term: `Тезис ${pairs.length + 1}`, def: sents[0] || txt.slice(0, 80) });
  const mod = {
    id: 'm_' + Date.now(), subject: 'Загруженный курс', title,
    notes: pairs.map(p => `${p.term} — ${p.def}`),
    questions: pairs.map((p, i) => ({ id: 'q_' + Date.now() + i, topic: p.term, q: `Что означает «${p.term}»?`, a: p.def, d: pairs.filter((_, j) => j !== i).map(x => x.def).slice(0, 3) }))
  };
  state.modules.unshift(mod); save(); renderModules(); $('#upload-panel').classList.add('hidden'); toast('Модуль создан');
};

// 8-bit Тетрис-Баттл
const tcv = $('#tetris-cv'), tcx = tcv.getContext('2d');
$('#btn-arc-start').onclick = startTet;
function startTet() {
  const mod = state.modules.find(m => m.id === $('#arc-mod-select').value) || state.modules[0];
  tet = { run: true, raf: 0, list: [...mod.questions].sort(() => Math.random() - 0.5), idx: 0, stack: [], cur: null, sx: 210, tx: 210, laser: null, pts: [], sc: 0 };
  $('#arc-score').textContent = 'СЧЁТ: 0 XP'; spawnTet(); loopTet();
}
function spawnTet() {
  if (tet.idx >= tet.list.length) { tet.run = false; $('#arc-term').textContent = 'ПОБЕДА! ВСЕ БЛОКИ СБИТЫ'; $('#arc-btns').innerHTML = `<div class="feedback">Заработано +${tet.sc} XP!</div>`; drawTet(); return; }
  const it = tet.list[tet.idx], cols = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#a855f7'];
tet.cur = { x: 45 + Math.floor(Math.random() * 3) * 115, y: -45, w: 100, h: 42, sp: 0.45 + tet.idx * 0.05, cl: cols[tet.idx % 5], it };
$('#arc-term').textContent = it.topic;
const opts = [it.a, ...it.d].sort(() => Math.random() - 0.5);
$('#arc-btns').innerHTML = '';
opts.forEach(o => {
const b = document.createElement('button'); b.className = 'opt-btn'; b.textContent = o;
b.onclick = () => {
if (!tet.run || !tet.cur) return;
document.querySelectorAll('#arc-btns .opt-btn').forEach(x => x.disabled = true);
if (o === it.a) {
b.classList.add('ok'); tet.tx = tet.cur.x + 50; tet.laser = { x: tet.tx, y: 390, ty: tet.cur.y + 20 };
for (let i = 0; i < 20; i++) tet.pts.push({ x: tet.tx, y: tet.cur.y + 20, vx: (Math.random() - 0.5) * 7, vy: (Math.random() - 0.5) * 7, l: 22, cl: tet.cur.cl });
tet.sc += 50; state.xp += 50; state.correct++; state.total++; state.gaps = state.gaps.filter(g => g.id !== it.id); save();
$('#arc-score').textContent = СЧЁТ: ${tet.sc} XP; tet.cur = null; tet.idx++;
setTimeout(() => { if (tet.run) spawnTet(); }, 400);
} else {
b.classList.add('err'); state.total++; if (!state.gaps.some(g => g.id === it.id)) state.gaps.push(it); save();
toast('Ошибка! Блок ускорился'); if (tet.cur) tet.cur.sp += 1.4;
}
};
$('#arc-btns').appendChild(b);
});
}
function drawTet() {
tcx.fillStyle = '#05070c'; tcx.fillRect(0, 0, 420, 460);
tcx.strokeStyle = '#334155'; tcx.lineWidth = 2; tcx.strokeRect(20, 2, 380, 408);
tet.stack.forEach((r, i) => {
const y = 408 - (i + 1) * 36; tcx.fillStyle = r.cl; tcx.fillRect(24, y + 2, 372, 32);
tcx.fillStyle = '#05070c'; tcx.font = 'bold 11px monospace'; tcx.textAlign = 'center'; tcx.fillText(r.topic.toUpperCase(), 210, y + 22);
});
if (tet.cur) {
const f = tet.cur; tcx.fillStyle = f.cl; tcx.fillRect(f.x, f.y, f.w, f.h);
tcx.fillStyle = '#fff'; tcx.font = 'bold 12px monospace'; tcx.textAlign = 'center'; tcx.fillText(f.it.topic.slice(0, 13), f.x + 50, f.y + 25);
}
if (tet.laser) { tcx.fillStyle = '#22d3ee'; tcx.fillRect(tet.laser.x - 2, tet.laser.ty, 4, tet.laser.y - tet.laser.ty); }
tet.sx += (tet.tx - tet.sx) * 0.25;
tcx.fillStyle = '#38bdf8'; tcx.fillRect(tet.sx - 18, 434, 36, 10); tcx.fillRect(tet.sx - 6, 424, 12, 10);
tet.pts.forEach(p => { tcx.fillStyle = p.cl; tcx.fillRect(p.x, p.y, 4, 4); });
}
function loopTet() {
if (!tet.run) return;
if (tet.laser) { tet.laser.y -= 25; if (tet.laser.y <= tet.laser.ty) tet.laser = null; }
tet.pts.forEach(p => { p.x += p.vx; p.y += p.vy; p.l--; }); tet.pts = tet.pts.filter(p => p.l > 0);
if (tet.cur) {
tet.cur.y += tet.cur.sp;
if (tet.cur.y + tet.cur.h >= 408 - tet.stack.length * 36) {
tet.stack.push({ topic: tet.cur.it.topic, cl: tet.cur.cl });
if (!state.gaps.some(g => g.id === tet.cur.it.id)) state.gaps.push(tet.cur.it); save();
if (tet.stack.length >= 6) { tet.run = false; $('#arc-term').textContent = 'СТАКАН ЗАПОЛНЕН'; drawTet(); return; }
tet.idx++; spawnTet();
}
}
drawTet(); if (tet.run) tet.raf = requestAnimationFrame(loopTet);
}
// Симулятор РК и пробелы
function renderExamSetup() {
$('#exam-module-select').innerHTML = state.modules.map(m => <option value="${m.id}">${m.title}</option>).join('');
$('#gaps-card').classList.toggle('hidden', !state.gaps.length);
$('#gaps-list').innerHTML = state.gaps.map(g => <div class="gap-item"><strong>${g.topic}</strong> — ${g.q}</div>).join('');
}
$('#btn-run-exam').onclick = () => startExam((state.modules.find(m => m.id === $('#exam-module-select').value) || state.modules[0]).questions, false);
$('#btn-drill-gaps').onclick = () => { if (state.gaps.length) startExam([...state.gaps], true); };
function startExam(qs, d) {
drill = d; eq = [...qs].sort(() => Math.random() - 0.5); ei = 0; ec = 0; ee = 0;
$('#exam-summary').classList.add('hidden'); $('#exam-runner').classList.remove('hidden'); showQ();
}
function showQ() {
const it = eq[ei]; $('#ex-progress').textContent = Вопрос ${ei + 1} из ${eq.length}; $('#ex-question').textContent = it.q;
$('#ex-feedback').classList.add('hidden'); $('#ex-next').classList.add('hidden');
$('#ex-options').innerHTML = '';
[it.a, ...it.d].sort(() => Math.random() - 0.5).forEach(o => {
const b = document.createElement('button'); b.className = 'opt-btn'; b.textContent = o;
b.onclick = () => {
document.querySelectorAll('#ex-options .opt-btn').forEach(x => { x.disabled = true; if (x.textContent === it.a) x.classList.add('ok'); });
state.total++; $('#ex-feedback').classList.remove('hidden');
if (o === it.a) { ec++; state.correct++; state.xp += 35; state.gaps = state.gaps.filter(g => g.id !== it.id); $('#ex-feedback').textContent = 'Верно! Тема подтверждена.'; }
else { b.classList.add('err'); ee++; if (!state.gaps.some(g => g.id === it.id)) state.gaps.push(it); $('#ex-feedback').textContent = 'Ошибка. Добавлено в Банк пробелов.'; }
save(); $('#ex-next').classList.remove('hidden');
};
$('#ex-options').appendChild(b);
});
}
$('#ex-next').onclick = () => {
ei++; if (ei < eq.length) return showQ();
$('#exam-runner').classList.add('hidden'); $('#exam-summary').classList.remove('hidden');
const pct = Math.round((ec / eq.length) * 100);
$('#sum-score').textContent = ${pct}%; $('#sum-ok').textContent = ec; $('#sum-err').textContent = ee;
$('#sum-verdict').textContent = pct >= 70 ? 'Допуск к РК подтверждён (70%+).' : 'Рекомендуется закрыть пробелы.';
state.gradebook.unshift({ name: state.user, module: 'Контроль РК', score: pct, status: pct >= 70 ? 'Допущен' : 'Закрывает пробелы' });
save(); renderExamSetup();
};
$('#btn-retry-exam').onclick = () => { $('#exam-summary').classList.add('hidden'); renderExamSetup(); };
// Кабинет преподавателя и рейтинг
function renderTeacher() {
$('#invite-link').value = window.location.href.split('?')[0] + '?group=IS-21';
$('#heatmap-list').innerHTML = [{ t: 'Isolation транзакций', p: 64 }, { t: 'Инфляция издержек', p: 48 }].map(w => <div class="hm-row"><div class="row space-between"><strong>${w.t}</strong><span class="warn mono">${w.p}% ошибок</span></div><div class="hm-bar"><div class="hm-fill" style="width:${w.p}%"></div></div></div>).join('');
$('#gradebook-body').innerHTML = state.gradebook.map(r => <tr><td><strong>${r.name}</strong></td><td class="muted">${r.module}</td><td class="mono ok">${r.score}%</td><td>${r.status}</td></tr>).join('');
}
$('#btn-copy-invite').onclick = () => { navigator.clipboard.writeText($('#invite-link').value); toast('Ссылка скопирована'); };
$('#btn-export-csv').onclick = () => {
const csv = '\uFEFFСтудент;Модуль;Результат;Статус\n' + state.gradebook.map(r => ${r.name};${r.module};${r.score}%;${r.status}).join('\n');
const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' })); a.download = 'vedomost.csv'; a.click();
};
function renderRating() {
const list = [{ n: 'Аружан Серикбай', x: 480 }, { n: state.user, x: state.xp, me: 1 }, { n: 'Мадина Омарова', x: 340 }].sort((a, b) => b.x - a.x);
$('#leaderboard-list').innerHTML = list.map((u, i) => <div class="lb-row ${u.me ? 'me' : ''}"><div class="row"><span class="mono muted">#${i + 1}</span><strong>${u.n}</strong></div><span class="mono accent">${u.x} XP</span></div>).join('');
}
save(); renderModules();
