/*
  Seasonal effect for any website. No dependencies.

  Use it one of two ways, both placed just before the closing body tag:
    1. Save this file and load it with a script tag whose src is "seasonal-effect.js"
    2. Paste the whole file inside a script tag

  Edit CONFIG only. The effect switches itself on and off by date, so you never
  have to remember to remove it. It stays off for visitors who have "reduce motion" on.
*/
(function () {
  var CONFIG = {
    effect: 'snow',   // 'snow' | 'hearts' | 'confetti'
    start: '12-01',   // MM-DD the effect turns on
    end: '01-06',     // MM-DD the effect turns off (may run past new year)
    density: 1,       // 0.5 = lighter, 1 = normal, 2 = heavier
    zIndex: 60,       // raise it if the effect shows behind your header or popups
    forceOn: false    // true = ignore the dates (use while testing)
  };

  var PRESETS = {
    snow: {
      shape: 'circle', colors: ['#ffffff'], size: [1.6, 4.4], fall: [0.6, 1.6],
      drift: [0.2, 0.8], alpha: 0.95, outline: 'rgba(74,32,56,0.26)', spin: 0
    },
    hearts: {
      shape: 'heart', colors: ['#e63a6e', '#ff7aa2', '#c2185b'], size: [5, 10], fall: [0.5, 1.2],
      drift: [0.2, 0.7], alpha: 0.85, outline: null, spin: 0
    },
    confetti: {
      shape: 'rect', colors: ['#f94144', '#f9c74f', '#90be6d', '#43aa8b', '#577590', '#f8961e'],
      size: [4, 8], fall: [1, 2.2], drift: [0.3, 1.1], alpha: 0.95, outline: null, spin: 0.08
    }
  };

  var P = PRESETS[CONFIG.effect];
  if (!P) return;

  // Date window, compared as MM-DD strings.
  var d = new Date();
  var md = ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2);
  var inWindow = CONFIG.start <= CONFIG.end
    ? (md >= CONFIG.start && md <= CONFIG.end)
    : (md >= CONFIG.start || md <= CONFIG.end);
  if (!CONFIG.forceOn && !inWindow) return;

  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;pointer-events:none;z-index:' + CONFIG.zIndex;
  document.body.appendChild(cv);
  var ctx = cv.getContext('2d');
  var W = 0, H = 0, parts = [], last = 0;

  function rand(a, b) { return a + Math.random() * (b - a); }

  function make(anywhere) {
    return {
      x: rand(0, W),
      y: anywhere ? rand(0, H) : rand(-30, -4),
      r: rand(P.size[0], P.size[1]),
      vy: rand(P.fall[0], P.fall[1]),
      sw: rand(P.drift[0], P.drift[1]),
      ph: rand(0, 6.28),
      rot: rand(0, 6.28),
      vr: P.spin ? rand(-P.spin, P.spin) : 0,
      c: P.colors[Math.floor(Math.random() * P.colors.length)]
    };
  }

  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    cv.width = W * dpr;
    cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var want = Math.min(140, Math.round(W / 10 * CONFIG.density * (W < 600 ? 0.7 : 1)));
    while (parts.length < want) parts.push(make(true));
    if (parts.length > want) parts.length = want;
  }

  function heart(x, y, s) {
    ctx.beginPath();
    ctx.moveTo(x, y + s * 0.3);
    ctx.bezierCurveTo(x, y - s * 0.3, x - s, y - s * 0.3, x - s, y + s * 0.3);
    ctx.bezierCurveTo(x - s, y + s * 0.8, x, y + s * 1.1, x, y + s * 1.4);
    ctx.bezierCurveTo(x, y + s * 1.1, x + s, y + s * 0.8, x + s, y + s * 0.3);
    ctx.bezierCurveTo(x + s, y - s * 0.3, x, y - s * 0.3, x, y + s * 0.3);
    ctx.fill();
  }

  function frame(t) {
    var dt = Math.min(t - last, 50);
    last = t;
    var k = dt / 16.7;
    ctx.clearRect(0, 0, W, H);
    ctx.globalAlpha = P.alpha;

    var i, p;
    for (i = 0; i < parts.length; i++) {
      p = parts[i];
      p.ph += 0.012 * k;
      p.y += p.vy * k;
      p.x += Math.sin(p.ph) * p.sw * k;
      p.rot += p.vr * k;
      if (p.y > H + 12) { parts[i] = make(false); }
      else if (p.x > W + 12) { p.x = -12; }
      else if (p.x < -12) { p.x = W + 12; }
    }

    if (P.shape === 'circle') {
      // Batched paths keep this cheap on low-end phones.
      if (P.outline) {
        // Soft tinted rim so white flakes still show on light backgrounds.
        ctx.fillStyle = P.outline;
        ctx.beginPath();
        for (i = 0; i < parts.length; i++) {
          p = parts[i];
          ctx.moveTo(p.x + p.r + 1.2, p.y);
          ctx.arc(p.x, p.y, p.r + 1.2, 0, 6.2832);
        }
        ctx.fill();
      }
      ctx.fillStyle = P.colors[0];
      ctx.beginPath();
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        ctx.moveTo(p.x + p.r, p.y);
        ctx.arc(p.x, p.y, p.r, 0, 6.2832);
      }
      ctx.fill();
    } else {
      for (i = 0; i < parts.length; i++) {
        p = parts[i];
        ctx.fillStyle = p.c;
        if (P.shape === 'heart') {
          heart(p.x, p.y, p.r * 0.6);
        } else {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r);
          ctx.restore();
        }
      }
    }
    requestAnimationFrame(frame);
  }

  resize();
  window.addEventListener('resize', resize);
  requestAnimationFrame(function (t) { last = t; frame(t); });
})();
