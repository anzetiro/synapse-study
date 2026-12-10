'use strict';
const $ = s => document.querySelector(s);

const DEFAULT_MODULES = [
  {
    id: 'm1',
    subject: 'Базы данных',
    title: 'Транзакции и свойства ACID',
    notes: [
      'Транзакция — группа операций с БД, выполняемая как единое целое (COMMIT или ROLLBACK).',
      'Atomicity (Атомарность) — принцип «всё или ничего» при сбое на любом шаге.',
      'Consistency (Согласованность) — перевод БД из одного валидного состояния в другое.',
      'Isolation (Изолированность) — параллельные транзакции не влияют на промежуточные данные друг друга.',
      'Durability (Долговечность) — зафиксированные изменения сохраняются даже при отключении питания.'
    ],
    questions: [
      { id: 'q1', topic: 'Atomicity', q: 'Какое свойство ACID гарантирует принцип «всё или ничего» при сбое транзакции?', a: 'Atomicity (Атомарность)', d: ['Durability (Долговечность)', 'Isolation (Изолированность)', 'Normalization (Нормализация)'] },
      { id: 'q2', topic: 'Durability', q: 'Что обеспечивает сохранность данных после команды COMMIT при отключении питания?', a: 'Durability (Долговечность)', d: ['Consistency (Согласованность)', 'Read Uncommitted', 'Кэширование в RAM'] },
      { id: 'q3', topic: 'ROLLBACK', q: 'Какая команда SQL полностью отменяет все незафиксированные изменения текущей транзакции?', a: 'ROLLBACK', d: ['TRUNCATE', 'COMMIT', 'SAVEPOINT'] },
      { id: 'q4', topic: 'Dirty Read', q: 'Как называется чтение данных, которые ещё не подтверждены другой параллельной транзакцией?', a: 'Dirty Read (Грязное чтение)', d: ['Phantom Read', 'Deadlock', 'Index Scan'] }
    ]
  },
  {
    id: 'm2',
    subject: 'Экономика',
    title: 'Рыночное равновесие и инфляция',
    notes: [
      'Равновесная цена (Pe) — цена, при которой объём спроса равен объёму предложения (Qd = Qs).',
      'Дефицит возникает, если государственная или рыночная цена установлена ниже равновесной.',
      'Инфляция издержек — рост цен из-за удорожания сырья, энергоносителей и заработных плат.',
      'Стагфляция — одновременный рост инфляции и спад производства на фоне безработицы.'
    ],
    questions: [
      { id: 'q5', topic: 'Дефицит', q: 'Что возникает на рынке, если цена товара зафиксирована ниже точки равновесия (Pe)?', a: 'Дефицит товара (Qd > Qs)', d: ['Затоваривание и излишек', 'Дефляция цен', 'Снижение спроса до нуля'] },
      { id: 'q6', topic: 'Стагфляция', q: 'Как называется сочетание высокой инфляции со спадом производства и ростом безработицы?', a: 'Стагфляция', d: ['Дефляция', 'Гиперинфляция спроса', 'Экономический бум'] },
      { id: 'q7', topic: 'Инфляция издержек', q: 'Чем вызвана инфляция издержек производства?', a: 'Ростом цен на сырьё, логистику и зарплаты', d: ['Избыточной печатью денег ЦБ', 'Снижением налогов для бизнеса', 'Ростом курса национальной валюты'] }
    ]
  }
];

const DEFAULT_GRADEBOOK = [
  { name: 'Аружан Серикбай', module: 'Базы данных (ACID)', score: 92, status: 'Допущена' },
  { name: 'Данияр Касымов', module: 'Базы данных (ACID)', score: 78, status: 'Допущен' },
  { name: 'Мадина Омарова', module: 'Экономика и инфляция', score: 88, status: 'Допущена' },
  { name: 'Ернар Тлеубергенов', module: 'Базы данных (ACID)', score: 45, status: 'Закрывает пробелы' }
];

