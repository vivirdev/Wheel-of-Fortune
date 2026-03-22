// ============================================================
// Wheel of Fortune – Full Game Logic
// ============================================================

(() => {
  'use strict';

  // ── Puzzles ────────────────────────────────────────────────
  const PUZZLES = [
    { category: 'Movie Title', phrase: 'THE WIZARD OF OZ' },
    { category: 'Famous Person', phrase: 'ALBERT EINSTEIN' },
    { category: 'Food & Drink', phrase: 'CHOCOLATE CHIP COOKIES' },
    { category: 'Place', phrase: 'THE GREAT WALL OF CHINA' },
    { category: 'Phrase', phrase: 'BREAK A LEG' },
    { category: 'Song Title', phrase: 'BOHEMIAN RHAPSODY' },
    { category: 'TV Show', phrase: 'GAME OF THRONES' },
    { category: 'Landmark', phrase: 'STATUE OF LIBERTY' },
    { category: 'Around the House', phrase: 'WASHING MACHINE' },
    { category: 'Occupation', phrase: 'SOFTWARE ENGINEER' },
    { category: 'Movie Title', phrase: 'BACK TO THE FUTURE' },
    { category: 'Phrase', phrase: 'ACTIONS SPEAK LOUDER THAN WORDS' },
    { category: 'Food & Drink', phrase: 'PEANUT BUTTER AND JELLY' },
    { category: 'Famous Person', phrase: 'LEONARDO DA VINCI' },
    { category: 'Place', phrase: 'NEW YORK CITY' },
  ];

  // ── Wheel Segments ────────────────────────────────────────
  const SEGMENTS = [
    { label: '$100',  value: 100,  color: '#e74c3c' },
    { label: '$200',  value: 200,  color: '#3498db' },
    { label: '$300',  value: 300,  color: '#f39c12' },
    { label: '$400',  value: 400,  color: '#2ecc71' },
    { label: '$500',  value: 500,  color: '#9b59b6' },
    { label: '$600',  value: 600,  color: '#1abc9c' },
    { label: '$700',  value: 700,  color: '#e67e22' },
    { label: '$800',  value: 800,  color: '#2980b9' },
    { label: '$900',  value: 900,  color: '#27ae60' },
    { label: 'פשיטת רגל', value: 'bankrupt', color: '#111' },
    { label: '$150',  value: 150,  color: '#d35400' },
    { label: '$250',  value: 250,  color: '#8e44ad' },
    { label: '$350',  value: 350,  color: '#16a085' },
    { label: '$450',  value: 450,  color: '#c0392b' },
    { label: '$550',  value: 550,  color: '#2c3e50' },
    { label: '$650',  value: 650,  color: '#e74c3c' },
    { label: '$750',  value: 750,  color: '#3498db' },
    { label: '$850',  value: 850,  color: '#f39c12' },
    { label: 'הפסד תור', value: 'lose_turn', color: '#ecf0f1' },
    { label: '$200',  value: 200,  color: '#2ecc71' },
    { label: '$500',  value: 500,  color: '#9b59b6' },
    { label: '$300',  value: 300,  color: '#1abc9c' },
    { label: '$700',  value: 700,  color: '#e67e22' },
    { label: '$400',  value: 400,  color: '#2980b9' },
  ];

  const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
  const VOWEL_COST = 250;

  // ── State ─────────────────────────────────────────────────
  let currentPuzzle = null;
  let revealedLetters = new Set();
  let guessedLetters = new Set();
  let roundScore = 0;
  let totalScore = 0;
  let currentSpinValue = 0;
  let wheelAngle = 0;
  let isSpinning = false;
  let canGuess = false;
  let usedPuzzles = [];

  // ── DOM Elements ──────────────────────────────────────────
  const canvas = document.getElementById('wheel-canvas');
  const ctx = canvas.getContext('2d');
  const spinBtn = document.getElementById('spin-btn');
  const solveBtn = document.getElementById('solve-btn');
  const newGameBtn = document.getElementById('new-game-btn');
  const puzzleBoard = document.getElementById('puzzle-board');
  const categoryEl = document.getElementById('category');
  const roundScoreEl = document.getElementById('round-score');
  const totalScoreEl = document.getElementById('total-score');
  const messageBar = document.getElementById('message-bar');
  const consonantsDiv = document.getElementById('consonants');
  const vowelsDiv = document.getElementById('vowels');
  const solveModal = document.getElementById('solve-modal');
  const solveInput = document.getElementById('solve-input');
  const solveSubmit = document.getElementById('solve-submit');
  const solveCancel = document.getElementById('solve-cancel');
  const confettiContainer = document.getElementById('confetti-container');

  // ── Audio (Web Audio API) ─────────────────────────────────
  let audioCtx = null;
  function getAudioCtx() {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    return audioCtx;
  }

  function playTick() {
    try {
      const a = getAudioCtx();
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.connect(gain);
      gain.connect(a.destination);
      osc.frequency.value = 800 + Math.random() * 400;
      osc.type = 'square';
      gain.gain.value = 0.06;
      osc.start();
      osc.stop(a.currentTime + 0.03);
    } catch (_) {}
  }

  function playSound(freq, duration, type = 'sine', vol = 0.12) {
    try {
      const a = getAudioCtx();
      const osc = a.createOscillator();
      const gain = a.createGain();
      osc.connect(gain);
      gain.connect(a.destination);
      osc.frequency.value = freq;
      osc.type = type;
      gain.gain.setValueAtTime(vol, a.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, a.currentTime + duration);
      osc.start();
      osc.stop(a.currentTime + duration);
    } catch (_) {}
  }

  function playReveal() { playSound(1200, 0.15, 'sine', 0.1); }
  function playBuzz()   { playSound(150, 0.4, 'sawtooth', 0.1); }
  function playBankrupt(){ playSound(100, 0.8, 'sawtooth', 0.15); }
  function playWin() {
    [0, 150, 300, 450].forEach((d, i) => {
      setTimeout(() => playSound(523 + i * 120, 0.3, 'sine', 0.1), d);
    });
  }

  // ── Wheel Drawing ─────────────────────────────────────────
  const NUM_SEG = SEGMENTS.length;
  const SEG_ANGLE = (2 * Math.PI) / NUM_SEG;

  function drawWheel() {
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = Math.min(cx, cy) - 4;

    ctx.clearRect(0, 0, w, h);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(wheelAngle);

    for (let i = 0; i < NUM_SEG; i++) {
      const startAngle = i * SEG_ANGLE;
      const endAngle = (i + 1) * SEG_ANGLE;

      // segment fill
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, r, startAngle, endAngle);
      ctx.closePath();
      ctx.fillStyle = SEGMENTS[i].color;
      ctx.fill();

      // segment border
      ctx.strokeStyle = '#daa520';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // text
      ctx.save();
      ctx.rotate(startAngle + SEG_ANGLE / 2);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const isSpecial = SEGMENTS[i].value === 'bankrupt' || SEGMENTS[i].value === 'lose_turn';
      ctx.font = isSpecial ? 'bold 11px sans-serif' : 'bold 15px sans-serif';
      ctx.fillStyle = SEGMENTS[i].value === 'lose_turn' ? '#222' : '#fff';
      ctx.shadowColor = 'rgba(0,0,0,0.5)';
      ctx.shadowBlur = 3;
      ctx.fillText(SEGMENTS[i].label, r * 0.68, 0);
      ctx.shadowBlur = 0;
      ctx.restore();
    }

    // center circle
    const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, 35);
    grad.addColorStop(0, '#f0c040');
    grad.addColorStop(1, '#c49a20');
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, 2 * Math.PI);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = '#a07010';
    ctx.lineWidth = 2;
    ctx.stroke();

    // outer ring
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, 2 * Math.PI);
    ctx.strokeStyle = '#daa520';
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.restore();
  }

  // ── Spin Logic ────────────────────────────────────────────
  function spinWheel() {
    if (isSpinning) return;
    isSpinning = true;
    canGuess = false;
    spinBtn.disabled = true;
    solveBtn.disabled = true;
    disableLetters();
    setMessage('הגלגל מסתובב...');

    const totalRotation = (5 + Math.random() * 5) * 2 * Math.PI;
    const duration = 4000 + Math.random() * 2000;
    const startAngle = wheelAngle;
    const startTime = performance.now();

    let lastSegIndex = -1;

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);

      wheelAngle = startAngle + totalRotation * eased;
      drawWheel();

      // tick sound on segment change
      const currentSeg = getSegmentIndex();
      if (currentSeg !== lastSegIndex) {
        lastSegIndex = currentSeg;
        if (progress < 0.95) playTick();
      }

      if (progress < 1) {
        requestAnimationFrame(animate);
      } else {
        isSpinning = false;
        onSpinComplete();
      }
    }

    requestAnimationFrame(animate);
  }

  function getSegmentIndex() {
    // The pointer is at the top (12 o'clock = -PI/2).
    const pointerAngle = -Math.PI / 2;
    let normalizedAngle = (pointerAngle - wheelAngle) % (2 * Math.PI);
    if (normalizedAngle < 0) normalizedAngle += 2 * Math.PI;
    return Math.floor(normalizedAngle / SEG_ANGLE) % NUM_SEG;
  }

  function onSpinComplete() {
    const segIndex = getSegmentIndex();
    const segment = SEGMENTS[segIndex];

    if (segment.value === 'bankrupt') {
      playBankrupt();
      roundScore = 0;
      updateScoreDisplay();
      setMessage('פשיטת רגל! הפסדת את כל הכסף של הסיבוב', 'alert');
      setTimeout(() => {
        setMessage('סובב/י שוב!');
        spinBtn.disabled = false;
        solveBtn.disabled = false;
      }, 2000);
    } else if (segment.value === 'lose_turn') {
      playBuzz();
      setMessage('הפסד תור! סובב/י שוב.', 'alert');
      setTimeout(() => {
        setMessage('סובב/י שוב!');
        spinBtn.disabled = false;
        solveBtn.disabled = false;
      }, 2000);
    } else {
      currentSpinValue = segment.value;
      canGuess = true;
      setMessage(`$${segment.value}! בחר/י עיצור.`, 'success');
      spinBtn.disabled = true;
      solveBtn.disabled = false;
      enableConsonants();
    }
  }

  // ── Letter Buttons ────────────────────────────────────────
  function createLetterButtons() {
    consonantsDiv.innerHTML = '';
    vowelsDiv.innerHTML = '';

    for (let c = 65; c <= 90; c++) {
      const letter = String.fromCharCode(c);
      const btn = document.createElement('button');
      btn.className = 'letter-btn';
      btn.textContent = letter;
      btn.dataset.letter = letter;
      btn.addEventListener('click', () => onLetterClick(letter, btn));

      if (VOWELS.has(letter)) {
        vowelsDiv.appendChild(btn);
      } else {
        consonantsDiv.appendChild(btn);
      }
    }
  }

  function onLetterClick(letter, btn) {
    if (guessedLetters.has(letter)) return;

    if (VOWELS.has(letter)) {
      if (roundScore < VOWEL_COST) {
        setMessage(`אין מספיק כסף! צריך $${VOWEL_COST} לתנועה.`, 'alert');
        return;
      }
      roundScore -= VOWEL_COST;
      updateScoreDisplay();
    }

    guessedLetters.add(letter);
    btn.disabled = true;

    const count = revealLetter(letter);

    if (count > 0) {
      btn.classList.add('correct');
      playReveal();
      if (!VOWELS.has(letter)) {
        roundScore += currentSpinValue * count;
        updateScoreDisplay();
        setMessage(`${letter} מופיעה ${count} ${count === 1 ? 'פעם' : 'פעמים'}! +$${currentSpinValue * count}`, 'success');
      } else {
        setMessage(`${letter} מופיעה ${count} ${count === 1 ? 'פעם' : 'פעמים'}!`, 'success');
      }
    } else {
      btn.classList.add('wrong');
      playBuzz();
      setMessage(`אין ${letter} בחידה.`, 'alert');
    }

    // check if puzzle is solved
    if (isPuzzleSolved()) {
      puzzleWon();
      return;
    }

    // After guessing, allow spin again or buy vowel
    canGuess = false;
    spinBtn.disabled = false;
    solveBtn.disabled = false;
    disableConsonants();
    enableVowels();
  }

  function revealLetter(letter) {
    let count = 0;
    const tiles = puzzleBoard.querySelectorAll('.letter-tile');
    tiles.forEach(tile => {
      if (tile.dataset.letter === letter && !tile.classList.contains('revealed')) {
        tile.classList.add('revealed');
        revealedLetters.add(letter);
        count++;
        tile.querySelector('.tile-inner').style.transitionDelay = `${count * 100}ms`;
      }
    });
    // reset delays after animation
    setTimeout(() => {
      tiles.forEach(t => {
        const inner = t.querySelector('.tile-inner');
        if (inner) inner.style.transitionDelay = '0ms';
      });
    }, 1000);
    return count;
  }

  function disableLetters() {
    document.querySelectorAll('.letter-btn').forEach(b => { b.disabled = true; });
  }

  function enableConsonants() {
    document.querySelectorAll('#consonants .letter-btn').forEach(b => {
      b.disabled = guessedLetters.has(b.dataset.letter);
    });
  }

  function disableConsonants() {
    document.querySelectorAll('#consonants .letter-btn').forEach(b => { b.disabled = true; });
  }

  function enableVowels() {
    if (roundScore >= VOWEL_COST) {
      document.querySelectorAll('#vowels .letter-btn').forEach(b => {
        b.disabled = guessedLetters.has(b.dataset.letter);
      });
    }
  }

  // ── Puzzle Board ──────────────────────────────────────────
  function renderPuzzle() {
    puzzleBoard.innerHTML = '';
    categoryEl.textContent = currentPuzzle.category;

    const words = currentPuzzle.phrase.split(' ');
    words.forEach(word => {
      const wordDiv = document.createElement('div');
      wordDiv.className = 'puzzle-word';

      for (const ch of word) {
        const tile = document.createElement('div');
        tile.className = 'letter-tile';
        tile.dataset.letter = ch;

        const inner = document.createElement('div');
        inner.className = 'tile-inner';

        const front = document.createElement('div');
        front.className = 'tile-front';

        const back = document.createElement('div');
        back.className = 'tile-back';
        back.textContent = ch;

        inner.appendChild(front);
        inner.appendChild(back);
        tile.appendChild(inner);
        wordDiv.appendChild(tile);
      }

      puzzleBoard.appendChild(wordDiv);
    });
  }

  function isPuzzleSolved() {
    const letters = new Set(currentPuzzle.phrase.replace(/ /g, '').split(''));
    for (const l of letters) {
      if (!revealedLetters.has(l)) return false;
    }
    return true;
  }

  function puzzleWon() {
    playWin();
    totalScore += roundScore;
    updateScoreDisplay();
    setMessage(`כל הכבוד! פתרת את החידה! +$${roundScore}`, 'success');
    disableLetters();
    spinBtn.disabled = true;
    solveBtn.disabled = true;

    // reveal all remaining letters
    puzzleBoard.querySelectorAll('.letter-tile:not(.revealed)').forEach(t => {
      t.classList.add('revealed');
    });

    launchConfetti();
  }

  // ── Solve Modal ───────────────────────────────────────────
  solveBtn.addEventListener('click', () => {
    solveModal.classList.remove('hidden');
    solveInput.value = '';
    solveInput.focus();
  });

  solveSubmit.addEventListener('click', attemptSolve);
  solveCancel.addEventListener('click', () => solveModal.classList.add('hidden'));
  solveInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') attemptSolve();
    if (e.key === 'Escape') solveModal.classList.add('hidden');
  });

  function attemptSolve() {
    const guess = solveInput.value.trim().toUpperCase();
    solveModal.classList.add('hidden');

    if (guess === currentPuzzle.phrase) {
      // reveal all
      const letters = new Set(currentPuzzle.phrase.replace(/ /g, '').split(''));
      letters.forEach(l => {
        revealedLetters.add(l);
        guessedLetters.add(l);
      });
      puzzleBoard.querySelectorAll('.letter-tile').forEach(t => t.classList.add('revealed'));
      puzzleWon();
    } else {
      playBuzz();
      setMessage('תשובה שגויה! נסה/י שוב.', 'alert');
      spinBtn.disabled = false;
      solveBtn.disabled = false;
    }
  }

  // ── Score Display ─────────────────────────────────────────
  function updateScoreDisplay() {
    roundScoreEl.textContent = `$${roundScore.toLocaleString()}`;
    totalScoreEl.textContent = `$${totalScore.toLocaleString()}`;
  }

  // ── Message ───────────────────────────────────────────────
  function setMessage(text, type = '') {
    messageBar.textContent = text;
    messageBar.className = 'message-bar' + (type ? ` ${type}` : '');
  }

  // ── Confetti ──────────────────────────────────────────────
  function launchConfetti() {
    const colors = ['#f0c040', '#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#f39c12', '#e67e22'];
    for (let i = 0; i < 80; i++) {
      const piece = document.createElement('div');
      piece.className = 'confetti-piece';
      piece.style.left = Math.random() * 100 + '%';
      piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
      piece.style.width = (6 + Math.random() * 8) + 'px';
      piece.style.height = (6 + Math.random() * 8) + 'px';
      piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '2px';
      piece.style.animationDuration = (2 + Math.random() * 3) + 's';
      piece.style.animationDelay = Math.random() * 1.5 + 's';
      confettiContainer.appendChild(piece);
    }
    setTimeout(() => { confettiContainer.innerHTML = ''; }, 6000);
  }

  // ── New Game / New Puzzle ─────────────────────────────────
  function pickPuzzle() {
    const available = PUZZLES.filter((_, i) => !usedPuzzles.includes(i));
    if (available.length === 0) usedPuzzles = [];
    const pool = available.length > 0 ? available : PUZZLES;
    const idx = PUZZLES.indexOf(pool[Math.floor(Math.random() * pool.length)]);
    usedPuzzles.push(idx);
    return PUZZLES[idx];
  }

  function newGame(fullReset = true) {
    if (fullReset) {
      totalScore = 0;
    }
    roundScore = 0;
    currentSpinValue = 0;
    revealedLetters = new Set();
    guessedLetters = new Set();
    canGuess = false;
    isSpinning = false;

    currentPuzzle = pickPuzzle();
    renderPuzzle();
    createLetterButtons();
    updateScoreDisplay();
    spinBtn.disabled = false;
    solveBtn.disabled = false;
    setMessage('סובב/י את הגלגל כדי להתחיל!');
    confettiContainer.innerHTML = '';
  }

  // ── Event Listeners ───────────────────────────────────────
  spinBtn.addEventListener('click', spinWheel);
  canvas.addEventListener('click', () => { if (!isSpinning && !canGuess) spinWheel(); });
  newGameBtn.addEventListener('click', () => newGame(false));

  // ── Init ──────────────────────────────────────────────────
  drawWheel();
  newGame();
})();
