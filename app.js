'use strict';
const $ = s => document.querySelector(s);
const MODEL = 'gemini-2.5-flash';

const DEMOS = {
  cs: {
    title: 'Архитектура ПО и Базы Данных',
    cards: [
      { topic: 'ООП', term: 'Инкапсуляция', def: 'Объединение данных и методов в классе с сокрытием внутренней реализации от прямого доступа.', exp: 'Позволяет менять внутреннюю логику класса без поломки внешнего кода.', distractors: ['Способность одного интерфейса принимать разные формы в наследниках', 'Автоматическая очистка неиспользуемой памяти сборщиком мусора', 'Сериализация объекта в поток байтов для передачи по сети'] },
      { topic: 'ООП', term: 'Полиморфизм', def: 'Способность объектов разных классов обрабатывать одинаковые вызовы методов по-своему.', exp: 'Например, метод draw() у Circle и Square работает по-разному через единый интерфейс.', distractors: ['Запрет наследования от базового класса', 'Хранение всех переменных в глобальной области видимости', 'Разделение монолита на независимые микросервисы'] },
      { topic: 'БД', term: 'Нормализация БД (3НФ)', def: 'Приведение таблиц к виду, где неключевые атрибуты зависят только от первичного ключа.', exp: 'Устраняет дублирование данных и аномалии при обновлении записей.', distractors: ['Сжатие файлов БД для экономии места на диске', 'Объединение всех таблиц в одну для ускорения SELECT', 'Шифрование столбцов с персональными данными'] },
      { topic: 'БД', term: 'Индекс в SQL', def: 'Дополнительная структура (обычно B-Tree), ускоряющая поиск строк, но замедляющая INSERT/UPDATE.', exp: 'При изменении данных СУБД вынуждена перестраивать дерево индекса.', distractors: ['Уникальный идентификатор строки, который нельзя менять', 'Журнал транзакций для отката при сбое', 'Ограничение целостности, запрещающее NULL'] },
      { topic: 'API', term: 'Идемпотентность HTTP-метода', def: 'Свойство операции, при котором повторный идентичный запрос дает тот же результат, что и первый.', exp: 'GET, PUT и DELETE идемпотентны, а POST — нет (создаст дубликат).', distractors: ['Обязательное шифрование запроса по TLS', 'Сжатие JSON-ответа алгоритмом Gzip', 'Асинхронная обработка через брокер сообщений'] },
      { topic: 'Алгоритмы', term: 'Коллизия хеш-таблицы', def: 'Ситуация, когда хеш-функция возвращает одинаковый индекс для двух разных ключей.', exp: 'Решается методом цепочек или открытой адресацией; в худшем случае поиск O(n).', distractors: ['Переполнение стека при глубокой рекурсии', 'Взаимная блокировка двух потоков (deadlock)', 'Утечка памяти при циклической ссылке'] }
    ]
  },
  econ: {
    title: 'Микроэкономика и рынки',
    cards: [
      { topic: 'База', term: 'Альтернативная стоимость', def: 'Ценность наилучшего из упущенных вариантов при принятии экономического решения.', exp: 'Показывает реальную цену выбора в условиях ограниченных ресурсов.', distractors: ['Сумма бухгалтерских расходов на производство', 'Налог на добавленную стоимость в чеке', 'Разница между розничной и оптовой ценой'] },
      { topic: 'Спрос', term: 'Неэластичный спрос (|E| < 1)', def: 'Процентное изменение объема спроса меньше процентного изменения цены.', exp: 'Характерно для товаров первой необходимости: рост цены увеличивает выручку.', distractors: ['Малейший рост цены обнуляет продажи', 'Дефицит товара при фиксированной цене', 'Равенство спроса и предложения на рынке'] },
      { topic: 'Рынки', term: 'Максимизация прибыли монополии', def: 'Выбор объема выпуска, при котором предельный доход равен предельным издержкам (MR = MC).', exp: 'Цену монополист берет выше MC с кривой рыночного спроса.', distractors: ['Продажа товара по цене средних издержек', 'Наличие множества продавцов с идентичным товаром', 'Свободный вход новых конкурентов в отрасль'] },
      { topic: 'Макро', term: 'Реальный ВВП', def: 'Объем производства, очищенный от влияния инфляции (в ценах базового года).', exp: 'Отражает реальный физический рост экономики, а не рост ценников.', distractors: ['Учитывает только экспортные сырьевые товары', 'Рассчитывается без учета сферы услуг', 'Всегда ниже номинального при дефляции'] },
      { topic: 'Провалы рынка', term: 'Негативный внешний эффект', def: 'Издержки производства или потребления, ложащиеся на третьих лиц и не учтенные в цене.', exp: 'Например, загрязнение воздуха заводом.', distractors: ['Госсубсидия на развитие малого бизнеса', 'Снижение ключевой ставки центробанком', 'Рост курса валюты из-за инвестиций'] },
      { topic: 'Инфляция', term: 'Инфляция спроса', def: 'Рост общего уровня цен, когда совокупный спрос превышает производственные возможности.', exp: 'Возникает при избытке денег в экономике относительно объема товаров.', distractors: ['Рост цен из-за удорожания сырья и энергии', 'Падение цен при снижении спроса', 'Укрепление покупательной способности валюты'] }
    ]
  }
};

