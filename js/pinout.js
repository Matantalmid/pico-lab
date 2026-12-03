/* Draws the Pico 2 board with its 40 header pins.
   Used full-size on the pinout page and compact (with highlighted pins)
   on component pages. */
(function (P) {
  'use strict';

  var TAG_ORDER = ['adc', 'i2c', 'spi', 'uart', 'pwm'];

  function tagsFor(pin) {
    if (pin.kind !== 'gpio') return [];
    var out = [];
    TAG_ORDER.forEach(function (type) {
      pin.funcs.forEach(function (f) {
        if (f.type === type && !f.minor) out.push(f);
      });
    });
    return out;
  }

  /* The top of the board, drawn after a real Pico 2: the micro-USB socket, the LED, the BOOTSEL button,
     the power converter with its coil, the flash memory chip, the crystal, the RP2350 with its legs,
     the gold half-holes along the edges, the four mounting holes and the three debug pads.
     The drawing is 152 wide and 614 high, the size of the board at full width (pin rows are 28 apart,
     the first one centred at y = 54). Positions are for explanation, not to scale. */
  var ART = null;
  function boardArt() {
    if (ART) return ART;
    var s = '', i, k;
    function r(x, y, w, h, fill, rx, extra) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (rx == null ? 1 : rx) + '" fill="' + fill + '"' + (extra || '') + '/>'; }
    function c(x, y, rad, fill, extra) { return '<circle cx="' + x + '" cy="' + y + '" r="' + rad + '" fill="' + fill + '"' + (extra || '') + '/>'; }
    function t(x, y, str, size, fill, extra) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="ui-monospace,Consolas,monospace" font-weight="700" font-size="' + size + '" fill="' + (fill || 'rgba(255,255,255,.8)') + '"' + (extra || '') + '>' + str + '</text>'; }
    function cap(x, y, w, h, body) { return r(x, y, w, h, '#b9bec3', 0.8) + r(x + w * 0.22, y, w * 0.56, h, body || '#b08d57', 0); }      // a small surface-mount part: two metal ends

    s += '<defs>' +
      '<linearGradient id="pb-metal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef0f2"/><stop offset=".5" stop-color="#c3c8cd"/><stop offset="1" stop-color="#9aa1a8"/></linearGradient>' +
      '<linearGradient id="pb-chip" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#34393d"/><stop offset="1" stop-color="#14171a"/></linearGradient>' +
      '<linearGradient id="pb-sheen" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".08"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient>' +
      '</defs>';
    s += r(0, 0, 152, 614, 'url(#pb-sheen)', 10);
    /* copper tracks under the green mask, from the chip out to the pins */
    var tracks = '';
    for (i = 0; i < 20; i++) {
      var py = 54 + i * 28, cy = 214 + i * 2.6;
      if (i < 4 || (i > 6 && i < 12) || i > 14) {
        tracks += 'M25 ' + py + ' H' + (34 + (i % 3) * 3) + ' L' + (40 + (i % 3) * 3) + ' ' + (py + (cy > py ? 6 : -6)) + ' V' + (cy + (cy > py ? -14 : 14)) + ' L46 ' + cy + ' ';
        tracks += 'M127 ' + py + ' H' + (118 - (i % 3) * 3) + ' L' + (112 - (i % 3) * 3) + ' ' + (py + (cy > py ? 6 : -6)) + ' V' + (cy + (cy > py ? -14 : 14)) + ' L106 ' + cy + ' ';
      }
    }
    s += '<path d="' + tracks + '" fill="none" stroke="#fff" stroke-opacity=".07" stroke-width="1.3" stroke-linejoin="round"/>';
    /* the gold half-holes on both edges, one per pin, and the four mounting holes */
    for (i = 0; i < 20; i++) s += r(0, 48 + i * 28, 14, 12, '#c9a23a', 0) + r(138, 48 + i * 28, 14, 12, '#c9a23a', 0) + c(0, 54 + i * 28, 3.4, 'var(--bg)') + c(152, 54 + i * 28, 3.4, 'var(--bg)');
    [[30, 22], [122, 22], [30, 600], [122, 600]].forEach(function (h) { s += c(h[0], h[1], 5.6, 'var(--bg)', ' stroke="rgba(0,0,0,.35)" stroke-width="1.2"'); });

    /* micro-USB socket: a metal shell that hangs over the edge */
    s += r(52, -10, 48, 40, 'url(#pb-metal)', 3, ' stroke="#7d848b" stroke-width="1"') +
      r(57, -6, 38, 7, '#3a3f44', 2) + r(62, -4, 28, 3, '#15181a', 1) +
      '<path d="M58 8 H94 M58 14 H94" stroke="#8d949b" stroke-width=".8"/>' + c(60, 24, 2, '#7d848b') + c(92, 24, 2, '#7d848b') +
      r(46, 4, 7, 12, '#b9bec3', 1, ' stroke="#7d848b" stroke-width=".7"') + r(99, 4, 7, 12, '#b9bec3', 1, ' stroke="#7d848b" stroke-width=".7"') +
      t(76, 22, 'USB', 7, '#4b5258');
    /* LED, with its glow */
    s += c(36, 53, 9, '#7dff9e', ' opacity=".28"') + r(31, 50, 10, 6, '#e9ffe9', 1, ' stroke="#9aa1a8" stroke-width=".6"') + r(33, 51, 6, 4, '#7dff9e', 0.6) + t(36, 67, 'LED', 6.5);
    /* small parts beside the socket */
    s += cap(104, 40, 10, 5) + cap(104, 49, 10, 5, '#23282c') + cap(44, 38, 5, 9) ;
    /* BOOTSEL: a metal can with a round cream button */
    s += r(46, 76, 28, 28, 'url(#pb-metal)', 3, ' stroke="#7d848b" stroke-width="1"') + c(60, 90, 8.5, '#f3ead7', ' stroke="#b9ae96" stroke-width="1"') + c(58, 88, 3, '#fffaf0', ' opacity=".8"') +
      t(60, 114, 'BOOTSEL', 6.5);
    /* the power converter: a small black chip and its coil */
    s += r(90, 74, 16, 13, 'url(#pb-chip)', 1.2);
    for (k = 0; k < 3; k++) s += r(88, 76 + k * 4, 2.4, 2, '#c3c8cd', 0) + r(105.6, 76 + k * 4, 2.4, 2, '#c3c8cd', 0);
    s += r(88, 94, 22, 20, '#3d4348', 2.5, ' stroke="#22272b" stroke-width="1"') + c(99, 104, 6, '#2b3034') + t(99, 106.5, '2R2', 5, '#aab1b7');
    /* flash memory: an 8-leg chip */
    for (k = 0; k < 4; k++) s += r(52, 134 + k * 5.5, 5, 3, '#c3c8cd', 0) + r(95, 134 + k * 5.5, 5, 3, '#c3c8cd', 0);
    s += r(57, 130, 38, 26, 'url(#pb-chip)', 1.5) + c(62, 135, 1.5, '#596168') + t(77, 146, 'FLASH', 6, '#9aa3a8') + t(77, 153, '4MB', 5, '#737c82');
    /* the crystal and its two capacitors */
    s += r(36, 172, 26, 15, 'url(#pb-metal)', 3, ' stroke="#7d848b" stroke-width=".8"') + t(49, 182.5, '12.000', 5.2, '#4b5258') + cap(66, 172, 9, 5) + cap(66, 181, 9, 5);
    s += cap(92, 170, 10, 5) + cap(106, 170, 10, 5, '#23282c') + cap(92, 180, 10, 5, '#23282c');
    /* the RP2350: a square chip with legs on all four sides */
    for (k = 0; k < 13; k++) {
      s += r(48.5 + k * 4.4, 199, 2.2, 5, '#c3c8cd', 0) + r(48.5 + k * 4.4, 268, 2.2, 5, '#c3c8cd', 0) + r(39, 208.5 + k * 4.4, 5, 2.2, '#c3c8cd', 0) + r(108, 208.5 + k * 4.4, 5, 2.2, '#c3c8cd', 0);
    }
    s += r(43, 203, 66, 66, 'url(#pb-chip)', 2.5, ' stroke="#0b0d0e" stroke-width="1"') + c(50, 210, 2, '#596168') +
      t(76, 234, 'RP2350', 10, '#d7dde1') + t(76, 246, 'A2 · ARM + RISC-V', 4.6, '#8d969c') + t(76, 255, 'Raspberry Pi', 5, '#737c82');
    /* capacitors round the chip */
    s += cap(32, 284, 5, 9) + cap(114, 284, 5, 9) + cap(50, 282, 10, 5) + cap(64, 282, 10, 5, '#23282c') + cap(92, 282, 10, 5) + cap(30, 196, 5, 9) + cap(116, 196, 5, 9);
    /* the debug pads at the far end */
    s += t(76, 560, 'DEBUG', 6.5) + '<path d="M50 565 H102" stroke="#fff" stroke-opacity=".5" stroke-width=".8"/>';
    [['SWCLK', 54], ['GND', 76], ['SWDIO', 98]].forEach(function (d) { s += c(d[1], 578, 6, '#d9b44a', ' stroke="#8a6d1d" stroke-width="1"') + c(d[1], 578, 2.2, 'var(--bg)') + t(d[1], 593, d[0], 4.6); });
    /* pin 1 and the 3V3 / GND corners are marked on a real board too */
    s += t(31, 44, '1', 6, 'rgba(255,255,255,.7)') + t(121, 44, '40', 6, 'rgba(255,255,255,.7)');
    ART = '<svg class="pcb-art" viewBox="0 0 152 614" preserveAspectRatio="none" aria-hidden="true" focusable="false">' + s + '</svg>';
    return ART;
  }

  /* opts: { filter, selected, highlight: {num: label}, onSelect(pin) } */
  P.renderBoard = function (container, opts) {
    opts = opts || {};
    var compact = !!opts.highlight;
    var board = document.createElement('div');
    board.className = 'board' + (compact ? ' compact' : '');

    var pcb = document.createElement('div');
    pcb.className = 'pcb';
    pcb.innerHTML = boardArt() + '<div class="silk">Raspberry Pi<br>Pico 2<small>3.3V LOGIC</small></div>';
    board.appendChild(pcb);

    var labEls = {}, padEls = {};

    function makePin(pin, side, row) {
      var lab = document.createElement('button');
      lab.type = 'button';
      lab.className = 'pin-lab ' + side;
      lab.style.gridRow = String(row);
      lab.dataset.num = pin.num;
      lab.setAttribute('aria-label', P.s('pin') + ' ' + pin.num + ': ' + pin.label);

      var name = '<span class="pin-name k-' + pin.kind + '">' + P.esc(pin.label) + '</span>';
      var extras = '';
      if (compact) {
        var hl = opts.highlight[pin.num];
        if (hl) extras = '<span class="hl-label">' + P.esc(hl) + '</span>';
      } else {
        var tags = tagsFor(pin);
        if (side === 'left') tags = tags.slice().reverse();
        extras = tags.map(function (f) {
          return '<span class="tag t-' + f.type + '" data-type="' + f.type + '">' + P.esc(f.label) + '</span>';
        }).join('');
      }
      lab.innerHTML = side === 'left' ? extras + name : name + extras;

      var pad = document.createElement('button');
      pad.type = 'button';
      pad.tabIndex = -1;
      pad.className = 'pad' + (pin.num === 1 ? ' sq' : '');
      pad.style.gridRow = String(row);
      pad.style.gridColumn = side === 'left' ? '2' : '4';
      pad.textContent = pin.num;
      pad.dataset.num = pin.num;

      if (compact) {
        var on = !!opts.highlight[pin.num];
        lab.classList.toggle('hl', on); pad.classList.toggle('hl', on);
        lab.classList.toggle('dim', !on); pad.classList.toggle('dim', !on);
      }

      board.appendChild(lab);
      board.appendChild(pad);
      labEls[pin.num] = lab;
      padEls[pin.num] = pad;
    }

    for (var i = 0; i < 20; i++) {
      makePin(P.pinByNum(i + 1), 'left', i + 2);
      makePin(P.pinByNum(40 - i), 'right', i + 2);
    }

    board.addEventListener('click', function (e) {
      var el = e.target.closest('[data-num]');
      if (!el) return;
      var pin = P.pinByNum(parseInt(el.dataset.num, 10));
      api.select(pin.num);
      if (opts.onSelect) opts.onSelect(pin);
    });

    var api = {
      el: board,
      setFilter: function (filter) {
        if (compact) return;
        var active = filter && filter !== 'all';
        board.classList.toggle('filtered', !!active);
        P.pins.forEach(function (pin) {
          var match = P.pinMatches(pin, filter);
          labEls[pin.num].classList.toggle('dim', !match);
          padEls[pin.num].classList.toggle('dim', !match);
          labEls[pin.num].querySelectorAll('.tag').forEach(function (t) {
            var keep = !active || filter === 'gpio' || filter === 'power' || t.dataset.type === filter;
            t.classList.toggle('off', !keep);
          });
        });
      },
      select: function (num) {
        Object.keys(labEls).forEach(function (k) {
          var on = String(num) === k;
          labEls[k].classList.toggle('sel', on);
          padEls[k].classList.toggle('sel', on);
        });
      }
    };

    var scroll = document.createElement('div');
    scroll.className = 'board-scroll';
    scroll.appendChild(board);
    container.appendChild(scroll);

    api.setFilter(opts.filter || 'all');
    if (opts.selected) api.select(opts.selected);
    return api;
  };

  /* Nearest header GP pin offering a given function (e.g. the SCL partner of an SDA pin). */
  P.findPartner = function (fromGp, type, bus, role) {
    var best = null, bestDist = 999;
    P.pins.forEach(function (pin) {
      if (pin.kind !== 'gpio' || pin.gp === fromGp) return;
      var ok = pin.funcs.some(function (f) { return f.type === type && f.bus === bus && f.role === role; });
      if (!ok) return;
      var d = Math.abs(pin.gp - fromGp);
      if (d < bestDist) { best = pin; bestDist = d; }
    });
    return best;
  };
})(window.PICO);