let state = JSON.parse(localStorage.getItem('synapse_lms_v2') || 'null') || {
  user: 'Алихан (ИС-21)',
  role: 'Студент',
  xp: 250,
  correctTotal: 8,
  answeredTotal: 10,
  modules: DEFAULT_MODULES,
  gaps: [],
  gradebook: DEFAULT_GRADEBOOK
};

let activeMod = null;

function saveState() {
  localStorage.setItem('synapse_lms_v2', JSON.stringify(state));
  updateKPI();
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 4000);
}

function updateKPI() {
  $('#sb-role').textContent = `${state.role} • ИС-21`;
  $('#sb-user').textContent = state.user;
  const acc = state.answeredTotal ? Math.round((state.correctTotal / state.answeredTotal) * 100) : 100;
  const readiness = Math.min(100, Math.max(15, acc - state.gaps.length * 8));

  $('#sb-bar').style.width = `${readiness}%`;
  $('#sb-pct').textContent = `${readiness}%`;
  $('#kpi-modules').textContent = state.modules.length;
  $('#kpi-acc').textContent = `${acc}%`;
  $('#kpi-gaps').textContent = state.gaps.length;
  $('#kpi-xp').textContent = state.xp;
}

// Навигация по вкладкам
document.querySelectorAll('.nav-btn').forEach(btn => {
  btn.onclick = () => {
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.querySelectorAll('.tab-view').forEach(v => v.classList.add('hidden'));
    $(`#tab-${tab}`).classList.remove('hidden');

    if (tab !== 'arcade') stopTetris();
    if (tab === 'arcade') renderArcadeSetup();
    if (tab === 'exam') renderExamSetup();
    if (tab === 'teacher') renderTeacherView();
    if (tab === 'rating') renderRatingView();
  };
});

// Смена профиля
$('#btn-switch-user').onclick = () => {
  $('#inp-fullname').value = state.user;
  $('#inp-role').value = state.role;
  $('#profile-modal').classList.remove('hidden');
};
$('#btn-cancel-profile').onclick = () => $('#profile-modal').classList.add('hidden');
$('#btn-save-profile').onclick = () => {
  const name = $('#inp-fullname').value.trim();
  if (name) state.user = name;
  state.role = $('#inp-role').value;
  saveState();
  $('#profile-modal').classList.add('hidden');
  toast(`Профиль обновлён: ${state.user} (${state.role})`);
};

// Загрузка файлов (PDF / DOCX / TXT) через Base64
const ld = b64 => new Promise((res, rej) => {
  const s = document.createElement('scr' + 'ipt');
  s.src = atob(b64);
  s.onload = res;
  s.onerror = rej;
  document.head.appendChild(s);
});

const B64_PDF = 'aHR0cHM6Ly9jZG4uanNkZWxpdnIubmV0L25wbS9wZGZqcy1kaXN0QDMuMTEuMTc0L2J1aWxkL3BkZi5taW4uanM=';
const B64_WRK = 'aHR0cHM6Ly9jZG4uanNkZWxpdnIubmV0L25wbS9wZGZqcy1kaXN0QDMuMTEuMTc0L2J1aWxkL3BkZi53b3JrZXIubWluLmpz';
const B64_DOC = 'aHR0cHM6Ly9jZG4uanNkZWxpdnIubmV0L25wbS9tYW1tb3RoQDEuNi4wL21hbW1vdGguYnJvd3Nlci5taW4uanM=';

