'use strict';
const $ = s => document.querySelector(s);
const MODEL = 'gemini-2.5-flash';

const DEMOS = {
  db: {
    subject: 'Базы данных',
    title: 'Транзакции и свойства ACID',
    notes: [
      { heading: '1. Что такое транзакция', items: ['Транзакция — группа последовательных операций с БД, которая выполняется как единое целое: либо успешно целиком (COMMIT), либо полностью отменяется (ROLLBACK).'] },
      { heading: '2. Четыре свойства ACID (записать обязательно)', items: ['Atomicity (Атомарность) — принцип «всё или ничего».', 'Consistency (Согласованность) — БД переходит из одного валидного состояния в другое без нарушения правил.', 'Isolation (Изолированность) — параллельные транзакции не мешают друг другу.', 'Durability (Долговечность) — после COMMIT данные сохранятся даже при сбое питания.'] },
      { heading: '3. Уровни изоляции (от слабого к строгому)', items: ['Read Uncommitted → Read Committed → Repeatable Read → Serializable (полная изоляция, но самая низкая скорость).'] }
    ],
    game1: {
      title: 'Соберите жизненный цикл банковской транзакции',
      desc: 'Расположите этапы перевода денег между счетами в правильной последовательности:',
      steps: [
        'Открытие транзакции (BEGIN TRANSACTION)',
        'Проверка баланса отправителя и блокировка строки',
        'Списание суммы со счёта отправителя (UPDATE)',
        'Зачисление суммы на счёт получателя (UPDATE)',
        'Фиксация изменений в журнале и базе (COMMIT)'
      ]
    },
    pairs: [
      { term: 'Atomicity', def: 'Принцип «всё или ничего» при выполнении операций' },
      { term: 'Durability', def: 'Гарантия сохранности данных после сбоя системы' },
      { term: 'ROLLBACK', def: 'Полный откат всех незафиксированных изменений' },
      { term: 'Serializable', def: 'Самый строгий и медленный уровень изоляции' },
      { term: 'Dirty Read', def: 'Чтение данных, которые ещё не подтверждены другой транзакцией' }
    ]
  },
  econ: {
    subject: 'Экономика',
    title: 'Инфляция и рыночное равновесие',
    notes: [
      { heading: '1. Рыночное равновесие', items: ['Равновесная цена (Pe) — цена, при которой объём спроса равен объёму предложения (Qd = Qs).', 'Если цена выше Pe — возникает излишек товара; если ниже Pe — дефицит.'] },
      { heading: '2. Инфляция и её виды', items: ['Инфляция — устойчивый рост общего уровня цен и падение покупательной способности денег.', 'Инфляция спроса — денег в экономике больше, чем товаров.', 'Инфляция издержек — рост цен на сырьё, логистику и зарплаты заставляет бизнес поднимать цены.'] }
    ],
    game1: {
      title: 'Цепочка возникновения инфляции издержек',
      desc: 'Расставьте события в причинно-следственном порядке:',
      steps: [
        'Резкий рост мировых цен на энергоносители и сырьё',
        'Увеличение себестоимости производства у компаний',
        'Сокращение объёма предложения товаров на рынке',
        'Повышение отпускных цен производителями для сохранения прибыли',
        'Снижение покупательной способности населения'
      ]
    },
    pairs: [
      { term: 'Дефицит', def: 'Ситуация на рынке, когда цена установлена ниже равновесной' },
      { term: 'Инфляция спроса', def: 'Рост цен из-за избытка денежной массы при нехватке товаров' },
      { term: 'Стагфляция', def: 'Сочетание высокой инфляции с падением производства и безработицей' },
      { term: 'Равновесие (Qd = Qs)', def: 'Состояние рынка, при котором нет ни дефицита, ни излишка' },
      { term: 'Дефляция', def: 'Устойчивое снижение общего уровня цен в экономике' }
    ]
  }
};

let state = {
  xp: +(localStorage.getItem('syn_xp') || 0),
  data: null,
  g1Chosen: [],
  g1Done: false,
  g2Done: false,
  g2Timer: null,
  g2Time: 0,
  g2SelTerm: null,
  g2SelDef: null,
  g2Matched: 0
};

$('#api-key').value = localStorage.getItem('syn_key') || '';
$('#api-key').oninput = e => localStorage.setItem('syn_key', e.target.value.trim());
updateTopMetrics();

