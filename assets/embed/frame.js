/* Runs inside a calculator embed: tells the host page how tall the calculator is, so the
   resize script in the embed snippet (site/embed-calculator.html) can size the iframe. */
(function () {
  "use strict";
  if (window.parent === window) return;
  var last = 0;
  function send() {
    var h = Math.ceil(document.documentElement.getBoundingClientRect().height);
    if (Math.abs(h - last) < 2) return;
    last = h;
    window.parent.postMessage({ mintwaveEmbed: 1, height: h }, "*");
  }
  if (window.ResizeObserver) new ResizeObserver(send).observe(document.documentElement);
  window.addEventListener("load", send);
  window.addEventListener("resize", send);
  setTimeout(send, 300);
})();