$('#file-input').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    let t = '';
    $('#file-status').textContent = 'Извлечение структуры документа...';
    if (/\.pdf$/i.test(f.name)) {
      if (!window.pdfjsLib) await ld(B64_PDF);
      pdfjsLib.GlobalWorkerOptions.workerSrc = atob(B64_WRK);
      const pdf = await pdfjsLib.getDocument({ data: await f.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const c = await (await pdf.getPage(i)).getTextContent();
        t += c.items.map(x => x.str).join(' ') + ' ';
      }
    } else if (/\.docx$/i.test(f.name)) {
      if (!window.mammoth) await ld(B64_DOC);
      t = (await mammoth.extractRawText({ arrayBuffer: await f.arrayBuffer() })).value;
    } else {
      t = await f.text();
    }
    if (t.trim().length < 100) throw new Error('В документе слишком мало текста (нужно от 100 символов)');
    $('#source-text').value = t.trim();
    $('#file-status').textContent = `Файл обработан: ${f.name} (${t.trim().length} симв.)`;
  } catch (err) {
    $('#file-status').textContent = '';
    toast(err.message || 'Ошибка чтения файла');
  }
};
// ---------- Вкладка 1: Модули и генератор конспекта ----------
function renderModules() {
  const grid = $('#modules-grid');
  grid.innerHTML = '';
  state.modules.forEach(mod => {
    const card = document.createElement('div');
    card.className = 'mod-card';
    card.innerHTML = `
      <div>
        <span class="badge">${mod.subject}</span>
        <h3>${mod.title}</h3>
        <p class="muted small" style="margin-top:6px">${mod.notes.length} тезисов • ${mod.questions.length} игровых уровней</p>
      </div>
      <div class="row space-between">
        <span class="small accent">Открыть конспект →</span>
      </div>
    `;
    card.onclick = () => openNoteViewer(mod);
    grid.appendChild(card);
  });
}

function openNoteViewer(mod) {
  activeMod = mod;
  $('#nv-tag').textContent = mod.subject;
  $('#nv-title').textContent = mod.title;
  $('#nv-body').innerHTML = '<ul>' + mod.notes.map(n => `<li>${n}</li>`).join('') + '</ul>';
  $('#note-viewer').classList.remove('hidden');
  $('#note-viewer').scrollIntoView({ behavior: 'smooth' });
}

$('#btn-open-upload').onclick = () => $('#upload-panel').classList.remove('hidden');
$('#btn-close-upload').onclick = () => $('#upload-panel').classList.add('hidden');

$('#nv-copy').onclick = () => {
  if (!activeMod) return;
  navigator.clipboard.writeText(`${activeMod.title}\n\n` + activeMod.notes.map(n => `• ${n}`).join('\n'));
  toast('Структурированный конспект скопирован для тетради');
};

$('#nv-start-arcade').onclick = () => {
  document.querySelector('[data-tab="arcade"]').click();
  if (activeMod) {
    $('#arc-mod-select').value = activeMod.id;
    startTetrisGame();
  }
};

