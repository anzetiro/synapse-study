'use strict';
const $ = s => document.querySelector(s);

const SVG_HEART_ON = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#ef4444"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const SVG_HEART_OFF = '<svg width="15" height="15" viewBox="0 0 24 24" fill="#334155"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>';
const SVG_TRASH = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/></svg>';

const DEMOS = {
  db: {
    title: 'Базы данных (ACID)',
    notes: [
      'Atomicity — принцип «всё или ничего» в транзакции.',
      'Consistency — переход БД из одного валидного состояния в другое.',
      'Isolation — параллельные транзакции не мешают друг другу.',
      'Durability — сохранность данных после COMMIT даже при сбое.'
    ],
    cards: [
      { q: 'Atomicity', a: 'Принцип «всё или ничего»' },
      { q: 'Durability', a: 'Сохранность данных после сбоя' },
      { q: 'ROLLBACK', a: 'Откат всех изменений транзакции' },
      { q: 'Primary Key', a: 'Уникальный ключ записи в таблице' },
      { q: 'Индекс SQL', a: 'B-Tree структура для ускорения поиска' }
    ]
  },
  ec: {
    title: 'Экономика и рынок',
    notes: [
      'Равновесная цена — цена, при которой спрос равен предложению.',
      'Инфляция — устойчивый рост общего уровня цен.',
      'Стагфляция — высокая инфляция при падении производства.'
    ],
    cards: [
      { q: 'Дефицит', a: 'Нехватка товара при цене ниже равновесной' },
      { q: 'Инфляция', a: 'Устойчивый рост общего уровня цен' },
      { q: 'Стагфляция', a: 'Инфляция на фоне спада производства' },
      { q: 'Реальный ВВП', a: 'Объём выпуска, очищенный от инфляции' },
      { q: 'Дефляция', a: 'Устойчивое снижение общего уровня цен' }
    ]
  }
};

let S = { u: null, xp: 0, mods: [], d: null, ci: 0 };
let A = { run: 0, raf: 0, w: 0, hp: 3, x: 370, b: [], m: [], p: [], stars: [], k: { l: 0, r: 0 }, ts: 0, tick: 0 };

function renderHP(hp) {
  let html = '';
  for (let i = 0; i < 3; i++) html += i < hp ? SVG_HEART_ON : SVG_HEART_OFF;
  $('#u-hp').innerHTML = html;
}

const toast = m => {
  const t = $('#toast');
  t.textContent = m;
  t.classList.remove('hidden');
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.add('hidden'), 4000);
};

// Авторизация и сохранение конспектов
function login(u) {
  S.u = u;
  localStorage.setItem('sa_u', u);
  const p = JSON.parse(localStorage.getItem('sa_p_' + u) || '{"xp":0,"mods":[]}');
  S.xp = p.xp;
  S.mods = p.mods;
  $('#u-name').textContent = u;
  $('#u-xp').textContent = S.xp;
  renderHP(3);
  $('#u-bar').classList.remove('hidden');
  $('#v-auth').classList.add('hidden');
  $('#v-ws').classList.add('hidden');
  $('#v-hub').classList.remove('hidden');
  renderSaved();
}

function save() {
  if (S.u) {
    localStorage.setItem('sa_p_' + S.u, JSON.stringify({ xp: S.xp, mods: S.mods }));
    $('#u-xp').textContent = S.xp;
  }
}

function renderSaved() {
  $('#sav-box').classList.toggle('hidden', !S.mods.length);
  $('#sav-list').innerHTML = S.mods
    .map((m, i) => `<div class="s-item" data-i="${i}"><span><b>${m.title}</b><br><small class="muted">${m.cards.length} карт.</small></span><span data-del="${i}" style="color:var(--er);padding:4px;display:inline-flex">${SVG_TRASH}</span></div>`)
    .join('');

  $('#sav-list').querySelectorAll('.s-item').forEach(el => {
    el.onclick = e => {
      const delBtn = e.target.closest('[data-del]');
      if (delBtn) {
        S.mods.splice(+delBtn.dataset.del, 1);
        save();
        renderSaved();
        return;
      }
      openWS(S.mods[+el.dataset.i]);
    };
  });
}

$('#b-in').onclick = () => {
  const u = $('#in-log').value.trim();
  const p = $('#in-pas').value.trim();
  if (u.length < 2 || p.length < 2) return toast('Введите логин и пароль');
  login(u);
};

$('#b-guest').onclick = () => login('Студент_Нархоза');

$('#b-out').onclick = () => {
  A.run = 0;
  S.u = null;
  localStorage.removeItem('sa_u');
  $('#u-bar').classList.add('hidden');
  $('#v-hub').classList.add('hidden');
  $('#v-ws').classList.add('hidden');
  $('#v-auth').classList.remove('hidden');
};

