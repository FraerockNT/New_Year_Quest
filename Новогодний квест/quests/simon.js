// Гирлянда-пианино: каждая лампочка — нота (до, ре, ми, фа, соль, ля, си). Нужно повторить мелодию по нотам.
const COLORS = ['#ff4257', '#ff9a3c', '#ffd23f', '#3ddc84', '#35e0d0', '#4aa3ff', '#b48cff', '#ff8fd8', '#c6ff4a', '#ffffff'];
const NOTE_NAMES = ['до', 'ре', 'ми', 'фа', 'соль', 'ля', 'си', 'до', 'ре', 'ми'];
const FREQ = [261.63, 293.66, 329.63, 349.23, 392.0, 440.0, 493.88, 523.25, 587.33, 659.25];   // от до первой октавы
// Мелодии (общественное достояние). Цифры: 1 до, 2 ре, 3 ми, 4 фа, 5 соль, 6 ля, 7 си
const MELODIES = {
    jingle: { name: 'Jingle Bells', notes: [3, 3, 3, 3, 3, 3, 3, 5, 1, 2, 3, 4, 4, 4, 4, 4, 3, 3, 3, 3, 5, 5, 4, 2, 1] },
    ode: { name: 'Ода к радости', notes: [3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 3, 2, 2, 3, 3, 4, 5, 5, 4, 3, 2, 1, 1, 2, 3, 2, 1, 1] },
    twinkle: { name: 'Мерцай, звёздочка', notes: [1, 1, 5, 5, 6, 6, 5, 4, 4, 3, 3, 2, 2, 1] },
};
// скорость: пауза между нотами и сколько горит лампочка (мс)
const SPEEDS = { medium: { step: 750, lit: 480 }, fast: { step: 470, lit: 290 }, ultra: { step: 290, lit: 170 } };
let timers = [], dead = true, audio = null, soundOn = true, saveNow = () => {};

const num = (v, d) => { v = Number(v); return Number.isFinite(v) ? Math.round(v) : d; };

function ctx() {
    if (!audio) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) audio = new AC(); }
    if (audio && audio.state === 'suspended') audio.resume();
    return audio;
}
// Нота: колокольчик из двух мягких волн
function tone(i, ms) {
    if (!soundOn) return;
    const a = ctx(); if (!a) return;
    const t = a.currentTime, len = ms / 1000;
    const g = a.createGain(), g2 = a.createGain(), o = a.createOscillator(), o2 = a.createOscillator();
    o.type = 'triangle'; o2.type = 'sine';
    o.frequency.value = FREQ[i % FREQ.length]; o2.frequency.value = FREQ[i % FREQ.length] * 2;
    g2.gain.value = 0.25;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(a.destination);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.32, t + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len + 0.25);
    o.start(t); o2.start(t); o.stop(t + len + 0.3); o2.stop(t + len + 0.3);
}

// Какая последовательность получится при таких настройках
function makeSequence(cfg) {
    const rounds = Math.min(30, Math.max(3, num(cfg.simonRounds, 8)));
    const mel = cfg.simonMelody;
    let notes = null, name = '';
    if (MELODIES[mel]) { notes = MELODIES[mel].notes; name = MELODIES[mel].name; }
    else if (mel === 'custom') {
        notes = String(cfg.simonNotes || '').replace(/[^1-7]/g, '').split('').map(Number);
        if (!notes.length) notes = null;
    }
    if (notes) return { seq: notes.slice(0, rounds).map((d) => d - 1), bulbs: 7, name, melody: true };
    const bulbs = Math.min(10, Math.max(3, num(cfg.simonBulbs, 6)));
    return { seq: Array.from({ length: Math.min(rounds, 14) }, () => Math.floor(Math.random() * bulbs)), bulbs, name: '', melody: false };
}