function parseLectureToModule(text) {
  const clean = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
  const lines = clean.split('\n').map(l => l.trim()).filter(Boolean);
  const title = (lines[0] || 'Учебная лекция').replace(/^#+\s*/, '').slice(0, 50);

  const sents = clean.replace(/\n+/g, ' ').split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(s => s.length >= 25 && s.length <= 230);
  const pairs = [];
  const used = new Set();

  const rx = /(?:^|[.!?]\s+|\n)([А-ЯA-ZЁ0-9][а-яa-zёА-ЯA-ZЁ0-9\s()«»"/-]{2,36})\s*(?:[—–-]|\s+это\s+|:)\s+([^.!?\n]{14,110}[.!?]?)/g;
  let m;
  while ((m = rx.exec(clean)) !== null && pairs.length < 6) {
    const term = m[1].replace(/^[\d.)•\-*\s]+/, '').trim();
    const def = m[2].trim();
    if (term.length >= 2 && !used.has(term.toLowerCase())) {
      used.add(term.toLowerCase());
      pairs.push({ term, def });
    }
  }

  for (const s of sents) {
    if (pairs.length >= 5) break;
    const words = s.split(' ');
    if (words.length >= 5) {
      const term = words.slice(0, 2).join(' ').replace(/[,:;]$/, '');
      const def = words.slice(2).join(' ').slice(0, 95);
      if (term.length >= 3 && !used.has(term.toLowerCase())) {
        used.add(term.toLowerCase());
        pairs.push({ term, def });
      }
    }
  }

  while (pairs.length < 4) {
    pairs.push({ term: `Тезис №${pairs.length + 1}`, def: sents[0] || clean.slice(0, 90) });
  }

  const questions = pairs.map((p, idx) => {
    const distractors = pairs.filter((_, i) => i !== idx).map(x => x.def).sort(() => Math.random() - 0.5).slice(0, 3);
    while (distractors.length < 3) distractors.push('Положение из смежного раздела дисциплины');
    return {
      id: 'q_' + Date.now() + '_' + idx,
      topic: p.term,
      q: `Что означает термин «${p.term}»?`,
      a: p.def,
      d: distractors
    };
  });

  return {
    id: 'mod_' + Date.now(),
    subject: 'Загруженный курс',
    title,
    notes: pairs.map(p => `${p.term} — ${p.def}`),
    questions
  };
}

$('#btn-build-module').onclick = () => {
  const txt = $('#source-text').value.trim();
  if (txt.length < 100) return toast('Введите или загрузите текст лекции (от 100 символов)');
  const newMod = parseLectureToModule(txt);
  state.modules.unshift(newMod);
  saveState();
  renderModules();
  $('#upload-panel').classList.add('hidden');
  $('#source-text').value = '';
  $('#file-status').textContent = '';
  openNoteViewer(newMod);
  toast('Учебный модуль и уровни 8-bit игры созданы');
};

// ---------- Вкладка 2: 8-BIT ТЕТРИС + КОСМИЧЕСКИЙ ИСТРЕБИТЕЛЬ ----------
const tcv = $('#tetris-cv');
const tcx = tcv.getContext('2d');
const T_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#a855f7'];
const T_SHAPES = [
  [[1,1,1,1]],
  [[1,1],[1,1]],
  [[0,1,0],[1,1,1]],
  [[1,1,0],[0,1,1]],
  [[1,0,0],[1,1,1]]
];

let tet = {
  run: false,
  raf: null,
  qList: [],
  qIdx: 0,
  stack: [], // занятые ряды внизу стакана (каждый ряд 36px)
  falling: null,
  shipX: 210,
  targetX: 210,
  laser: null,
  particles: [],
  score: 0
};

function renderArcadeSetup() {
  const sel = $('#arc-mod-select');
  sel.innerHTML = state.modules.map(m => `<option value="${m.id}">${m.subject}: ${m.title}</option>`).join('');
  drawTetris();
}

function stopTetris() {
  tet.run = false;
  cancelAnimationFrame(tet.raf);
}

$('#btn-arc-start').onclick = () => startTetrisGame();

function startTetrisGame() {
  const mod = state.modules.find(m => m.id === $('#arc-mod-select').value) || state.modules[0];
  tet.qList = [...mod.questions].sort(() => Math.random() - 0.5);
  tet.qIdx = 0;
  tet.stack = [];
  tet.laser = null;
  tet.particles = [];
  tet.score = 0;
  tet.run = true;
  $('#arc-score').textContent = 'СЧЁТ: 0 XP';
  $('#arc-status-badge').textContent = '8-BIT ENGINE • ACTIVE';
  spawnTetrisBlock();
  tetrisLoop();
}

function spawnTetrisBlock() {
  if (tet.qIdx >= tet.qList.length) {
    tet.run = false;
    $('#arc-term').textContent = 'ПОБЕДА! ВСЕ БЛОКИ УНИЧТОЖЕНЫ';
    $('#arc-btns').innerHTML = `<div class="feedback">Отличный результат! Заработано +${tet.score} XP. Все термины модуля закреплены.</div>`;
    $('#arc-status-badge').textContent = 'STAGE CLEAR';
    drawTetris();
    return;
  }

  const item = tet.qList[tet.qIdx];
  const col = Math.floor(Math.random() * 3); // 3 колонки в стакане
  const xPos = 45 + col * 115;
  tet.falling = {
    x: xPos,
    y: -50,
    w: 100,
    h: 44,
    speed: 0.42 + tet.qIdx * 0.06,
    color: T_COLORS[tet.qIdx % T_COLORS.length],
    shape: T_SHAPES[tet.qIdx % T_SHAPES.length],
    item
  };

  $('#arc-term').textContent = item.topic;
  const opts = [item.a, ...item.d].sort(() => Math.random() - 0.5);
  const box = $('#arc-btns');
  box.innerHTML = '';

  opts.forEach(opt => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt-btn';
    b.textContent = opt;
    b.onclick = () => handleTetrisAnswer(b, opt === item.a, item);
    box.appendChild(b);
  });
}

function handleTetrisAnswer(btn, isRight, item) {
  if (!tet.run || !tet.falling) return;
  document.querySelectorAll('#arc-btns .opt-btn').forEach(b => (b.disabled = true));

  if (isRight) {
    btn.classList.add('ok');
    tet.targetX = tet.falling.x + tet.falling.w / 2;
    tet.laser = { x: tet.targetX, y: 390, targetY: tet.falling.y + 22, color: '#22d3ee' };
    play8Bit(680, 'square', 0.14, 180);

    // Взрыв пиксельного блока
    for (let i = 0; i < 24; i++) {
      tet.particles.push({
        x: tet.targetX,
        y: tet.falling.y + 22,
        vx: (Math.random() - 0.5) * 8,
        vy: (Math.random() - 0.5) * 8,
        life: 24,
        color: tet.falling.color
      });
    }

    tet.score += 50;
    state.xp += 50;
    state.correctTotal++;
    state.answeredTotal++;
    state.gaps = state.gaps.filter(g => g.id !== item.id);
    saveState();
    $('#arc-score').textContent = `СЧЁТ: ${tet.score} XP`;

    tet.falling = null;
    tet.qIdx++;
    setTimeout(() => { if (tet.run) spawnTetrisBlock(); }, 420);
  } else {
    btn.classList.add('err');
    play8Bit(140, 'sawtooth', 0.25, 45);
    state.answeredTotal++;
    if (!state.gaps.some(g => g.id === item.id)) state.gaps.push(item);
    saveState();
    toast(`Ошибка! Блок «${item.topic}» падает быстрее и добавлен в пробелы`);
    if (tet.falling) tet.falling.speed += 1.4;
  }
}

function drawTetris() {
  tcx.fillStyle = '#05070c';
  tcx.fillRect(0, 0, 420, 460);

  // Пиксельная сетка стакана Тетриса
  tcx.strokeStyle = '#111827';
  tcx.lineWidth = 1;
  for (let gx = 20; gx <= 400; gx += 20) {
    tcx.beginPath(); tcx.moveTo(gx, 0); tcx.lineTo(gx, 410); tcx.stroke();
  }
  for (let gy = 0; gy <= 410; gy += 20) {
    tcx.beginPath(); tcx.moveTo(20, gy); tcx.lineTo(400, gy); tcx.stroke();
  }

  // Стенки стакана
  tcx.strokeStyle = '#334155';
  tcx.lineWidth = 3;
  tcx.strokeRect(20, 2, 380, 408);

  // Упавшие ряды блоков внизу стакана
  tet.stack.forEach((row, idx) => {
    const sy = 408 - (idx + 1) * 38;
    for (let bx = 24; bx < 394; bx += 37) {
      tcx.fillStyle = row.color;
      tcx.fillRect(bx, sy + 2, 34, 34);
      tcx.fillStyle = 'rgba(255,255,255,0.22)';
      tcx.fillRect(bx, sy + 2, 34, 5);
    }
    tcx.fillStyle = '#05070c';
    tcx.font = 'bold 11px monospace';
    tcx.textAlign = 'center';
    tcx.fillText(row.topic.toUpperCase(), 210, sy + 23);
  });

  // Падающий 8-bit тетрис-блок с термином
  if (tet.falling) {
    const f = tet.falling;
    tcx.fillStyle = f.color;
    tcx.fillRect(f.x, f.y, f.w, f.h);
    tcx.fillStyle = 'rgba(255,255,255,0.3)';
    tcx.fillRect(f.x, f.y, f.w, 6);
    tcx.strokeStyle = '#0f172a';
    tcx.lineWidth = 2;
    tcx.strokeRect(f.x, f.y, f.w, f.h);

    tcx.fillStyle = '#ffffff';
    tcx.font = 'bold 12px monospace';
    tcx.textAlign = 'center';
    tcx.fillText(f.item.topic.slice(0, 14), f.x + f.w / 2, f.y + 27);
  }

  // Лазерный луч
  if (tet.laser) {
    tcx.fillStyle = tet.laser.color;
    tcx.fillRect(tet.laser.x - 3, tet.laser.targetY, 6, tet.laser.y - tet.laser.targetY);
    tcx.fillStyle = '#ffffff';
    tcx.fillRect(tet.laser.x - 1, tet.laser.targetY, 2, tet.laser.y - tet.laser.targetY);
  }

  // Пиксельный истребитель внизу под стаканом
  tet.shipX += (tet.targetX - tet.shipX) * 0.25;
  const sx = tet.shipX;
  const sy = 438;
  tcx.fillStyle = '#38bdf8';
tcx.fillRect(sx - 3, sy - 18, 6, 8);
tcx.fillRect(sx - 10, sy - 10, 20, 8);
tcx.fillRect(sx - 20, sy - 2, 40, 8);
tcx.fillStyle = '#f59e0b';
tcx.fillRect(sx - 6, sy + 6, 12, 4 + Math.random() * 4);
// Частицы взрыва
tet.particles.forEach(p => {
tcx.fillStyle = p.color;
tcx.fillRect(p.x, p.y, 5, 5);
});
}
function tetrisLoop() {
if (!tet.run) return;
if (tet.laser) {
tet.laser.y -= 28;
if (tet.laser.y <= tet.laser.targetY) tet.laser = null;
}
tet.particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; });
tet.particles = tet.particles.filter(p => p.life > 0);
if (tet.falling) {
tet.falling.y += tet.falling.speed;
const floorY = 408 - tet.stack.length * 38;
if (tet.falling.y + tet.falling.h >= floorY) {
// Блок упал на дно стакана
tet.stack.push({ topic: tet.falling.item.topic, color: tet.falling.color });
play8Bit(110, 'square', 0.2, 60);
if (!state.gaps.some(g => g.id === tet.falling.item.id)) state.gaps.push(tet.falling.item);
saveState();
if (tet.stack.length >= 6) {
tet.run = false;
$('#arc-term').textContent = 'СТАКАН ЗАПОЛНЕН (GAME OVER)';
$('#arc-btns').innerHTML = <div class="feedback">Блоки достигли верха. Проработайте пробелы во вкладке «Симулятор РК» и попробуйте снова.</div>;
$('#arc-status-badge').textContent = 'GAME OVER';
drawTetris();
return;
}
tet.qIdx++;
spawnTetrisBlock();
}
}
drawTetris();
if (tet.run) tet.raf = requestAnimationFrame(tetrisLoop);
}
const actx = new (window.AudioContext || window.webkitAudioContext)();
function play8Bit(freq, type, dur, slide) {
try {
if (actx.state === 'suspended') actx.resume();
const o = actx.createOscillator(), g = actx.createGain();
o.type = type;
o.frequency.setValueAtTime(freq, actx.currentTime);
if (slide) o.frequency.exponentialRampToValueAtTime(slide, actx.currentTime + dur);
g.gain.setValueAtTime(0.07, actx.currentTime);
g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + dur);
o.connect(g); g.connect(actx.destination);
o.start(); o.stop(actx.currentTime + dur);
} catch {}
}
// ---------- Вкладка 3: Адаптивный симулятор РК и банк пробелов ----------
let examQueue = [];
let examIdx = 0;
let examCorrect = 0;
let examErrors = 0;
let isGapDrill = false;