if (localStorage.getItem('sa_u')) login(localStorage.getItem('sa_u'));

// Загрузка файлов (PDF / DOCX / TXT)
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

$('#f-in').onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    let t = '';
    $('#f-st').textContent = 'Читаю файл...';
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
    if (t.trim().length < 100) throw new Error('Мало текста в файле');
    $('#txt').value = t.trim();
    $('#f-st').textContent = `Загружен: ${f.name}`;
  } catch (err) {
    $('#f-st').textContent = '';
    toast(err.message || 'Ошибка чтения файла');
  }
};
// Парсер текста и открытие рабочей зоны
function parseTxt(t) {
  const lines = t.split('\n').map(x => x.trim()).filter(Boolean);
  const title = (lines[0] || 'Лекция').slice(0, 45);
  const sents = t.replace(/\s+/g, ' ').split(/(?<=[.!?])\s+/).filter(x => x.length > 20 && x.length < 220);
  const cards = [];
  const rx = /([А-ЯA-ZЁ0-9][а-яa-zёА-ЯA-ZЁ0-9\s()-]{2,32})\s*(?:[—–-]|\s+это\s+|:)\s+([^.!?]{12,95}[.!?]?)/g;
  let m;
  while ((m = rx.exec(t)) && cards.length < 5) {
    cards.push({ q: m[1].trim(), a: m[2].trim() });
  }
  for (let s of sents) {
    if (cards.length >= 5) break;
    const w = s.split(' ');
    if (w.length > 4) cards.push({ q: w.slice(0, 2).join(' '), a: w.slice(2).join(' ').slice(0, 85) });
  }
  while (cards.length < 4) {
    cards.push({ q: 'Тезис ' + (cards.length + 1), a: sents[0] || t.slice(0, 80) });
  }
  return { title, notes: cards.map(c => `${c.q} — ${c.a}`), cards };
}

function openWS(d) {
  S.d = d;
  S.ci = 0;
  $('#ws-t').textContent = d.title;
  $('#ws-notes').innerHTML = '<ul>' + d.notes.map(x => `<li>${x}</li>`).join('') + '</ul>';
  updFC();
  A.run = 0;
  renderHP(3);
  $('#ov').classList.remove('hidden');
  $('#v-hub').classList.add('hidden');
  $('#v-ws').classList.remove('hidden');
  initStars();
  draw();
}

$('#b-gen').onclick = () => {
  const t = $('#txt').value.trim();
  if (t.length < 100) return toast('Минимум 100 символов');
  const d = parseTxt(t);
  S.mods.unshift(d);
  save();
  openWS(d);
};

document.querySelectorAll('[data-d]').forEach(b => (b.onclick = () => openWS(DEMOS[b.dataset.d])));

$('#b-back').onclick = () => {
  A.run = 0;
  $('#v-ws').classList.add('hidden');
  $('#v-hub').classList.remove('hidden');
  renderSaved();
};

$('#b-copy').onclick = () => {
  navigator.clipboard.writeText(S.d.notes.join('\n'));
  toast('Конспект скопирован');
};

// 3D-карточки
function updFC() {
  const c = S.d.cards[S.ci];
  $('#fc').classList.remove('on');
  $('#fc-cnt').textContent = `${S.ci + 1}/${S.d.cards.length}`;
  $('#fc-q').textContent = c.q;
  $('#fc-a').textContent = c.a;
}

$('#fc').onclick = () => $('#fc').classList.toggle('on');
$('#fc-f').onclick = () => $('#fc').classList.toggle('on');
$('#fc-p').onclick = () => { S.ci = (S.ci - 1 + S.d.cards.length) % S.d.cards.length; updFC(); };
$('#fc-n').onclick = () => { S.ci = (S.ci + 1) % S.d.cards.length; updFC(); };

// 8-BIT АРКАДА (ПИКСЕЛЬНЫЕ СПРАЙТЫ И ЗАХВАТЧИКИ)
const cv = $('#cv');
const cx = cv.getContext('2d');

function initStars() {
  A.stars = Array.from({ length: 55 }, () => ({
    x: Math.random() * 740,
    y: Math.random() * 380,
    s: Math.random() > 0.7 ? 2 : 1,
    sp: 0.3 + Math.random() * 0.9
  }));
}
initStars();