export default {
    title: '🎹 Гирлянда-мелодия',
    description: 'Запомни и повтори мелодию на лампочках',
    defaultPoints: 30,
    rev: 16,
    defaultHint: 'Не пытайся запомнить цвета — запоминай мелодию на слух и по «рисунку»: вверх, вниз, одна нота повторяется. Подпись под лампочкой подскажет ноту.',
    makeSequence,   // для проверки
    adminFields: [
        { key: 'simonMelody', label: 'Мелодия', type: 'select', def: 'jingle',
          options: [['jingle', 'Jingle Bells'], ['ode', 'Ода к радости'], ['twinkle', 'Мерцай, звёздочка'], ['custom', 'Своя (ноты впишите ниже)'], ['random', 'Случайная последовательность']] },
        { key: 'simonNotes', label: 'Свои ноты цифрами 1–7 (1 до, 2 ре, 3 ми, 4 фа, 5 соль, 6 ля, 7 си), например: 1 1 5 5 6 6 5', type: 'text', def: '' },
        { key: 'simonBulbs', label: 'Лампочек при случайной последовательности (3–10; в мелодиях всегда 7)', type: 'number', def: 6, min: 3, max: 10 },
        { key: 'simonRounds', label: 'Сколько нот нужно собрать (3–30; не больше, чем в мелодии)', type: 'number', def: 8, min: 3, max: 30 },
        { key: 'simonSpeed', label: 'Скорость мигания', type: 'select', def: 'medium',
          options: [['medium', 'Средняя'], ['fast', 'Быстрая'], ['ultra', 'Ультрабыстрая']] },
        { key: 'simonSound', label: 'Звук', type: 'select', def: 'on', options: [['on', 'Включён'], ['off', 'Выключен']] },
    ],

    init(container, tg, onComplete, cfg = {}) {
        this.destroy(); dead = false;
        const sp = SPEEDS[cfg.simonSpeed] || SPEEDS.medium;
        const prog = cfg.progress || {};
        const made = prog.seq ? { seq: prog.seq, bulbs: prog.bulbs || 7, name: prog.name || '', melody: !!prog.melody } : makeSequence(cfg);
        const { seq, bulbs, name, melody } = made;
        const rounds = seq.length;
        let round = prog.round || 0, mistakes = prog.mistakes || 0, pos = 0, accepting = false;
        soundOn = cfg.simonSound !== 'off';
        saveNow = () => cfg.saveProgress?.({ seq, bulbs, name, melody, round, mistakes });
        if (!prog.seq) saveNow();

        // Лампочки висят на проводах: не больше 5 в ряду, провод провисает дугой
        const perRow = bulbs <= 5 ? bulbs : Math.ceil(bulbs / 2);
        const rows = [];
        for (let i = 0; i < bulbs; i += perRow) rows.push(Array.from({ length: Math.min(perRow, bulbs - i) }, (_, k) => i + k));
        container.innerHTML = `
            <p class="note" id="simon-note">${melody ? `Собери мелодию${name ? ` «${name}»` : ''} из ${rounds} нот.` : 'Запомни порядок лампочек.'} Нажми «Начать».</p>
            <div class="garland-box">${rows.map((row) => `<div class="g-row"><div class="g-wire"></div>
                ${row.map((i, k) => `<div class="g-col" style="margin-top:${Math.round(Math.sin(Math.PI * (k + 0.5) / row.length) * 20)}px">
                    <button class="g-bulb" data-i="${i}" aria-label="${NOTE_NAMES[i]}" style="--c:${COLORS[i % COLORS.length]}"></button>
                    <span class="g-note">${NOTE_NAMES[i]}</span></div>`).join('')}
            </div>`).join('')}</div>
            <div class="row gap8">
                <button class="btn" id="simon-start">${round ? 'Продолжить' : 'Начать'}</button>
                <button class="btn btn-ghost btn-auto" id="simon-sound">${soundOn ? '🔊' : '🔇'}</button>
            </div>`;
        const timerEl = document.getElementById('quest-timer');
        const note = container.querySelector('#simon-note');
        const pads = [...container.querySelectorAll('.g-bulb')];
        const later = (fn, ms) => timers.push(setTimeout(() => { if (!dead) fn(); }, ms));
        const flash = (i, ms = sp.lit) => { pads[i].classList.add('lit'); tone(i, ms); later(() => pads[i].classList.remove('lit'), ms); };
        const ratio = () => Math.max(0.3, 1 - 0.1 * mistakes);

        const startRound = () => {
            pos = 0; accepting = false;
            timerEl.innerText = `Нот: ${round}/${rounds}`;
            note.innerText = 'Слушай и смотри…';
            seq.slice(0, round).forEach((v, k) => later(() => { flash(v); tg.HapticFeedback.impactOccurred('light'); }, 700 + k * sp.step));
            later(() => { accepting = true; note.innerText = 'Теперь повтори!'; }, 700 + round * sp.step);
        };
        const next = () => { round++; saveNow(); startRound(); };

        pads.forEach((p) => p.addEventListener('pointerdown', (e) => {
            e.preventDefault();
            if (!accepting) return;
            const i = Number(p.dataset.i);
            flash(i, 260);
            if (i === seq[pos]) {
                pos++;
                if (pos === round) {
                    accepting = false;
                    if (round === rounds) {
                        tg.HapticFeedback.notificationOccurred('success');
                        note.innerText = '🎶 Мелодия собрана!';
                        // награда: целиком проигрываем то, что собрали
                        seq.forEach((v, k) => later(() => flash(v, 260), 600 + k * 330));
                        later(() => onComplete(ratio()), 900 + rounds * 330);
                    } else { note.innerText = 'Верно! Добавим ещё ноту…'; later(next, 900); }
                }
            } else {
                mistakes++; accepting = false; saveNow();
                tg.HapticFeedback.notificationOccurred('error');
                note.innerText = `Ошибка (${mistakes}). Слушай ещё раз.`;
                later(startRound, 1300);
            }
        }));

        container.querySelector('#simon-sound').onclick = (e) => { soundOn = !soundOn; e.target.innerText = soundOn ? '🔊' : '🔇'; };
        container.querySelector('#simon-start').onclick = (e) => {
            ctx();                                         // звук включается по нажатию — так требуют телефоны
            e.target.classList.add('hidden');
            if (!round) round = 1;
            saveNow(); startRound();
        };
    },

    destroy() { dead = true; timers.forEach(clearTimeout); timers = []; },
};