function renderExamSetup() {
  const sel = $('#exam-module-select');
  sel.innerHTML = state.modules.map(m => `<option value="${m.id}">${m.subject}: ${m.title}</option>`).join('');

  const gapsCard = $('#gaps-card');
  if (state.gaps.length > 0) {
    gapsCard.classList.remove('hidden');
    $('#gaps-list').innerHTML = state.gaps
      .map(g => `<div class="gap-item"><strong>Тема: ${g.topic}</strong> — <span class="muted">${g.q}</span></div>`)
      .join('');
  } else {
    gapsCard.classList.add('hidden');
  }
}

$('#btn-run-exam').onclick = () => {
  const mod = state.modules.find(m => m.id === $('#exam-module-select').value) || state.modules[0];
  startExam(mod.questions, false);
};

$('#btn-drill-gaps').onclick = () => {
  if (!state.gaps.length) return;
  startExam([...state.gaps], true);
};

function startExam(questions, drillMode) {
  isGapDrill = drillMode;
  examQueue = [...questions].sort(() => Math.random() - 0.5);
  examIdx = 0;
  examCorrect = 0;
  examErrors = 0;

  $('#exam-summary').classList.add('hidden');
  $('#exam-runner').classList.remove('hidden');
  $('#ex-mode-badge').textContent = drillMode ? 'Режим: Закрытие пробелов' : 'Режим: Контроль РК';
  renderQuestion();
}