function spawn() {
  if (A.w >= S.d.cards.length) {
    A.run = 0;
    $('#ov-badge').textContent = 'MISSION COMPLETE';
    $('#ov').classList.remove('hidden');
    $('#ov-m').innerHTML = `<b>Победа! Все волны зачищены.</b><br>Итоговый счёт: ${S.xp} XP`;
    $('#b-play').textContent = 'ИГРАТЬ СНОВА';
    return;
  }
  const c = S.d.cards[A.w];
  $('#w-lbl').textContent = `Волна ${A.w + 1}/${S.d.cards.length}`;
  $('#q-ban').textContent = `Цель: «${c.q}»`;

  const wr = S.d.cards.filter((_, i) => i !== A.w).map(x => x.a).sort(() => Math.random() - 0.5).slice(0, 2);
  while (wr.length < 2) wr.push('Неверное определение');

  const opts = [{ t: c.a, ok: 1 }, { t: wr[0], ok: 0 }, { t: wr[1], ok: 0 }].sort(() => Math.random() - 0.5);
  A.b = [];
  A.m = opts.map((o, i) => ({
    x: 28 + i * 238,
    y: -65 - i * 18,
    w: 214,
    h: 72,
    sp: 0.44 + A.w * 0.05,
    t: o.t,
    ok: o.ok,
    cl: ['#ef4444', '#a855f7', '#f59e0b'][i]
  }));
}

function fire() {
  if (!A.run || Date.now() - A.ts < 240) return;
  A.ts = Date.now();
  A.b.push({ x: A.x - 12, y: 332 });
  A.b.push({ x: A.x + 12, y: 332 });
  tone(640, 'square', 0.1, 190);
}

function boom(x, y, cl) {
  tone(150, 'sawtooth', 0.22, 35);
  for (let i = 0; i < 24; i++) {
    A.p.push({
      x, y,
      vx: (Math.random() - 0.5) * 7.5,
      vy: (Math.random() - 0.5) * 7.5,
      l: 26,
      cl
    });
  }
}

// Пиксельный истребитель игрока
function drawShip(x, y) {
  cx.fillStyle = '#38bdf8';
  cx.fillRect(x - 3, y - 22, 6, 8);
  cx.fillRect(x - 8, y - 14, 16, 10);
  cx.fillRect(x - 18, y - 4, 36, 10);
  cx.fillRect(x - 24, y + 2, 6, 10);
  cx.fillRect(x + 18, y + 2, 6, 10);
  // Пушки на крыльях
  cx.fillStyle = '#e2e8f0';
  cx.fillRect(x - 14, y - 10, 4, 8);
  cx.fillRect(x + 10, y - 10, 4, 8);
  // Кабина пилота
  cx.fillStyle = '#0f172a';
  cx.fillRect(x - 4, y - 10, 8, 6);
  // Огонь из сопел
  cx.fillStyle = Math.random() > 0.5 ? '#f59e0b' : '#ef4444';
  cx.fillRect(x - 10, y + 6, 6, 5 + Math.random() * 6);
  cx.fillRect(x + 4, y + 6, 6, 5 + Math.random() * 6);
}

// Инопланетный захватчик с текстовым блоком ответа
function drawInvader(m, step) {
  const { x, y, w, h, cl, t } = m;
  // Антенны и пиксельная корона сверху
  cx.fillStyle = cl;
  cx.fillRect(x + 24, y - 10, 6, 10);
  cx.fillRect(x + w - 30, y - 10, 6, 10);
  cx.fillRect(x + 18, y - 14, 6, 4);
  cx.fillRect(x + w - 24, y - 14, 6, 4);

  // Корпус блока
  cx.fillStyle = '#0f172a';
  cx.strokeStyle = cl;
  cx.lineWidth = 2;
  cx.fillRect(x, y, w, h);
  cx.strokeRect(x, y, w, h);

  // Пиксельные глаза захватчика
  cx.fillStyle = cl;
  cx.fillRect(x + 12, y + 7, 8, 5);
  cx.fillRect(x + w - 20, y + 7, 8, 5);

  // Анимированные пиксельные щупальца снизу
  const shift = step ? 4 : -4;
  cx.fillRect(x + 28 + shift, y + h, 10, 6);
  cx.fillRect(x + w / 2 - 5, y + h, 10, 6);
  cx.fillRect(x + w - 38 - shift, y + h, 10, 6);

  // Текст ответа внутри захватчика
  cx.fillStyle = '#f8fafc';
  cx.font = '600 12px system-ui, sans-serif';
  cx.textAlign = 'center';
  const words = t.split(' ');
  let line = '';
  let ty = y + 26;
  let lines = 0;
  words.forEach(word => {
    if (lines >= 3) return;
    if (cx.measureText(line + word).width > w - 18) {
      cx.fillText(line.trim(), x + w / 2, ty);
      line = word + ' ';
      ty += 15;
      lines++;
    } else {
      line += word + ' ';
    }
  });
  if (lines < 3) cx.fillText(line.trim(), x + w / 2, ty);
}

