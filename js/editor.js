/* Write your own code. Every code block on the site (P.h.codeBlock) has an
   Edit button that turns it into an editor in place. The Run and Copy buttons
   keep working, on the edited text, because they read the block's
   data-code, which the editor keeps up to date.

   Edits are saved as drafts in localStorage under 'pico.code' (account.js
   syncs it to the signed-in user), keyed by page and block number, and come
   back when the page is opened again. A block made with {edit: true} opens
   as an editor straight away (the "your own code" box in lessons). */
(function (P) {
  'use strict';
  var T = P.t, esc = P.esc;
  var B = function (he, en) { return { he: he, en: en }; };
  var KEY = 'pico.code';

  var L = {
    edit: B('✎ ערכו', '✎ Edit'),
    reset: B('↺ חזרה למקור', '↺ Back to the original'),
    clear: B('נקו', 'Clear'),
    save: B('⬇ שמרו כקובץ', '⬇ Save as a file'),
    mine: B('זו הגרסה שלכם. היא נשמרת אוטומטית.', 'This is your version. It is saved automatically.'),
    keys: B('המקש Tab מזיח שורה פנימה, הצירוף Shift+Tab מחזיר אותה החוצה, והצירוף Ctrl+Enter מריץ את הקוד על הלוח.', 'Tab indents a line, Shift+Tab un-indents it, and Ctrl+Enter runs it on the board.'),
    confirmReset: B('למחוק את השינויים שלכם ולחזור לקוד המקורי?', 'Delete your changes and go back to the original code?'),
    label: B('עורך קוד', 'Code editor')
  };

  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function store(o) { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch (e) { /* storage full or blocked */ } }

  /* the draft key: the page, plus which code block it is on that page */
  function keyOf(block) {
    var app = document.getElementById('app');
    var all = Array.prototype.slice.call(app.querySelectorAll('.code'));
    var page = location.hash.replace(/^#/, '') || '/';
    return page + '#' + all.indexOf(block);
  }

  function paint(ed) {
    var text = ed.ta.value;
    ed.pre.innerHTML = text.split('\n').map(function (l) { return P.h.highlight(l); }).join('\n') + '\n ';
  }

  function changed(block, ed) {
    block.dataset.code = ed.ta.value;
    paint(ed);
    var all = load(), k = keyOf(block);
    if (ed.ta.value === block.dataset.orig) delete all[k]; else all[k] = ed.ta.value;
    store(all);
    ed.note.hidden = !(k in all);
  }

  /* text editing helpers: indent with spaces, as Python wants */
  function lineStart(v, i) { return v.lastIndexOf('\n', i - 1) + 1; }
  function onKey(e, block, ed) {
    var ta = ed.ta, v = ta.value, s = ta.selectionStart, en = ta.selectionEnd;
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      var run = block.querySelector('.run');
      if (run) run.click();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      var a = lineStart(v, s), lines = v.slice(a, en).split('\n'), out;
      if (e.shiftKey) out = lines.map(function (l) { return l.replace(/^ {1,4}/, ''); });
      else if (s === en) { insert(ta, '    '); changed(block, ed); return; }
      else out = lines.map(function (l) { return '    ' + l; });
      var joined = out.join('\n');
      ta.setSelectionRange(a, en);
      insert(ta, joined);
      ta.setSelectionRange(a, a + joined.length);
      changed(block, ed);
      return;
    }
    if (e.key === 'Enter' && !e.shiftKey && s === en) {
      e.preventDefault();
      var line = v.slice(lineStart(v, s), s), ind = /^ */.exec(line)[0];
      if (/:\s*(#.*)?$/.test(line)) ind += '    ';
      insert(ta, '\n' + ind);
      changed(block, ed);
    }
  }
  /* insertText keeps the browser's own undo (Ctrl+Z) working */
  function insert(ta, text) {
    ta.focus();
    if (!document.execCommand || !document.execCommand('insertText', false, text)) ta.setRangeText(text, ta.selectionStart, ta.selectionEnd, 'end');
  }

  function open(block, text, focus) {
    if (block.classList.contains('editing')) return;
    if (!block.dataset.orig) block.dataset.orig = block.dataset.code;
    block.classList.add('editing');
    var wrap = document.createElement('div');
    wrap.className = 'ed';
    wrap.innerHTML = '<pre aria-hidden="true"></pre><textarea spellcheck="false" autocapitalize="off" autocomplete="off" wrap="off" dir="ltr" aria-label="' + esc(T(L.label)) + '"></textarea>';
    var old = block.querySelector('pre');
    old.hidden = true;
    old.parentNode.insertBefore(wrap, old.nextSibling);
    var bar = document.createElement('div');
    bar.className = 'ed-bar';
    bar.innerHTML = '<span class="ed-note">' + T(L.mine) + '</span><span class="ed-keys">' + T(L.keys) + '</span><span class="ed-sp"></span>' +
      '<button type="button" class="ed-reset">' + T(block.dataset.orig.trim() ? L.reset : L.clear) + '</button><button type="button" class="ed-save">' + T(L.save) + '</button>';
    wrap.parentNode.insertBefore(bar, wrap.nextSibling);
    var ed = { ta: wrap.querySelector('textarea'), pre: wrap.querySelector('pre'), note: bar.querySelector('.ed-note') };
    ed.ta.value = text != null ? text : block.dataset.code;
    block._ed = ed;
    changed(block, ed);
    ed.ta.addEventListener('input', function () { changed(block, ed); });
    ed.ta.addEventListener('keydown', function (e) { onKey(e, block, ed); });
    bar.querySelector('.ed-reset').addEventListener('click', function () {
      if (ed.ta.value !== block.dataset.orig && !window.confirm(T(L.confirmReset))) return;
      ed.ta.value = block.dataset.orig;
      changed(block, ed);
    });
    bar.querySelector('.ed-save').addEventListener('click', function () {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([ed.ta.value.replace(/\n?$/, '\n')], { type: 'text/x-python' }));
      a.download = 'main.py'; document.body.appendChild(a); a.click(); a.remove();
    });
    var btn = block.querySelector('.code-btns .edit');
    if (btn) btn.hidden = true;
    if (focus) ed.ta.focus();
  }

  /* drafts come back, and {edit:true} blocks open, whenever blocks appear */
  function restore() {
    var app = document.getElementById('app');
    if (!app) return;
    var all = load();
    app.querySelectorAll('.code').forEach(function (b) {
      if (b.classList.contains('editing')) return;
      var k = keyOf(b);
      if (k in all) open(b, all[k]);
      else if (b.hasAttribute('data-edit-open')) open(b);
    });
  }
  var queued = false;
  function soon() { if (!queued) { queued = true; setTimeout(function () { queued = false; restore(); }, 0); } }

  document.addEventListener('click', function (e) {
    var b = e.target.closest('.code .edit');
    if (b) open(b.closest('.code'), null, true);
  });
  document.addEventListener('DOMContentLoaded', function () {
    var app = document.getElementById('app');
    /* typing repaints the editor itself: those changes are not new blocks */
    if (app) new MutationObserver(function (recs) {
      if (recs.some(function (r) { return !(r.target.closest && r.target.closest('.ed, .ed-bar')); })) soon();
    }).observe(app, { childList: true, subtree: true });
    soon();
  });
  window.addEventListener('hashchange', soon);

  P.editor = { open: open, restore: restore, label: function () { return T(L.edit); } };
})(window.PICO);
