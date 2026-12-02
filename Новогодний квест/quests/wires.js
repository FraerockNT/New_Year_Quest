// Провода гирлянды: соедини проводом каждую пару лампочек одного цвета. Провода не должны пересекаться.
// Расстановка строится из готового решения (случайный путь по всему полю, разрезанный на куски), поэтому решение есть всегда.
const COLORS = ['#ff4257', '#3ddc84', '#4aa3ff', '#ffd23f', '#b48cff', '#ff9a3c', '#35e0d0'];
const LEVEL = { easy: { n: 5, k: 4 }, medium: { n: 6, k: 5 }, hard: { n: 7, k: 7 } };
let alive = false, saveNow = () => {};

// ───── создание задачи ─────
function hamiltonian(n) {
    let p = [];
    for (let r = 0; r < n; r++) for (let c0 = 0; c0 < n; c0++) p.push(r * n + (r % 2 === 0 ? c0 : n - 1 - c0));    // «змейка» по всему полю
    for (let it = 0; it < n * n * 30; it++) {                                                                       // перемешиваем путь, он остаётся сплошным
        if (Math.random() < 0.5) p = p.slice().reverse();
        const h = p[0], hx = h % n, hy = Math.floor(h / n), opts = [];
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dx, dy]) => {
            const x = hx + dx, y = hy + dy;
            if (x >= 0 && y >= 0 && x < n && y < n) { const j = p.indexOf(y * n + x); if (j > 1) opts.push(j); }
        });
        if (!opts.length) continue;
        const j = opts[Math.floor(Math.random() * opts.length)];
        p = p.slice(0, j).reverse().concat(p.slice(j));
    }
    return p;
}
function makePuzzle(n, k) {
    const p = hamiltonian(n);
    const spare = p.length - 3 * k, extra = new Array(k).fill(0);
    for (let i = 0; i < spare; i++) extra[Math.floor(Math.random() * k)]++;
    const segs = []; let at = 0;
    for (let i = 0; i < k; i++) { const len = 3 + extra[i]; segs.push(p.slice(at, at + len)); at += len; }
    return { n, ends: segs.map((s) => [s[0], s[s.length - 1]]), solution: segs };
}

// ───── правила (отдельно от рисования, чтобы их можно было проверить) ─────
function newState(puzzle, paths) {
    const endOf = new Map();
    puzzle.ends.forEach(([a, b], k) => { endOf.set(a, k); endOf.set(b, k); });
    return { n: puzzle.n, ends: puzzle.ends, endOf, paths: paths || puzzle.ends.map(() => []), active: -1 };
}
const owner = (st) => { const o = new Array(st.n * st.n).fill(-1); st.paths.forEach((p, k) => p.forEach((c) => { o[c] = k; })); return o; };
function complete(st, k) {
    const p = st.paths[k];
    return p.length >= 2 && st.endOf.get(p[0]) === k && st.endOf.get(p[p.length - 1]) === k && p[0] !== p[p.length - 1];
}
const allDone = (st) => st.ends.every((_, k) => complete(st, k));

function begin(st, c) {
    const k = st.endOf.get(c);
    if (k !== undefined) { st.active = k; st.paths[k] = [c]; return; }    // коснулся лампочки: провод этого цвета начинается заново
    const o = owner(st)[c];
    if (o >= 0) { st.paths[o].length = st.paths[o].indexOf(c) + 1; st.active = o; return; }   // продолжить провод с этого места
    st.active = -1;
}
function enter(st, cell) {
    const p = st.paths[st.active], k = st.active;
    if (complete(st, k) || cell === p[p.length - 1]) return;
    if (p.length > 1 && cell === p[p.length - 2]) { p.pop(); return; }          // шаг назад
    const idx = p.indexOf(cell);
    if (idx >= 0) { p.length = idx + 1; return; }                                // петля: возвращаемся в эту клетку
    if (st.endOf.has(cell) && st.endOf.get(cell) !== k) return;                  // чужая лампочка — нельзя
    const o = owner(st)[cell];
    if (o >= 0 && o !== k) { const q = st.paths[o]; q.length = q.indexOf(cell); } // пересёк чужой провод — тот обрывается
    p.push(cell);
}
function moveTo(st, target) {
    if (st.active < 0 || target < 0) return;
    for (let guard = 0; guard < st.n * st.n; guard++) {
        const p = st.paths[st.active], cur = p[p.length - 1];
        if (cur === target) return;
        const cx = cur % st.n, cy = Math.floor(cur / st.n), tx = target % st.n, ty = Math.floor(target / st.n);
        const next = Math.abs(tx - cx) >= Math.abs(ty - cy) ? cy * st.n + cx + Math.sign(tx - cx) : (cy + Math.sign(ty - cy)) * st.n + cx;
        const before = p.length;
        enter(st, next);
        const q = st.paths[st.active];
        if (q.length === before && q[q.length - 1] === cur) return;              // упёрлись — дальше не идём
    }
}

