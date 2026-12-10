// 8-bit Тетрис-Баттл
const tcv = $('#tetris-cv'), tcx = tcv.getContext('2d');
let tet = { run: false, raf: 0, idx: 0, score: 0, list: [], cur: null, tx: 180, laser: null, pts: [] };

$('#btn-arc-start').onclick = startTet;

function startTet() {
  cancelAnimationFrame(tet.raf);
  const mod = state.modules.find(m => m.id === $('#arc-mod-select').value) || state.modules[0];
  tet = {
    run: true,
    raf: 0,
    idx: 0,
    score: 0,
    list: [...mod.questions].sort(() => Math.random() - 0.5),
    cur: null,
    tx: tcv.width / 2,
    laser: null,
    pts: []
  };
  $('#arc-score').textContent = 'СЧЁТ: 0 XP';
  spawnTet();
  loopTet();
}

function spawnTet() {
  if (tet.idx >= tet.list.length) {
    tet.run = false;
    tet.cur = null;
    $('#arc-term').textContent = 'ИГРА ОКОНЧЕНА!';
    $('#arc-btns').innerHTML = '';
    return;
  }

  const it = tet.list[tet.idx];
  const cols = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

  tet.cur = {
    x: 45 + Math.floor(Math.random() * 3) * 115,
    y: -45,
    w: 100,
    h: 42,
    sp: 0.45 + tet.idx * 0.05,
    cl: cols[tet.idx % 5],
    it
  };

  $('#arc-term').textContent = it.topic;
  const opts = [it.a, ...it.d].sort(() => Math.random() - 0.5);
  $('#arc-btns').innerHTML = '';

  opts.forEach(o => {
    const b = document.createElement('button');
    b.className = 'opt-btn';
    b.textContent = o;
    b.onclick = () => {
      if (!tet.run || !tet.cur) return;
      document.querySelectorAll('#arc-btns .opt-btn').forEach(x => x.disabled = true);

      if (o === it.a) {
        b.classList.add('ok');
        tet.score += 10;
        $('#arc-score').textContent = `СЧЁТ: ${tet.score} XP`;
        tet.tx = tet.cur.x + 50;
        tet.laser = { x: tet.tx, y: 390, ty: tet.cur.y + 20, l: 10 };

        for (let i = 0; i < 20; i++) {
          tet.pts.push({
            x: tet.tx,
            y: tet.cur.y + 20,
            vx: (Math.random() - 0.5) * 7,
            vy: (Math.random() - 0.5) * 7,
            l: 22,
            cl: tet.cur.cl
          });
        }

        tet.cur = null;
        tet.idx++;
        setTimeout(spawnTet, 400);
      } else {
        b.classList.add('err');
        tet.idx++;
        setTimeout(spawnTet, 600);
      }
    };
    $('#arc-btns').appendChild(b);
  });
}

function loopTet() {
  tcx.clearRect(0, 0, tcv.width, tcv.height);

  // Падающий блок
  if (tet.cur) {
    tet.cur.y += tet.cur.sp;
    tcx.fillStyle = tet.cur.cl;
    tcx.fillRect(tet.cur.x, tet.cur.y, tet.cur.w, tet.cur.h);

    if (tet.cur.y + tet.cur.h >= 390) {
      tet.cur = null;
      tet.idx++;
      spawnTet();
    }
  }

  // Пушка
  tcx.fillStyle = '#94a3b8';
  tcx.fillRect(tet.tx - 15, 390, 30, 14);

  // Лазер
  if (tet.laser && tet.laser.l > 0) {
    tcx.strokeStyle = '#38bdf8';
    tcx.lineWidth = 3;
    tcx.beginPath();
    tcx.moveTo(tet.laser.x, tet.laser.y);
    tcx.lineTo(tet.laser.x, tet.laser.ty);
    tcx.stroke();
    tet.laser.l--;
  }

  // Частицы взрыва
  tet.pts = tet.pts.filter(p => p.l > 0);
  tet.pts.forEach(p => {
    p.x += p.vx;
    p.y += p.vy;
    p.l--;
    tcx.fillStyle = p.cl;
    tcx.fillRect(p.x, p.y, 4, 4);
  });

  if (tet.run || tet.pts.length > 0) {
    tet.raf = requestAnimationFrame(loopTet);
  }
}