let state = {
  cards: [], mastered: new Set(),
  bestSprint: +(localStorage.getItem('syn_best') || 0),
  cardIdx: 0, learnQueue: [], learnErrors: 0, errorTopics: new Set(),
  spTimer: null, spTime: 60, spScore: 0, spStreak: 0, spPair: null
};

$('#api-key').value = localStorage.getItem('syn_key') || '';
$('#api-key').oninput = e => localStorage.setItem('syn_key', e.target.value.trim());
$('#best-sprint').textContent = state.bestSprint;

function toast(msg) {
  const el = $('#toast');
  el.textContent = msg;
  el.classList.remove('hidden');
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add('hidden'), 5000);
}

function updateMastery() {
  const pct = state.cards.length ? Math.round((state.mastered.size / state.cards.length) * 100) : 0;
  $('#mastery-pct').textContent = `${pct}%`;
}

// ---------- PDF / TXT ----------
if (window.pdfjsLib) pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cloudflare.com';

async function handleFile(file) {
  if (!file) return;
  try {
    let text = '';
    if (/\.pdf$/i.test(file.name)) {
      if (!window.pdfjsLib) throw new Error('pdf.js не загрузился. Проверьте интернет.');
      $('#file-status').textContent = 'Чтение PDF...';
      const pdf = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      for (let i = 1; i <= pdf.numPages; i++) {
        const c = await (await pdf.getPage(i)).getTextContent();
        text += c.items.map(x => x.str).join(' ') + '\n';
      }
    } else if (/\.txt$/i.test(file.name)) {
      text = await file.text();
    } else {
      throw new Error('Поддерживаются только .pdf и .txt');
    }
    text = text.trim();
    if (text.length < 150) throw new Error('Мало текста в файле (возможно, это скан). Вставьте текст вручную.');
    $('#source-text').value = text;
    $('#file-status').textContent = `${file.name} (${text.length} симв.)`;
  } catch (err) {
    $('#file-status').textContent = '';
    toast(err.message);
  }
}

const dz = $('#drop-zone');
['dragenter', 'dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('over'); }));
['dragleave', 'drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('over'); }));
dz.addEventListener('drop', e => handleFile(e.dataTransfer.files[0]));
$('#btn-pick').onclick = () => $('#file-input').click();
$('#file-input').onchange = e => handleFile(e.target.files[0]);

// ---------- GEMINI API ----------
const SCHEMA = {
  type: 'OBJECT', required: ['title', 'cards'],
  properties: {
    title: { type: 'STRING' },
    cards: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT', required: ['topic', 'term', 'def', 'exp', 'distractors'],
        properties: { topic: { type: 'STRING' }, term: { type: 'STRING' }, def: { type: 'STRING' }, exp: { type: 'STRING' }, distractors: { type: 'ARRAY', items: { type: 'STRING' } } }
      }
    }
  }
};