function renderQuestion() {
  const item = examQueue[examIdx];
  $('#ex-progress').textContent = `Вопрос ${examIdx + 1} из ${examQueue.length}`;
  $('#ex-question').textContent = item.q;
  $('#ex-feedback').classList.add('hidden');
  $('#ex-next').classList.add('hidden');

  const opts = [item.a, ...item.d].sort(() => Math.random() - 0.5);
  const box = $('#ex-options');
  box.innerHTML = '';

  opts.forEach(optText => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt-btn';
    b.textContent = optText;
    b.onclick = () => handleAnswer(b, optText === item.a, item);
    box.appendChild(b);
  });
}

function handleAnswer(btn, isRight, item) {
  document.querySelectorAll('#ex-options .opt-btn').forEach(b => {
    b.disabled = true;
    if (b.textContent === item.a) b.classList.add('ok');
  });

  state.answeredTotal++;
  const fb = $('#ex-feedback');
  fb.classList.remove('hidden');

  if (isRight) {
    examCorrect++;
    state.correctTotal++;
    state.xp += 35;
    state.gaps = state.gaps.filter(g => g.id !== item.id);
    fb.textContent = isGapDrill
      ? `Верно! Пробел по теме «${item.topic}» закрыт и удалён из списка долгов.`
      : `Верно! Тема «${item.topic}» подтверждена (+35 XP).`;
  } else {
    btn.classList.add('err');
    examErrors++;
    if (!state.gaps.some(g => g.id === item.id)) {
      state.gaps.push(item);
    }
    fb.textContent = `Ошибка. Вопрос по теме «${item.topic}» добавлен в Банк пробелов для повторной отработки.`;
  }

  saveState();
  $('#ex-next').classList.remove('hidden');
}