function updateTopMetrics() {
  $('#global-xp').textContent = `${state.xp} XP`;
  const pct = (state.g1Done ? 50 : 0) + (state.g2Done ? 50 : 0);
  $('#global-progress').textContent = `${pct}%`;
}

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 5000);
}

// ---------- АВТОЗАГРУЗКА БИБЛИОТЕК PDF.JS И MAMMOTH.JS ----------
function loadScript(url) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = url;
    s.onload = resolve;
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

const PDF_LIB_URL = 'https://' + 'unpkg.com' + '/pdfjs-dist@3.11.174/build/pdf.min.js';
const WORKER_URL = 'https://' + 'unpkg.com' + '/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
const DOCX_LIB_URL = 'https://' + 'unpkg.com' + '/mammoth@1.6.0/mammoth.browser.min.js';

async function ensureParsers() {
  if (!window.pdfjsLib) await loadScript(PDF_LIB_URL);
  if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = WORKER_URL;
  if (!window.mammoth) await loadScript(DOCX_LIB_URL);
}

async function readUploadedFile(file) {
  if (!file) return;
  try {
    let text = '';
    const name = file.name.toLowerCase();
    $('#file-status').textContent = 'Чтение документа...';

    if (name.endsWith('.pdf')) {
      await ensureParsers();
      if (!window.pdfjsLib) throw new Error('Не удалось загрузить PDF-парсер. Проверьте интернет.');
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await (await pdf.getPage(i)).getTextContent();
        text += page.items.map(item => item.str).join(' ') + '\n';
      }
    } else if (name.endsWith('.docx')) {
      await ensureParsers();
      if (!window.mammoth) throw new Error('Не удалось загрузить DOCX-парсер. Проверьте интернет.');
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

// ---------- GEMINI API ----------
const SCHEMA = {
  type: 'OBJECT',
  required: ['subject', 'title', 'notes', 'game1', 'pairs'],
  properties: {
    subject: { type: 'STRING' },
    title: { type: 'STRING' },
    notes: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['heading', 'items'],
        properties: { heading: { type: 'STRING' }, items: { type: 'ARRAY', items: { type: 'STRING' } } }
      }
    },
    game1: {
      type: 'OBJECT',
      required: ['title', 'desc', 'steps'],
      properties: { title: { type: 'STRING' }, desc: { type: 'STRING' }, steps: { type: 'ARRAY', items: { type: 'STRING' } } }
    },
    pairs: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['term', 'def'],
        properties: { term: { type: 'STRING' }, def: { type: 'STRING' } }
      }
    }
  }
};

