(function () {
  const game = document.querySelector('#game');
  const board = document.querySelector('#game-board');
  const keycaps = document.querySelector('#game-keys');
  const markers = document.querySelector('#game-markers');
  const bombMarkers = document.querySelector('#game-bombs');
  const ink = document.querySelector('#game-ink');
  const head = document.querySelector('#game-head');
  const status = document.querySelector('#game-status');
  const result = document.querySelector('#game-result');
  const resultCard = document.querySelector('#game-result-card');
  const restart = document.querySelector('#game-restart');
  const { keys, addCross, taperedMark } = window.keyboardGeometry;
  const playable = /^(Key[A-Z]|Digit[0-9]|Numpad(?:[0-9]|Divide|Multiply|Subtract|Add|Enter|Decimal|Equal)|Backquote|Minus|Equal|Backspace|BracketLeft|BracketRight|Backslash|Semicolon|Quote|Enter|Comma|Period|Slash|Home|End|Delete|PageUp|PageDown|Arrow(?:Up|Down|Left|Right))$/;
  const start = keys.get('KeyA');
  const finish = keys.get('Numpad9');
  const maxJump = 180;
  const bombRadius = 25;
  const bombCount = 13;
  const playablePoints = [...keys].filter(([code]) => playable.test(code)).map(([, point]) => point);
  let bombs = [];
  let current;
  let ended;

  function addShape(parent, tag, attributes) {
    const shape = document.createElementNS(board.namespaceURI, tag);
    for (const [name, value] of Object.entries(attributes)) shape.setAttribute(name, value);
    parent.append(shape);
    return shape;
  }

  for (const [code, { x, y, width, height }] of keys) {
    const isPlayable = playable.test(code);
    addShape(keycaps, 'rect', {
      class: isPlayable ? 'game-key' : 'game-key-inactive',
      x: x - width / 2, y: y - height / 2, width, height, rx: 8
    });
    if (!isPlayable && code !== 'Space') addCross(keycaps, { x, y }, 'game-key-cross');
  }

  for (const [point, label] of [[start, 'START'], [finish, 'FINISH']]) {
    addShape(markers, 'text', { class: 'game-endpoint', x: point.x, y: point.y - 18 }).textContent = label;
  }
  function setHead(point) {
    head.setAttribute('cx', point.x);
    head.setAttribute('cy', point.y);
  }

  function blocksMove(point, from, to) {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const fraction = Math.max(0, Math.min(1,
      ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy)));
    return Math.hypot(point.x - from.x - dx * fraction, point.y - from.y - dy * fraction) <=
      bombRadius + Math.max(from.radius, to.radius);
  }

  function placeBombs() {
    const points = [...playablePoints];
    for (let i = points.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [points[i], points[j]] = [points[j], points[i]];
    }

    // Find a route before placing bombs, then keep each segment of it clear.
    const queue = [start];
    const previous = new Map([[start, null]]);
    for (let i = 0; i < queue.length && !previous.has(finish); i++) {
      const from = queue[i];
      for (const to of points) {
        if (previous.has(to) || Math.hypot(to.x - from.x, to.y - from.y) > maxJump) continue;
        previous.set(to, from);
        queue.push(to);
      }
    }
    let candidates = points.filter(point => point !== start && point !== finish);
    for (let to = finish; previous.get(to); to = previous.get(to)) {
      const from = previous.get(to);
      candidates = candidates.filter(point => !blocksMove(point, from, to));
    }
    const nextBombs = candidates.slice(0, bombCount);
    if (candidates[bombCount] && nextBombs.every(point => bombs.includes(point))) {
      nextBombs[bombCount - 1] = candidates[bombCount];
    }
    return nextBombs;
  }

  function resetGame() {
    current = start;
    ended = false;
    result.hidden = true;
    ink.replaceChildren();
    bombs = placeBombs();
    bombMarkers.replaceChildren();
    for (const point of bombs) {
      addShape(bombMarkers, 'circle', { class: 'game-bomb', cx: point.x, cy: point.y, r: bombRadius });
      addCross(bombMarkers, point, 'game-bomb-cross');
    }
    setHead(start);
    status.textContent = '';
  }

  function showResult(success) {
    ended = true;
    result.dataset.result = success ? 'success' : 'bomb';
    resultCard.textContent = success ? 'Success!' : 'Bomb!';
    result.hidden = false;
    status.textContent = resultCard.textContent + ' Press Space to play again.';
  }

  function moveTo(code) {
    if (ended || !playable.test(code)) return;
    const next = keys.get(code);
    if (!next || next === current) return;
    const dx = next.x - current.x;
    const dy = next.y - current.y;
    const distanceSquared = dx * dx + dy * dy;
    if (distanceSquared > maxJump * maxJump) {
      status.textContent = 'Too far. Choose a closer key.';
      return;
    }

    const bomb = bombs.find(point => blocksMove(point, current, next));
    if (bomb) {
      addShape(ink, 'path', { d: taperedMark(current, next), fill: '#d90000', 'fill-opacity': 0.65 });
      setHead(bomb);
      showResult(false);
      return;
    }

    addShape(ink, 'path', { d: taperedMark(current, next), fill: '#00f83a', 'fill-opacity': 0.72 });
    current = next;
    setHead(current);
    if (current === finish) showResult(true);
    else status.textContent = 'Keep going toward FINISH.';
  }

  function restartGame() {
    resetGame();
    game.focus({ preventScroll: true });
  }

  restart.addEventListener('click', restartGame);

  document.addEventListener('keydown', event => {
    if (game.hidden || event.defaultPrevented || event.isComposing ||
        event.metaKey || event.ctrlKey || event.altKey) return;
    // Space restarts even if the mode selector or another control has focus.
    if (event.code === 'Space' || event.key === ' ' || event.key === '\u3000') {
      event.preventDefault();
      if (!event.repeat) restartGame();
      return;
    }
    if (event.target.closest?.('button')) return;
    if (!playable.test(event.code) || !keys.has(event.code)) return;
    event.preventDefault();
    if (!event.repeat) moveTo(event.code);
  });

  resetGame();
})();