$('#ex-next').onclick = () => {
  examIdx++;
  if (examIdx < examQueue.length) {
    renderQuestion();
  } else {
    finishExam();
  }
};

function finishExam() {
  $('#exam-runner').classList.add('hidden');
  $('#exam-summary').classList.remove('hidden');

  const pct = Math.round((examCorrect / examQueue.length) * 100);
  $('#sum-score').textContent = `${pct}%`;
  $('#sum-ok').textContent = examCorrect;
  $('#sum-err').textContent = examErrors;

  $('#sum-verdict').textContent = pct >= 70
    ? 'Уровень готовности соответствует допуску к рубежному контролю (70%+).'
    : 'Обнаружены критические пробелы в знаниях. Рекомендуется запустить отработку слабых тем.';

  const modTitle = ($('#exam-module-select').selectedOptions[0]?.textContent || 'Контроль знаний').split(': ').pop();
  const existingIdx = state.gradebook.findIndex(r => r.name === state.user);
  const record = {
    name: state.user,
    module: modTitle,
    score: pct,
    status: pct >= 70 ? 'Допущен' : 'Закрывает пробелы'
  };
  if (existingIdx >= 0) state.gradebook[existingIdx] = record;
  else state.gradebook.unshift(record);

  saveState();
  renderExamSetup();
}

