'use strict';

(function (root) {
  const clock = root.GardenRewardClock;
  const colors = [
    ['#35483c', 'Charcoal', 'Arang'],
    ['#d1505d', 'Apple red', 'Merah apel'],
    ['#e48a45', 'Orange', 'Oranye'],
    ['#e5b840', 'Gold', 'Emas'],
    ['#468951', 'Leaf green', 'Hijau daun'],
    ['#437eb5', 'Sky blue', 'Biru langit'],
    ['#8264b1', 'Lilac', 'Ungu muda'],
    ['#d875a4', 'Pink', 'Merah muda'],
  ];
  const mascot = 'pip-apple-mascot.webp';
  const menu = root.GardenDrawingGuides.menu;

  root.createGardenRewardUI = function ({ host, getState, earnCount, total, save, render, open }) {
    const games = root.GardenGames.create({ host, getState, save });
    let tone = colors[0][0];
    let size = 7;
    let tool = 'pen';
    let activeGuideStep = 0;
    let dispose = () => {};
    const pick = (en, id) => getState().lang === 'en' ? en : id;
    const reward = () => getState().reward;
    const guide = () => menu.find(choice => choice.id === reward().drawingChoice);
    const minutes = n => `${n} ${pick(n === 1 ? 'minute' : 'minutes', 'menit')}`;
    const apples = n => `${n} ${pick(n === 1 ? 'apple' : 'apples', 'apel')}`;
    const primary = (key, label, extra = '') => `<button type="button" class="primary" data-reward-action="${key}" ${extra}>${label}</button>`;

    function cover() {
      const earned = earnCount();
      const warmup = getState().warmup;
      const startLabel = warmup.done ? (earned ? pick('Continue practice', 'Lanjutkan latihan') : pick('Start fraction practice', 'Mulai latihan pecahan'))
        : warmup.pending !== null || warmup.position !== root.GardenGames.freshWarmup().position
          ? pick('Continue the apple trail', 'Lanjutkan jalur apel')
          : pick('Start the apple trail', 'Mulai jalur apel');
      return `<section class="garden-cover">
        <div class="cover-copy">
          <p class="reward-kicker">${pick('Practice set 3', 'Latihan 3')}</p>
          <h1 id="reward-title" tabindex="-1">Faith’s<br>Fraction Garden</h1>
          <p class="cover-intro">${pick('Find six different picture pieces on the apple trail. Then practise fractions to collect apples for drawing time.', 'Temukan enam keping gambar berbeda di jalur apel. Lalu berlatih pecahan untuk mengumpulkan apel yang bisa ditukar dengan waktu menggambar.')}</p>
          <div class="cover-tiers">
            ${clock.tiers(total).map(tier => `<span>🍎 <strong>${apples(tier.apples)}</strong> = ${minutes(tier.minutes)}</span>`).join('')}
          </div>
          <div class="reward-actions">
            ${primary(warmup.done ? 'practice' : 'apple-trail', startLabel)}
            ${warmup.previouslyFinished && !warmup.done ? `<button class="secondary" type="button" data-reward-action="practice">${pick('Continue fraction practice', 'Lanjutkan latihan pecahan')}</button>` : ''}
            <button class="secondary" type="button" data-reward-action="exchange-room">${pick('Rewards', 'Hadiah')}</button>
          </div>
        </div>
        <div class="cover-mascot"><img src="${mascot}" alt="${pick('Pip the bunny with apples and a blue drawing pencil', 'Pip si kelinci membawa apel dan pensil warna biru')}" fetchpriority="high"></div>
      </section>`;
    }

    function chooser() {
      return `<dialog id="drawing-picker" aria-labelledby="picker-title">
        <h2 id="picker-title">${pick('Choose one cookie to draw', 'Pilih satu biskuit untuk digambar')}</h2>
        <p>${pick('Your choice stays for this lesson. The timer starts after you confirm.', 'Pilihanmu berlaku untuk sesi ini. Timer mulai setelah kamu mengonfirmasi.')}</p>
        <form id="drawing-choice-form">
          <div class="cookie-choices">${menu.map(item => `<label style="--cookie-tint:${item.tint};--cookie-accent:${item.accent}">
            <input name="cookie" type="radio" value="${item.id}" required>
            <canvas width="400" height="400" data-cookie-preview="${item.id}" aria-hidden="true"></canvas>
            <strong>${pick(...item.name)}</strong><span>${pick(...item.detail)}</span>
          </label>`).join('')}</div>
          <div class="reward-actions">
            <button type="submit" class="primary">${pick('Choose and start drawing', 'Pilih dan mulai menggambar')}</button>
            <button type="button" class="text-btn" data-reward-action="cancel-picker">${pick('Later', 'Nanti saja')}</button>
          </div>
        </form>
      </dialog>`;
    }

    function exchangeRoom() {
      const current = reward();
      const earned = earnCount();
      const canDraw = clock.remaining(current) > 0 || current.bankMs > 0;
      return `<section class="reward-panel">
        <div class="reward-header">
          <div><p class="reward-kicker">${pick('After-class drawing', 'Menggambar setelah kelas')}</p>
          <h1 id="reward-title" tabindex="-1">${pick('Exchange your apples', 'Tukar apelmu')}</h1>
          <p>${pick('Trade the apples you earned for time in Pip’s drawing zone.', 'Tukarkan apel yang kamu kumpulkan dengan waktu menggambar bersama Pip.')}</p></div>
          <img src="${mascot}" alt="">
        </div>
        <div class="reward-balance">
          <div><span>${pick('Collected', 'Terkumpul')}</span><strong>${earned} / ${total} 🍎</strong></div>
          <div><span>${pick('Ready to trade', 'Bisa ditukar')}</span><strong>${Math.max(0, earned - current.claimedApples)} 🍎</strong></div>
          <div><span>${pick('Drawing time left', 'Sisa waktu menggambar')}</span><strong id="exchange-clock">${clock.format(clock.remaining(current) + current.bankMs)}</strong></div>
        </div>
        <div class="reward-tiers">${clock.tiers(total).map(tier => tierCard(tier, current, earned)).join('')}</div>
        <div class="reward-actions">
          ${primary('drawing', pick('Go to Drawing Zone', 'Masuk ke Ruang Gambar'), canDraw ? '' : 'disabled')}
          <button class="secondary" type="button" data-reward-action="practice">${pick('Back to practice', 'Kembali ke latihan')}</button>
          ${current.strokes.length ? `<button class="text-btn" type="button" data-reward-action="view-art">${pick('View my drawing', 'Lihat gambarku')}</button>` : ''}
        </div>
        <div class="reward-actions picnic-reward-link">
          <button class="secondary" type="button" data-reward-action="puzzle-box">${pick('Open puzzle box', 'Buka kotak puzzle')} · ${games.earnedCount()} / 6</button>
        </div>
        <p class="drawing-start-note">${canDraw ? pick('Ready after class? Choose one cookie before your first drawing session. The timer starts when you confirm your choice and keeps running if you leave.', 'Sudah selesai kelas? Pilih satu biskuit sebelum mulai menggambar. Timer mulai setelah kamu mengonfirmasi pilihan dan tetap berjalan jika kamu keluar.') : pick('Exchange apples first to unlock drawing time.', 'Tukar apel dulu untuk membuka waktu menggambar.')}</p>
        ${!guide() && canDraw ? chooser() : ''}
      </section>`;
    }

    function tierCard(tier, current, earned) {
      const claimed = current.grantedMinutes >= tier.minutes;
      const upgrade = !claimed && current.grantedMinutes > 0;
      const price = upgrade ? tier.apples - current.claimedApples : tier.apples;
      const extra = tier.minutes - current.grantedMinutes;
      const criteria = {
        half: pick('Finish at least half correctly', 'Selesaikan minimal setengah soal dengan benar'),
        'two-thirds': pick('Finish at least two thirds correctly', 'Selesaikan minimal dua pertiga soal dengan benar'),
        all: pick('Finish all questions correctly', 'Selesaikan semua soal dengan benar'),
      }[tier.fraction];
      const label = upgrade
        ? pick(`Trade ${apples(price)} for ${minutes(extra)} more`, `Tukar ${apples(price)} untuk tambah ${minutes(extra)}`)
        : pick(`Trade ${apples(price)}`, `Tukar ${apples(price)}`);
      return `<article class="reward-tier ${tier.fraction === 'all' ? 'full-tier' : tier.fraction === 'half' ? 'starter-tier' : ''}">
        <span class="tier-rule">${criteria}</span>
        <h2>${minutes(tier.minutes)} ${pick('to draw', 'untuk menggambar')}</h2>
        <p>🍎 ${apples(tier.apples)} ${pick('collected', 'terkumpul')}</p>
        ${claimed ? `<span class="claimed-reward">✓ ${pick('Redeemed', 'Sudah ditukar')}</span>`
          : earned >= tier.apples ? primary(`trade-${tier.minutes}`, label)
          : `<span class="locked-reward">${pick(`${apples(tier.apples - earned)} to go`, `Kurang ${apples(tier.apples - earned)} lagi`)}</span>`}
      </article>`;
    }

    function drawingRoom() {
      const selected = guide();
      if (!selected) return exchangeRoom();
      return `<section class="reward-panel drawing-panel">
        <div class="drawing-heading">
          <div><h1 id="reward-title" tabindex="-1">${pick('Pip’s Drawing Zone', 'Ruang Gambar Pip')}</h1>
          <p id="drawing-message"></p></div>
          <div class="timer-card"><span>${pick('Time left', 'Sisa waktu')}</span>
            <strong id="drawing-clock" role="timer"></strong></div>
        </div>
        <div class="drawing-layout">
          <div class="drawing-desk">
            <div class="drawing-tools" aria-label="${pick('Drawing tools', 'Alat menggambar')}">
              <div class="drawing-colors">${colors.map(([color, en, id]) => `<button type="button" class="drawing-swatch" style="--swatch:${color}" data-color="${color}" data-draw-tool aria-pressed="${tool === 'pen' && tone === color}" aria-label="${pick(en, id)}" title="${pick(en, id)}"></button>`).join('')}</div>
              <label class="brush-size">${pick('Size', 'Ukuran')}
                <select id="drawing-size" data-draw-tool>
                  ${[[3, 'Fine', 'Kecil'], [7, 'Medium', 'Sedang'], [16, 'Thick', 'Besar']].map(([width, en, id]) => `<option value="${width}" ${size === width ? 'selected' : ''}>${pick(en, id)}</option>`).join('')}
                </select>
              </label>
              <button class="secondary" type="button" data-reward-action="eraser" data-draw-tool aria-pressed="${tool === 'eraser'}">${pick('Eraser', 'Penghapus')}</button>
              <button class="secondary" type="button" data-reward-action="undo" data-draw-tool>${pick('Undo', 'Urungkan')}</button>
            </div>
            <canvas id="pip-canvas" width="1200" height="750" aria-label="${pick('White drawing canvas', 'Kanvas putih untuk menggambar')}"></canvas>
          </div>
          <aside class="drawing-guide" style="--guide-accent:${selected.accent};--guide-tint:${selected.tint}">
            <div class="drawing-guide-heading"><h2>${pick(...selected.name)}</h2></div>
            <div class="guide-art">
              <canvas width="600" height="600" data-guide-canvas role="img" aria-label="${pick('Drawing example', 'Contoh gambar')}"></canvas>
            </div>
            <div class="guide-step-tabs" role="group" aria-label="${pick('Drawing steps', 'Langkah menggambar')}">
              ${selected.steps.map((step, index) => `<button type="button" data-guide-step="${index}" aria-pressed="false" aria-label="${pick('Step', 'Langkah')} ${index+1} · ${pick(step[0],step[1])}">${index+1}</button>`).join('')}
            </div>
            <div class="guide-copy" aria-live="polite"><h3 id="guide-step-label"></h3><p id="guide-step-instruction"></p></div>
            <div class="guide-navigation">
              <button type="button" class="secondary" data-reward-action="guide-prev">${pick('Back', 'Sebelumnya')}</button>
              <button type="button" class="secondary guide-next" data-reward-action="guide-next">${pick('Next step', 'Langkah berikutnya')}</button>
            </div>
            <p class="guide-color-tip" hidden>${pick('The highlighted lines are the ones to add now.', 'Garis berwarna menunjukkan bagian yang ditambahkan.')}</p>
          </aside>
        </div>
        <div class="reward-actions">
          <button class="secondary" type="button" data-reward-action="save-picture">${pick('Save my drawing', 'Simpan gambarku')}</button>
          <button class="text-btn" type="button" data-reward-action="exchange-room">${pick('Back to rewards', 'Kembali ke hadiah')}</button>
        </div>
      </section>`;
    }

    function show(screen) {
      dispose();
      dispose = () => {};
      if (screen === 'practice') {
        host.innerHTML = '';
        return;
      }
      if (screen === 'warmup') {
        games.warmupScreen();
        return;
      }
      if (screen === 'puzzle') {
        games.puzzleScreen();
        return;
      }
      host.innerHTML = screen === 'exchange' ? exchangeRoom()
        : screen === 'drawing' ? drawingRoom() : cover();
      if (screen === 'drawing' && guide()) {
        bindCanvas();
        updateGuideStep(activeGuideStep);
      }
      if (screen === 'exchange' && clock.remaining(reward())) {
        const refresh = setInterval(() => {
          const left = clock.remaining(reward());
          host.querySelector('#exchange-clock').textContent = clock.format(left + reward().bankMs);
          if (!left) {
            host.querySelector('[data-reward-action="drawing"]').disabled = !reward().bankMs;
            clearInterval(refresh);
          }
        }, 250);
        dispose = () => clearInterval(refresh);
      }
    }

    function drawGuide(canvas, item, current) {
      const ctx = canvas.getContext('2d');
      const isColour = current === item.steps.length - 1;
      ctx.setTransform(canvas.width / 200, 0, 0, canvas.height / 200, 0, 0);
      ctx.clearRect(0, 0, 200, 200);
      ctx.lineJoin = ctx.lineCap = 'round';

      if (isColour) {
        const halo = ctx.createRadialGradient(98, 86, 14, 100, 96, 94);
        halo.addColorStop(0, '#ffffff');
        halo.addColorStop(1, item.tint);
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.ellipse(101, 99, 87, 89, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#684a5125';
        ctx.beginPath();
        ctx.ellipse(102, 188, 54, 6, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      item.art.filter(part => part.step <= current).forEach(part => {
        const path = new Path2D(part.path);
        const highlighted = part.step === current;
        if (part.fill) {
          let fill = part.fill;
          if (!isColour) {
            fill = part.outline ? '#fffdfb' : highlighted ? item.accent : '#96878b';
            ctx.globalAlpha = part.outline ? 1 : .22;
          } else if (Array.isArray(fill)) {
            const bounds = gradientBounds(part.path);
            const wash = ctx.createLinearGradient(0, bounds.top, 18, bounds.bottom);
            wash.addColorStop(0, fill[0]);
            wash.addColorStop(1, fill[1]);
            fill = wash;
          }
          ctx.fillStyle = fill;
          ctx.fill(path);
          ctx.globalAlpha = 1;
        }
        if (part.outline) {
          ctx.strokeStyle = isColour ? part.outline : highlighted ? item.accent : '#766875';
          ctx.lineWidth = isColour ? part.width : highlighted ? 2.65 : 1.65;
          ctx.stroke(path);
        }
      });

      if (current === 0) {
        ctx.save();
        ctx.setLineDash([3, 4]);
        ctx.strokeStyle = item.accent;
        ctx.globalAlpha = .4;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(48, 79);
        ctx.quadraticCurveTo(85, 69, 120, 77);
        ctx.moveTo(81, 44);
        ctx.quadraticCurveTo(77, 71, 83, 103);
        ctx.stroke();
        ctx.restore();
      }
    }

    function gradientBounds(path) {
      // Gradient position uses the starting Y in each path and gently blends down.
      const initialY = Number(path.match(/^M\s*[\d.]+[ ,]+([\d.]+)/)?.[1] ?? 50);
      return { top: initialY - 25, bottom: Math.min(205, initialY + 34) };
    }

    function updateGuideStep(index) {
      const selected = guide();
      const canvas = host.querySelector('[data-guide-canvas]');
      if (!selected || !canvas) return;
      activeGuideStep = Math.max(0, Math.min(selected.steps.length - 1, index));
      const [titleEn, titleId, instructionEn, instructionId] = selected.steps[activeGuideStep];
      const colourStep = activeGuideStep === selected.steps.length - 1;
      drawGuide(canvas, selected, activeGuideStep);
      canvas.setAttribute('aria-label', pick(titleEn, titleId));
      host.querySelector('#guide-step-label').textContent = pick(titleEn, titleId);
      host.querySelector('#guide-step-instruction').textContent = pick(instructionEn, instructionId);
      host.querySelector('.guide-color-tip').hidden = colourStep;
      host.querySelector('[data-reward-action="guide-prev"]').disabled = activeGuideStep === 0;
      host.querySelector('[data-reward-action="guide-next"]').disabled = colourStep;
      host.querySelectorAll('[data-guide-step]').forEach(button => {
        button.setAttribute('aria-pressed', String(Number(button.dataset.guideStep) === activeGuideStep));
      });
    }

    function showPicker() {
      const dialog = host.querySelector('#drawing-picker');
      if (!dialog || dialog.open) return;
      dialog.querySelectorAll('[data-cookie-preview]').forEach(canvas => {
        const item = menu.find(choice => choice.id === canvas.dataset.cookiePreview);
        drawGuide(canvas, item, item.steps.length - 1);
      });
      dialog.showModal();
    }

    host.addEventListener('submit', event => {
      if (event.target.id !== 'drawing-choice-form') return;
      event.preventDefault();
      if (guide()) return;
      const choice = new FormData(event.target).get('cookie');
      if (!menu.some(item => item.id === choice) || !clock.start(reward())) return;
      reward().drawingChoice = choice;
      host.querySelector('#drawing-picker').close();
      open('drawing');
    });

    function paint(stroke, ctx, from = 0) {
      const pts = stroke.points;
      ctx.globalCompositeOperation = stroke.tool === 'eraser' ? 'destination-out' : 'source-over';
      ctx.strokeStyle = ctx.fillStyle = stroke.color;
      ctx.lineWidth = stroke.tool === 'eraser' ? Math.max(18, stroke.size * 3) : stroke.size;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      if (pts.length === 2) {
        ctx.arc(pts[0], pts[1], ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.moveTo(pts[from], pts[from + 1]);
        for (let i = from + 2; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1]);
        ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function redraw(canvas) {
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      reward().strokes.forEach(stroke => paint(stroke, ctx));
    }

    function updateClock() {
      const timer = host.querySelector('#drawing-clock');
      if (!timer) return;
      const ms = clock.remaining(reward());
      const text = clock.format(ms);
      if (timer.textContent !== text) timer.textContent = text;
      const message = host.querySelector('#drawing-message');
      const hint = ms > 0 ? pick('Draw with your finger, Pencil, or mouse.', 'Gambar dengan jari, Pencil, atau mouse.')
        : pick('Drawing time is up. You can save your picture!', 'Waktu menggambar sudah habis. Kamu masih bisa menyimpan gambarmu!');
      if (message.textContent !== hint) message.textContent = hint;
      host.querySelectorAll('[data-draw-tool]').forEach(button => {
        button.disabled = ms === 0 || (button.dataset.rewardAction === 'undo' && !reward().strokes.length);
      });
      host.querySelector('#pip-canvas').classList.toggle('drawing-ended', ms === 0);
    }

    function bindCanvas() {
      const canvas = host.querySelector('#pip-canvas');
      const ctx = canvas.getContext('2d');
      redraw(canvas);
      updateClock();
      let active = null;
      const point = event => {
        const bounds = canvas.getBoundingClientRect();
        return [
          Math.max(0, Math.min(canvas.width, Math.round((event.clientX - bounds.left) * canvas.width / bounds.width))),
          Math.max(0, Math.min(canvas.height, Math.round((event.clientY - bounds.top) * canvas.height / bounds.height))),
        ];
      };
      function finishStroke() {
        if (!active) return;
        const pointerId = active.id;
        reward().strokes.push(active.stroke);
        active = null;
        if (canvas.hasPointerCapture(pointerId)) canvas.releasePointerCapture(pointerId);
        save();
        updateClock();
      }
      canvas.addEventListener('pointerdown', event => {
        if (active || event.button !== 0 || !clock.remaining(reward())) return;
        event.preventDefault();
        active = { id: event.pointerId, stroke: { tool, color: tone, size, points: point(event) } };
        canvas.setPointerCapture(event.pointerId);
        paint(active.stroke, ctx);
      });
      canvas.addEventListener('pointermove', event => {
        if (active?.id !== event.pointerId) return;
        if (!clock.remaining(reward())) { finishStroke(); return; }
        const pts = active.stroke.points;
        const [x, y] = point(event);
        if (Math.hypot(x - pts.at(-2), y - pts.at(-1)) < 2) return;
        const from = pts.length - 2;
        pts.push(x, y);
        paint(active.stroke, ctx, from);
      });
      for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
        canvas.addEventListener(name, event => { if (active?.id === event.pointerId) finishStroke(); });
      }
      const tick = setInterval(() => {
        if (!clock.remaining(reward())) finishStroke();
        updateClock();
      }, 200);
      dispose = () => { clearInterval(tick); finishStroke(); };
    }

    function savePicture() {
      const canvas = host.querySelector('#pip-canvas');
      const exportCanvas = document.createElement('canvas');
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const ctx = exportCanvas.getContext('2d');
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(canvas, 0, 0);
      const link = document.createElement('a');
      link.href = exportCanvas.toDataURL('image/png');
      link.download = 'Faith-Pips-Garden-Drawing.png';
      link.click();
    }

    host.addEventListener('change', event => {
      if (event.target.id === 'drawing-size') size = Number(event.target.value);
    });
    host.addEventListener('click', event => {
      const step = event.target.closest('[data-guide-step]');
      if (step) {
        updateGuideStep(Number(step.dataset.guideStep));
        return;
      }
      const swatch = event.target.closest('[data-color]');
      if (swatch && !swatch.disabled) { tone = swatch.dataset.color; tool = 'pen'; updateTools(); }
      const button = event.target.closest('[data-reward-action]');
      if (!button || button.disabled) return;
      const key = button.dataset.rewardAction;
      if (key === 'practice') open('practice');
      if (key === 'apple-trail') open('warmup');
      if (key === 'exchange-room') open('exchange');
      if (key === 'puzzle-box') open('puzzle');
      if (key === 'drawing') {
        if (!guide()) showPicker();
        else if (clock.start(reward())) open('drawing');
      }
      if (key === 'guide-prev') updateGuideStep(activeGuideStep - 1);
      if (key === 'guide-next') updateGuideStep(activeGuideStep + 1);
      if (key === 'cancel-picker') host.querySelector('#drawing-picker')?.close();
      if (key === 'view-art' && guide() && reward().strokes.length) open('drawing');
      if (key.startsWith('trade-') && clock.exchange(reward(), earnCount(), total, Number(key.slice(6)))) {
        save();
        render();
        host.querySelector('[data-reward-action="drawing"]')?.focus();
      }
      if (key === 'eraser' && clock.remaining(reward())) {
        tool = tool === 'eraser' ? 'pen' : 'eraser';
        updateTools();
      }
      if (key === 'undo' && clock.remaining(reward())) {
        reward().strokes.pop();
        redraw(host.querySelector('#pip-canvas'));
        save();
        updateClock();
      }
      if (key === 'save-picture') savePicture();
    });

    function updateTools() {
      host.querySelectorAll('[data-color]').forEach(button => {
        button.setAttribute('aria-pressed', String(tool === 'pen' && button.dataset.color === tone));
      });
      host.querySelector('[data-reward-action="eraser"]').setAttribute('aria-pressed', String(tool === 'eraser'));
    }
    return { show };
  };
})(window);
