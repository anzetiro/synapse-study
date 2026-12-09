'use strict';
const $ = s => document.querySelector(s);

const DEMOS = {
  db: {
    subject: 'Базы данных',
    title: 'Транзакции и свойства ACID',
    notes: [
      { heading: '1. Что такое транзакция', items: ['Транзакция — группа операций с БД, выполняемая как единое целое: либо успешно целиком (COMMIT), либо полностью отменяется (ROLLBACK).'] },
      { heading: '2. Четыре свойства ACID (записать обязательно)', items: ['Atomicity (Атомарность) — принцип «всё или ничего».', 'Consistency (Согласованность) — БД переходит из одного валидного состояния в другое.', 'Isolation (Изолированность) — параллельные транзакции не мешают друг другу.', 'Durability (Долговечность) — после COMMIT данные сохраняются даже при сбое питания.'] },
      { heading: '3. Индексы и ключи', items: ['Primary Key — уникальный идентификатор строки в таблице.', 'Индекс (B-Tree) — ускоряет поиск (SELECT), но замедляет запись (INSERT/UPDATE).'] }
    ],
    cards: [
      { term: 'Atomicity', def: 'Принцип «всё или ничего» при выполнении транзакции' },
      { term: 'Durability', def: 'Гарантия сохранности данных после сбоя питания' },
      { term: 'ROLLBACK', def: 'Полный откат всех незафиксированных изменений в БД' },
      { term: 'Primary Key', def: 'Уникальный ключ, однозначно определяющий запись' },
      { term: 'Индекс SQL', def: 'Структура B-Tree, ускоряющая поиск по таблице' }
    ]
  },
  econ: {
    subject: 'Экономика',
    title: 'Инфляция и рыночное равновесие',
    notes: [
      { heading: '1. Рыночное равновесие', items: ['Равновесная цена (Pe) — цена, при которой спрос равен предложению (Qd = Qs).', 'Цена выше Pe создаёт излишек товара; ниже Pe — дефицит.'] },
      { heading: '2. Инфляция и её виды', items: ['Инфляция — устойчивый рост общего уровня цен и снижение покупательной способности денег.', 'Инфляция спроса — избыток денег при нехватке товаров.', 'Инфляция издержек — рост цен из-за удорожания сырья и зарплат.'] }
    ],
    cards: [
      { term: 'Дефицит', def: 'Нехватка товара, когда цена ниже равновесной' },
      { term: 'Инфляция спроса', def: 'Рост цен из-за избытка денег при нехватке товаров' },
      { term: 'Стагфляция', def: 'Высокая инфляция на фоне падения производства' },
      { term: 'Реальный ВВП', def: 'Объём производства, очищенный от инфляции' },
      { term: 'Дефляция', def: 'Устойчивое снижение общего уровня цен' }
    ]
  }
};

let state = {
  user: null,
  xp: 0,
  savedModules: [],
  data: null,
  cardIdx: 0
};

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 5000);
}

// ---------- СИСТЕМА АККАУНТОВ И СОХРАНЕНИЯ ФАЙЛОВ ----------
function getStorageKey(login) {
  return `synapse_profile_${login.toLowerCase().trim()}`;
}

function loginUser(login) {
  const cleanLogin = login.trim();
  if (!cleanLogin) return;
  state.user = cleanLogin;
  localStorage.setItem('synapse_current_user', cleanLogin);

  const saved = JSON.parse(localStorage.getItem(getStorageKey(cleanLogin)) || 'null');
  state.xp = saved ? saved.xp : 0;
  state.savedModules = saved ? saved.modules : [];

  $('#user-name-lbl').textContent = cleanLogin;
  $('#global-xp').textContent = `${state.xp} XP`;
  $('#user-panel').classList.remove('hidden');
  $('#view-auth').classList.add('hidden');
  $('#view-workspace').classList.add('hidden');
  $('#view-setup').classList.remove('hidden');

  renderSavedList();
}