function draw() {
  cx.fillStyle = '#05070c';
  cx.fillRect(0, 0, 740, 380);

  // Движущийся космос
  cx.fillStyle = '#64748b';
  A.stars.forEach(st => {
    cx.fillRect(st.x, st.y, st.s, st.s);
    if (A.run) {
      st.y += st.sp;
      if (st.y > 380) { st.y = 0; st.x = Math.random() * 740; }
    }
  });

  // Сдвоенные плазменные лазеры
  cx.fillStyle = '#22d3ee';
  A.b.forEach(b => {
    cx.fillRect(b.x - 2, b.y, 4, 14);
    cx.fillStyle = '#ffffff';
    cx.fillRect(b.x - 1, b.y + 2, 2, 8);
    cx.fillStyle = '#22d3ee';
  });

  const animStep = Math.floor(A.tick / 25) % 2 === 0;
  A.m.forEach(m => drawInvader(m, animStep));
  drawShip(A.x, 348);

  // Пиксельные взрывы
  A.p.forEach(pt => {
    cx.fillStyle = pt.cl;
    cx.fillRect(pt.x, pt.y, 4, 4);
  });
}

function loop() {
  if (!A.run) return;
  A.tick++;
  if (A.k.l) A.x = Math.max(30, A.x - 6.5);
  if (A.k.r) A.x = Math.min(710, A.x + 6.5);

  A.b.forEach(b => (b.y -= 9));
  A.b = A.b.filter(b => b.y > -20);

  A.p.forEach(pt => { pt.x += pt.vx; pt.y += pt.vy; pt.l--; });
  A.p = A.p.filter(pt => pt.l > 0);

  let nxt = 0;
  let bot = 0;
  for (let i = A.m.length - 1; i >= 0; i--) {
    const m = A.m[i];
    m.y += m.sp;
    if (m.y + m.h >= 325) bot = 1;

    for (let j = A.b.length - 1; j >= 0; j--) {
      const b = A.b[j];
      if (b.x > m.x && b.x < m.x + m.w && b.y > m.y && b.y < m.y + m.h) {
        A.b.splice(j, 1);
        boom(m.x + m.w / 2, m.y + m.h / 2, m.cl);
        if (m.ok) {
          S.xp += 50;
          save();
          A.w++;
          nxt = 1;
        } else {
          A.m.splice(i, 1);
          A.hp--;
          renderHP(A.hp);
          toast('Сбит неверный ответ');
        }
        break;
      }
    }
    if (nxt) break;
  }

  if (nxt) spawn();
  else if (bot) {
    A.hp--;
    renderHP(A.hp);
    toast('Захватчики прорвали оборону');
    if (A.hp > 0) spawn();
  }

  if (A.hp <= 0) {
    A.run = 0;
    $('#ov-badge').textContent = 'GAME OVER';
    $('#ov').classList.remove('hidden');
    $('#ov-m').innerHTML = '<b>Корабль уничтожен.</b> Перечитайте конспект выше и повторите попытку.';
    $('#b-play').textContent = 'ПОВТОРИТЬ БОЙ';
  }
  draw();
  if (A.run) A.raf = requestAnimationFrame(loop);
}

$('#b-play').onclick = () => {
  A.w = 0;
  A.hp = 3;
  A.x = 370;
  A.p = [];
  renderHP(3);
  $('#ov').classList.add('hidden');
  A.run = 1;
  spawn();
  loop();
};

onkeydown = e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') A.k.l = 1;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') A.k.r = 1;
  if (e.code === 'Space' && A.run) { e.preventDefault(); fire(); }
};
onkeyup = e => {
  if (e.code === 'ArrowLeft' || e.code === 'KeyA') A.k.l = 0;
  if (e.code === 'ArrowRight' || e.code === 'KeyD') A.k.r = 0;
};
cv.onpointermove = e => {
  if (A.run) A.x = Math.max(30, Math.min(710, (e.clientX - cv.getBoundingClientRect().left) * (740 / cv.getBoundingClientRect().width)));
};
cv.onpointerdown = fire;
$('#m-l').onpointerdown = () => (A.k.l = 1);
$('#m-l').onpointerup = () => (A.k.l = 0);
$('#m-r').onpointerdown = () => (A.k.r = 1);
$('#m-r').onpointerup = () => (A.k.r = 0);
$('#m-f').onclick = fire;

// 8-bit звук (Web Audio API)
const actx = new (window.AudioContext || window.webkitAudioContext)();
function tone(f, t, d, s) {
  try {
    if (actx.state === 'suspended') actx.resume();
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = t;
    o.frequency.setValueAtTime(f, actx.currentTime);
    if (s) o.frequency.exponentialRampToValueAtTime(s, actx.currentTime + d);
    g.gain.setValueAtTime(0.07, actx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, actx.currentTime + d);
    o.connect(g);
    g.connect(actx.destination);
    o.start();
    o.stop(actx.currentTime + d);
  } catch {}
}