export default {
    title: '🎀 Провода гирлянды',
    description: 'Соедини лампочки одного цвета проводами',
    defaultPoints: 40,
    rev: 16,
    defaultHint: 'Начни с лампочек, которые стоят в углах или у края: у них мало вариантов пути. Провод другого цвета, если на него наехать, обрывается, так что можно переделывать. Заполнять всё поле не нужно.',
    makePuzzle, newState, begin, moveTo, allDone, complete,   // для проверки
    adminFields: [
        { key: 'difficulty', label: 'Сложность (размер поля и число пар)', type: 'select', def: 'medium',
          options: [['easy', 'Лёгкая — поле 5×5, 4 пары'], ['medium', 'Средняя — поле 6×6, 5 пар'], ['hard', 'Сложная — поле 7×7, 7 пар']] },
    ],

    init(container, tg, onComplete, cfg = {}) {
        alive = true;
        const lv = LEVEL[cfg.difficulty] || LEVEL.medium;
        const prog = cfg.progress || {};
        const puzzle = prog.puzzle && prog.puzzle.n === lv.n ? prog.puzzle : makePuzzle(lv.n, lv.k);
        const st = newState(puzzle, prog.puzzle && prog.puzzle.n === lv.n ? prog.paths : null);
        saveNow = () => alive && cfg.saveProgress?.({ puzzle: { n: puzzle.n, ends: puzzle.ends }, paths: st.paths });
        if (!prog.puzzle) saveNow();
        const timerEl = document.getElementById('quest-timer');
        const n = st.n;

        const W = Math.min(340, container.clientWidth || 340);
        const cell = Math.floor(W / n), SZ = cell * n, dpr = Math.min(window.devicePixelRatio || 1, 2);
        container.innerHTML = `
            <p class="note">Тяни палец от лампочки к лампочке такого же цвета. Провода не должны пересекаться: если наехать на чужой провод, он оборвётся. Всё поле заполнять не нужно.</p>
            <canvas id="wires-cv" class="game-canvas" style="width:${SZ}px; height:${SZ}px; max-width:none; touch-action:none"></canvas>
            <button class="btn btn-ghost" id="wires-clear">🧹 Убрать все провода</button>`;
        const cv = container.querySelector('#wires-cv');
        cv.width = SZ * dpr; cv.height = SZ * dpr;
        const g = cv.getContext('2d'); g.scale(dpr, dpr);

        const draw = () => {
            g.clearRect(0, 0, SZ, SZ);
            g.strokeStyle = 'rgba(255,255,255,.09)'; g.lineWidth = 1;
            for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * cell, 0); g.lineTo(i * cell, SZ); g.moveTo(0, i * cell); g.lineTo(SZ, i * cell); g.stroke(); }
            st.paths.forEach((p, k) => {
                if (p.length < 2) return;
                g.strokeStyle = COLORS[k]; g.lineWidth = cell * 0.36; g.lineCap = 'round'; g.lineJoin = 'round';
                g.beginPath();
                p.forEach((c, i) => { const x = (c % n + 0.5) * cell, y = (Math.floor(c / n) + 0.5) * cell; if (i) g.lineTo(x, y); else g.moveTo(x, y); });
                g.stroke();
            });
            st.ends.forEach(([a, b], k) => [a, b].forEach((c) => {
                const x = (c % n + 0.5) * cell, y = (Math.floor(c / n) + 0.5) * cell, r = cell * 0.31;
                g.shadowColor = COLORS[k]; g.shadowBlur = complete(st, k) ? 16 : 6;
                g.fillStyle = COLORS[k]; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
                g.shadowBlur = 0;
                g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.28, 0, 7); g.fill();
                g.fillStyle = '#7a6a3a'; g.fillRect(x - r * 0.25, y - r - 5, r * 0.5, 6);        // цоколь лампочки
            }));
            timerEl.innerText = `Соединено: ${st.ends.filter((_, k) => complete(st, k)).length}/${st.ends.length}`;
        };

        const cellAt = (e) => {
            const r = cv.getBoundingClientRect();
            const x = Math.floor(((e.clientX - r.left) / r.width) * n), y = Math.floor(((e.clientY - r.top) / r.height) * n);
            return x < 0 || y < 0 || x >= n || y >= n ? -1 : y * n + x;
        };
        cv.addEventListener('pointerdown', (e) => {
            e.preventDefault(); cv.setPointerCapture(e.pointerId);
            const c = cellAt(e); if (c >= 0) { begin(st, c); tg.HapticFeedback.impactOccurred('light'); draw(); }
        });
        cv.addEventListener('pointermove', (e) => {
            if (st.active < 0) return;
            const before = JSON.stringify(st.paths);
            moveTo(st, cellAt(e));
            if (JSON.stringify(st.paths) !== before) draw();
        });
        const end = () => {
            if (st.active < 0) return;
            const k = st.active; st.active = -1;
            if (complete(st, k)) tg.HapticFeedback.notificationOccurred('success');
            saveNow(); draw();
            if (allDone(st)) {
                alive = false;
                tg.HapticFeedback.notificationOccurred('success');
                setTimeout(() => onComplete(1), 900);
            }
        };
        cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
        container.querySelector('#wires-clear').onclick = () => { st.paths = st.ends.map(() => []); st.active = -1; saveNow(); draw(); };
        draw();
    },

    destroy() { if (alive) saveNow(); alive = false; },
};
