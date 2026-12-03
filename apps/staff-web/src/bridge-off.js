/* API-off bridge, used only by the proof build (dist-proof/). With BR.live false every patched
   place runs the design's own code and sample data, so the page must match
   design/school-app-v2.html pixel for pixel, except where a prototype-only hint was removed. */
(function () {
  'use strict';
  window.BR = {
    live: false,
    act1: function () {
      return false;
    },
    act2: function () {
      return false;
    },
    aNext: function () {
      return false;
    },
    boot: function (render) {
      render();
    },
    pct: function (v) {
      return v + '%';
    },
  };
})();
