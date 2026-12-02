// Ёлочные шары по коробкам: разложи шары так, чтобы в каждой коробке лежали шары одного цвета.
// Шар можно положить в пустую коробку или на шар такого же цвета. В коробке помещается 4 шара.
const COLORS = ['#e63946', '#ff8c1a', '#ffd23f', '#a5d63f', '#2eae6b', '#20c9c0', '#3aa0ff', '#4b4fd6', '#a35be6', '#ff7ab8', '#f2f2f2', '#a86b3c'];
const CAP = 4;
const LEVEL = { easy: 6, medium: 9, hard: 12 };   // сколько цветов (коробок на 2 больше)
let alive = false, saveNow = () => {};

const rand = (n) => Math.floor(Math.random() * n);
const isSolved = (tubes) => tubes.every((t) => t.length === 0 || (t.length === CAP && t.every((v) => v === t[0])));

// ───── проверка, что расстановка решается (поиск в глубину, находит решение за миллисекунды) ─────
function solvable(start, limit = 150000) {
    const key = (t) => t.map((x) => x.join(',')).sort().join('|');
    const seen = new Set(); let nodes = 0;
    const dfs = (t) => {
        if (isSolved(t)) return true;
        if (++nodes > limit) return false;
        const k = key(t); if (seen.has(k)) return false; seen.add(k);
        const opts = [];
        for (let a = 0; a < t.length; a++) {
            if (!t[a].length) continue;
            const x = t[a][t[a].length - 1], uniform = t[a].every((v) => v === x);
            for (let b = 0; b < t.length; b++) {
                if (a === b || t[b].length >= CAP) continue;
                if (t[b].length === 0) { if (uniform) continue; } else if (t[b][t[b].length - 1] !== x) continue;
                opts.push([a, b, t[b].length ? 0 : 1]);
            }
        }
        opts.sort((p, q) => p[2] - q[2]);                 // сначала «на такой же цвет», потом «в пустую»
        for (const [a, b] of opts) {
            const n = t.map((r) => r.slice()); n[b].push(n[a].pop());
            if (dfs(n)) return true;
            if (nodes > limit) return false;
        }
        return false;
    };
    return dfs(start.map((r) => r.slice()));
}

// Шары раскладываются по-настоящему случайно и перемешиваются как следует, затем проверяется решаемость
function makePuzzle(colors) {
    for (let attempt = 0; attempt < 300; attempt++) {
        const balls = [];
        for (let i = 0; i < colors; i++) for (let k = 0; k < CAP; k++) balls.push(i);
        for (let i = balls.length - 1; i > 0; i--) { const j = rand(i + 1); [balls[i], balls[j]] = [balls[j], balls[i]]; }
        const tubes = Array.from({ length: colors + 2 }, () => []);
        balls.forEach((b, i) => tubes[Math.floor(i / CAP)].push(b));
        if (tubes.some((t) => t.length === CAP && t.every((v) => v === t[0]))) continue;     // без готовых коробок
        if (solvable(tubes)) return tubes;
    }
    // запасной вариант (почти недостижим)
    return Array.from({ length: colors + 2 }, (_, i) => (i < colors ? Array(CAP).fill(i) : [])).map((t, i) => (i === 0 ? [0, 0, 0, 1] : i === 1 ? [1, 1, 1, 0] : t));
}

