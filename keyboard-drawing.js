(function () {
  const editor = document.querySelector('#typed-text');
  const drawing = document.querySelector('#drawing');
  const canvas = drawing.querySelector('#drawing-canvas');
  const hint = drawing.querySelector('#drawing-hint');
  const keycaps = drawing.querySelector('.drawing-keys');
  const crosses = drawing.querySelector('.drawing-crosses');
  const ink = drawing.querySelector('.drawing-ink');
  const modeButtons = document.querySelectorAll('#mode-switch button:not([hidden])');
  const outlineToggle = document.querySelector('#keyboard-outline-toggle');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const { keys, blockedKeys, drawGuides, roundMark, taperedMark } = window.keyboardGeometry;
  const pickStrokeColor = createColorPicker([
    '#ff003c', '#ff00be', '#cd00ff', '#7900ff', '#004dff',
    '#00bbff', '#00f83a', '#b3ff00', '#ffce00', '#ff5100'
  ]);
  let previousPoint = null;
  let activeStroke;
  let clickShake = null;

  const space = keys.get('Space');
  hint.setAttribute('x', space.x);
  hint.setAttribute('y', space.y);
  hint.setAttribute('textLength', space.width - 24);

  drawGuides(keycaps, crosses);

  function focusMode(mode) {
    (mode === 'typewriter' ? editor : document.getElementById(mode)).focus({ preventScroll: true });
  }

  outlineToggle.addEventListener('click', event => {
    const showOutlines = outlineToggle.getAttribute('aria-checked') !== 'true';
    outlineToggle.setAttribute('aria-checked', String(showOutlines));
    document.body.classList.toggle('hide-keyboard-outlines', !showOutlines);
    // Mouse users can resume typing or drawing immediately. Keyboard users retain switch focus.
    if (event.detail > 0) {
      const selected = document.querySelector('#mode-switch [aria-pressed="true"]');
      focusMode(selected.getAttribute('aria-controls'));
    }
  });

  for (const button of modeButtons) {
    button.addEventListener('click', () => {
      if (!reduceMotion.matches) {
        clickShake?.cancel();
        clickShake = button.animate([
          { transform: 'none' },
          { transform: 'translateX(-4px) rotate(-3deg)' },
          { transform: 'translateX(4px) rotate(3deg)' },
          { transform: 'translateX(-2px) rotate(-1deg)' },
          { transform: 'none' }
        ], { duration: 280, easing: 'ease-in-out' });
      }
      if (button.getAttribute('aria-pressed') !== 'true') previousPoint = null;
      const mode = button.getAttribute('aria-controls');
      for (const control of modeButtons) {
        const selected = control === button;
        document.getElementById(control.getAttribute('aria-controls')).hidden = !selected;
        control.setAttribute('aria-pressed', String(selected));
      }
      focusMode(mode);
    });
  }

  drawing.querySelector('#clear-drawing').addEventListener('click', () => {
    ink.replaceChildren();
    previousPoint = null;
    activeStroke = undefined;
    focusMode('drawing');
  });

  drawing.querySelector('#export-frame').addEventListener('click', () => {
    const { width, height } = canvas.viewBox.baseVal;
    const frame = document.createElementNS(canvas.namespaceURI, 'svg');
    frame.setAttribute('viewBox', canvas.getAttribute('viewBox'));
    frame.setAttribute('width', width);
    frame.setAttribute('height', height);
    frame.append(ink.cloneNode(true));
    downloadSvg(new XMLSerializer().serializeToString(frame), 'keys-as-strokes-frame.svg');
    focusMode('drawing');
  });

  document.addEventListener('keydown', event => {
    if (drawing.hidden || event.defaultPrevented || event.isComposing ||
        event.metaKey || event.ctrlKey || event.altKey || event.target.closest?.('button')) return;

    if (event.code === 'Space' || event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) previousPoint = null;
      return;
    }

    const code = keys.has(event.code) ? event.code : event.key === 'Clear' ? 'NumLock' : event.key;
    // Tab navigates the page without adding ink.
    if (code === 'Tab') return;
    if (blockedKeys.has(code)) {
      event.preventDefault();
      return;
    }
    const point = keys.get(code);
    if (!point) return;

    event.preventDefault();
    if (event.repeat) return;

    if (!previousPoint) {
      activeStroke = document.createElementNS(ink.namespaceURI, 'g');
      activeStroke.setAttribute('fill', pickStrokeColor());
      ink.append(activeStroke);
    }
    const path = document.createElementNS(ink.namespaceURI, 'path');
    path.setAttribute('fill-opacity', '0.55');
    path.setAttribute('d', previousPoint ? taperedMark(previousPoint, point) : roundMark(point));
    activeStroke.append(path);
    previousPoint = point;
  });
})();