async function generateFromGemini(text) {
  const key = $('#api-key').value.trim();
  if (!key) throw new Error('Введите Gemini API Key или запустите готовый модуль ниже.');
  const prompt = `Ты — преподаватель вуза. Составь по конспекту учебный модуль для подготовки к экзамену: название (title, 3-5 слов) и 8 карточек (cards). Для каждой карточки: topic (подтема 1-3 слова), term (термин или кейс-вопрос), def (точный ответ 1-2 предложения), exp (краткое пояснение), distractors (ровно 3 правдоподобных неверных варианта).\n\nТекст:\n${text.slice(0, 28000)}`;
  let res;
  try {
    res = await fetch(`https://googleapis.com{MODEL}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.4 } })
    });
  } catch { throw new Error('Нет связи с Gemini API.'); }
  if (!res.ok) throw new Error(`Ошибка API (${res.status}). Проверьте ключ или используйте демо-модуль.`);
  const data = await res.json();
  return JSON.parse((data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''));
}
// ---------- ЗАПУСК И ВКЛАДКИ ----------
function loadModule(title, cards) {
  state.cards = cards.map((c, id) => ({ ...c, id }));
  state.mastered.clear();
  state.cardIdx = 0;

  $('#deck-title').textContent = title;
  $('#deck-badge').textContent = `${state.cards.length} карточек`;
  updateMastery();

  $('#view-setup').classList.add('hidden');
  $('#view-study').classList.remove('hidden');

  switchTab('cards');
  renderCard();
  initLearn();
}

$('#btn-generate').onclick = async () => {
  const text = $('#source-text').value.trim();
  if (text.length < 150) return toast('Вставьте текст лекции минимум на 150 символов или загрузите PDF.');

  const btn = $('#btn-generate');
  btn.disabled = true;
  btn.textContent = 'Генерация...';
  try {
    const mod = await generateFromGemini(text);
    if (!mod.cards || mod.cards.length < 2) throw new Error('Не удалось создать карточки.');
    loadModule(mod.title || 'Учебный модуль', mod.cards);
  } catch (err) {
    toast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Сформировать модуль';
  }
};

document.querySelectorAll('[data-demo]').forEach(btn => {
  btn.onclick = () => {
    const mod = DEMOS[btn.dataset.demo];
    loadModule(mod.title, mod.cards);
  };
});

$('#btn-new-deck').onclick = () => {
  clearInterval(state.spTimer);
  $('#view-study').classList.add('hidden');
  $('#view-setup').classList.remove('hidden');
};

function switchTab(name) {
  clearInterval(state.spTimer);
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.add('hidden'));
  $(`#mode-${name}`).classList.remove('hidden');

  if (name === 'sprint') {
    $('#sprint-intro').classList.remove('hidden');
    $('#sprint-arena').classList.add('hidden');
    $('#sprint-end').classList.add('hidden');
  }
}

document.querySelectorAll('.tab').forEach(t => (t.onclick = () => switchTab(t.dataset.tab)));

// ---------- РЕЖИМ 1: КАРТОЧКИ ----------
function renderCard() {
  const c = state.cards[state.cardIdx];
  $('#flashcard').classList.remove('flipped');
  $('#card-idx').textContent = state.cardIdx + 1;
  $('#card-total').textContent = state.cards.length;
  $('#card-topic').textContent = c.topic;
  $('#fc-q').textContent = c.term;
  $('#fc-a').textContent = c.def;
  $('#fc-exp').textContent = c.exp || '';
  $('#cards-progress').style.width = `${((state.cardIdx + 1) / state.cards.length) * 100}%`;
}

$('#flashcard').onclick = () => $('#flashcard').classList.toggle('flipped');
$('#fc-flip').onclick = () => $('#flashcard').classList.toggle('flipped');
$('#fc-prev').onclick = () => { state.cardIdx = (state.cardIdx - 1 + state.cards.length) % state.cards.length; renderCard(); };
$('#fc-next').onclick = () => { state.cardIdx = (state.cardIdx + 1) % state.cards.length; renderCard(); };

// ---------- РЕЖИМ 2: ЗАЧЕТ (ДО 100%) ----------
function initLearn() {
  state.learnQueue = [...state.cards];
  state.learnErrors = 0;
  state.errorTopics.clear();
  $('#learn-box').classList.remove('hidden');
  $('#learn-summary').classList.add('hidden');
  renderLearn();
}

function renderLearn() {
  $('#learn-left').textContent = state.learnQueue.length;
  $('#learn-errors').textContent = state.learnErrors;

  if (!state.learnQueue.length) {
    $('#learn-box').classList.add('hidden');
    $('#learn-summary').classList.remove('hidden');
    $('#learn-summary-text').textContent = `Все ${state.cards.length} карточек закрыты. Ошибок в сессии: ${state.learnErrors}.`;
    const hasGaps = state.errorTopics.size > 0;
    $('#gaps-block').classList.toggle('hidden', !hasGaps);
    if (hasGaps) $('#gaps-list').innerHTML = [...state.errorTopics].map(t => `<li>${t}</li>`).join('');
    return;
  }

  const c = state.learnQueue[0];
  $('#learn-topic').textContent = c.topic;
  $('#learn-q').textContent = c.term;
  $('#learn-feedback').classList.add('hidden');
  $('#learn-next').classList.add('hidden');

  const opts = [c.def, ...(c.distractors || []).slice(0, 3)].sort(() => Math.random() - 0.5);
  const box = $('#learn-options');
  box.innerHTML = '';

  opts.forEach(txt => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt-btn';
    b.textContent = txt;
    b.onclick = () => checkLearn(txt === c.def, b, c);
    box.appendChild(b);
  });
}

function checkLearn(ok, btn, c) {
  document.querySelectorAll('#learn-options .opt-btn').forEach(b => {
    b.disabled = true;
    if (b.textContent === c.def) b.classList.add('correct');
  });

  const fb = $('#learn-feedback');
  fb.classList.remove('hidden');

  if (ok) {
    btn.classList.add('correct');
    state.learnQueue.shift();
    state.mastered.add(c.id);
    updateMastery();
    fb.textContent = `Верно. ${c.exp || ''}`;
  } else {
    btn.classList.add('wrong');
    state.learnErrors++;
    state.errorTopics.add(c.topic);
    state.learnQueue.push(state.learnQueue.shift());
    fb.textContent = `Ошибка — карточка возвращена в очередь. ${c.exp || ''}`;
  }

  $('#learn-left').textContent = state.learnQueue.length;
  $('#learn-errors').textContent = state.learnErrors;
  $('#learn-next').classList.remove('hidden');
}

$('#learn-next').onclick = renderLearn;
$('#learn-restart').onclick = initLearn;

// ---------- РЕЖИМ 3: СПРИНТ 60 СЕК ----------
function startSprint() {
  clearInterval(state.spTimer);
  state.spTime = 60.0;
  state.spScore = 0;
  state.spStreak = 0;

  $('#sprint-intro').classList.add('hidden');
  $('#sprint-end').classList.add('hidden');
  $('#sprint-arena').classList.remove('hidden');
  nextPair();

  state.spTimer = setInterval(() => {
    state.spTime = Math.max(0, state.spTime - 0.1);
    $('#sp-time').textContent = `${state.spTime.toFixed(1)}s`;
    if (state.spTime <= 0) endSprint();
  }, 100);
}

function nextPair() {
  const c = state.cards[Math.floor(Math.random() * state.cards.length)];
  const isMatch = Math.random() > 0.45;
  let def = c.def;

  if (!isMatch) {
    const others = state.cards.filter(x => x.id !== c.id);
    def = others.length ? others[Math.floor(Math.random() * others.length)].def : c.distractors[0];
  }

  state.spPair = { isMatch };
  $('#sp-term').textContent = c.term;
  $('#sp-def').textContent = def;
  $('#sp-score').textContent = state.spScore;
  $('#sp-mult').textContent = `x${Math.min(4, 1 + Math.floor(state.spStreak / 3))}`;
}

function ansSprint(saysTrue) {
  if (!state.spPair || state.spTime <= 0) return;
  if (saysTrue === state.spPair.isMatch) {
    state.spStreak++;
    state.spScore += 100 * Math.min(4, 1 + Math.floor(state.spStreak / 3));
  } else {
    state.spStreak = 0;
    state.spTime = Math.max(0, state.spTime - 2.0);
  }
  nextPair();
}

function endSprint() {
  clearInterval(state.spTimer);
  $('#sprint-arena').classList.add('hidden');
  $('#sprint-end').classList.remove('hidden');

  if (state.spScore > state.bestSprint) {
    state.bestSprint = state.spScore;
    localStorage.setItem('syn_best', state.bestSprint);
    $('#best-sprint').textContent = state.bestSprint;
  }

  $('#sp-final-score').textContent = `${state.spScore} очков`;
  $('#sp-final-meta').textContent = `Лучший результат: ${state.bestSprint} очков`;
}

$('#sprint-start').onclick = startSprint;
$('#sprint-again').onclick = startSprint;
$('#sp-true').onclick = () => ansSprint(true);
$('#sp-false').onclick = () => ansSprint(false);

// Горячие клавиши
document.addEventListener('keydown', e => {
  if ($('#view-study').classList.contains('hidden')) return;
  if (!$('#mode-cards').classList.contains('hidden')) {
    if (e.code === 'Space') { e.preventDefault(); $('#flashcard').classList.toggle('flipped'); }
    if (e.code === 'ArrowRight') $('#fc-next').click();
    if (e.code === 'ArrowLeft') $('#fc-prev').click();
  }
  if (!$('#mode-sprint').classList.contains('hidden') && !$('#sprint-arena').classList.contains('hidden')) {
    if (e.code === 'ArrowLeft') ansSprint(true);
    if (e.code === 'ArrowRight') ansSprint(false);
  }
});
