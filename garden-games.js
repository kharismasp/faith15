'use strict';

(function (root) {
  const rows = ['.a.#.b.', 'S.1..2.', '#.#c#.#', 'd.3.4.F', '...5e6.'];
  const columns = rows[0].length;
  const terrain = rows.join('');
  const start = terrain.indexOf('S');
  const finish = terrain.indexOf('F');
  const obstacles = {
    a: { piece: 4 },     b: { piece: 4 },     c: { piece: 0 },
    d: { piece: 2 },     e: { piece: 0 },
    1: { piece: 5, factors: [1, 5] }, 2: { piece: 2, factors: [3, 4] },
    3: { piece: 1, factors: [2, 4] }, 4: { piece: 3, factors: [4, 5] },
    5: { piece: 5, factors: [2, 3] }, 6: { piece: 1, factors: [5, 5] },
  };
  const kind = code => obstacles[code]?.factors ? 'gate' : obstacles[code] ? 'bonus'
    : code === '#' ? 'hedge' : code;
  const pieceArt = piece => `<span class="picnic-piece" aria-hidden="true" style="--piece-x:${piece % 3 * 50}%;--piece-y:${Math.floor(piece / 3) * 100}%"></span>`;
  const directions = [
    ['ArrowUp', -columns, '↑', 'Up', 'Atas'],
    ['ArrowLeft', -1, '←', 'Left', 'Kiri'],
    ['ArrowDown', columns, '↓', 'Down', 'Bawah'],
    ['ArrowRight', 1, '→', 'Right', 'Kanan'],
  ];
  const puzzleOrder = [4, 0, 5, 2, 1, 3];
  const pieceLocations = [
    ['top left', 'kiri atas'], ['top middle', 'tengah atas'], ['top right', 'kanan atas'],
    ['bottom left', 'kiri bawah'], ['bottom middle', 'tengah bawah'], ['bottom right', 'kanan bawah'],
  ];
  const legacyMilestones = [0, 2, 4, 6, 8, 10];
  const freshWarmup = () => ({ version: 2, position: start, claimed: [], pending: null, done: false, previouslyFinished: false });
  const canPractice = warmup => warmup.done || warmup.previouslyFinished;
  const legacyPieces = earned => puzzleOrder.slice(0, legacyMilestones.filter(milestone => earned >= milestone).length);

  function pieceCounts(warmup) {
    const counts = Array(puzzleOrder.length).fill(0);
    for (const cell of warmup.claimed) counts[obstacles[cell].piece]++;
    return counts;
  }

  root.GardenGames = { freshWarmup, canPractice, legacyPieces, create };

  function create({ host, getState, save }) {
    const pick = (en, id) => getState().lang === 'en' ? en : id;
    const warmup = () => getState().warmup;
    const inventory = () => {
      const counts = pieceCounts(warmup());
      for (const piece of getState().legacyPieces) counts[piece] ||= 1;
      return counts;
    };
    const earned = () => {
      const counts = inventory();
      return puzzleOrder.filter(piece => counts[piece] > 0);
    };
    const finds = () => getState().puzzlePieces;

    function canMove(from, to) {
      return to >= 0 && to < terrain.length && terrain[to] !== '#' &&
        Math.abs(from % columns - to % columns) +
        Math.abs(Math.floor(from / columns) - Math.floor(to / columns)) === 1;
    }

    function warmupScreen() {
      host.innerHTML = `<section class="reward-panel orchard-game">
        <p class="reward-kicker">${pick('Question 1 · Multiplication 1–5', 'Soal 1 · Perkalian 1–5')}</p>
        <h1 id="reward-title" tabindex="-1">${pick('Pip’s Apple Trail', 'Jalur Apel Pip')}</h1>
        <p class="orchard-intro">${pick('Find six different picture pieces to open Finish.', 'Temukan enam keping gambar yang berbeda untuk membuka Finis.')}</p>
        <div class="orchard-layout">
          <div class="orchard-play">
            <p class="orchard-legend"><span>🎁 ${pick('Free piece', 'Keping bonus')}</span><span>🍎 ${pick('Solve a multiplication', 'Jawab perkalian')}</span></p>
            <div class="orchard-board" style="--columns:${columns};--rows:${rows.length}" role="group" aria-label="${pick('Orchard map', 'Peta kebun apel')}" aria-describedby="orchard-controls-note">
              ${[...terrain].map((cell, index) => `<button type="button" class="orchard-tile" data-tile="${index}" data-terrain="${kind(cell)}"><span aria-hidden="true"></span></button>`).join('')}
              <img class="orchard-pip" src="trail-pip.webp" alt="">
            </div>
            <div class="orchard-controls">
              <p id="orchard-controls-note">${pick('Tap a glowing square or use the arrow keys.', 'Ketuk petak yang menyala atau gunakan tombol panah.')}</p>
              <div class="orchard-dpad" role="group" aria-label="${pick('Move Pip', 'Gerakkan Pip')}">
                ${directions.map(([key, , arrow, en, id]) => `<button type="button" data-direction="${key}" aria-label="${pick(en, id)}">${arrow}</button>`).join('')}
              </div>
            </div>
          </div>
          <aside class="orchard-task">
            <div class="orchard-challenge"></div>
            <p class="orchard-feedback" role="status"></p>
            <div class="orchard-inventory">
              <p class="orchard-score"></p>
              <div class="orchard-pieces"></div>
              <p class="orchard-copies"></p>
            </div>
          </aside>
        </div>
      </section>`;

      const board = host.querySelector('.orchard-board');
      const tiles = [...board.querySelectorAll('[data-tile]')];
      const pip = board.querySelector('.orchard-pip');
      const controls = [...host.querySelectorAll('[data-direction]')];
      const score = host.querySelector('.orchard-score');
      const tray = host.querySelector('.orchard-pieces');
      const copies = host.querySelector('.orchard-copies');
      const challenge = host.querySelector('.orchard-challenge');
      const feedback = host.querySelector('.orchard-feedback');
      const state = warmup();
      const counts = () => pieceCounts(state);
      const unlocked = () => counts().every(Boolean);

      function tileLabel(cell) {
        if (cell === 'S') return pick('Start', 'Mulai');
        if (cell === 'F') return pick('Finish', 'Finis');
        if (cell === '#') return pick('Hedge', 'Pagar tanaman');
        if (kind(cell) === 'gate') return pick(`Multiplication gate ${cell}`, `Gerbang perkalian ${cell}`);
        if (kind(cell) === 'bonus') return pick('Bonus gift', 'Hadiah bonus');
        return pick('Path', 'Jalur');
      }

      function updateMap() {
        const { position, claimed, pending, done } = state;
        const ready = unlocked();
        pip.style.setProperty('--pip-x', position % columns);
        pip.style.setProperty('--pip-y', Math.floor(position / columns));
        tiles.forEach((tile, index) => {
          const cell = terrain[index];
          const current = position === index;
          const reachable = !done && pending === null && canMove(position, index);
          const cleared = claimed.includes(cell);
          tile.dataset.current = String(current);
          tile.dataset.reachable = String(reachable);
          tile.dataset.cleared = String(cleared);
          tile.dataset.locked = String(cell === 'F' && !ready);
          tile.tabIndex = current || reachable ? 0 : -1;
          tile.setAttribute('aria-disabled', String(!current && !reachable));
          tile.setAttribute('aria-label', [
            tileLabel(cell),
            tile.dataset.locked === 'true' && pick('locked', 'terkunci'),
            cleared && pick('claimed', 'sudah diambil'),
            current && pick('Pip is here', 'Pip di sini'),
            reachable && pick('move here', 'bergerak ke sini'),
          ].filter(Boolean).join(', '));
          tile.firstElementChild.textContent = cell === 'S' || cell === 'F' ? tileLabel(cell)
            : cell === '#' ? (index % 2 ? '🌿' : '🌱')
            : cleared ? '✓' : kind(cell) === 'gate' ? '🍎' : kind(cell) === 'bonus' ? '🎁' : '';
        });
        controls.forEach((button, index) => {
          const [, offset] = directions[index];
          button.setAttribute('aria-disabled', String(done || pending !== null || !canMove(position, position + offset)));
        });
        const currentCounts = counts();
        const unique = currentCounts.filter(Boolean).length;
        score.textContent = pick(`${unique} / ${puzzleOrder.length} different pieces`, `${unique} / ${puzzleOrder.length} keping berbeda`);
        const repeats = state.claimed.length - unique;
        copies.textContent = repeats ? pick(`Extra copies: ${repeats}`, `Keping kembar: ${repeats}`) : '';
        tray.innerHTML = puzzleOrder.map((piece, index) => {
          const count = currentCounts[piece];
          const label = pick(`Piece ${index + 1}: ${count ? count + ' found' : 'missing'}`, `Keping ${index + 1}: ${count ? count + ' ditemukan' : 'belum ditemukan'}`);
          return `<div class="orchard-piece" data-found="${Boolean(count)}" role="img" aria-label="${label}">
            ${count ? pieceArt(piece) : '<span aria-hidden="true">?</span>'}
            ${count > 1 ? `<small aria-hidden="true">×${count}</small>` : ''}
          </div>`;
        }).join('');
      }

      function showChallenge() {
        if (state.done) {
          challenge.innerHTML = `<h2>${pick('Pip made it!', 'Pip sampai!')}</h2>
            <p class="orchard-earned">🧩 ${pick('All six different pieces are in your puzzle box.', 'Keenam keping yang berbeda sudah ada di kotak puzzle.')}</p>
            <button class="primary" type="button" data-reward-action="practice">${pick('Next question', 'Soal berikutnya')}</button>`;
          return;
        }
        if (state.pending === null) {
          challenge.innerHTML = unlocked()
            ? `<h2>${pick('Finish is open!', 'Finis sudah terbuka!')}</h2><p>${pick('Head to the pink square or keep exploring for more pieces.', 'Ke petak merah muda, atau lanjut mencari keping lainnya.')}</p>`
            : `<h2>${pick('Choose a path', 'Pilih jalur')}</h2>
              <p>${pick('Walk onto a gift to get a piece, or try an apple gate.', 'Injak petak hadiah untuk mendapat keping, atau coba gerbang apel.')}</p>`;
          return;
        }
        const cell = terrain[state.pending];
        const [groups, each] = obstacles[cell].factors;
        challenge.innerHTML = `<h2 id="orchard-gate-title" tabindex="-1">${tileLabel(cell)}</h2>
          <p>${pick(`Baskets: ${groups}. Apples in each: ${each}. How many apples in all?`, `Ada ${groups} keranjang. Tiap keranjang berisi ${each} apel. Berapa jumlah apelnya?`)}</p>
          <form class="orchard-answer">
            <label><span>${groups} × ${each} =</span>
              <input name="product" type="text" inputmode="numeric" pattern="[0-9]+" maxlength="2" required autocomplete="off" aria-label="${pick('Number of apples', 'Jumlah apel')}">
            </label>
            <button class="primary" type="submit">${pick('Check', 'Periksa')}</button>
          </form>
          <details class="orchard-hint"><summary>${pick('Show me the baskets', 'Tampilkan keranjangnya')}</summary>
            <p>${pick(`Add ${each} once for each basket.`, `Tambahkan ${each} untuk setiap keranjang.`)}</p>
            <div class="apple-groups" aria-hidden="true">${Array.from({ length: groups }, () =>
              `<span>${'🍎'.repeat(each)}</span>`).join('')}</div>
          </details>
          <button class="text-btn orchard-back" type="button" data-leave-gate>${pick('Back to the map', 'Kembali ke peta')}</button>`;
      }

      function claim(cell) {
        const { piece } = obstacles[cell];
        const duplicate = counts()[piece] > 0;
        state.claimed.push(cell);
        return duplicate
          ? pick('You found a copy of a piece you already have!', 'Kamu menemukan keping kembar dari keping yang sudah ada!')
          : pick('A new picture piece!', 'Satu keping gambar baru!');
      }

      function move(to, fromPad = false) {
        if (state.done || state.pending !== null || !canMove(state.position, to)) return;
        const cell = terrain[to];
        const unopened = Boolean(obstacles[cell]) && !state.claimed.includes(cell);
        if (unopened && kind(cell) === 'gate') {
          state.pending = to;
          feedback.textContent = '';
          save();
          updateMap();
          showChallenge();
          challenge.querySelector('h2').focus();
          return;
        }
        if (to === finish && !unlocked()) {
          const missing = puzzleOrder.length - counts().filter(Boolean).length;
          feedback.textContent = pick(`Find ${missing} more different ${missing === 1 ? 'piece' : 'pieces'} first.`, `Cari ${missing} keping berbeda lagi untuk membuka Finis.`);
          return;
        }
        state.position = to;
        state.done = to === finish;
        if (unopened) feedback.textContent = claim(cell);
        if (state.done) feedback.textContent = '';
        save();
        updateMap();
        if (state.done || unopened) showChallenge();
        if (state.done) {
          challenge.querySelector('button').focus();
        } else if (!fromPad) {
          tiles[to].focus({ preventScroll: true });
        }
      }

      board.addEventListener('click', event => {
        const tile = event.target.closest('[data-tile]');
        if (tile) move(Number(tile.dataset.tile));
      });
      host.querySelector('.orchard-game').addEventListener('keydown', event => {
        if (!event.target.closest('#reward-title, .orchard-board, .orchard-dpad')) return;
        const direction = directions.find(([key]) => key === event.key);
        if (!direction || event.altKey || event.ctrlKey || event.metaKey) return;
        event.preventDefault();
        move(state.position + direction[1]);
      });
      controls.forEach((button, index) => button.addEventListener('click', () => {
        if (button.getAttribute('aria-disabled') === 'false') move(state.position + directions[index][1], true);
      }));
      challenge.addEventListener('submit', event => {
        event.preventDefault();
        if (state.pending === null) return;
        const field = event.target.elements.product;
        const cell = terrain[state.pending];
        const [groups, each] = obstacles[cell].factors;
        if (Number(field.value) !== groups * each) {
          feedback.textContent = pick('Try again. The baskets can help you count.', 'Coba lagi. Pakai gambar keranjang untuk membantu menghitung.');
          field.focus();
          field.select();
          return;
        }
        const note = claim(cell);
        state.position = state.pending;
        state.pending = null;
        save();
        updateMap();
        showChallenge();
        feedback.textContent = `${groups} × ${each} = ${groups * each}. ${note}`;
        tiles[state.position].focus();
      });
      challenge.addEventListener('click', event => {
        if (!event.target.closest('[data-leave-gate]')) return;
        state.pending = null;
        feedback.textContent = '';
        save();
        updateMap();
        showChallenge();
        tiles[state.position].focus();
      });

      updateMap();
      showChallenge();
    }

    function puzzleScreen(peek = false) {
      const available = earned();
      const placed = finds();
      const complete = placed.length === puzzleOrder.length;
      let selected = null;
      const counts = inventory();
      const extras = counts.reduce((total, count) => total + count, 0) - available.length;
      const loose = available.filter(piece => !placed.includes(piece));
      const title = pick('Pip’s Puzzle Box', 'Kotak Puzzle Pip');
      const pictureAlt = pick('Pip and a duck share an apple at a picnic in the garden.', 'Pip dan seekor bebek berbagi apel saat piknik di kebun.');
      host.innerHTML = `<section class="reward-panel picnic-game">
        <p class="reward-kicker">${available.length} / ${puzzleOrder.length} ${pick('different pieces', 'keping berbeda')}</p>
        <h1 id="reward-title" tabindex="-1">${title}</h1>
        <p>${complete ? pick('You put the whole picture together!', 'Gambarnya sudah tersusun lengkap!')
          : pick('Tap a piece, then tap its place. You can also drag it.', 'Ketuk keping lalu ketuk tempatnya. Keping juga bisa diseret.')}</p>
        ${extras ? `<p>${pick(`Extra copies in your box: ${extras}`, `Keping kembar di kotakmu: ${extras}`)}</p>` : ''}
        <div class="picnic-layout">
          <div class="picnic-board" ${complete ? '' : `role="group" aria-label="${pick('Puzzle board', 'Papan puzzle')}"`}>
            ${complete ? `<img src="pip-picnic-puzzle.webp" alt="${pictureAlt}">`
              : pieceLocations.map(([en, id], index) => placed.includes(index) ? pieceArt(index)
                : `<button type="button" data-slot="${index}" aria-label="${pick(`Place in the ${en} spot`, `Taruh di kotak ${id}`)}"></button>`).join('')}
          </div>
          ${complete ? '' : `<div class="picnic-tray">
            <h2>${pick('Your pieces', 'Kepingmu')}</h2>
            <div class="picnic-pieces">${loose.map(piece => `
              <button type="button" data-piece="${piece}" draggable="true" aria-label="${pick('Piece', 'Keping')} ${puzzleOrder.indexOf(piece) + 1}" aria-pressed="false">${pieceArt(piece)}${counts[piece] > 1 ? `<small aria-hidden="true">×${counts[piece]}</small>` : ''}</button>`).join('')}</div>
            ${loose.length ? '' : `<p>${pick('Find more pieces on the apple trail.', 'Cari keping lainnya di jalur apel.')}</p>`}
            <p class="picnic-feedback" role="status"></p>
            <details class="picnic-preview" ${peek ? 'open' : ''}>
              <summary>${pick('Peek at the picture', 'Intip gambar lengkapnya')}</summary>
              <img src="pip-picnic-puzzle.webp" loading="lazy" alt="${pictureAlt}">
            </details>
          </div>`}
        </div>
        <div class="reward-actions">
          ${!warmup().done ? `<button class="primary" type="button" data-reward-action="apple-trail">${pick('Find pieces on the apple trail', 'Cari keping di jalur apel')}</button>` : ''}
          <button class="secondary" type="button" data-reward-action="exchange-room">${pick('Drawing rewards', 'Hadiah menggambar')}</button>
          <button class="text-btn" type="button" data-reward-action="practice">${pick('Back to practice', 'Kembali ke latihan')}</button>
        </div>
      </section>`;

      function select(piece) {
        selected = piece;
        host.querySelectorAll('[data-piece]').forEach(button =>
          button.setAttribute('aria-pressed', String(Number(button.dataset.piece) === selected)));
      }

      function place(slot) {
        const feedback = host.querySelector('.picnic-feedback');
        if (selected === null) {
          feedback.textContent = pick('Choose one of your pieces first.', 'Pilih satu keping dulu.');
          return;
        }
        if (selected !== slot) {
          feedback.textContent = pick('Try another spot. Look for matching colours and edges.', 'Coba tempat lain. Cari warna dan tepi yang cocok.');
          return;
        }
        placed.push(slot);
        save();
        puzzleScreen(host.querySelector('.picnic-preview').open);
        const next = host.querySelector('[data-piece]');
        (next || host.querySelector('#reward-title')).focus({ preventScroll: true });
        const status = host.querySelector('.picnic-feedback');
        if (status) status.textContent = pick('That piece fits!', 'Kepingnya pas!');
      }

      const tray = host.querySelector('.picnic-pieces');
      const board = host.querySelector('.picnic-board');
      tray?.addEventListener('click', event => {
        const piece = event.target.closest('[data-piece]');
        if (piece) select(Number(piece.dataset.piece));
      });
      tray?.addEventListener('dragstart', event => {
        const piece = event.target.closest('[data-piece]');
        if (!piece) return;
        select(Number(piece.dataset.piece));
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', piece.dataset.piece);
      });
      board.addEventListener('click', event => {
        const slot = event.target.closest('[data-slot]');
        if (slot) place(Number(slot.dataset.slot));
      });
      board.addEventListener('dragover', event => {
        if (selected !== null && event.target.closest('[data-slot]')) event.preventDefault();
      });
      board.addEventListener('drop', event => {
        const slot = event.target.closest('[data-slot]');
        if (!slot || selected === null || event.dataTransfer.getData('text/plain') !== String(selected)) return;
        event.preventDefault();
        place(Number(slot.dataset.slot));
      });
    }

    return { warmupScreen, puzzleScreen, earnedCount: () => earned().length };
  }
})(window);
