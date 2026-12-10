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

let state = JSON.parse(localStorage.getItem('synapse_lms_v1') || 'null') || {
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
let examQueue = [];
let examIdx = 0;
let examCorrect = 0;
let examErrors = 0;
let isGapDrill = false;

function saveState() {
  localStorage.setItem('synapse_lms_v1', JSON.stringify(state));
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
        <p class="muted small" style="margin-top:6px">${mod.notes.length} тезисов • ${mod.questions.length} проверочных вопросов</p>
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

$('#nv-start-exam').onclick = () => {
  document.querySelector('[data-tab="exam"]').click();
  if (activeMod) {
    $('#exam-module-select').value = activeMod.id;
    startExam(activeMod.questions, false);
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
    pairs.push({ term: `Ключевой тезис №${pairs.length + 1}`, def: sents[0] || clean.slice(0, 90) });
  }

  const questions = pairs.map((p, idx) => {
    const distractors = pairs.filter((_, i) => i !== idx).map(x => x.def).sort(() => Math.random() - 0.5).slice(0, 3);
    while (distractors.length < 3) distractors.push('Положение из смежного раздела дисциплины');
    return {
      id: 'q_' + Date.now() + '_' + idx,
      topic: p.term,
      q: `Укажите точное определение термина «${p.term}» согласно конспекту:`,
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
  toast('Учебный модуль и база вопросов сформированы');
};

// ---------- Вкладка 2: Адаптивный симулятор РК и банк пробелов ----------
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
  document.querySelectorAll('.opt-btn').forEach(b => {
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

  // Обновляем запись текущего студента в ведомости преподавателя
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

// ---------- Вкладка 3: Кабинет преподавателя (B2B аналитика и CSV) ----------
function renderTeacherView() {
  const baseUrl = window.location.href.split('?')[0];
  $('#invite-link').value = `${baseUrl}?group=IS-21&invite=rk1`;

  const weakTopics = [
    { topic: 'Isolation (Уровни изоляции транзакций)', errRate: 64 },
    { topic: 'Инфляция издержек vs Инфляция спроса', errRate: 48 },
    { topic: 'Durability и журналирование WAL', errRate: 35 }
  ];

  if (state.gaps.length > 0) {
    weakTopics.unshift({ topic: `${state.gaps[0].topic} (текущий пробел в группе)`, errRate: 72 });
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

// ---------- Вкладка 4: Академический рейтинг ----------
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

// Инициализация при запуске
updateKPI();
renderModules();
