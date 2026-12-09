(function () {
    // Coordinates follow the reference photo, with the case's top-left as the origin.
    // Each row lists physical KeyboardEvent.code values, center x positions, and optional key widths.
    const rows = [
      [52, [
        ['Escape', 75, 122], ['F1', 185], ['F2', 273], ['F3', 362], ['F4', 451],
        ['F5', 540], ['F6', 628], ['F7', 717], ['F8', 805], ['F9', 894],
        ['F10', 983], ['F11', 1071], ['F12', 1160], ['Eject', 1249],
        ['F13', 1354], ['F14', 1443], ['F15', 1532], ['F16', 1638],
        ['F17', 1726], ['F18', 1815], ['F19', 1903]
      ]],
      [138, [
        ['Backquote', 52], ['Digit1', 141], ['Digit2', 230], ['Digit3', 318],
        ['Digit4', 407], ['Digit5', 495], ['Digit6', 584], ['Digit7', 672],
        ['Digit8', 761], ['Digit9', 850], ['Digit0', 938], ['Minus', 1027],
        ['Equal', 1116], ['Backspace', 1227, 123], ['Fn', 1356], ['Home', 1445],
        ['PageUp', 1533], ['NumLock', 1639], ['NumpadEqual', 1727],
        ['NumpadDivide', 1816], ['NumpadMultiply', 1904]
      ]],
      [224, [
        ['Tab', 75, 122], ['KeyQ', 185], ['KeyW', 274], ['KeyE', 362],
        ['KeyR', 451], ['KeyT', 539], ['KeyY', 628], ['KeyU', 717],
        ['KeyI', 805], ['KeyO', 894], ['KeyP', 982], ['BracketLeft', 1071],
        ['BracketRight', 1160], ['Backslash', 1249], ['Delete', 1356], ['End', 1445],
        ['PageDown', 1534], ['Numpad7', 1640], ['Numpad8', 1728],
        ['Numpad9', 1817], ['NumpadSubtract', 1905]
      ]],
      [310, [
        ['CapsLock', 86, 144], ['KeyA', 207], ['KeyS', 296], ['KeyD', 385],
        ['KeyF', 473], ['KeyG', 562], ['KeyH', 651], ['KeyJ', 739],
        ['KeyK', 828], ['KeyL', 917], ['Semicolon', 1006], ['Quote', 1094],
        ['Enter', 1216, 145], ['Numpad4', 1640], ['Numpad5', 1729],
        ['Numpad6', 1817], ['NumpadAdd', 1906]
      ]],
      [396, [
        ['ShiftLeft', 108, 188], ['KeyZ', 252], ['KeyX', 340], ['KeyC', 429],
        ['KeyV', 518], ['KeyB', 606], ['KeyN', 695], ['KeyM', 784],
        ['Comma', 872], ['Period', 961], ['Slash', 1050], ['ShiftRight', 1194, 190],
        ['ArrowUp', 1446], ['Numpad1', 1641], ['Numpad2', 1729], ['Numpad3', 1818],
        ['NumpadEnter', 1906, 78, 162]
      ]],
      [482, [
        ['ControlLeft', 75, 122], ['AltLeft', 196, 101], ['MetaLeft', 318, 123],
        ['Space', 651, 522], ['MetaRight', 984, 123], ['AltRight', 1106, 101],
        ['ControlRight', 1228, 123], ['ArrowLeft', 1358], ['ArrowDown', 1447],
        ['ArrowRight', 1535], ['Numpad0', 1685, 167], ['NumpadDecimal', 1818]
      ]]
    ];

    const keys = new Map();
    const blockedKeys = new Set([
      'Tab', 'F11', 'F12', 'Eject', 'F14', 'F15', 'Fn',
      'ControlLeft', 'AltLeft', 'MetaLeft', 'MetaRight', 'AltRight', 'ControlRight'
    ]);

    for (const [rowY, row] of rows) {
      for (const [code, x, width = 78, height = 76] of row) {
        const y = rowY + (height - 76) / 2;
        const radius = Math.max(width, height) * 0.05;
        keys.set(code, { x, y, width, height, radius });
      }
    }

    function roundMark({ x, y, radius }) {
      return `M ${x + radius} ${y} A ${radius} ${radius} 0 0 1 ${x - radius} ${y} ` +
        `A ${radius} ${radius} 0 0 1 ${x + radius} ${y} Z`;
    }

    function taperedMark(from, to) {
      const dx = to.x - from.x;
      const dy = to.y - from.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= Math.abs(from.radius - to.radius)) return roundMark(to);

      // Use the outside tangents of the two round marks for a smooth join.
      const slope = (from.radius - to.radius) / distance;
      const normal = Math.sqrt(1 - slope * slope);
      const alongX = dx * slope / distance;
      const alongY = dy * slope / distance;
      const acrossX = -dy * normal / distance;
      const acrossY = dx * normal / distance;
      const offset = (point, side) => {
        const x = point.x + point.radius * (alongX + side * acrossX);
        const y = point.y + point.radius * (alongY + side * acrossY);
        return `${x.toFixed(3)} ${y.toFixed(3)}`;
      };
      const startArc = slope > 0 ? 1 : 0;
      const endArc = slope < 0 ? 1 : 0;
      return `M ${offset(from, 1)} ` +
        `A ${from.radius} ${from.radius} 0 ${startArc} 1 ${offset(from, -1)} ` +
        `L ${offset(to, -1)} A ${to.radius} ${to.radius} 0 ${endArc} 1 ${offset(to, 1)} Z`;
    }

    function addCross(parent, { x, y }, className, arm = 10) {
      const cross = document.createElementNS(parent.namespaceURI, 'path');
      cross.setAttribute('class', className);
      cross.setAttribute('d', `M ${x - arm} ${y - arm} L ${x + arm} ${y + arm} ` +
        `M ${x + arm} ${y - arm} L ${x - arm} ${y + arm}`);
      parent.append(cross);
    }

    function drawGuides(keycaps, crosses, useKeySizedCrosses = false) {
      for (const [code, { x, y, width, height }] of keys) {
        const keycap = document.createElementNS(keycaps.namespaceURI, 'rect');
        keycap.setAttribute('x', x - width / 2);
        keycap.setAttribute('y', y - height / 2);
        keycap.setAttribute('width', width);
        keycap.setAttribute('height', height);
        keycap.setAttribute('rx', 8);
        keycaps.append(keycap);
        if (blockedKeys.has(code)) {
          if (useKeySizedCrosses) {
            addCross(crosses, { x, y }, 'typewriter-cross', Math.min(width, height) / 4);
          } else {
            addCross(crosses, { x, y }, 'drawing-cross');
          }
        }
      }
    }

    window.keyboardGeometry = { keys, blockedKeys, addCross, drawGuides, roundMark, taperedMark };
})();