function saveUserProfile() {
  if (!state.user) return;
  localStorage.setItem(
    getStorageKey(state.user),
    JSON.stringify({ xp: state.xp, modules: state.savedModules })
  );
  $('#global-xp').textContent = `${state.xp} XP`;
}

function renderSavedList() {
  const sec = $('#saved-section');
  const list = $('#saved-list');
  if (!state.savedModules.length) {
    sec.classList.add('hidden');
    return;
  }
  sec.classList.remove('hidden');
  list.innerHTML = '';

  state.savedModules.forEach((mod, idx) => {
    const item = document.createElement('div');
    item.className = 'saved-item';
    item.innerHTML = `
      <div>
        <div class="saved-title">${mod.title}</div>
        <div class="muted small">${mod.cards.length} карточек • ${mod.date || 'Сохранено'}</div>
      </div>
      <button type="button" class="del-btn" title="Удалить">✕</button>
    `;
    item.onclick = e => {
      if (e.target.classList.contains('del-btn')) {
        state.savedModules.splice(idx, 1);
        saveUserProfile();
        renderSavedList();
        return;
      }
      openWorkspace(mod);
    };
    list.appendChild(item);
  });
}

$('#auth-form').onsubmit = e => {
  e.preventDefault();
  const login = $('#auth-login').value.trim();
  const pass = $('#auth-pass').value.trim();
  if (login.length < 2 || pass.length < 3) return toast('Введите логин и пароль (от 3 символов)');

  const usersDb = JSON.parse(localStorage.getItem('synapse_users') || '{}');
  if (usersDb[login] && usersDb[login] !== pass) {
    return toast('Неверный пароль для этого логина');
  }
  usersDb[login] = pass;
  localStorage.setItem('synapse_users', JSON.stringify(usersDb));
  loginUser(login);
};

$('#btn-demo-login').onclick = () => loginUser('Студент_Нархоза');

$('#btn-logout').onclick = () => {
  stopArcade();
  state.user = null;
  localStorage.removeItem('synapse_current_user');
  $('#user-panel').classList.add('hidden');
  $('#view-setup').classList.add('hidden');
  $('#view-workspace').classList.add('hidden');
  $('#view-auth').classList.remove('hidden');
};

// Авто-вход если сессия уже активна
const existingUser = localStorage.getItem('synapse_current_user');
if (existingUser) loginUser(existingUser);

// ---------- АВТОЗАГРУЗКА ПАРСЕРОВ PDF И DOCX ----------
function loadScript(url) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

const PDF_LIB = 'https://' + 'unpkg.com' + '/pdfjs-dist@3.11.174/build/pdf.min.js';
const PDF_WRK = 'https://' + 'unpkg.com' + '/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
const DOCX_LIB = 'https://' + 'unpkg.com' + '/mammoth@1.6.0/mammoth.browser.min.js';

async function ensureParsers() {
  if (!window.pdfjsLib) await loadScript(PDF_LIB);
  if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WRK;
  if (!window.mammoth) await loadScript(DOCX_LIB);
}

async function readUploadedFile(file) {
  if (!file) return;
  try {
    let text = '';
    const name = file.name.toLowerCase();
    $('#file-status').textContent = 'Чтение документа...';

    if (name.endsWith('.pdf')) {
      await ensureParsers();
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await (await pdf.getPage(i)).getTextContent();
        text += page.items.map(item => item.str).join(' ') + '\n';
      }
    } else if (name.endsWith('.docx')) {
      await ensureParsers();
      const res = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
      text = res.value;
    } else if (name.endsWith('.txt')) {
      text = await file.text();
    } else {
      throw new Error('Поддерживаются форматы .pdf, .docx и .txt');
    }

    text = text.trim();
    if (text.length < 150) throw new Error('В файле слишком мало текста. Вставьте конспект вручную.');
    $('#source-text').value = text;
    $('#file-status').textContent = `Загружен: ${file.name} (${text.length} симв.)`;
  } catch (err) {
    $('#file-status').textContent = '';
    toast(err.message);
  }
}