async function callGemini(text) {
  const key = $('#api-key').value.trim();
  if (!key) throw new Error('Введите Gemini API Key или запустите готовую демо-лекцию ниже.');
  const prompt = `Ты — опытный методист. Проанализируй текст лекции и верни JSON:
1. subject: предмет (1-2 слова), title: тема лекции (3-5 слов).
2. notes: 3-4 компактных раздела для переписывания в бумажную тетрадь (heading и массив коротких чётких тезисов/формул/определений без воды в items).
3. game1: мини-игра на понимание (title, desc и массив steps из ровно 5 шагов процесса/алгоритма/причинно-следственной цепочки В ПРАВИЛЬНОМ ПОРЯДКЕ).
4. pairs: массив из ровно 5 пар (term и короткое точное def до 10 слов) для быстрой игры на запоминание.

Текст лекции:\n${text.slice(0, 28000)}`;

  const API_ENDPOINT = 'https://' + 'https://googleapis.com' + '/v1beta/models/' + MODEL + ':generateContent?key=' + encodeURIComponent(key);

  let res;
  try {
    res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: 'application/json',
          responseSchema: SCHEMA,
          temperature: 0.3
        }
      })
    });
  } catch {
    throw new Error('Нет связи с Gemini API.');
  }
  if (!res.ok) throw new Error(`Ошибка API (${res.status}). Проверьте ключ или запустите демо.`);
  const data = await res.json();
  return JSON.parse((data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''));
}
// ---------- ЗАПУСК РАБОЧЕЙ ЗОНЫ ----------
function openWorkspace(data) {
  state.data = data;
  state.g1Done = false;
  state.g2Done = false;
  clearInterval(state.g2Timer);

  $('#ws-subject').textContent = data.subject || 'Лекция';
  $('#ws-title').textContent = data.title || 'Учебный материал';

  // Блок 1: Конспект для тетради
  const nb = $('#notebook-content');
  nb.innerHTML = (data.notes || []).map(sec => `
    <h4>${sec.heading}</h4>
    <ul>${(sec.items || []).map(item => `<li>${item}</li>`).join('')}</ul>
  `).join('');

  initGame1();

  $('#game2-timer').textContent = '00.0s';
  $('#g2-start-overlay').classList.remove('hidden');
  $('#g2-board').classList.add('hidden');
  $('#g2-result').classList.add('hidden');

  updateTopMetrics();
  $('#view-setup').classList.add('hidden');
  $('#view-workspace').classList.remove('hidden');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

$('#btn-generate').onclick = async () => {
  const text = $('#source-text').value.trim();
  if (text.length < 150) return toast('Вставьте текст лекции (от 150 символов) или загрузите .pdf / .docx');

  const btn = $('#btn-generate');
  btn.disabled = true;
  btn.textContent = 'Нейросеть анализирует конспект...';
  try {
    const result = await callGemini(text);
    openWorkspace(result);
  } catch (err) {
    toast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Создать конспект и мини-игры';
  }
};

document.querySelectorAll('[data-demo]').forEach(btn => {
  btn.onclick = () => openWorkspace(DEMOS[btn.dataset.demo]);
});

$('#btn-back').onclick = () => {
  clearInterval(state.g2Timer);
  $('#view-workspace').classList.add('hidden');
  $('#view-setup').classList.remove('hidden');
};

$('#btn-copy-notes').onclick = () => {
  if (!state.data) return;
  const plainText = state.data.notes
    .map(s => `${s.heading}\n` + s.items.map(i => `• ${i}`).join('\n'))
    .join('\n\n');
  navigator.clipboard.writeText(plainText);
  const btn = $('#btn-copy-notes');
  btn.textContent = 'Скопировано ✓';
  setTimeout(() => (btn.textContent = 'Копировать'), 2000);
};

// ---------- СТАДИЯ 1: ПОНИМАНИЕ (СБОРКА ЦЕПОЧКИ) ----------
function initGame1() {
  const g1 = state.data.game1;
  state.g1Chosen = [];
  $('#game1-title').textContent = g1.title || 'Соберите правильную последовательность';
  $('#game1-desc').textContent = g1.desc || 'Нажимайте на этапы по порядку:';
  $('#game1-status').textContent = 'Не пройдено';
  $('#game1-status').classList.remove('done');
  $('#g1-feedback').classList.add('hidden');
  renderGame1();
}

function renderGame1() {
  const correctSteps = state.data.game1.steps;
  const slots = $('#g1-selected');
  const pool = $('#g1-pool');

  slots.innerHTML = state.g1Chosen.length
    ? state.g1Chosen.map((step, i) => `
        <div class="seq-slot-item" data-unpick="${i}">
          <span><strong>${i + 1}.</strong> ${step}</span>
          <span class="muted">✕</span>
        </div>`).join('')
    : '<span class="muted small">Нажимайте на блоки ниже, чтобы выстроить цепочку по порядку...</span>';

  const remaining = correctSteps.filter(s => !state.g1Chosen.includes(s));
  if (!state.g1Shuffled || state.g1Chosen.length === 0) {
    state.g1Shuffled = [...correctSteps].sort(() => Math.random() - 0.5);
  }

  pool.innerHTML = state.g1Shuffled
    .filter(s => remaining.includes(s))
    .map(step => `<button type="button" class="seq-chip" data-pick="${step.replace(/"/g, '&quot;')}">${step}</button>`)
    .join('');

  pool.querySelectorAll('[data-pick]').forEach(btn => {
    btn.onclick = () => {
      state.g1Chosen.push(btn.dataset.pick);
      renderGame1();
    };
  });

  slots.querySelectorAll('[data-unpick]').forEach(el => {
    el.onclick = () => {
      state.g1Chosen.splice(+el.dataset.unpick, 1);
      renderGame1();
    };
  });
}

$('#g1-reset').onclick = () => {
  state.g1Chosen = [];
  $('#g1-feedback').classList.add('hidden');
  renderGame1();
};

$('#g1-check').onclick = () => {
  const correct = state.data.game1.steps;
  const fb = $('#g1-feedback');
  fb.classList.remove('hidden', 'ok', 'err');

  if (state.g1Chosen.length < correct.length) {
    fb.classList.add('err');
    fb.textContent = `Выбрано ${state.g1Chosen.length} из ${correct.length} шагов. Выставьте всю цепочку.`;
    return;
  }

  const isAllRight = correct.every((val, idx) => val === state.g1Chosen[idx]);
  if (isAllRight) {
    fb.classList.add('ok');
    fb.textContent = 'Отлично! Логика процесса выстроена абсолютно верно (+100 XP).';
    $('#game1-status').textContent = 'Пройдено ✓';
    $('#game1-status').classList.add('done');
    if (!state.g1Done) {
      state.g1Done = true;
      state.xp += 100;
      localStorage.setItem('syn_xp', state.xp);
      updateTopMetrics();
    }
  } else {
    fb.classList.add('err');
    const firstWrong = correct.findIndex((val, idx) => val !== state.g1Chosen[idx]);
    fb.textContent = `Ошибка начиная с шага №${firstWrong + 1}. Перепроверьте логику по конспекту выше.`;
  }
};

// ---------- СТАДИЯ 2: ЗУБРЕЖКА (МАТЧ-БЛИЦ НА ВРЕМЯ) ----------
$('#g2-start').onclick = () => {
  clearInterval(state.g2Timer);
  state.g2Time = 0;
  state.g2SelTerm = null;
  state.g2SelDef = null;
  state.g2Matched = 0;

  $('#g2-start-overlay').classList.add('hidden');
  $('#g2-result').classList.add('hidden');
  $('#g2-board').classList.remove('hidden');

  const pairs = state.data.pairs;
  const terms = [...pairs].sort(() => Math.random() - 0.5);
  const defs = [...pairs].sort(() => Math.random() - 0.5);

  const termsCol = $('#g2-terms');
  const defsCol = $('#g2-defs');
  termsCol.innerHTML = '';
  defsCol.innerHTML = '';

  terms.forEach(p => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'm-tile';
    b.textContent = p.term;
    b.dataset.key = p.term;
    b.onclick = () => selectTile('term', b);
    termsCol.appendChild(b);
  });

  defs.forEach(p => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'm-tile';
    b.textContent = p.def;
    b.dataset.key = p.term;
    b.onclick = () => selectTile('def', b);
    defsCol.appendChild(b);
  });

  state.g2Timer = setInterval(() => {
    state.g2Time += 0.1;
    $('#game2-timer').textContent = `${state.g2Time.toFixed(1)}s`;
  }, 100);
};