export default {
    title: '🎊 Ёлочные шары по коробкам',
    description: 'Разложи ёлочные шары по цветам',
    defaultPoints: 40,
    rev: 16,
    defaultHint: 'Сначала освободи пустую коробку: переложи верхние шары так, чтобы одна коробка опустела. Старайся собирать шары в той коробке, где их уже больше. Ходы не ограничены, «Отменить ход» и «С начала» помогут.',
    makePuzzle, isSolved, solvable,   // для проверки
    adminFields: [
        { key: 'difficulty', label: 'Сложность (количество цветов шаров)', type: 'select', def: 'medium',
          options: [['easy', 'Лёгкая — 6 цветов, 8 коробок'], ['medium', 'Средняя — 9 цветов, 11 коробок'], ['hard', 'Сложная — 12 цветов, 14 коробок']] },
    ],

    init(container, tg, onComplete, cfg = {}) {
        alive = true;
        const colors = LEVEL[cfg.difficulty] || LEVEL.medium;
        const prog = cfg.progress || {};
        const ok = prog.tubes && prog.tubes.length === colors + 2;
        const start = ok ? prog.start : makePuzzle(colors);
        let tubes = ok ? prog.tubes : start.map((t) => t.slice());
        let history = ok ? prog.history || [] : [];
        let moves = ok ? prog.moves || 0 : 0, sel = null, done = false;
        saveNow = () => alive && cfg.saveProgress?.({ tubes, start, history: history.slice(-80), moves });
        if (!ok) saveNow();
        const timerEl = document.getElementById('quest-timer');

        // размеры подстраиваются под ширину экрана и число коробок
        const n = colors + 2, cols = Math.ceil(n / 2), gap = 8;
        const W = Math.min(480, container.clientWidth || 340);
        const tw = Math.max(34, Math.min(58, Math.floor((W - (cols - 1) * gap) / cols)));
        const bs = tw - 12, th = CAP * (bs + 3) + 12;

        container.innerHTML = `
            <p class="note">Нажми на коробку, чтобы взять верхний шар, потом на коробку, куда его положить. Класть можно в пустую коробку или на шар такого же цвета.</p>
            <div class="balls-grid" id="balls-grid" style="grid-template-columns:repeat(${cols}, ${tw}px); --tw:${tw}px; --bs:${bs}px; --th:${th}px"></div>
            <div class="row gap8">
                <button class="btn btn-ghost" id="balls-undo">↩ Отменить ход</button>
                <button class="btn btn-ghost" id="balls-reset">🔄 С начала</button>
            </div>`;
        const grid = container.querySelector('#balls-grid');

        const render = () => {
            grid.innerHTML = '';
            tubes.forEach((t, i) => {
                const box = document.createElement('div');
                box.className = 'bbox' + (sel === i ? ' sel' : '');
                t.forEach((c, k) => {
                    const ball = document.createElement('div');
                    ball.className = 'ball' + (c >= 6 ? ' band' : '') + (sel === i && k === t.length - 1 ? ' up' : '');
                    ball.style.setProperty('--c', COLORS[c % COLORS.length]);
                    box.appendChild(ball);
                });
                box.onclick = () => tap(i, box);
                grid.appendChild(box);
            });
            timerEl.innerText = `Ходов: ${moves}`;
        };

        const tap = (i, box) => {
            if (done) return;
            if (sel === null) { if (tubes[i].length) { sel = i; tg.HapticFeedback.impactOccurred('light'); render(); } return; }
            if (sel === i) { sel = null; render(); return; }
            const x = tubes[sel][tubes[sel].length - 1], dst = tubes[i];
            if (dst.length < CAP && (dst.length === 0 || dst[dst.length - 1] === x)) {
                tubes[sel].pop(); dst.push(x);
                history.push([sel, i]); moves++; sel = null;
                tg.HapticFeedback.impactOccurred('medium');
                saveNow(); render();
                if (isSolved(tubes)) {
                    done = true; alive = false;
                    grid.classList.add('balls-win');
                    tg.HapticFeedback.notificationOccurred('success');
                    setTimeout(() => onComplete(1), 1200);
                }
            } else {
                tg.HapticFeedback.notificationOccurred('error');
                box.classList.add('shake');
                sel = tubes[i].length ? i : null;
                setTimeout(render, 280);
            }
        };

        container.querySelector('#balls-undo').onclick = () => {
            if (done || !history.length) return;
            const [from, to] = history.pop();
            tubes[from].push(tubes[to].pop()); moves = Math.max(0, moves - 1); sel = null;
            saveNow(); render();
        };
        container.querySelector('#balls-reset').onclick = () => {
            if (done) return;
            tubes = start.map((t) => t.slice()); history = []; moves = 0; sel = null;
            saveNow(); render();
        };
        render();
    },

    destroy() { if (alive) saveNow(); alive = false; },
};