$('#btn-retry-exam').onclick = () => {
  $('#exam-summary').classList.add('hidden');
  renderExamSetup();
};

// ---------- Вкладка 4: Кабинет преподавателя (B2B аналитика и CSV) ----------
function renderTeacherView() {
  const baseUrl = window.location.href.split('?')[0];
  $('#invite-link').value = `${baseUrl}?group=IS-21&invite=rk1`;

  const weakTopics = [
    { topic: 'Isolation (Уровни изоляции транзакций)', errRate: 64 },
    { topic: 'Инфляция издержек vs Инфляция спроса', errRate: 48 },
    { topic: 'Durability и журналирование WAL', errRate: 35 }
  ];

  if (state.gaps.length > 0) {
    weakTopics.unshift({ topic: `${state.gaps[0].topic} (активный пробел группы)`, errRate: 72 });
  }

  $('#heatmap-list').innerHTML = weakTopics.map(w => `
    <div class="hm-row">
      <div class="row space-between">
        <strong>${w.topic}</strong>
        <span class="warn mono">${w.errRate}% ошибок в группе</span>
      </div>
      <div class="hm-bar"><div class="hm-fill" style="width:${w.errRate}%"></div></div>
    </div>
  `).join('');

  $('#gradebook-body').innerHTML = state.gradebook.map(r => `
    <tr>
      <td><strong>${r.name}</strong></td>
      <td class="muted">${r.module}</td>
      <td class="mono ${r.score >= 70 ? 'ok' : 'warn'}">${r.score}%</td>
      <td>${r.status}</td>
    </tr>
  `).join('');
}

$('#btn-copy-invite').onclick = () => {
  navigator.clipboard.writeText($('#invite-link').value);
  toast('Ссылка-приглашение для группы скопирована');
};

$('#btn-export-csv').onclick = () => {
  const rows = [['Студент', 'Дисциплина / Модуль', 'Результат (%)', 'Статус допуска']];
  state.gradebook.forEach(r => rows.push([r.name, r.module, r.score, r.status]));
  const csvContent = '\uFEFF' + rows.map(e => e.join(';')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'vedomost_synapse_lms.csv';
  link.click();
  toast('Ведомость успеваемости скачана (.CSV для Excel)');
};

// ---------- Вкладка 5: Академический рейтинг ----------
function renderRatingView() {
  const board = [
    { name: 'Аружан Серикбай (ИС-21)', xp: 480, acc: 94 },
    { name: state.user, xp: state.xp, acc: state.answeredTotal ? Math.round((state.correctTotal / state.answeredTotal) * 100) : 84, isMe: true },
    { name: 'Мадина Омарова (ИС-21)', xp: 340, acc: 88 },
    { name: 'Данияр Касымов (ИС-21)', xp: 210, acc: 78 },
    { name: 'Ернар Тлеубергенов (ИС-21)', xp: 140, acc: 62 }
  ].sort((a, b) => b.xp - a.xp);

  $('#leaderboard-list').innerHTML = board.map((u, idx) => `
    <div class="lb-row ${u.isMe ? 'me' : ''}">
      <div class="row">
        <span class="mono muted">#${idx + 1}</span>
        <strong>${u.name}</strong>
      </div>
      <div class="row">
        <span class="muted small">Точность: ${u.acc}%</span>
        <span class="mono accent">${u.xp} XP</span>
      </div>
    </div>
  `).join('');
}

// Инициализация
updateKPI();
renderModules();