function selectTile(type, el) {
  if (el.classList.contains('matched')) return;

  if (type === 'term') {
    document.querySelectorAll('#g2-terms .m-tile').forEach(x => x.classList.remove('selected'));
    el.classList.add('selected');
    state.g2SelTerm = el;
  } else {
    document.querySelectorAll('#g2-defs .m-tile').forEach(x => x.classList.remove('selected'));
    el.classList.add('selected');
    state.g2SelDef = el;
  }

  if (state.g2SelTerm && state.g2SelDef) {
    const tEl = state.g2SelTerm;
    const dEl = state.g2SelDef;
    state.g2SelTerm = null;
    state.g2SelDef = null;

    if (tEl.dataset.key === dEl.dataset.key) {
      tEl.classList.remove('selected');
      dEl.classList.remove('selected');
      tEl.classList.add('matched');
      dEl.classList.add('matched');
      state.g2Matched++;

      if (state.g2Matched === state.data.pairs.length) {
        clearInterval(state.g2Timer);
        const res = $('#g2-result');
        res.classList.remove('hidden', 'err');
        res.classList.add('ok');
        res.textContent = `Все термины закреплены за ${state.g2Time.toFixed(1)} сек! (+150 XP)`;
        $('#g2-start-overlay').classList.remove('hidden');
        $('#g2-start').textContent = 'Пройти блиц ещё раз';

        if (!state.g2Done) {
          state.g2Done = true;
          state.xp += 150;
          localStorage.setItem('syn_xp', state.xp);
          updateTopMetrics();
        }
      }
    } else {
      tEl.classList.add('wrong');
      dEl.classList.add('wrong');
      setTimeout(() => {
        tEl.classList.remove('selected', 'wrong');
        dEl.classList.remove('selected', 'wrong');
      }, 450);
    }
  }
}
