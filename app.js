// ---------- УМНЫЙ АВТОНОМНЫЙ ГЕНЕРАТОР (РАБОТАЕТ БЕЗ КЛЮЧА И БЕЗ VPN) ----------
function generateLocally(text) {
  const clean = text.replace(/\s+/g, ' ').trim();
  const sentences = clean
    .split(/(?<=[.!?])\s+/)
    .map(s => s.trim())
    .filter(s => s.length > 25 && s.length < 260);

  // 1. Заголовок из первой строки текста
  const firstLine = text.split('\n').map(l => l.trim()).find(l => l.length > 5) || 'Учебная лекция';
  const title = firstLine.slice(0, 55);

  // 2. Вытаскиваем определения с тире ("Термин — объяснение") для Стадии 2 и конспекта
  const pairs = [];
  const defRegex = /([А-ЯA-Z0-9][а-яa-zА-ЯA-Z0-9\s()/-]{2,38})\s+[—–-]\s+([^.!?]{15,110}[.!?])/g;
  let match;
  while ((match = defRegex.exec(clean)) !== null && pairs.length < 5) {
    const term = match[1].trim();
    const def = match[2].trim();
    if (!pairs.some(p => p.term.toLowerCase() === term.toLowerCase())) {
      pairs.push({ term, def });
    }
  }

  // Если определений с тире меньше 5, добиваем ключевыми предложениями
  let idx = 0;
  while (pairs.length < 5 && idx < sentences.length) {
    const s = sentences[idx++];
    const words = s.split(' ').filter(w => w.length > 4);
    const keyWord = (words[0] || 'Тезис').replace(/[^а-яА-Яa-zA-Z0-9-]/g, '');
    if (keyWord.length > 3 && !pairs.some(p => p.term === keyWord)) {
      pairs.push({ term: keyWord, def: s.slice(0, 95) + (s.length > 95 ? '...' : '') });
    }
  }

  // 3. Собираем конспект для тетради (3 логических блока)
  const notes = [
    {
      heading: '1. Основные определения (записать в тетрадь)',
      items: pairs.slice(0, 3).map(p => `${p.term} — ${p.def}`)
    },
    {
      heading: '2. Ключевые тезисы лекции',
      items: sentences.slice(0, 4)
    },
    {
      heading: '3. Выводы для запоминания',
      items: sentences.slice(-2)
    }
  ];

  // 4. Собираем 5 последовательных шагов для Стадии 1 (Понимание)
  const stepSource = sentences.length >= 5 ? sentences.slice(0, 5) : [...sentences, ...pairs.map(p => `${p.term}: ${p.def}`)].slice(0, 5);
  const steps = stepSource.map(s => s.slice(0, 85) + (s.length > 85 ? '...' : ''));

  return {
    subject: 'Конспект PDF/DOCX',
    title,
    notes,
    game1: {
      title: 'Восстановите логику изложения лекции',
      desc: 'Расставьте ключевые положения документа в том порядке, в котором они раскрываются в теме:',
      steps
    },
    pairs
  };
}

async function processLecture(text) {
  const key = $('#api-key').value.trim();
  if (!key) return generateLocally(text);

  const prompt = `Ты — методист. По лекции верни JSON: subject (1-2 слова), title (3-5 слов), notes (3 раздела: heading и items для тетради), game1 (title, desc, steps — 5 шагов по порядку), pairs (5 пар term и def до 10 слов).\n\nТекст:\n${text.slice(0, 28000)}`;
  const API_ENDPOINT = 'https://' + 'https://googleapis.com' + '/v1beta/models/' + MODEL + ':generateContent?key=' + encodeURIComponent(key);

  try {
    const res = await fetch(API_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA, temperature: 0.3 }
      })
    });
    if (!res.ok) throw new Error('API fallback');
    const data = await res.json();
    return JSON.parse((data.candidates?.[0]?.content?.parts || []).map(p => p.text || '').join(''));
  } catch {
    // Если провайдер блокирует Google API или лимит исчерпан — мгновенно срабатывает локальный движок
    return generateLocally(text);
  }
}

$('#btn-generate').onclick = async () => {
  const text = $('#source-text').value.trim();
  if (text.length < 150) return toast('Вставьте текст лекции (от 150 символов) или загрузите .pdf / .docx');

  const btn = $('#btn-generate');
  btn.disabled = true;
  btn.textContent = 'Формирование конспекта и игр...';
  try {
    const result = await processLecture(text);
    openWorkspace(result);
  } catch (err) {
    toast(err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = 'Создать конспект и мини-игры';
  }
};
