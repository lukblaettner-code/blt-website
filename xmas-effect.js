/* ======================================================================
   XMAS-EFFEKT v3  –  dezente Weihnachtsdeko für die ganze Website
   ----------------------------------------------------------------------
   EINBINDEN (in jede HTML-Seite, direkt vor </body>):
       <script src="js/xmas-effect.js" defer></script>

   AUS für ALLE Seiten:   unten bei CONFIG  ->  enabled: false
   TESTEN:                ?xmas=on  oder  ?xmas=off  an die Adresse hängen
   SCHNEEHAUBE:           einem Element  class="xmas-snowcap"  geben
   ====================================================================== */
(function () {
  'use strict';

  /* ====================================================================
     [1] EINSTELLUNGEN  –  hier stellst du alles ein
     ==================================================================== */
  var CONFIG = {
    // --- Allgemein ----------------------------------------------------
    enabled:        true,       // Hauptschalter für alles
    onlyInSeason:   false,      // true = läuft nur im Zeitraum darunter
    seasonStart:    [11, 25],   // [Monat, Tag] = 25. November
    seasonEnd:      [1, 6],     // [Monat, Tag] = 6. Januar
    onlyOnPages:    [],         // z.B. ['/', '/index.html'] = nur dort. Leer = überall
    zIndex:         9999,       // Ebene der Deko (niedriger = Cookie-Banner liegt drüber)

    // --- Schnee -------------------------------------------------------
    snow:           true,
    snowDensity:    1,          // 0.5 = leicht | 1 = normal | 2 = dicht
    wind:           0.25,       // + = nach rechts, - = nach links
    gusts:          true,       // ab und zu eine Windböe
    bokeh:          true,       // große, unscharfe Flocken ganz vorne (Kamera-Look)
    snowGround:     true,       // Schneedecke wächst langsam am unteren Rand
    snowGroundMax:  26,         // maximale Höhe der Schneedecke in Pixel
    snowCaps:       true,       // Schneehauben auf Elementen mit class="xmas-snowcap"

    // --- Deko ---------------------------------------------------------
    lights:         true,       // Lichterkette am oberen Rand
    lightColors:    'warm',     // 'warm' = edles Warmweiß | 'bunt' = klassisch bunt
    ornaments:      true,       // schwingende Christbaumkugeln (nur auf großen Bildschirmen)
    ornamentsSide:  'right',    // 'right' oder 'left'
    candyCanes:     3,          // Anzahl fallender Zuckerstangen (0 = aus)
    goldStars:      4,          // Anzahl fallender Goldsterne (0 = aus)
    shootingStars:  true,       // ab und zu eine Sternschnuppe

    // --- Interaktion --------------------------------------------------
    mouseInteraction: true,     // Schnee weicht der Maus aus, Kugeln lassen sich anstupsen
    clickSparkles:  true,       // kleiner Glitzer bei jedem Klick
    scrollEffect:   true,       // Schnee und Kugeln reagieren aufs Scrollen

    // --- Bedienung ----------------------------------------------------
    toggleButton:   true,       // ❄-Knopf: Besucher können die Deko ausschalten
    buttonSide:     'left',     // 'left' oder 'right'
    greeting:       true,       // kurze Begrüßung mit Countdown (1x pro Besuch)

    visibleOnLight: true        // zarte Schatten -> auch auf weißem Hintergrund sichtbar
  };
  /* ============================ [1] ENDE ============================== */


  /* ====================================================================
     [2] STARTPRÜFUNG  –  darf die Deko auf dieser Seite laufen?
     ==================================================================== */
  var STORAGE_KEY = 'xmas-fx';
  var urlMatch = location.search.match(/[?&]xmas=(on|off)/);
  var urlMode = urlMatch ? urlMatch[1] : null;

  function readStore(key, session) {
    try { return (session ? sessionStorage : localStorage).getItem(key); } catch (e) { return null; }
  }
  function writeStore(key, value, session) {
    try { (session ? sessionStorage : localStorage).setItem(key, value); } catch (e) { /* z.B. privater Modus */ }
  }
  function inSeason() {
    var d = new Date(), v = (d.getMonth() + 1) * 100 + d.getDate();
    var s = CONFIG.seasonStart[0] * 100 + CONFIG.seasonStart[1];
    var e = CONFIG.seasonEnd[0] * 100 + CONFIG.seasonEnd[1];
    return s <= e ? (v >= s && v <= e) : (v >= s || v <= e);
  }

  if (urlMode === 'off') return;
  if (urlMode !== 'on') {
    if (!CONFIG.enabled) return;
    if (CONFIG.onlyInSeason && !inSeason()) return;
    if (CONFIG.onlyOnPages.length && CONFIG.onlyOnPages.indexOf(location.pathname) === -1) return;
  }

  // Wer am Gerät "Bewegung reduzieren" eingestellt hat, startet mit AUS (kann per Knopf einschalten)
  var reducedMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  var saved = readStore(STORAGE_KEY);
  var active = urlMode === 'on' ? true : (saved ? saved === 'on' : !reducedMotion);
  /* ============================ [2] ENDE ============================== */


  function init() {

    /* ==================================================================
       [3] HILFSFUNKTIONEN & CSS (nur für Knopf + Begrüßung, eigene Namen)
       ================================================================== */
    function makeCanvas(w, h) {
      var c = document.createElement('canvas');
      c.width = Math.ceil(w); c.height = Math.ceil(h);
      return c;
    }
    function rand(a, b) { return a + Math.random() * (b - a); }
    function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
    function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

    var btnSide = CONFIG.buttonSide === 'right' ? 'right' : 'left';
    var toastSide = btnSide === 'left' ? 'right' : 'left';
    var css = [
      '.xmas-fx-btn{position:fixed;bottom:16px;' + btnSide + ':16px;z-index:' + (CONFIG.zIndex + 1) + ';',
      'width:44px;height:44px;margin:0;padding:0;border-radius:50%;border:1px solid rgba(255,255,255,.55);',
      'background:rgba(18,38,66,.6);color:#fff;font:20px/1 system-ui,sans-serif;cursor:pointer;',
      'display:flex;align-items:center;justify-content:center;',
      '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 4px 14px rgba(0,0,0,.25);',
      'transition:transform .25s,opacity .25s,background .25s}',
      '.xmas-fx-btn:hover{transform:scale(1.08) rotate(30deg)}',
      '.xmas-fx-btn:focus-visible{outline:2px solid #ffd166;outline-offset:3px}',
      '.xmas-fx-btn.is-off{opacity:.5;background:rgba(70,70,70,.5)}',
      '.xmas-fx-btn.is-off::after{content:"";position:absolute;width:26px;height:2px;border-radius:2px;background:#fff;transform:rotate(-45deg)}',
      '.xmas-fx-toast{position:fixed;bottom:16px;' + toastSide + ':16px;z-index:' + (CONFIG.zIndex + 2) + ';',
      'max-width:320px;padding:14px 42px 14px 16px;border-radius:14px;border:1px solid rgba(255,209,102,.45);',
      'background:linear-gradient(135deg,rgba(156,18,32,.95),rgba(98,8,20,.95));color:#fff;',
      'font:14px/1.45 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;box-shadow:0 12px 32px rgba(0,0,0,.3);',
      'opacity:0;transform:translateY(16px);transition:opacity .5s,transform .5s}',
      '.xmas-fx-toast.is-visible{opacity:1;transform:none}',
      '.xmas-fx-toast strong{display:block;font-size:15px;margin-bottom:2px}',
      '.xmas-fx-toast button{position:absolute;top:6px;right:8px;margin:0;padding:4px 6px;border:0;background:none;color:#fff;font-size:18px;line-height:1;cursor:pointer;opacity:.8}',
      '.xmas-fx-toast button:hover{opacity:1}',
      '@media (max-width:480px){.xmas-fx-toast{left:16px;right:16px;bottom:72px;max-width:none}}',
      '@media print{.xmas-fx-btn,.xmas-fx-toast,.xmas-fx-canvas{display:none!important}}'
    ].join('');
    var styleEl = document.createElement('style');
    styleEl.id = 'xmas-fx-style';
    styleEl.textContent = css;
    document.head.appendChild(styleEl);


    /* ==================================================================
       [4] CANVAS  –  die unsichtbare Glasscheibe über der Seite
       ================================================================== */
    var canvas = document.createElement('canvas');
    canvas.className = 'xmas-fx-canvas';
    canvas.setAttribute('aria-hidden', 'true');
    canvas.style.cssText = 'position:fixed;top:0;left:0;width:100%;height:100%;' +
      'pointer-events:none;display:none;z-index:' + CONFIG.zIndex + ';';
    document.body.appendChild(canvas);
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, DPR = 1, isMobile = false;
    var mouse = { x: -9999, y: -9999, vx: 0 };


    /* ==================================================================
       [5] VORLAGEN (Sprites) – werden 1x gemalt und dann nur "gestempelt"
       ================================================================== */
    function hexagon(g, rad) {
      g.beginPath();
      for (var j = 0; j < 6; j++) {
        var a = j * Math.PI / 3, x = Math.sin(a) * rad, y = -Math.cos(a) * rad;
        if (j === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
    }

    // 5a) Schneekristall – 3 Bauarten wie in der Natur
    function makeCrystal() {
      var r = 24, size = (r + 4) * 2, i, k;
      var c = makeCanvas(size, size), g = c.getContext('2d');
      g.translate(size / 2, size / 2);
      g.strokeStyle = 'rgba(255,255,255,0.95)';
      g.fillStyle = 'rgba(255,255,255,0.9)';
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (CONFIG.visibleOnLight) { g.shadowColor = 'rgba(90,125,175,0.55)'; g.shadowBlur = 2; }
      var type = Math.random();

      if (type < 0.55) {                          // Typ A: verzweigter Stern (Dendrit)
        g.lineWidth = 2;
        var ang = Math.PI / 4 + (Math.random() - 0.5) * 0.5;
        var count = 2 + ((Math.random() * 3) | 0), br = [];
        for (k = 0; k < count; k++) {
          var pos = r * (0.25 + 0.6 * k / count);
          br.push({ p: pos, l: (r - pos) * rand(0.35, 0.8) });
        }
        for (i = 0; i < 6; i++) {
          g.save(); g.rotate(i * Math.PI / 3);
          g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r);
          for (k = 0; k < br.length; k++) {
            var bx = Math.sin(ang) * br[k].l, by = Math.cos(ang) * br[k].l;
            g.moveTo(0, -br[k].p); g.lineTo(-bx, -br[k].p - by);
            g.moveTo(0, -br[k].p); g.lineTo(bx, -br[k].p - by);
          }
          g.stroke(); g.restore();
        }
        hexagon(g, r * 0.14); g.fill();
      } else if (type < 0.8) {                    // Typ B: sechseckiges Plättchen
        hexagon(g, r * 0.75); g.globalAlpha = 0.35; g.fill(); g.globalAlpha = 1;
        g.lineWidth = 1.6;
        hexagon(g, r * 0.75); g.stroke();
        hexagon(g, r * 0.4);  g.stroke();
        g.beginPath();
        for (i = 0; i < 6; i++) {
          var a = i * Math.PI / 3;
          g.moveTo(0, 0); g.lineTo(Math.sin(a) * r * 0.75, -Math.cos(a) * r * 0.75);
        }
        g.stroke();
      } else {                                    // Typ C: Stern mit breiten Armen
        for (i = 0; i < 6; i++) {
          g.save(); g.rotate(i * Math.PI / 3);
          g.beginPath();
          g.moveTo(-r * 0.09, 0); g.lineTo(-r * 0.07, -r * 0.8); g.lineTo(0, -r);
          g.lineTo(r * 0.07, -r * 0.8); g.lineTo(r * 0.09, 0); g.closePath(); g.fill();
          g.lineWidth = 1.4; g.beginPath();
          g.moveTo(0, -r * 0.5); g.lineTo(-r * 0.2, -r * 0.68);
          g.moveTo(0, -r * 0.5); g.lineTo(r * 0.2, -r * 0.68);
          g.stroke(); g.restore();
        }
      }
      return c;
    }

    // 5b) Weiche Flocke (Hintergrund + Bokeh)
    function makeSoft() {
      var s = 16, c = makeCanvas(s * 2, s * 2), g = c.getContext('2d');
      var grd = g.createRadialGradient(s, s, 0, s, s, s);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.45, 'rgba(255,255,255,0.85)');
      grd.addColorStop(0.75, CONFIG.visibleOnLight ? 'rgba(185,200,225,0.35)' : 'rgba(255,255,255,0.3)');
      grd.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, s * 2, s * 2);
      return c;
    }

    // 5c) Leuchtender Schein (für Lichter, Sternschnuppe)
    function makeGlow(rgb, size) {
      var c = makeCanvas(size, size), g = c.getContext('2d'), h = size / 2;
      var grd = g.createRadialGradient(h, h, 0, h, h, h);
      grd.addColorStop(0, 'rgba(' + rgb + ',0.9)');
      grd.addColorStop(0.35, 'rgba(' + rgb + ',0.35)');
      grd.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = grd; g.fillRect(0, 0, size, size);
      return c;
    }

    // 5d) Glitzerpunkt (Schneedecke, Klick-Glitzer)
    function makeGlint() {
      var c = makeCanvas(20, 20), g = c.getContext('2d');
      var grd = g.createRadialGradient(10, 10, 0, 10, 10, 10);
      grd.addColorStop(0, 'rgba(255,255,255,1)');
      grd.addColorStop(0.3, 'rgba(200,225,255,0.6)');
      grd.addColorStop(1, 'rgba(200,225,255,0)');
      g.fillStyle = grd; g.fillRect(0, 0, 20, 20);
      g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(10, 1); g.lineTo(10, 19); g.moveTo(1, 10); g.lineTo(19, 10); g.stroke();
      return c;
    }

    // 5e) Goldstern
    function makeStar() {
      var s = 48, c = makeCanvas(s, s), g = c.getContext('2d');
      g.translate(s / 2, s / 2);
      var grd = g.createRadialGradient(-3, -3, 1, 0, 0, 16);
      grd.addColorStop(0, '#fff6c8'); grd.addColorStop(0.5, '#ffd34d'); grd.addColorStop(1, '#d99a00');
      g.beginPath();
      for (var i = 0; i < 10; i++) {
        var rad = i % 2 === 0 ? 16 : 7, a = i * Math.PI / 5;
        var x = Math.sin(a) * rad, y = -Math.cos(a) * rad;
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.closePath();
      g.shadowColor = 'rgba(255,200,60,0.8)'; g.shadowBlur = 6;
      g.fillStyle = grd; g.fill();
      return c;
    }

    // 5f) Zuckerstange
    function makeCandyCane(stripeColor) {
      var h = 80, lw = 12, r = 15, p = 3;
      var c = makeCanvas(2 * r + lw + 2 * p, h + 2 * p), g = c.getContext('2d');
      var hx = p + lw / 2 + r, hy = p + lw / 2 + r;
      function canePath() {
        g.beginPath();
        g.moveTo(hx + r, c.height - p - lw / 2);
        g.lineTo(hx + r, hy);
        g.arc(hx, hy, r, 0, Math.PI, true);
        g.lineTo(hx - r, hy + r * 0.7);
      }
      g.lineCap = 'round'; g.lineJoin = 'round';
      g.lineWidth = lw; g.strokeStyle = '#ffffff';
      canePath(); g.stroke();
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = stripeColor;
      for (var x = 0; x < c.width + c.height; x += lw * 1.4) {
        g.beginPath();
        g.moveTo(x, 0); g.lineTo(x + lw * 0.6, 0);
        g.lineTo(x + lw * 0.6 - c.height, c.height); g.lineTo(x - c.height, c.height);
        g.closePath(); g.fill();
      }
      g.lineWidth = lw * 0.3; g.strokeStyle = 'rgba(0,0,0,0.15)';
      g.save(); g.translate(lw * 0.3, 0); canePath(); g.stroke(); g.restore();
      g.lineWidth = lw * 0.22; g.strokeStyle = 'rgba(255,255,255,0.5)';
      g.save(); g.translate(-lw * 0.22, 0); canePath(); g.stroke(); g.restore();
      g.globalCompositeOperation = 'source-over';
      return c;
    }

    // 5g) Christbaumkugel (doppelte Auflösung = gestochen scharf)
    function makeOrnament(base, light, dark) {
      var R = 18, w = R * 2 + 8, h = R * 2 + 18, cx = w / 2, cy = 14 + R;
      var c = makeCanvas(w * 2, h * 2), g = c.getContext('2d');
      g.scale(2, 2);
      var grd = g.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
      grd.addColorStop(0, light); grd.addColorStop(0.55, base); grd.addColorStop(1, dark);
      g.fillStyle = grd; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(255,215,120,0.55)'; g.lineWidth = 1.5;       // goldenes Band
      g.beginPath(); g.ellipse(cx, cy, R, R * 0.28, 0, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.55)';                              // Glanzlicht
      g.beginPath(); g.ellipse(cx - R * 0.38, cy - R * 0.42, R * 0.22, R * 0.12, -0.6, 0, Math.PI * 2); g.fill();
      var capG = g.createLinearGradient(cx - 6, 0, cx + 6, 0);           // goldene Kappe
      capG.addColorStop(0, '#a07a1c'); capG.addColorStop(0.5, '#f5d77a'); capG.addColorStop(1, '#8a6512');
      g.fillStyle = capG; g.fillRect(cx - 6, 8, 12, 8);
      g.strokeStyle = '#c9a640'; g.lineWidth = 1.5;                       // Öse
      g.beginPath(); g.arc(cx, 6, 3, 0, Math.PI * 2); g.stroke();
      c.cssW = w; c.cssH = h;
      return c;
    }

    // 5h) Glühbirne für die Lichterkette (doppelte Auflösung)
    function makeBulb(rgb) {
      var c = makeCanvas(28, 48), g = c.getContext('2d');
      g.scale(2, 2);
      var dark = rgb.map(function (v) { return Math.round(v * 0.55); });
      g.fillStyle = '#34432f'; g.fillRect(4, 0, 6, 6);
      var grd = g.createRadialGradient(5, 11, 0.5, 7, 13, 10);
      grd.addColorStop(0, 'rgba(255,255,255,0.95)');
      grd.addColorStop(0.35, 'rgb(' + rgb.join(',') + ')');
      grd.addColorStop(1, 'rgb(' + dark.join(',') + ')');
      g.fillStyle = grd;
      g.beginPath(); g.moveTo(7, 5);
      g.bezierCurveTo(13.5, 8, 12, 18, 7, 23.5);
      g.bezierCurveTo(2, 18, 0.5, 8, 7, 5);
      g.fill();
      return c;
    }

    var crystals = [];
    for (var ci = 0; ci < 10; ci++) crystals.push(makeCrystal());
    var softSprite = makeSoft();
    var glintSprite = makeGlint();
    var starSprite = makeStar();
    var headGlow = makeGlow('255,230,160', 32);
    var caneSprites = [makeCandyCane('#d62828'), makeCandyCane('#d62828'), makeCandyCane('#1f9d4c')];
    var ornamentSprites = [
      makeOrnament('#c1121f', '#ff8a8a', '#5c0610'),   // Rot
      makeOrnament('#d4a017', '#fff1b8', '#7a5800'),   // Gold
      makeOrnament('#1d4e89', '#9cc8ff', '#0b2240'),   // Nachtblau
      makeOrnament('#2a7a3b', '#9be3a8', '#0f3a1a')    // Tannengrün
    ];
    var PALETTES = {
      bunt: [[255, 70, 70], [255, 200, 60], [60, 220, 110], [70, 160, 255], [255, 120, 220]],
      warm: [[255, 214, 150], [255, 190, 110], [255, 232, 190]]
    };
    var palette = PALETTES[CONFIG.lightColors] || PALETTES.bunt;
    var bulbSprites = palette.map(makeBulb);
    var glowSprites = palette.map(function (c) { return makeGlow(c.join(','), 48); });


    /* ==================================================================
       [6] SCHNEEFLOCKEN  (+ Bokeh)
       ================================================================== */
    var GROUND_STEP = 4, ground = [], groundMax = [];
    var groundOn = CONFIG.snow && CONFIG.snowGround;

    function Flake() { this.z = Math.random(); this.reset(true); }     // z: 0 = hinten, 1 = vorne
    Flake.prototype.reset = function (initial) {
      var z = this.z;
      this.crystal = z > 0.4 && Math.random() < 0.85;
      this.sprite = this.crystal ? pick(crystals) : softSprite;
      this.size = this.crystal ? 3 + z * z * 9 : 1.2 + z * z * 5;
      this.drawSize = this.size * (this.crystal ? 2.33 : 2);
      this.x = Math.random() * W;
      this.y = initial ? Math.random() * H : -this.drawSize - Math.random() * 60;
      this.vy = 0.35 + z * 1.25 + Math.random() * 0.25;
      this.swayAmp = rand(0.2, 0.8);
      this.swaySpeed = rand(0.008, 0.025);
      this.phase = Math.random() * Math.PI * 2;
      this.rot = Math.random() * Math.PI * 2;
      this.vr = (Math.random() - 0.5) * 0.02;
      this.tilt = Math.random() * Math.PI * 2;
      this.alpha = 0.35 + z * 0.6;
    };
    Flake.prototype.update = function (dt, wind, scroll) {
      this.phase += this.swaySpeed * dt;
      this.x += (wind * (0.3 + this.z) + Math.sin(this.phase) * this.swayAmp) * dt;
      this.y += this.vy * dt - scroll * (0.15 + this.z * 0.35);      // Scroll-Tiefeneffekt
      this.rot += this.vr * dt;
      this.tilt += 0.02 * dt;
      if (CONFIG.mouseInteraction && mouse.x > -1000) {                // der Maus ausweichen
        var dx = this.x - mouse.x, dy = this.y - mouse.y, d2 = dx * dx + dy * dy;
        if (d2 < 8100 && d2 > 0.01) {
          var dist = Math.sqrt(d2), f = (1 - dist / 90) * 3 * dt;
          this.x += dx / dist * f;
          this.y += dy / dist * f * 0.5;
        }
      }
      var d = this.drawSize;
      if (groundOn && this.z > 0.25 && this.y > H - 60) {             // auf der Schneedecke landen
        var col = (this.x / GROUND_STEP) | 0;
        if (col >= 0 && col < ground.length && this.y >= H - ground[col]) {
          addSnow(col, this.size); this.reset(false); return;
        }
      }
      if (this.y > H + d || this.y < -d - 80) this.reset(false);
      if (this.x > W + d) this.x = -d; else if (this.x < -d) this.x = W + d;
    };
    Flake.prototype.render = function () {
      var d = this.drawSize;
      ctx.globalAlpha = this.alpha;
      if (this.crystal) {
        ctx.save();
        ctx.translate(this.x, this.y);
        ctx.rotate(this.rot);
        ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(this.tilt)));   // 3D-Taumeln
        ctx.drawImage(this.sprite, -d / 2, -d / 2, d, d);
        ctx.restore();
      } else {
        ctx.drawImage(this.sprite, this.x - d / 2, this.y - d / 2, d, d);
      }
    };

    function Bokeh(initial) { this.reset(initial); }
    Bokeh.prototype.reset = function (initial) {
      this.size = rand(30, 80);
      this.x = Math.random() * W;
      this.y = initial ? Math.random() * H : -this.size;
      this.vy = rand(1.6, 2.8);
      this.alpha = rand(0.08, 0.2);
      this.phase = Math.random() * Math.PI * 2;
    };
    Bokeh.prototype.update = function (dt, wind, scroll) {
      this.phase += 0.01 * dt;
      this.x += (wind * 1.6 + Math.sin(this.phase) * 0.6) * dt;
      this.y += this.vy * dt - scroll * 0.6;
      if (this.y > H + this.size || this.y < -this.size - 100) this.reset(false);
      if (this.x > W + this.size) this.x = -this.size; else if (this.x < -this.size) this.x = W + this.size;
    };
    Bokeh.prototype.render = function () {
      ctx.globalAlpha = this.alpha;
      ctx.drawImage(softSprite, this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
    };


    /* ==================================================================
       [7] FALLENDE DEKO  (Zuckerstangen + Goldsterne)
       ================================================================== */
    function Treat(kind, initial) { this.kind = kind; this.reset(initial); }
    Treat.prototype.reset = function (initial) {
      if (this.kind === 'cane') {
        this.sprite = pick(caneSprites);
        this.h = rand(30, 52);
        this.w = this.h * this.sprite.width / this.sprite.height;
        this.vr = (Math.random() - 0.5) * 0.02;
      } else {
        this.sprite = starSprite;
        this.h = this.w = rand(16, 26);
        this.vr = (Math.random() - 0.5) * 0.03;
      }
      this.x = Math.random() * W;
      this.y = initial ? -this.h - Math.random() * H * 1.5 : -this.h - Math.random() * H * 0.5;
      this.vy = rand(0.55, 1);
      this.rot = Math.random() * Math.PI * 2;
      this.phase = Math.random() * Math.PI * 2;
    };
    Treat.prototype.update = function (dt, wind, scroll) {
      this.phase += 0.012 * dt;
      this.x += (wind * 0.45 + Math.sin(this.phase) * 0.45) * dt;
      this.y += this.vy * dt - scroll * 0.4;
      this.rot += this.vr * dt;
      if (this.y > H + this.h) this.reset(false);
      if (this.x > W + this.w) this.x = -this.w; else if (this.x < -this.w) this.x = W + this.w;
    };
    Treat.prototype.render = function () {
      ctx.save();
      ctx.globalAlpha = 1;
      ctx.translate(this.x, this.y);
      ctx.rotate(this.rot);
      if (this.kind === 'star') {
        var p = 0.85 + 0.15 * Math.sin(this.phase * 3);                // funkeln
        ctx.scale(p, p);
      } else if (CONFIG.visibleOnLight) {
        ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 2;
      }
      ctx.drawImage(this.sprite, -this.w / 2, -this.h / 2, this.w, this.h);
      ctx.restore();
    };


    /* ==================================================================
       [8] LICHTERKETTE  (oben am Bildschirmrand)
       ================================================================== */
    var LIGHT_SAG = 34, lights = [], wires = [];
    function buildLights() {
      lights = []; wires = [];
      if (!CONFIG.lights) return;
      var segCount = Math.max(2, Math.round(W / (isMobile ? 120 : 180)));
      var segW = W / segCount, perSeg = 3, idx = 0;
      for (var s = 0; s < segCount; s++) {
        var x0 = s * segW, x1 = x0 + segW, cx = x0 + segW / 2;
        wires.push({ x0: x0, x1: x1, cx: cx });
        for (var j = 1; j <= perSeg; j++) {
          var t = j / (perSeg + 1), u = 1 - t;
          var dxdt = 2 * u * (cx - x0) + 2 * t * (x1 - cx);
          var dydt = 2 * (1 - 2 * t) * LIGHT_SAG;
          lights.push({
            x: u * u * x0 + 2 * u * t * cx + t * t * x1,
            y: 2 * u * t * LIGHT_SAG,
            k: idx++ % palette.length,
            tilt: Math.atan2(dydt, dxdt) * 0.6 + rand(-0.15, 0.15),
            phase: Math.random() * Math.PI * 2,
            spark: 0
          });
        }
      }
    }
    function drawLights(time) {
      if (!lights.length) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(28,48,30,0.95)'; ctx.lineWidth = 1.6;
      ctx.beginPath();
      for (var w = 0; w < wires.length; w++) {
        ctx.moveTo(wires[w].x0, 0);
        ctx.quadraticCurveTo(wires[w].cx, LIGHT_SAG, wires[w].x1, 0);
      }
      ctx.stroke();
      for (var i = 0; i < lights.length; i++) {
        var l = lights[i];
        var b = CONFIG.lightColors === 'warm'
          ? 0.75 + 0.25 * Math.sin(time * 0.002 + l.phase)               // sanftes Glimmen
          : 0.5 + 0.5 * Math.sin(time * 0.003 - i * 0.9);                // Lauflicht
        if (l.spark > time) b = 1; else if (Math.random() < 0.0008) l.spark = time + 140;
        ctx.save();
        ctx.translate(l.x, l.y);
        ctx.rotate(l.tilt);
        ctx.globalAlpha = b;
        ctx.drawImage(glowSprites[l.k], -24, -10, 48, 48);
        ctx.globalAlpha = 0.55 + 0.45 * b;
        ctx.drawImage(bulbSprites[l.k], -7, 0, 14, 24);
        ctx.restore();
      }
      ctx.restore();
    }


    /* ==================================================================
       [9] CHRISTBAUMKUGELN  (echte Pendel-Physik)
       ================================================================== */
    var ornaments = [];
    function buildOrnaments() {
      ornaments = [];
      if (!CONFIG.ornaments || isMobile) return;     // auf dem Handy aus: würde das Menü verdecken
      var defs = [{ off: 36, len: 64, s: 0 }, { off: 80, len: 112, s: 1 },
                  { off: 124, len: 50, s: 2 }, { off: 168, len: 86, s: 3 }];
      for (var i = 0; i < defs.length; i++) {
        ornaments.push({
          ax: CONFIG.ornamentsSide === 'left' ? defs[i].off : W - defs[i].off,
          len: defs[i].len, angle: rand(-0.15, 0.15), vel: 0, sprite: ornamentSprites[defs[i].s]
        });
      }
    }
    function updateOrnaments(dt, wind, scroll) {
      for (var i = 0; i < ornaments.length; i++) {
        var o = ornaments[i];
        o.vel += (-0.27 / o.len * Math.sin(o.angle) + wind * 0.00004) * dt;   // Schwerkraft + Wind
        if (CONFIG.scrollEffect) o.vel += scroll * 0.0004 * (i % 2 ? 1 : -0.7);
        if (CONFIG.mouseInteraction && mouse.x > -1000) {                     // anstupsen
          var bx = o.ax + Math.sin(o.angle) * (o.len + 30), by = Math.cos(o.angle) * (o.len + 30);
          var dx = mouse.x - bx, dy = mouse.y - by;
          if (dx * dx + dy * dy < 1600) o.vel += mouse.vx * 0.0012;
        }
        o.vel *= Math.pow(0.985, dt);                                         // Luftwiderstand
        o.angle += o.vel * dt;
        if (o.angle > 0.9) { o.angle = 0.9; o.vel *= -0.5; }
        else if (o.angle < -0.9) { o.angle = -0.9; o.vel *= -0.5; }
      }
    }
    function drawOrnaments() {
      if (!ornaments.length) return;
      ctx.save();
      ctx.strokeStyle = 'rgba(200,165,70,0.9)'; ctx.lineWidth = 1;
      for (var i = 0; i < ornaments.length; i++) {
        var o = ornaments[i];
        var px = o.ax + Math.sin(o.angle) * o.len, py = Math.cos(o.angle) * o.len;
        ctx.beginPath(); ctx.moveTo(o.ax, 0); ctx.lineTo(px, py); ctx.stroke();
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(-o.angle);
        if (CONFIG.visibleOnLight) { ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 6; ctx.shadowOffsetY = 3; }
        ctx.drawImage(o.sprite, -o.sprite.cssW / 2, -3, o.sprite.cssW, o.sprite.cssH);
        ctx.restore();
      }
      ctx.restore();
    }


    /* ==================================================================
       [10] SCHNEEDECKE  (wächst langsam, mit der Maus wegwischbar)
       ================================================================== */
    var glints = [];
    for (var gi = 0; gi < 28; gi++) glints.push({ c: (Math.random() * 1000) | 0, p: rand(0, 6.28), d: rand(0.35, 0.8) });

    function buildGround() {
      if (!groundOn) return;
      var cols = Math.ceil(W / GROUND_STEP) + 2;
      var maxH = CONFIG.snowGroundMax * (isMobile ? 0.7 : 1);
      var old = ground;
      ground = []; groundMax = [];
      for (var i = 0; i < cols; i++) {
        groundMax[i] = maxH * (0.6 + 0.25 * Math.sin(i * 0.045) + 0.15 * Math.sin(i * 0.13 + 1.7));
        ground[i] = i < old.length ? Math.min(old[i], groundMax[i]) : groundMax[i] * 0.3;
      }
    }
    function addSnow(col, size) {
      var a = Math.min(size * 0.2, 1.8);
      for (var k = -3; k <= 3; k++) {
        var c = col + k;
        if (c < 0 || c >= ground.length) continue;
        ground[c] = Math.min(groundMax[c], ground[c] + a * (1 - Math.abs(k) / 4));
      }
    }
    function updateGround(dt, n) {
      if (!groundOn) return;
      if (CONFIG.mouseInteraction && mouse.y > H - CONFIG.snowGroundMax - 30) {   // wegwischen
        var mc = (mouse.x / GROUND_STEP) | 0;
        for (var k = -6; k <= 6; k++) {
          var c = mc + k;
          if (c >= 0 && c < ground.length && H - ground[c] - 12 < mouse.y) ground[c] *= Math.pow(0.88, dt);
        }
      }
      if (n % 6 === 0) {                                                         // glätten
        var prev = ground[0];
        for (var i = 1; i < ground.length - 1; i++) {
          var cur = ground[i];
          ground[i] = (prev + cur * 2 + ground[i + 1]) / 4;
          prev = cur;
        }
      }
    }
    function drawGround(time) {
      if (!groundOn || !ground.length) return;
      ctx.save();
      ctx.beginPath(); ctx.moveTo(0, H);
      for (var i = 0; i < ground.length; i++) ctx.lineTo(i * GROUND_STEP, H - ground[i]);
      ctx.lineTo(W, H); ctx.closePath();
      var grd = ctx.createLinearGradient(0, H - CONFIG.snowGroundMax, 0, H);
      grd.addColorStop(0, '#ffffff'); grd.addColorStop(1, '#dfe9f5');
      ctx.fillStyle = grd;
      if (CONFIG.visibleOnLight) { ctx.shadowColor = 'rgba(60,90,140,0.35)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = -2; }
      ctx.fill();
      ctx.shadowColor = 'transparent';
      for (var g = 0; g < glints.length; g++) {                                 // Glitzer im Schnee
        var gl = glints[g], c = gl.c % ground.length, h = ground[c];
        if (h < 6) continue;
        var a = Math.pow(Math.max(0, Math.sin(time * 0.0015 + gl.p)), 12);
        if (a < 0.05) continue;
        ctx.globalAlpha = a;
        ctx.drawImage(glintSprite, c * GROUND_STEP - 5, H - h * gl.d - 5, 10, 10);
      }
      ctx.restore();
    }


    /* ==================================================================
       [11] SCHNEEHAUBEN  auf Elementen mit class="xmas-snowcap"
            (wird nur gemalt – dein CSS/Layout wird NICHT verändert)
       ================================================================== */
    var capEls = [];
    function findCaps() {
      capEls = Array.prototype.slice.call(document.querySelectorAll('.xmas-snowcap'), 0, 40);
    }
    function drawCaps(n) {
      if (!CONFIG.snowCaps) return;
      if (n % 120 === 1) findCaps();                  // findet auch später hinzugefügte Elemente
      if (!capEls.length) return;
      ctx.save();
      ctx.fillStyle = '#ffffff';
      if (CONFIG.visibleOnLight) { ctx.shadowColor = 'rgba(60,90,140,0.4)'; ctx.shadowBlur = 4; ctx.shadowOffsetY = 1; }
      for (var i = 0; i < capEls.length; i++) {
        var r = capEls[i].getBoundingClientRect();
        if (r.width < 24 || r.top < -20 || r.top > H + 20) continue;
        var seed = i * 7.3 + 1, w = r.width, x0 = r.left, y0 = r.top + 3;
        var hMax = Math.min(14, 6 + w * 0.02), x, taper;
        ctx.beginPath(); ctx.moveTo(x0, y0);
        for (x = 0; x <= w; x += 5) {                                         // wellige Oberkante
          taper = Math.min(1, x / 14, (w - x) / 14);
          ctx.lineTo(x0 + x, y0 - hMax * taper *
            (0.65 + 0.2 * Math.sin(x * 0.08 + seed) + 0.15 * Math.sin(x * 0.21 + seed * 1.7)));
        }
        ctx.lineTo(x0 + w, y0);
        for (x = w; x >= 0; x -= 8) {                                         // kleiner Überhang
          taper = Math.min(1, x / 14, (w - x) / 14);
          ctx.lineTo(x0 + x, y0 + Math.max(0, Math.sin(x * 0.15 + seed * 2.1)) * 3 * taper);
        }
        ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }


    /* ==================================================================
       [12] STERNSCHNUPPE & KLICK-GLITZER
       ================================================================== */
    var shooting = null, nextShoot = 0;
    function updateShooting(time, dt) {
      if (!CONFIG.shootingStars) return;
      if (!shooting && time > nextShoot) {
        var fromLeft = Math.random() < 0.5;
        shooting = {
          x: fromLeft ? Math.random() * W * 0.4 : W * 0.6 + Math.random() * W * 0.4,
          y: 30 + Math.random() * H * 0.25,
          vx: (fromLeft ? 1 : -1) * rand(9, 14), vy: rand(2.5, 4.5),
          life: 0, max: rand(55, 80)
        };
        nextShoot = time + rand(15000, 35000);
      }
      if (shooting) {
        shooting.x += shooting.vx * dt; shooting.y += shooting.vy * dt; shooting.life += dt;
        if (shooting.life > shooting.max) shooting = null;
      }
    }
    function drawShooting() {
      if (!shooting) return;
      var s = shooting, a = Math.sin((s.life / s.max) * Math.PI);
      var tx = s.x - s.vx * 10, ty = s.y - s.vy * 10;
      var grd = ctx.createLinearGradient(s.x, s.y, tx, ty);
      grd.addColorStop(0, 'rgba(255,240,190,' + a + ')');
      grd.addColorStop(1, 'rgba(255,210,120,0)');
      ctx.save();
      ctx.strokeStyle = grd; ctx.lineWidth = 2; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x, s.y); ctx.lineTo(tx, ty); ctx.stroke();
      ctx.globalAlpha = a;
      ctx.drawImage(headGlow, s.x - 12, s.y - 12, 24, 24);
      ctx.restore();
    }

    var sparks = [];
    function burst(x, y) {
      for (var i = 0; i < 16; i++) {
        var a = Math.random() * Math.PI * 2, sp = rand(1, 4);
        sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
                      life: 0, max: rand(35, 60), size: rand(3, 7), gold: Math.random() < 0.6 });
      }
      if (sparks.length > 200) sparks.splice(0, sparks.length - 200);
    }
    function updateSparks(dt) {
      for (var i = sparks.length - 1; i >= 0; i--) {
        var s = sparks[i];
        s.vy += 0.06 * dt; s.vx *= Math.pow(0.97, dt);
        s.x += s.vx * dt; s.y += s.vy * dt; s.life += dt;
        if (s.life > s.max) sparks.splice(i, 1);
      }
    }
    function drawSparks() {
      for (var i = 0; i < sparks.length; i++) {
        var s = sparks[i], d = s.size * 2;
        ctx.globalAlpha = 1 - s.life / s.max;
        ctx.drawImage(s.gold ? starSprite : glintSprite, s.x - d / 2, s.y - d / 2, d, d);
      }
      ctx.globalAlpha = 1;
    }


    /* ==================================================================
       [13] GRÖSSE, MAUS, SCROLL & OBJEKTE ERZEUGEN
       ================================================================== */
    function resize() {
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      W = window.innerWidth; H = window.innerHeight;
      isMobile = W < 768;
      canvas.width = Math.round(W * DPR); canvas.height = Math.round(H * DPR);
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildLights(); buildOrnaments(); buildGround();
    }
    resize();
    window.addEventListener('resize', resize);

    var flakes = [], split = 0, treats = [], bokeh = [], n;
    function sortSnow() {
      flakes.sort(function (a, b) { return a.z - b.z; });             // hinten -> vorne
      split = 0;
      while (split < flakes.length && flakes[split].z < 0.5) split++;
    }
    if (CONFIG.snow) {
      var amount = clamp(Math.round(W * H / 12000 * CONFIG.snowDensity), 25, 260);
      for (n = 0; n < amount; n++) flakes.push(new Flake());
      sortSnow();
      if (CONFIG.bokeh) for (n = 0; n < (isMobile ? 2 : 5); n++) bokeh.push(new Bokeh(true));
    }
    for (n = 0; n < CONFIG.candyCanes; n++) treats.push(new Treat('cane', true));
    for (n = 0; n < CONFIG.goldStars; n++) treats.push(new Treat('star', true));

    if (CONFIG.mouseInteraction) {
      window.addEventListener('mousemove', function (e) {
        if (mouse.x > -1000) mouse.vx = e.clientX - mouse.x;
        mouse.x = e.clientX; mouse.y = e.clientY;
      }, { passive: true });
      document.documentElement.addEventListener('mouseleave', function () {
        mouse.x = mouse.y = -9999; mouse.vx = 0;
      });
    }

    var lastScrollY = window.pageYOffset || 0, scrollDelta = 0;
    window.addEventListener('scroll', function () {
      var y = window.pageYOffset || 0;
      scrollDelta += y - lastScrollY; lastScrollY = y;
    }, { passive: true });

    if (CONFIG.clickSparkles) {
      document.addEventListener('pointerdown', function (e) {
        if (running) burst(e.clientX, e.clientY);
      }, { passive: true });
    }


    /* ==================================================================
       [14] ANIMATIONS-SCHLEIFE  ("Daumenkino", ca. 60 Bilder pro Sekunde)
       Reihenfolge: Sternschnuppe -> hinterer Schnee -> Deko -> vorderer
       Schnee -> Schneehauben -> Schneedecke -> Bokeh -> Lichter -> Kugeln -> Glitzer
       ================================================================== */
    var running = false, rafId = 0, last = 0, frameNo = 0, perfSum = 0, perfCount = 0;
    var gust = 0, gustTarget = 0, gustEnd = 0, nextGust = 0;

    function frame(time) {
      if (!running) return;
      var raw = time - last; last = time;
      var dt = Math.min(raw / 16.667, 3);             // gleich schnell auf 60 Hz und 144 Hz
      frameNo++;

      if (CONFIG.gusts) {                              // Windböen
        if (time > nextGust) {
          gustTarget = (Math.random() * 2 - 1) * 1.1;
          gustEnd = time + rand(1500, 3500);
          nextGust = time + rand(8000, 18000);
        }
        if (time > gustEnd) gustTarget = 0;
        gust += (gustTarget - gust) * Math.min(1, 0.02 * dt);
      }
      var wind = CONFIG.wind + Math.sin(time / 5000) * 0.25 + gust;
      var sc = CONFIG.scrollEffect ? clamp(scrollDelta, -60, 60) : 0;
      scrollDelta = 0;
      mouse.vx *= Math.pow(0.85, dt);

      var i;
      ctx.clearRect(0, 0, W, H);
      updateShooting(time, dt); drawShooting();
      for (i = 0; i < split; i++) { flakes[i].update(dt, wind, sc); flakes[i].render(); }
      ctx.globalAlpha = 1;
      for (i = 0; i < treats.length; i++) { treats[i].update(dt, wind, sc); treats[i].render(); }
      for (i = split; i < flakes.length; i++) { flakes[i].update(dt, wind, sc); flakes[i].render(); }
      ctx.globalAlpha = 1;
      drawCaps(frameNo);
      updateGround(dt, frameNo); drawGround(time);
      for (i = 0; i < bokeh.length; i++) { bokeh[i].update(dt, wind, sc); bokeh[i].render(); }
      ctx.globalAlpha = 1;
      drawLights(time);
      updateOrnaments(dt, wind, sc); drawOrnaments();
      updateSparks(dt); drawSparks();

      // Automatische Leistungsanpassung: ruckelt es, werden Flocken reduziert
      if (frameNo > 60) {
        perfSum += raw; perfCount++;
        if (perfCount >= 90) {
          if (perfSum / perfCount > 24 && flakes.length > 30) {
            flakes = flakes.filter(function (f, idx) { return idx % 4 !== 0; });
            sortSnow();
          }
          perfSum = perfCount = 0;
        }
      }
      rafId = requestAnimationFrame(frame);
    }

    function startLoop() {
      if (running) return;
      running = true; frameNo = 0; perfSum = perfCount = 0;
      rafId = requestAnimationFrame(function (t) {
        last = t; nextShoot = t + 6000; nextGust = t + 4000;
        frame(t);
      });
    }
    function stopLoop() { running = false; cancelAnimationFrame(rafId); }

    // Im Hintergrund-Tab pausieren (spart Akku)
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stopLoop(); else if (active) startLoop();
    });


    /* ==================================================================
       [15] AN/AUS  &  ❄-KNOPF
       ================================================================== */
    var btn = null;
    function updateButton() {
      if (!btn) return;
      var label = active ? 'Weihnachtsdeko ausschalten' : 'Weihnachtsdeko einschalten';
      btn.classList.toggle('is-off', !active);
      btn.setAttribute('aria-pressed', active ? 'true' : 'false');
      btn.setAttribute('aria-label', label);
      btn.title = label;
    }
    function setActive(on, remember) {
      active = on;
      if (remember) writeStore(STORAGE_KEY, on ? 'on' : 'off');
      if (on) { canvas.style.display = 'block'; startLoop(); }
      else { stopLoop(); ctx.clearRect(0, 0, W, H); canvas.style.display = 'none'; }
      updateButton();
    }
    if (CONFIG.toggleButton) {
      btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'xmas-fx-btn';
      btn.textContent = '\u2744';
      btn.addEventListener('click', function () { setActive(!active, true); });
      document.body.appendChild(btn);
    }


    /* ==================================================================
       [16] BEGRÜSSUNG MIT COUNTDOWN  (Texte hier anpassen)
       ================================================================== */
    function greetingText() {
      var now = new Date(), y = now.getFullYear(), m = now.getMonth(), d = now.getDate();
      if (m === 11 && d < 24) {
        var days = Math.round((new Date(y, 11, 24) - new Date(y, m, d)) / 86400000);
        return ['Schöne Adventszeit! \uD83C\uDF84',
                days === 1 ? 'Morgen ist Heiligabend.' : 'Noch ' + days + ' Tage bis Heiligabend.'];
      }
      if (m === 11 && d <= 26) return ['Frohe Weihnachten! \uD83C\uDF81', 'Schöne und erholsame Feiertage.'];
      if (m === 11)            return ['Guten Rutsch! \u2728', 'Komm gut ins neue Jahr.'];
      if (m === 0 && d <= 6)   return ['Frohes neues Jahr! \uD83E\uDD42', 'Alles Gute für ' + y + '.'];
      return ['Schöne Winterzeit! \u2744\uFE0F', 'Lehn dich zurück und genieß den Schnee.'];
    }
    function showGreeting() {
      if (!CONFIG.greeting || readStore('xmas-fx-greeted', true)) return;
      writeStore('xmas-fx-greeted', '1', true);       // nur 1x pro Besuch
      var txt = greetingText();
      var box = document.createElement('div');
      box.className = 'xmas-fx-toast';
      box.setAttribute('role', 'status');
      var title = document.createElement('strong'); title.textContent = txt[0];
      var sub = document.createElement('span');     sub.textContent = txt[1];
      var close = document.createElement('button');
      close.type = 'button'; close.setAttribute('aria-label', 'Schließen'); close.textContent = '\u00D7';
      box.appendChild(title); box.appendChild(sub); box.appendChild(close);
      document.body.appendChild(box);
      function hide() {
        box.classList.remove('is-visible');
        setTimeout(function () { if (box.parentNode) box.parentNode.removeChild(box); }, 600);
      }
      close.addEventListener('click', hide);
      setTimeout(function () { box.classList.add('is-visible'); }, 1200);
      setTimeout(hide, 9000);
    }


    /* ==================================================================
       [17] START  +  Fernsteuerung über die Browser-Konsole:
            XmasEffect.on()  /  XmasEffect.off()  /  XmasEffect.toggle()
       ================================================================== */
    updateButton();
    if (active) { setActive(true, false); showGreeting(); }
    window.XmasEffect = {
      on:     function () { setActive(true, true); },
      off:    function () { setActive(false, true); },
      toggle: function () { setActive(!active, true); }
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
/* ============================ XMAS-EFFEKT ENDE ========================= */