const dz = $('#drop-zone');
['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => readUploadedFile(e.dataTransfer.files[0]));
$('#btn-pick').onclick = () => $('#file-input').click();
$('#file-input').onchange = e => readUploadedFile(e.target.files[0]);
// ---------- УМНЫЙ ПАРСЕР ЛЮБОГО КОНСПЕКТА ----------
function buildStudyModule(text) {
  const clean = text.replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim();
  const lines = clean.split('\n').map(l => l.trim()).filter(Boolean);
  const title = (lines[0] || 'Учебный конспект').replace(/^#+\s*/, '').slice(0, 52);

  const sentences = clean
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length >= 25 && s.length <= 240);

  const cards = [];
  const usedTerms = new Set();

  const addCard = (rawTerm, rawDef) => {
    const term = rawTerm.replace(/^[\d.)•\-*\s]+/, '').replace(/[:—–-]+$/, '').trim();
    const def = rawDef.replace(/^[:—–-\s]+/, '').trim();
    if (term.length >= 2 && term.length <= 42 && def.length >= 12 && !usedTerms.has(term.toLowerCase())) {
      usedTerms.add(term.toLowerCase());
      cards.push({ term, def: def.slice(0, 105) + (def.length > 105 ? '...' : '') });
    }
  };

  const pattern = /(?:^|[.!?]\s+|\n)([А-ЯA-ZЁ0-9][а-яa-zёА-ЯA-ZЁ0-9\s()«»"/-]{2,38})\s*(?:[—–-]|\s+это\s+|:)\s+([^.!?\n]{14,120}[.!?]?)/g;
  let m;
  while ((m = pattern.exec(clean)) !== null && cards.length < 6) {
    addCard(m[1], m[2]);
  }

  const keywords = ['является', 'позволяет', 'используется', 'означает', 'состоит', 'принцип', 'метод', 'функция', 'закон'];
  const ranked = [...sentences].sort((a, b) => {
    const scoreA = keywords.reduce((acc, k) => acc + (a.toLowerCase().includes(k) ? 1 : 0), 0);
    const scoreB = keywords.reduce((acc, k) => acc + (b.toLowerCase().includes(k) ? 1 : 0), 0);
    return scoreB - scoreA;
  });

  for (const s of ranked) {
    if (cards.length >= 5) break;
    const words = s.split(' ');
    const head = words.slice(0, Math.min(3, words.length)).join(' ').replace(/[,:;]$/, '');
    const rest = words.slice(Math.min(3, words.length)).join(' ');
    if (rest.length >= 15) addCard(head, rest);
  }

  while (cards.length < 4 && sentences.length > 0) {
    const s = sentences[cards.length % sentences.length];
    addCard(`Тезис №${cards.length + 1}`, s);
  }

  const notes = [
    {
      heading: '1. Ключевые термины и определения (в тетрадь)',
      items: cards.slice(0, 4).map(c => `${c.term} — ${c.def}`)
    },
    {
      heading: '2. Главные тезисы темы',
      items: sentences.slice(0, 4)
    }
  ];

  const today = new Date().toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' });
  return { subject: 'Учебный модуль', title, notes, cards: cards.slice(0, 6), date: today };
}

// ---------- ОТКРЫТИЕ РАБОЧЕЙ ЗОНЫ, АВТОСОХРАНЕНИЕ И 3D-КАРТОЧКИ ----------
function openWorkspace(data) {
  state.data = data;
  state.cardIdx = 0;

  $('#ws-subject').textContent = data.subject;
  $('#ws-title').textContent = data.title;

  $('#notebook-content').innerHTML = data.notes.map(sec => `
    <h4>${sec.heading}</h4>
    <ul>${sec.items.map(i => `<li>${i}</li>`).join('')}</ul>
  `).join('');

  renderFlipCard();
  resetArcadeUI();

  $('#view-setup').classList.add('hidden');
  $('#view-workspace').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('#btn-generate').onclick = () => {
  const text = $('#source-text').value.trim();
  if (text.length < 150) return toast('Вставьте текст лекции (от 150 символов) или загрузите .pdf / .docx');
  const mod = buildStudyModule(text);

  // Сохраняем новый конспект в библиотеку текущего пользователя
  if (state.user) {
    state.savedModules.unshift(mod);
    saveUserProfile();
    renderSavedList();
  }
  openWorkspace(mod);
};

document.querySelectorAll('[data-demo]').forEach(btn => {
  btn.onclick = () => openWorkspace(DEMOS[btn.dataset.demo]);
});

$('#btn-back').onclick = () => {
  stopArcade();
  renderSavedList();
  $('#view-workspace').classList.add('hidden');
  $('#view-setup').classList.remove('hidden');
};

$('#btn-copy-notes').onclick = () => {
  if (!state.data) return;
  const txt = state.data.notes.map(s => `${s.heading}\n` + s.items.map(i => `• ${i}`).join('\n')).join('\n\n');
  navigator.clipboard.writeText(txt);
  const b = $('#btn-copy-notes');
  b.textContent = 'Скопировано ✓';
  setTimeout(() => (b.textContent = 'Копировать'), 2000);
};

function renderFlipCard() {
  const c = state.data.cards[state.cardIdx];
  $('#flip-card').classList.remove('flipped');
  $('#fc-counter').textContent = `${state.cardIdx + 1} / ${state.data.cards.length}`;
  $('#fc-term').textContent = c.term;
  $('#fc-def').textContent = c.def;
}

$('#flip-card').onclick = () => $('#flip-card').classList.toggle('flipped');
$('#fc-flip-btn').onclick = () => $('#flip-card').classList.toggle('flipped');
$('#fc-prev').onclick = () => { state.cardIdx = (state.cardIdx - 1 + state.data.cards.length) % state.data.cards.length; renderFlipCard(); };
$('#fc-next').onclick = () => { state.cardIdx = (state.cardIdx + 1) % state.data.cards.length; renderFlipCard(); };

// ---------- АРКАДА 90-Х: КОСМИЧЕСКИЙ ШУТЕР НА <CANVAS> ----------
const canvas = $('#game-canvas');
const ctx = canvas.getContext('2d');

let arc = {
  running: false,
  raf: null,
  wave: 0,
  lives: 3,
  shipX: 380,
  bullets: [],
  monsters: [],
  particles: [],
  stars: Array.from({ length: 45 }, () => ({
    x: Math.random() * 760,
    y: Math.random() * 420,
    s: 1 + Math.random() * 2
  })),
  keys: { left: false, right: false },
  lastShot: 0
};

function resetArcadeUI() {
  stopArcade();
  arc.wave = 0;
  arc.lives = 3;
  $('#global-lives').textContent = '❤️❤️❤️';
  $('#arc-wave').textContent = `Волна 1/${state.data.cards.length}`;
  $('#arc-question').textContent = 'Нажмите «Запустить игру», чтобы сбить монстра с верным ответом!';
  $('#arc-msg').innerHTML = 'Управление: стрелки <strong>← →</strong> (или пальцем по экрану) и <strong>Пробел</strong> для выстрела.';
  $('#btn-start-arcade').textContent = '▶ ЗАПУСТИТЬ ИГРУ';
  $('#arc-overlay').classList.remove('hidden');
  drawFrame();
}

function stopArcade() {
  arc.running = false;
  cancelAnimationFrame(arc.raf);
}

function spawnWave() {
  const cards = state.data.cards;
  if (arc.wave >= cards.length) {
    finishArcade(true);
    return;
  }

  const current = cards[arc.wave];
  $('#arc-wave').textContent = `Волна ${arc.wave + 1}/${cards.length}`;
  $('#arc-question').textContent = `Что означает: «${current.term}»?`;

  const wrongPool = cards.filter((_, i) => i !== arc.wave).map(c => c.def);
  while (wrongPool.length < 2) wrongPool.push('Неверное утверждение из другой темы');
  const shuffledWrong = wrongPool.sort(() => Math.random() - 0.5).slice(0, 2);

  const options = [
    { text: current.def, isCorrect: true },
    { text: shuffledWrong[0], isCorrect: false },
    { text: shuffledWrong[1], isCorrect: false }
  ].sort(() => Math.random() - 0.5);

  arc.bullets = [];
  arc.monsters = options.map((opt, idx) => ({
    x: 40 + idx * 240,
    y: -60 - idx * 25,
    w: 215,
    h: 74,
    speed: 0.42 + arc.wave * 0.05,
    text: opt.text,
    isCorrect: opt.isCorrect,
    color: ['#ef4444', '#a855f7', '#f59e0b'][idx % 3]
  }));
}

function fireLaser() {
  const now = Date.now();
  if (!arc.running || now - arc.lastShot < 260) return;
  arc.lastShot = now;
  arc.bullets.push({ x: arc.shipX, y: 365, r: 4 });
  playTone(620, 'square', 0.12, 180);
}

function spawnExplosion(x, y, color) {
  playTone(160, 'sawtooth', 0.25, 40);
  for (let i = 0; i < 22; i++) {
    arc.particles.push({
      x, y,
      vx: (Math.random() - 0.5) * 7,
      vy: (Math.random() - 0.5) * 7,
      life: 28,
      color
    });
  }
}

function wrapText(text, x, y, maxWidth, lineHeight) {
  const words = text.split(' ');
  let line = '';
  let lines = [];
  for (let w of words) {
    const test = line + w + ' ';
    if (ctx.measureText(test).width > maxWidth && line !== '') {
      lines.push(line.trim());
      line = w + ' ';
    } else {
      line = test;
    }
  }
  lines.push(line.trim());
  lines = lines.slice(0, 3);
  lines.forEach((l, i) => ctx.fillText(l, x, y + i * lineHeight));
}

function drawFrame() {
  ctx.fillStyle = '#05070c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.fillStyle = '#475569';
  arc.stars.forEach(st => {
    ctx.fillRect(st.x, st.y, st.s, st.s);
    if (arc.running) {
      st.y += st.s * 0.4;
      if (st.y > canvas.height) { st.y = 0; st.x = Math.random() * canvas.width; }
    }
  });

  const sx = arc.shipX;
  const sy = 385;
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 22);
  ctx.lineTo(sx - 22, sy + 14);
  ctx.lineTo(sx, sy + 6);
  ctx.lineTo(sx + 22, sy + 14);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(sx - 4, sy + 10, 8, 6 + Math.random() * 6);

  ctx.fillStyle = '#22d3ee';
  arc.bullets.forEach(b => {
    ctx.fillRect(b.x - 2, b.y - 10, 4, 14);
  });

  arc.monsters.forEach(m => {
    ctx.fillStyle = '#111827';
    ctx.strokeStyle = m.color;
    ctx.lineWidth = 2;
    ctx.fillRect(m.x, m.y, m.w, m.h);
    ctx.strokeRect(m.x, m.y, m.w, m.h);

    ctx.fillStyle = m.color;
    ctx.fillRect(m.x + 14, m.y - 6, 12, 6);
    ctx.fillRect(m.x + m.w - 26, m.y - 6, 12, 6);
    ctx.fillRect(m.x + m.w / 2 - 14, m.y + 6, 6, 6);
    ctx.fillRect(m.x + m.w / 2 + 8, m.y + 6, 6, 6);

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 12px system-ui, sans-serif';
    ctx.textAlign = 'center';
    wrapText(m.text, m.x + m.w / 2, m.y + 26, m.w - 16, 15);
  });

  arc.particles.forEach(p => {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, 4, 4);
  });
}

function gameLoop() {
  if (!arc.running) return;

  if (arc.keys.left) arc.shipX = Math.max(28, arc.shipX - 6.5);
  if (arc.keys.right) arc.shipX = Math.min(canvas.width - 28, arc.shipX + 6.5);

  arc.bullets.forEach(b => (b.y -= 9));
  arc.bullets = arc.bullets.filter(b => b.y > -20);

  arc.particles.forEach(p => { p.x += p.vx; p.y += p.vy; p.life--; });
  arc.particles = arc.particles.filter(p => p.life > 0);

  let waveCleared = false;
  let hitBottom = false;

  for (let i = arc.monsters.length - 1; i >= 0; i--) {
    const m = arc.monsters[i];
    m.y += m.speed;

    if (m.y + m.h >= 365) {
      hitBottom = true;
    }

    for (let j = arc.bullets.length - 1; j >= 0; j--) {
      const b = arc.bullets[j];
      if (b.x > m.x && b.x < m.x + m.w && b.y > m.y && b.y < m.y + m.h) {
        arc.bullets.splice(j, 1);
        spawnExplosion(m.x + m.w / 2, m.y + m.h / 2, m.color);

        if (m.isCorrect) {
          state.xp += 50;
          saveUserProfile();
          arc.wave++;
          waveCleared = true;
        } else {
          arc.monsters.splice(i, 1);
          loseLife('Сбит неверный ответ! Будь внимательнее.');
        }
        break;
      }
    }
    if (waveCleared) break;
  }

  if (waveCleared) {
    spawnWave();
  } else if (hitBottom) {
    loseLife('Монстры прорвались к кораблю!');
    if (arc.running) spawnWave();
  }

  drawFrame();
  if (arc.running) arc.raf = requestAnimationFrame(gameLoop);
}

function loseLife(reason) {
  arc.lives--;
  $('#global-lives').textContent = '❤️'.repeat(Math.max(0, arc.lives)) || '💀';
  toast(reason);
  if (arc.lives <= 0) {
    finishArcade(false);
  }
}

function finishArcade(won) {
  stopArcade();
  $('#arc-overlay').classList.remove('hidden');
  $('#arc-msg').innerHTML = won
    ? `🏆 <strong>Победа! Все термины из конспекта усвоены!</strong><br>Твой счёт: ${state.xp} XP.`
    : '💀 <strong>Корабль уничтожен!</strong> Перечитай конспект выше и попробуй снова.';
  $('#btn-start-arcade').textContent = '↻ ИГРАТЬ СНОВА';
}

$('#btn-start-arcade').onclick = () => {
  arc.wave = 0;
  arc.lives = 3;
  arc.shipX = canvas.width / 2;
  arc.particles = [];
  $('#global-lives').textContent = '❤️❤️❤️';
  $('#arc-overlay').classList.add('hidden');
  arc.running = true;
  spawnWave();
  gameLoop();
};

document.addEventListener('keydown', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') arc.keys.left = true;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') arc.keys.right = true;
  if (e.code === 'Space' && arc.running) { e.preventDefault(); fireLaser(); }
});
document.addEventListener('keyup', e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') arc.keys.left = false;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') arc.keys.right = false;
});

canvas.addEventListener('pointermove', e => {
  if (!arc.running) return;
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  arc.shipX = Math.max(28, Math.min(canvas.width - 28, (e.clientX - rect.left) * scaleX));
});
canvas.addEventListener('pointerdown', () => fireLaser());

$('#mob-left').onpointerdown = () => (arc.keys.left = true);
$('#mob-left').onpointerup = () => (arc.keys.left = false);
$('#mob-right').onpointerdown = () => (arc.keys.right = true);
$('#mob-right').onpointerup = () => (arc.keys.right = false);
$('#mob-fire').onclick = () => fireLaser();

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playTone(freq, type, duration, slideTo = null) {
  try {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, audioCtx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, audioCtx.currentTime + duration);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
  } catch {}
}
