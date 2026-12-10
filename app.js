const getEl = (id) => document.getElementById(id);
const tcv = getEl('tetris-cv');
const tcx = tcv.getContext('2d');

let tet = { run: false, raf: 0, idx: 0, score: 0, list: [], cur: null, tx: 180, laser: null, pts: [] };

getEl('btn-arc-start').addEventListener('click', startTet);

function startTet() {
  cancelAnimationFrame(tet.raf);
  const sel = getEl('arc-mod-select');
  const mod = state.modules.find(m => m.id === sel.value) || state.modules[0];
  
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
  
  getEl('arc-score').textContent = 'СЧЁТ: 0 XP';
  spawnTet();
  loopTet();
}

function spawnTet() {
  const btnsBox = getEl('arc-btns');
  const termBox = getEl('arc-term');

  if (tet.idx >= tet.list.length) {
    tet.run = false;
    tet.cur = null;
    termBox.textContent = 'ИГРА ОКОНЧЕНА!';
    btnsBox.innerHTML = '';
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
    it: it
  };

  termBox.textContent = it.topic;
  const opts = [it.a, ...it.d].sort(() => Math.random() - 0.5);
  btnsBox.innerHTML = '';

  opts.forEach(o => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'opt-btn';
    b.textContent = o;
    
    b.addEventListener('click', () => {
      if (!tet.run || !tet.cur) return;
      btnsBox.querySelectorAll('.opt-btn').forEach(x => x.disabled = true);

      if (o === it.a) {
        b.classList.add('ok');
        tet.score += 10;
        getEl('arc-score').textContent = 'СЧЁТ: ' + tet.score + ' XP';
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
    });
    
    btnsBox.appendChild(b);
  });
}
