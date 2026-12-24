/* The robot page: the free-build workshop (robot-free.js), full screen.
   The 3D library (three.js) is loaded only when this page is opened:
   from the web, or from js/vendor/three.min.js when there is no connection. */
(function (P) {
  'use strict';
  var THREE_URLS = ['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js', 'js/vendor/three.min.js'];

  var threeWaiters = null;
  function loadThree(cb) {
    if (window.THREE) return cb(true);
    if (threeWaiters) return threeWaiters.push(cb);
    threeWaiters = [cb];
    var i = 0;
    (function attempt() {
      if (i >= THREE_URLS.length) { var w = threeWaiters; threeWaiters = null; return w.forEach(function (f) { f(false); }); }
      var s = document.createElement('script');
      s.src = THREE_URLS[i++];
      s.onload = function () { var w = threeWaiters; threeWaiters = null; w.forEach(function (f) { f(!!window.THREE); }); };
      s.onerror = function () { s.remove(); attempt(); };
      document.head.appendChild(s);
    })();
  }

  /* the detailed models of the parts: a larger file, so it is loaded only here. Without it the simple shapes are drawn */
  function loadAll(cb) {
    loadThree(function (ok) {
      if (!ok || P.robotMeshes) return cb(ok);
      var s = document.createElement('script');
      s.src = 'js/robot-meshes.js';
      s.onload = s.onerror = function () { cb(ok); };
      document.head.appendChild(s);
    });
  }

  P.viewRobot = function (app) {
    app.className = 'page';
    document.body.classList.add('rf-full');          // the workshop takes the whole screen, with no page scrolling
    app.innerHTML = '<div id="rb-root" class="rf-root"></div>';
    P.viewRobotFree(document.getElementById('rb-root'), loadAll);
  };
})(window.PICO);
