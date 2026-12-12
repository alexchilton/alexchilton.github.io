/*
 * Competitions animation: one short canvas scene per competition.
 * Plain JavaScript, no libraries. Does not autoplay.
 * With prefers-reduced-motion it shows static frames and steps with Previous / Next.
 */
(function () {
    'use strict';

    var root = document.getElementById('comp-anim');
    if (!root) { return; }
    var canvas = root.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var playBtn = root.querySelector('.comp-anim-play');
    var prevBtn = root.querySelector('.comp-anim-prev');
    var bar = root.querySelector('.comp-anim-bar');
    var timeEl = root.querySelector('.comp-anim-time');
    var nameEl = root.querySelector('.comp-anim-name');
    var textEl = root.querySelector('.comp-anim-text');

    // Palette from the site CSS: header navy, slate, greys, and two accents used in main.css.
    var C = {
        bg: '#1a222c', panel: '#232d3a', line: '#4b5664', soft: '#8a94a3',
        pale: '#c9d1d9', ink: '#ffffff', green: '#60be86', orange: '#f7974e', blue: '#3d8fc6'
    };
    var W = 800, H = 450;
    var FONT = 'Montserrat, "Helvetica Neue", Arial, sans-serif';
    var MONO = 'Menlo, Consolas, monospace';

    // ---------- helpers ----------
    function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
    function seg(p, a, b) { return clamp((p - a) / (b - a), 0, 1); }
    function ease(x) { return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function rng(seed) {
        return function () {
            seed |= 0; seed = seed + 0x6D2B79F5 | 0;
            var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
            t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
            return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
    }
    function text(s, x, y, size, color, align, font) {
        ctx.font = (font || ('600 ' + size + 'px ' + FONT));
        ctx.fillStyle = color;
        ctx.textAlign = align || 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(s, x, y);
    }
    function line(x1, y1, x2, y2, color, w) {
        ctx.strokeStyle = color; ctx.lineWidth = w || 2;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
    }
    function rrect(x, y, w, h, r, fill, stroke, lw) {
        ctx.beginPath();
        ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
        ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
        if (fill) { ctx.fillStyle = fill; ctx.fill(); }
        if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 2; ctx.stroke(); }
    }
    function arrow(x1, y, x2, p, color) {
        if (p <= 0) { return; }
        var xe = lerp(x1, x2, p);
        line(x1, y, xe, y, color, 3);
        if (p > 0.8) { ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(xe + 6, y); ctx.lineTo(xe - 8, y - 8); ctx.lineTo(xe - 8, y + 8); ctx.fill(); }
    }
    function mix(c1, c2, t) {
        var a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
        var r = Math.round(lerp(a >> 16, b >> 16, t)), g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t)), bl = Math.round(lerp(a & 255, b & 255, t));
        return 'rgb(' + r + ',' + g + ',' + bl + ')';
    }

    // ---------- scenes (virtual canvas 800 x 450; p runs 0 -> 1) ----------
    function sceneIntro(p) {
        var r = rng(7);
        for (var i = 0; i < 40; i++) {
            var x = r() * W, y = 90 + r() * 300, k = (r() + p * 0.6) % 1;
            ctx.globalAlpha *= 1; ctx.fillStyle = i % 5 === 0 ? C.green : C.line;
            ctx.beginPath(); ctx.arc(x, y, 2 + 3 * k, 0, 7); ctx.fill();
        }
        text('Competitions', W / 2, 200, 48, C.ink, 'center', '700 48px ' + FONT);
        text('in one minute', W / 2, 252, 24, C.pale, 'center');
        line(W / 2 - 120 * ease(seg(p, 0, 0.6)), 290, W / 2 + 120 * ease(seg(p, 0, 0.6)), 290, C.green, 3);
    }

    var peaks = (function () { var r = rng(3), a = []; for (var i = 0; i < 16; i++) { a.push(20 + r() * 170); } a[4] = 200; a[9] = 185; a[13] = 150; return a; })();
    function sceneCasmi(p) {
        line(50, 340, 370, 340, C.soft, 2);
        text('fragment mass (m/z)', 210, 362, 13, C.soft, 'center');
        var shown = peaks.length * ease(seg(p, 0.02, 0.35));
        for (var i = 0; i < peaks.length; i++) {
            var g = clamp(shown - i, 0, 1);
            if (g <= 0) { break; }
            var x = 64 + i * 19, big = peaks[i] > 145;
            line(x, 340, x, 340 - peaks[i] * g, big ? C.orange : C.blue, 5);
        }
        arrow(385, 230, 440, seg(p, 0.35, 0.45), C.pale);
        // molecule: a benzene ring with a side chain, drawn bond by bond
        var cx = 540, cy = 230, R = 48, pts = [];
        for (var k = 0; k < 6; k++) { var a = Math.PI / 6 + k * Math.PI / 3; pts.push([cx + R * Math.cos(a), cy + R * Math.sin(a)]); }
        var bonds = [];
        for (k = 0; k < 6; k++) { bonds.push([pts[k], pts[(k + 1) % 6]]); }
        var s1 = [pts[0][0] + 42, pts[0][1] - 24], s2 = [s1[0] + 42, s1[1] + 24];
        bonds.push([pts[0], s1], [s1, s2]);
        var nb = bonds.length * seg(p, 0.45, 0.78);
        for (k = 0; k < bonds.length; k++) {
            var f = clamp(nb - k, 0, 1);
            if (f <= 0) { break; }
            var b = bonds[k];
            line(b[0][0], b[0][1], lerp(b[0][0], b[1][0], f), lerp(b[0][1], b[1][1], f), C.ink, 3);
        }
        if (nb >= bonds.length) {
            text('OH', s2[0] + 18, s2[1], 16, C.orange, 'center');
            for (k = 0; k < 6; k += 2) {
                var m1 = [lerp(pts[k][0], cx, 0.22), lerp(pts[k][1], cy, 0.22)], m2 = [lerp(pts[k + 1][0], cx, 0.22), lerp(pts[k + 1][1], cy, 0.22)];
                line(m1[0], m1[1], m2[0], m2[1], C.ink, 2);
            }
        }
        // ranked candidates
        var cand = seg(p, 0.78, 0.95);
        for (k = 0; k < 4; k++) {
            var a2 = clamp(cand * 4 - k, 0, 1);
            if (a2 <= 0) { break; }
            var y = 130 + k * 42;
            rrect(660, y, 110, 30, 4, k === 0 ? C.green : C.panel, null);
            text('#' + (k + 1), 674, y + 15, 14, k === 0 ? C.bg : C.pale);
            rrect(705, y + 11, (55 - k * 12) * a2, 8, 3, k === 0 ? C.bg : C.line, null);
        }
        text('ranked candidates', 715, 110, 13, C.soft, 'center');
    }

    var gates = [
        [100, 0, 'H', 1], [100, 2, 'X', 0], [150, 0, 'cx', 1, 1], [200, 3, 'T', 1], [200, 1, 'T', 0],
        [250, 1, 'cx', 0, 2], [300, 4, 'H', 1], [300, 0, 'T', 0], [350, 2, 'cx', 1, 3], [400, 3, 'T', 0],
        [400, 0, 'X', 1], [450, 3, 'cx', 0, 4], [500, 1, 'H', 1], [500, 4, 'T', 0], [550, 0, 'cx', 1, 2],
        [600, 2, 'T', 1], [600, 4, 'X', 0], [650, 1, 'cx', 1, 4], [700, 3, 'H', 0]
    ];
    function sceneQuantum(p) {
        var wy = function (w) { return 110 + w * 55; };
        for (var w = 0; w < 5; w++) { line(70, wy(w), 750, wy(w), C.line, 2); text('q' + w, 50, wy(w), 13, C.soft, 'center'); }
        var appear = seg(p, 0, 0.3), cut = ease(seg(p, 0.35, 0.55)), slide = ease(seg(p, 0.55, 0.8));
        var j = 0, kept = 0, total = gates.length;
        for (var i = 0; i < gates.length; i++) {
            var g = gates[i];
            if (appear * total < i) { break; }
            var keep = g[3] === 1, alpha = keep ? 1 : 1 - cut;
            var x = g[0];
            if (keep) { x = lerp(g[0], 110 + j * 52, slide); j++; kept++; }
            if (alpha <= 0) { continue; }
            ctx.save(); ctx.globalAlpha *= alpha;
            var y = wy(g[1]), col = keep ? C.blue : C.orange;
            if (g[2] === 'cx') {
                var ty = wy(g[4]);
                line(x, y, x, ty, C.pale, 2);
                ctx.fillStyle = C.pale; ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.fill();
                ctx.strokeStyle = C.pale; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, ty, 12, 0, 7); ctx.stroke();
                line(x - 12, ty, x + 12, ty, C.pale, 2);
            } else {
                rrect(x - 16, y - 16, 32, 32, 4, col, null);
                text(g[2], x, y + 1, 15, C.ink, 'center');
            }
            ctx.restore();
        }
        var cost = Math.round(lerp(100, 58, cut));
        text('cost ' + cost + '%', 750, 62, 18, C.pale, 'right');
        if (p > 0.84) {
            rrect(590, 382, 160, 34, 5, C.green, null);
            text('verifier: PASS', 670, 399, 15, C.bg, 'center');
        }
    }

    var santaSteps = [['r1', 'r0 + r0', 2, 0, 0], ['r2', 'r1 × r1', 4, 1, 1], ['r3', 'r2 + r0', 5, 2, 0], ['r4', 'r3 × r3', 25, 3, 3], ['r5', 'r4 × r2', 100, 4, 2]];
    function sceneSanta(p) {
        var done = Math.floor(seg(p, 0.08, 0.82) * (santaSteps.length + 0.001));
        var flash = (seg(p, 0.08, 0.82) * santaSteps.length) % 1;
        for (var i = 0; i < 6; i++) {
            var val = i === 0 ? 1 : (i <= done ? santaSteps[i - 1][2] : null);
            var hot = i === done && i > 0 && flash < 0.6;
            var x = 70 + i * 108;
            rrect(x, 80, 90, 64, 6, hot ? C.green : C.panel, C.line, 2);
            text('r' + i, x + 45, 98, 13, hot ? C.bg : C.soft, 'center');
            text(val === null ? '–' : String(val), x + 45, 124, 22, hot ? C.bg : C.ink, 'center');
        }
        for (var k = 0; k < done; k++) {
            var s = santaSteps[k];
            text(s[0] + ' = ' + s[1], 90, 200 + k * 36, 20, k === done - 1 ? C.orange : C.pale, 'left', '600 20px ' + MONO);
        }
        var reached = done >= santaSteps.length;
        rrect(520, 220, 210, 120, 8, reached ? C.green : C.panel, reached ? null : C.line, 2);
        text('target', 625, 250, 14, reached ? C.bg : C.soft, 'center');
        text('100', 625, 288, 34, reached ? C.bg : C.ink, 'center', '700 34px ' + FONT);
        text(done + ' instruction' + (done === 1 ? '' : 's'), 625, 322, 14, reached ? C.bg : C.pale, 'center');
    }

    function sceneSquares(p) {
        var u = 68, cx = 330, cy = 245;
        var side = lerp(3.2, 2 + Math.SQRT1_2, ease(seg(p, 0.62, 0.88)));
        var half = side * u / 2;
        rrect(cx - half, cy - half, 2 * half, 2 * half, 2, null, C.ink, 3);
        var corners = [[-1, -1], [1, -1], [-1, 1], [1, 1]];
        for (var i = 0; i < 4; i++) {
            var f = ease(seg(p, 0.04 + i * 0.07, 0.3 + i * 0.07));
            var tx = cx + corners[i][0] * (half - u / 2), ty = cy + corners[i][1] * (half - u / 2);
            var sx = cx + corners[i][0] * 420, sy = cy + corners[i][1] * 260;
            var x = lerp(sx, tx, f), y = lerp(sy, ty, f);
            rrect(x - u / 2 + 2, y - u / 2 + 2, u - 4, u - 4, 2, C.blue, null);
        }
        var fm = ease(seg(p, 0.3, 0.45)), rot = ease(seg(p, 0.45, 0.62)) * Math.PI / 4;
        ctx.save();
        ctx.translate(cx, lerp(cy - 300, cy, fm)); ctx.rotate(rot);
        rrect(-u / 2 + 2, -u / 2 + 2, u - 4, u - 4, 2, C.orange, null);
        ctx.restore();
        text('n = 5', 620, 170, 22, C.ink, 'center');
        text('box side', 620, 220, 14, C.soft, 'center');
        text(side.toFixed(3), 620, 252, 30, p > 0.88 ? C.green : C.ink, 'center', '700 30px ' + FONT);
        text('score: side / √n − 1', 620, 300, 14, C.soft, 'center');
    }

    function sceneNtl(p) {
        rrect(60, 90, 330, 290, 8, C.panel, null);
        text('passage', 80, 112, 13, C.soft);
        var widths = [280, 260, 290, 230, 270, 250, 180];
        var reveal = seg(p, 0, 0.35) * widths.length;
        for (var i = 0; i < widths.length; i++) {
            var f = clamp(reveal - i, 0, 1);
            if (f <= 0) { break; }
            rrect(80, 140 + i * 32, widths[i] * f, 12, 4, C.line, null);
        }
        arrow(405, 235, 450, seg(p, 0.35, 0.42), C.pale);
        var scan = seg(p, 0.42, 0.78), pick = 7;
        for (var k = 0; k < 18; k++) {
            var col = k % 6, row = Math.floor(k / 6);
            var x = 500 + col * 46, y = 160 + row * 70;
            var lit = scan > 0 && scan < 1 && Math.floor(scan * 18 * 2) % 18 === k;
            var chosen = p > 0.8 && k === pick;
            ctx.fillStyle = chosen ? C.green : (lit ? C.orange : C.line);
            ctx.beginPath(); ctx.arc(x, y, chosen ? 17 : 13, 0, 7); ctx.fill();
            text(String(k + 1), x, y + 1, 11, chosen ? C.bg : C.ink, 'center');
        }
        text('18 candidate models', 615, 110, 13, C.soft, 'center');
        if (p > 0.8) { text('written by model 8', 615, 380, 16, C.green, 'center'); }
    }

    function sceneGga(p, t) {
        rrect(110, 70, 580, 320, 8, C.panel, C.line, 2);
        for (var d = 0; d < 3; d++) { ctx.fillStyle = C.line; ctx.beginPath(); ctx.arc(130 + d * 16, 88, 5, 0, 7); ctx.fill(); }
        var ground = 330;
        line(110, ground, 690, ground, C.soft, 2);
        var px = 240, jump = 0, speed = 190, score = 0;
        var obs = [0, 1, 2, 3, 4, 5];
        ctx.save(); ctx.beginPath(); ctx.rect(110, 70, 580, 320); ctx.clip();
        for (var i = 0; i < obs.length; i++) {
            var ox = 720 + i * 230 - t * speed;
            if (ox < px - 40) { score += 1; }
            if (ox > 100 && ox < 720) { rrect(ox - 12, ground - 34, 24, 34, 3, C.orange, null); }
            var dist = ox - px;
            if (dist < 70 && dist > -50) { jump = Math.max(jump, Math.sin(Math.PI * (70 - dist) / 120)); }
        }
        var py = ground - 20 - jump * 75;
        rrect(px - 18, py - 18, 36, 36, 6, C.green, null);
        ctx.fillStyle = C.bg; ctx.fillRect(px + 4, py - 8, 6, 6);
        ctx.restore();
        text('score ' + score * 10, 670, 100, 16, C.pale, 'right');
        rrect(300, 404, 110, 30, 5, jump > 0.05 ? C.green : C.panel, C.line, 1);
        text('SPACE', 355, 420, 14, jump > 0.05 ? C.bg : C.soft, 'center');
        text('screenshot → actor → key', 560, 420, 14, C.soft, 'center');
        var blink = (t * 2) % 1 < 0.15;
        if (blink) { rrect(104, 64, 592, 332, 10, null, C.pale, 2); }
    }

    function sceneBuildings(p) {
        // building
        rrect(70, 110, 170, 260, 4, C.panel, C.line, 2);
        for (var f = 0; f < 4; f++) {
            for (var w = 0; w < 3; w++) {
                var heat = 0.5 + 0.5 * Math.sin(p * 9 + f * 1.3 + w);
                var calm = ease(seg(p, 0.4, 0.9));
                rrect(92 + w * 50, 130 + f * 58, 32, 34, 3, mix(C.blue, C.orange, lerp(heat, 0.45, calm)), null);
            }
        }
        // temperature chart
        var x0 = 300, x1 = 740, y0 = 110, y1 = 320;
        ctx.fillStyle = 'rgba(96,190,134,0.18)'; ctx.fillRect(x0, 180, x1 - x0, 60);
        text('comfort band', x1 - 6, 172, 12, C.green, 'right');
        line(x0, y1, x1, y1, C.soft, 1); line(x0, y0, x0, y1, C.soft, 1);
        var n = Math.floor(120 * seg(p, 0.05, 0.85));
        var series = [[C.soft, function (k) { return 210 + 62 * Math.sin(k / 9); }], [C.green, function (k) { return 210 + 16 * Math.sin(k / 9 + 0.6); }]];
        for (var s = 0; s < 2; s++) {
            ctx.strokeStyle = series[s][0]; ctx.lineWidth = 3; ctx.beginPath();
            for (var k = 0; k <= n; k++) { var x = x0 + k * (x1 - x0) / 120, y = series[s][1](k); if (k === 0) { ctx.moveTo(x, y); } else { ctx.lineTo(x, y); } }
            ctx.stroke();
        }
        text('hand rule', 320, 345, 13, C.soft); text('RL residual', 420, 345, 13, C.green);
        var e = ease(seg(p, 0.6, 0.95));
        text('energy', 560, 345, 13, C.soft);
        rrect(610, 337, 120 * e, 8, 3, C.soft, null);
        rrect(610, 353, 92 * e, 8, 3, C.green, null);
    }

    var wave = (function () { var r = rng(11), a = []; for (var i = 0; i < 170; i++) { var env = Math.exp(-Math.pow((i - 45) / 18, 2)) + 0.9 * Math.exp(-Math.pow((i - 115) / 20, 2)); a.push((0.08 + env) * (0.4 + 0.6 * r())); } return a; })();
    function sceneAsr(p) {
        var head = seg(p, 0, 0.5) * wave.length;
        for (var i = 0; i < wave.length; i++) {
            var x = 60 + i * 4, h = wave[i] * 110;
            line(x, 190 - h, x, 190 + h, i < head ? C.blue : C.line, 2);
        }
        if (p < 0.5) { line(60 + head * 4, 80, 60 + head * 4, 300, C.orange, 2); }
        var sy = 330, s1 = seg(p, 0.5, 0.65), s2 = seg(p, 0.65, 0.8);
        if (s1 > 0) { ctx.save(); ctx.globalAlpha *= s1; rrect(160, sy - 26, 120, 52, 6, C.panel, C.line, 2); text('Fɔ̀n', 220, sy, 26, C.ink, 'center'); ctx.restore(); }
        if (s2 > 0) { ctx.save(); ctx.globalAlpha *= s2; rrect(450, sy - 26, 120, 52, 6, C.panel, C.line, 2); text('gbè', 510, sy, 26, C.ink, 'center'); ctx.restore(); }
        if (p > 0.82) {
            text('tone marks are part of the answer', 400, 400, 15, C.green, 'center');
        }
    }

    var spec = (function () { var r = rng(5), a = []; for (var i = 0; i < 40 * 12; i++) { a.push(r()); } return a; })();
    function sceneVessel(p) {
        var cols = 40, rows = 12, x0 = 70, y0 = 110, cw = 14, ch = 19;
        var reveal = seg(p, 0, 0.7) * cols;
        for (var c = 0; c < cols; c++) {
            if (c > reveal) { break; }
            for (var r = 0; r < rows; r++) {
                var ship = Math.exp(-Math.pow((c - 22) / 4.5, 2)) * Math.exp(-Math.pow((r - 8) / 3.5, 2));
                var v = clamp(0.15 + 0.25 * spec[c * rows + r] + 0.9 * ship, 0, 1);
                ctx.fillStyle = v > 0.55 ? mix(C.blue, C.orange, (v - 0.55) / 0.45) : mix(C.panel, C.blue, v / 0.55);
                ctx.fillRect(x0 + c * cw, y0 + (rows - 1 - r) * ch, cw - 1, ch - 1);
            }
        }
        text('time (minutes)', x0 + cols * cw / 2, 352, 13, C.soft, 'center');
        ctx.save(); ctx.translate(x0, y0 + rows * ch / 2); ctx.rotate(-Math.PI / 2); text('band', 0, -18, 13, C.soft, 'center'); ctx.restore();
        var sx = x0 + clamp(reveal, 0, cols) * cw;
        ctx.fillStyle = C.ink; ctx.beginPath();
        ctx.moveTo(sx - 22, 86); ctx.lineTo(sx + 22, 86); ctx.lineTo(sx + 14, 98); ctx.lineTo(sx - 14, 98); ctx.closePath(); ctx.fill();
        ctx.fillRect(sx - 4, 74, 8, 12);
        var m = ease(seg(p, 0.72, 0.95));
        text('vessel share', 712, 140, 14, C.soft, 'center');
        rrect(692, 160, 40, 180, 4, C.panel, C.line, 2);
        rrect(694, 338 - 176 * 0.31 * m, 36, 176 * 0.31 * m, 3, C.orange, null);
        text((0.31 * m).toFixed(2), 712, 362, 16, C.ink, 'center');
    }

    var tile = (function () { var r = rng(21), a = []; for (var i = 0; i < 60; i++) { a.push([r() * 270, r() * 270, 14 + r() * 40, 10 + r() * 30, r()]); } return a; })();
    var roads = [[[0, 200], [80, 180], [160, 150], [300, 120]], [[140, 0], [150, 70], [160, 150], [175, 300]], [[160, 150], [230, 210], [260, 300]]];
    function sceneRoads(p) {
        var x0 = 120, y0 = 80;
        ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, 300, 300); ctx.clip();
        ctx.fillStyle = '#4a5a3c'; ctx.fillRect(x0, y0, 300, 300);
        for (var i = 0; i < tile.length; i++) {
            var b = tile[i];
            ctx.fillStyle = b[4] < 0.45 ? '#5f6e45' : (b[4] < 0.8 ? '#7a6a4f' : '#a7a9a8');
            ctx.fillRect(x0 + b[0], y0 + b[1], b[2], b[3]);
        }
        for (i = 0; i < roads.length; i++) { poly(roads[i], x0, y0, 1, '#c9b99a', 9); }
        var d = seg(p, 0.25, 0.85) * roads.length;
        for (i = 0; i < roads.length; i++) { poly(roads[i], x0, y0, clamp(d - i, 0, 1), C.orange, 4); }
        ctx.restore();
        rrect(x0, y0, 300, 300, 2, null, C.ink, 2);
        var chips = [['line F1', '× 0.5'], ['APLS', '× 0.3'], ['topology', '× 0.2']];
        for (var k = 0; k < 3; k++) {
            var a = seg(p, 0.6 + k * 0.1, 0.7 + k * 0.1);
            if (a <= 0) { continue; }
            ctx.save(); ctx.globalAlpha *= a;
            rrect(500, 130 + k * 70, 190, 48, 6, C.panel, C.line, 2);
            text(chips[k][0], 520, 154 + k * 70, 16, C.ink); text(chips[k][1], 672, 154 + k * 70, 15, C.green, 'right');
            ctx.restore();
        }
    }
    function poly(pts, x0, y0, f, color, w) {
        if (f <= 0) { return; }
        var total = 0, i;
        for (i = 1; i < pts.length; i++) { total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); }
        var left = total * f;
        ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x0 + pts[0][0], y0 + pts[0][1]);
        for (i = 1; i < pts.length && left > 0; i++) {
            var L = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]), g = Math.min(1, left / L);
            ctx.lineTo(x0 + lerp(pts[i - 1][0], pts[i][0], g), y0 + lerp(pts[i - 1][1], pts[i][1], g));
            left -= L;
        }
        ctx.stroke(); ctx.lineCap = 'butt';
    }

    function sceneRan(p) {
        var cx = 300, cy = 245, R = 62, centres = [[0, 0]];
        for (var k = 0; k < 6; k++) { var a = Math.PI / 6 + k * Math.PI / 3; centres.push([Math.cos(a) * R * 1.75, Math.sin(a) * R * 1.75]); }
        var fix = ease(seg(p, 0.55, 0.85));
        for (k = 0; k < centres.length; k++) {
            var x = cx + centres[k][0], y = cy + centres[k][1], bad = k === 2;
            ctx.beginPath();
            for (var j = 0; j < 6; j++) { var b = j * Math.PI / 3; ctx.lineTo(x + R * Math.cos(b), y + R * Math.sin(b)); }
            ctx.closePath();
            ctx.fillStyle = bad ? mix('#5a2e2e', '#2f4a3a', fix) : C.panel; ctx.fill();
            ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.stroke();
            line(x, y + 14, x, y - 12, C.pale, 3);
            line(x - 8, y + 14, x, y - 12, C.pale, 2); line(x + 8, y + 14, x, y - 12, C.pale, 2);
            if (bad) {
                var tilt = lerp(-0.9, 0.2, fix);
                line(x, y - 12, x + 26 * Math.cos(tilt), y - 12 + 26 * Math.sin(tilt), C.orange, 3);
                ctx.strokeStyle = fix > 0.99 ? C.green : C.orange; ctx.setLineDash([5, 5]);
                ctx.beginPath(); ctx.arc(x, y, lerp(22, 58, fix), 0, 7); ctx.stroke(); ctx.setLineDash([]);
            }
        }
        var sims = Math.min(4, Math.floor(seg(p, 0.1, 0.85) * 5));
        text('simulations', 640, 140, 14, C.soft, 'center');
        for (k = 0; k < 5; k++) { rrect(580 + k * 26, 158, 20, 20, 3, k < sims ? C.blue : C.panel, C.line, 1); }
        text('budget 5', 640, 196, 12, C.soft, 'center');
        text('throughput', 640, 250, 14, C.soft, 'center');
        text(Math.round(lerp(41, 97, fix)) + ' Mbps', 640, 280, 24, fix > 0.99 ? C.green : C.ink, 'center');
        if (p > 0.88) { text('answer checked', 640, 330, 15, C.green, 'center'); }
    }

    var more = ['Kaggriculture', 'Orbit Wars', 'Playground S6', 'TelcoRetrieve', 'AMD Physical AI', 'GenAI for Good'];
    function sceneOutro(p) {
        text('and more', W / 2, 110, 22, C.pale, 'center');
        for (var i = 0; i < more.length; i++) {
            var a = seg(p, i * 0.07, i * 0.07 + 0.2);
            if (a <= 0) { continue; }
            var col = i % 3, row = Math.floor(i / 3), cnt = 3;
            var x = W / 2 + (col - (cnt - 1) / 2) * 230, y = 170 + row * 70;
            ctx.save(); ctx.globalAlpha *= a;
            rrect(x - 100, y - 24 + 10 * (1 - a), 200, 48, 24, C.panel, C.green, 2);
            text(more[i], x, y + 10 * (1 - a), 16, C.ink, 'center');
            ctx.restore();
        }
        if (p > 0.6) { text('Details and notebooks below', W / 2, 400, 15, C.soft, 'center'); }
    }

    var scenes = [
        { d: 2.5, name: 'Competitions in one minute', cap: 'One short scene per competition.', draw: sceneIntro, title: false },
        { d: 5, name: 'CASMI 2026: Molecule ID from Mass Spectra', cap: 'Fragment masses in, ranked molecular structures out.', draw: sceneCasmi },
        { d: 5, name: 'Google Quantum AI: Circuit Compilation', cap: 'Cheaper quantum circuits that still pass the official verifier.', draw: sceneQuantum },
        { d: 5, name: 'Santa 2026: The Elf Calculator', cap: 'Build each target number in as few register instructions as possible.', draw: sceneSanta },
        { d: 5, name: 'Squares in Squares', cap: 'Pack n unit squares into the smallest square box.', draw: sceneSquares },
        { d: 5, name: 'Name That LLM', cap: 'Which of 18 language models wrote this passage?', draw: sceneNtl },
        { d: 5, name: 'Generalist Gaming Agent', cap: 'One agent plays unseen browser games from screenshots.', draw: sceneGga },
        { d: 5, name: 'NeurIPS 2026 Smart Buildings', cap: 'Reinforcement learning keeps an office comfortable on less energy.', draw: sceneBuildings },
        { d: 5, name: 'Fongbe Tonal ASR', cap: 'Speech in, Fongbe text with its tones out.', draw: sceneAsr },
        { d: 5, name: 'Underwater Vessel Noise', cap: 'How much of the sea’s sound comes from a passing vessel?', draw: sceneVessel },
        { d: 5, name: 'HOTOSM African Highway Segmentation', cap: 'Trace road centrelines in aerial tiles from unseen regions.', draw: sceneRoads },
        { d: 5, name: 'AI Agents for RAN', cap: 'An agent fixes a radio network within a simulation budget.', draw: sceneRan },
        { d: 3.5, name: 'And more', cap: 'Farming and space-strategy agents, tabular stacks, telecom RAG, robot safety, city QA.', draw: sceneOutro, title: false }
    ];
    var starts = [], TOTAL = 0;
    for (var s = 0; s < scenes.length; s++) { starts.push(TOTAL); TOTAL += scenes[s].d; }

    // ---------- rendering ----------
    var dpr = 1;
    function resize() {
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = canvas.clientWidth || W;
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(w * 9 / 16 * dpr);
        draw(current);
    }

    function sceneAt(t) {
        for (var i = scenes.length - 1; i >= 0; i--) { if (t >= starts[i]) { return i; } }
        return 0;
    }

    var shownScene = -1;
    function draw(t) {
        var i = sceneAt(Math.min(t, TOTAL - 1e-6)), sc = scenes[i];
        var local = clamp(t - starts[i], 0, sc.d), p = local / sc.d;
        var k = canvas.width / W;
        ctx.setTransform(k, 0, 0, k, 0, 0);
        ctx.globalAlpha = 1;
        ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
        var fade = staticMode ? 1 : clamp(Math.min(local / 0.35, (sc.d - local) / 0.35), 0, 1);
        if (t >= TOTAL) { fade = 1; }
        ctx.globalAlpha = fade;
        if (sc.title !== false) {
            text(sc.name, 28, 36, 20, C.ink, 'left', '700 20px ' + FONT);
            text(i + ' / ' + (scenes.length - 2), W - 28, 36, 14, C.soft, 'right');
            line(28, 56, 28 + 60, 56, C.green, 3);
        }
        sc.draw(p, local);
        ctx.globalAlpha = 1;
        if (i !== shownScene) {
            shownScene = i;
            nameEl.textContent = sc.name;
            textEl.textContent = sc.cap;
        }
        var shownT = (started || staticMode) ? t : 0;
        bar.style.width = (100 * clamp(shownT / TOTAL, 0, 1)) + '%';
        timeEl.textContent = fmt(shownT) + ' / ' + fmt(TOTAL);
    }
    function fmt(t) { var s = Math.floor(clamp(t, 0, TOTAL)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }

    // ---------- playback ----------
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var staticMode = !!(reduce && reduce.matches);
    var current = 1.5, playing = false, last = 0, raf = 0;

    function tick(now) {
        var dt = Math.min(0.1, (now - last) / 1000);
        last = now;
        current += dt;
        if (current >= TOTAL) { current = TOTAL; playing = false; playBtn.textContent = 'Replay'; draw(current); return; }
        draw(current);
        raf = requestAnimationFrame(tick);
    }
    function play() {
        if (current >= TOTAL || current === 1.5 && !playing && !started) { current = 0; }
        started = true;
        playing = true; playBtn.textContent = 'Pause';
        last = performance.now();
        raf = requestAnimationFrame(tick);
    }
    function pause() { playing = false; cancelAnimationFrame(raf); playBtn.textContent = staticMode ? 'Next' : 'Play'; }
    var started = false;

    // Static fallback: one finished frame per scene, stepped by hand.
    var staticIndex = 0;
    function showStatic(i) {
        staticIndex = (i + scenes.length) % scenes.length;
        current = starts[staticIndex] + scenes[staticIndex].d * 0.97;
        draw(current);
    }
    function setMode() {
        pause();
        if (staticMode) {
            prevBtn.hidden = false; playBtn.textContent = 'Next';
            showStatic(0);
        } else {
            prevBtn.hidden = true; playBtn.textContent = 'Play';
            started = false; current = 1.5; draw(current);
        }
    }

    playBtn.addEventListener('click', function () {
        if (staticMode) { showStatic(staticIndex + 1); return; }
        if (playing) { pause(); } else { play(); }
    });
    prevBtn.addEventListener('click', function () { showStatic(staticIndex - 1); });
    if (reduce && reduce.addEventListener) { reduce.addEventListener('change', function (e) { staticMode = e.matches; setMode(); }); }
    if (window.ResizeObserver) { new ResizeObserver(resize).observe(canvas); } else { window.addEventListener('resize', resize); }

    // Seek hook for previews and screenshots: draws the frame at t seconds without playing.
    window.compsAnim = { seek: function (t) { pause(); started = true; current = clamp(t, 0, TOTAL); draw(current); }, total: TOTAL };

    resize();
    setMode();
}());
