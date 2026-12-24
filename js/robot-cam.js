/* The robot workshop: the orbit camera of the 3D editor (robot-builder.js).
   The camera sits on a sphere around `target`: `th` is the angle around the
   upright axis, `ph` the angle down from straight above, `r` the distance.
   - orbit / pan / zoom move it at once (a drag must follow the pointer);
   - animateTo glides to a new view, so a jump never loses the student;
   - zoomAt keeps the point under the pointer where it is;
   - the view is kept in sessionStorage, so a language switch or a reload
     comes back to the same view. Nothing here is saved with the design. */
(function (P) {
  'use strict';

  /* opts: target [x,y,z], th, ph, r, phMin, phMax, rMin, rMax, key (sessionStorage), onPlace(orb) */
  P.robotCam = function (THREE, cam, opts) {
    var o = opts || {};
    var lim = { yMin: 0, phMin: o.phMin === undefined ? 0.02 : o.phMin, phMax: o.phMax === undefined ? 2.3 : o.phMax, rMin: o.rMin || 60, rMax: o.rMax || 1200 };
    var t0 = o.target || [0, 36, 0];
    var target = new THREE.Vector3(t0[0], t0[1], t0[2]), orb = { th: o.th === undefined ? 0.9 : o.th, ph: o.ph === undefined ? 1.18 : o.ph, r: o.r || 300 };
    var anim = null, saveT = 0;
    var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    function clampR(r) { return Math.max(lim.rMin, Math.min(lim.rMax, r)); }
    function clampPh(ph) { return Math.max(lim.phMin, Math.min(lim.phMax, ph)); }
    function state() { return { t: [target.x, target.y, target.z], th: orb.th, ph: orb.ph, r: orb.r }; }
    function set(s) {
      if (s.t) target.set(s.t[0], Math.max(lim.yMin, s.t[1]), s.t[2]);
      if (s.th !== undefined) orb.th = s.th;
      if (s.ph !== undefined) orb.ph = clampPh(s.ph);
      if (s.r !== undefined) orb.r = clampR(s.r);
    }
    function save() {
      saveT = 0;
      if (!o.key) return;
      try { sessionStorage.setItem(o.key, JSON.stringify(state())); } catch (e) { /* ignore */ }
    }
    function place() {
      cam.position.set(target.x + orb.r * Math.sin(orb.ph) * Math.sin(orb.th), target.y + orb.r * Math.cos(orb.ph), target.z + orb.r * Math.sin(orb.ph) * Math.cos(orb.th));
      cam.lookAt(target); cam.updateMatrixWorld();
      if (o.onPlace) o.onPlace(orb);
      if (o.key && !saveT) saveT = setTimeout(save, 400);
    }
    function jump(s) { anim = null; set(s); place(); }
    /* glide to a view; the angle takes the short way round */
    function animateTo(s, ms) {
      var from = state(), to = { t: s.t || from.t, th: s.th === undefined ? from.th : s.th, ph: clampPh(s.ph === undefined ? from.ph : s.ph), r: clampR(s.r === undefined ? from.r : s.r) };
      var d = (to.th - from.th) % (2 * Math.PI);
      if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
      to.th = from.th + d;
      if (calm || ms === 0) return jump(to);
      anim = { from: from, to: to, start: performance.now(), ms: ms || 320 };
    }
    /* one step of a glide; true while the camera is still moving */
    function tick(now) {
      if (!anim) return false;
      var k = Math.min(1, (now - anim.start) / anim.ms), e = 1 - Math.pow(1 - k, 3), a = anim.from, b = anim.to;
      set({ t: [a.t[0] + (b.t[0] - a.t[0]) * e, a.t[1] + (b.t[1] - a.t[1]) * e, a.t[2] + (b.t[2] - a.t[2]) * e], th: a.th + (b.th - a.th) * e, ph: a.ph + (b.ph - a.ph) * e, r: a.r + (b.r - a.r) * e });
      if (k >= 1) anim = null;
      place();
      return true;
    }
    /* other limits for another place: inside the workshop the camera stays above the bench and inside the room */
    function limit(phMax, rMax, yMin) { if (lim.phMax === phMax && lim.rMax === rMax) return; lim.phMax = phMax; lim.rMax = rMax; lim.yMin = yMin || 0; if (target.y < lim.yMin) target.y = lim.yMin; if (orb.ph > phMax || orb.r > rMax) jump({ ph: orb.ph, r: orb.r }); }
    function moved(kind) { if (o.onMove) o.onMove(kind); }      // the student moved the view: for the workshop tour
    function orbit(dx, dy) { anim = null; orb.th -= dx * 0.008; orb.ph = clampPh(orb.ph - dy * 0.006); place(); moved('orbit'); }
    function pan(dx, dy) {
      anim = null;
      var k = orb.r * 0.0012, right = new THREE.Vector3().setFromMatrixColumn(cam.matrix, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrix, 1);
      target.addScaledVector(right, -dx * k).addScaledVector(up, dy * k);
      target.y = Math.max(lim.yMin, target.y);
      place();
      moved('pan');
    }
    /* zoom by a factor; with a point, that point stays under the pointer */
    function zoomAt(pt, f) {
      anim = null;
      var r1 = clampR(orb.r * f), k = r1 / orb.r;
      if (pt && k !== 1) { target.set(pt.x + (target.x - pt.x) * k, Math.max(lim.yMin, pt.y + (target.y - pt.y) * k), pt.z + (target.z - pt.z) * k); }
      orb.r = r1; place();
      moved('zoom');
    }
    function zoomBy(f) { animateTo({ r: orb.r * f }, 180); moved('zoom'); }
    /* the view that shows a whole box: its centre, from far enough to see all of it */
    function boxView(lo, hi, rLo, rHi) {
      return { t: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2], r: Math.max(rLo || 150, Math.min(rHi || 900, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) * 1.9)) };
    }
    /* the two ground directions as the student sees them: [axis, sign] of "to the right" and "away" */
    function screenAxes() {
      var rx = Math.cos(orb.th), rz = -Math.sin(orb.th), fx = -Math.sin(orb.th), fz = -Math.cos(orb.th);
      function main(x, z) { return Math.abs(x) >= Math.abs(z) ? [0, x < 0 ? -1 : 1] : [2, z < 0 ? -1 : 1]; }
      var right = main(rx, rz), away = main(fx, fz);
      if (right[0] === away[0]) away = [right[0] === 0 ? 2 : 0, (right[0] === 0 ? fz : fx) < 0 ? -1 : 1];      // at 45° both lean the same way: keep them apart
      return { right: right, away: away };
    }
    /* back to the view of the last visit in this tab; false when there is none */
    function restore() {
      if (!o.key) return false;
      try {
        var s = JSON.parse(sessionStorage.getItem(o.key));
        if (s && s.t && s.t.length === 3 && [s.t[0], s.t[1], s.t[2], s.th, s.ph, s.r].every(function (v) { return typeof v === 'number' && isFinite(v); })) { jump(s); return true; }
      } catch (e) { /* ignore */ }
      return false;
    }

    return { target: target, orb: orb, place: place, jump: jump, animateTo: animateTo, tick: tick, moving: function () { return !!anim; },
      orbit: orbit, pan: pan, zoomAt: zoomAt, zoomBy: zoomBy, boxView: boxView, screenAxes: screenAxes, restore: restore, state: state, limit: limit };
  };

  /* the fixed views, shared by the view cube, the buttons and the keys */
  P.robotCam.VIEWS = { iso: [0.9, 1.18], front: [Math.PI / 2, 1.5], back: [-Math.PI / 2, 1.5], right: [0, 1.5], left: [Math.PI, 1.5], top: [0, 0.02], under: [0, 2.3] };
})(window.PICO);
