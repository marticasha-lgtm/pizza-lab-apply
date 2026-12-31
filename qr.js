// Самостоятелен ISO 18004 QR генератор (Byte mode, ECC-L, версии 1..7) — без външни библиотеки.
// Поддържа Canvas (за екран и 1200px PNG за печат) и векторен SVG (за плакати A4/A3/винил).
(function () {
  "use strict";

  function qrEncodeMatrix(text) {
    const bytes = Array.from(new TextEncoder().encode(String(text || "")));
    // Версии 1..7 (ECC-L): [totalCodewords, ecCodewords, dataCapacityBytes]
    const VERS = [
      null,
      [26, 7, 17], [44, 10, 32], [70, 15, 53], [100, 20, 78],
      [134, 26, 106], [172, 36, 134], [196, 40, 154]
    ];
    let ver = 1;
    while (ver <= 7 && VERS[ver][2] < bytes.length) ver++;
    if (ver > 7) ver = 7;
    const [totalCw, ecCw, maxBytes] = VERS[ver];
    const dataCwCount = totalCw - ecCw;
    const payload = bytes.slice(0, maxBytes);

    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >>> i) & 1);
    };
    pushBits(0b0100, 4);
    pushBits(payload.length, 8);
    payload.forEach(b => pushBits(b, 8));
    const maxBits = dataCwCount * 8;
    for (let i = 0; i < 4 && bits.length < maxBits; i++) bits.push(0);
    while (bits.length % 8 !== 0) bits.push(0);

    const dataCw = [];
    for (let i = 0; i < bits.length; i += 8) {
      let b = 0;
      for (let j = 0; j < 8; j++) b = (b << 1) | bits[i + j];
      dataCw.push(b);
    }
    let padIdx = 0;
    while (dataCw.length < dataCwCount) {
      dataCw.push(padIdx % 2 === 0 ? 0xEC : 0x11);
      padIdx++;
    }

    const gfExp = new Uint8Array(512);
    const gfLog = new Uint8Array(256);
    let x = 1;
    for (let i = 0; i < 255; i++) {
      gfExp[i] = x;
      gfLog[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11D;
    }
    for (let i = 255; i < 512; i++) gfExp[i] = gfExp[i - 255];
    const gfMul = (a, b) => (a === 0 || b === 0) ? 0 : gfExp[gfLog[a] + gfLog[b]];

    const rsBlocks = (ver === 6 || ver === 7) ? 2 : 1;
    const ecPerBlock = ecCw / rsBlocks;
    let gen = [1];
    for (let i = 0; i < ecPerBlock; i++) {
      const next = new Array(gen.length + 1).fill(0);
      for (let j = 0; j < gen.length; j++) {
        next[j] ^= gen[j];
        next[j + 1] ^= gfMul(gen[j], gfExp[i]);
      }
      gen = next;
    }
    const rsRemainder = (block) => {
      const rem = new Array(ecPerBlock).fill(0);
      for (const b of block) {
        const factor = b ^ rem.shift();
        rem.push(0);
        for (let j = 0; j < ecPerBlock; j++) rem[j] ^= gfMul(gen[j + 1], factor);
      }
      return rem;
    };

    let finalCw = [];
    if (rsBlocks === 1) {
      finalCw = dataCw.concat(rsRemainder(dataCw));
    } else {
      const half = dataCwCount / 2;
      const b1 = dataCw.slice(0, half), b2 = dataCw.slice(half);
      const e1 = rsRemainder(b1), e2 = rsRemainder(b2);
      for (let i = 0; i < half; i++) finalCw.push(b1[i], b2[i]);
      for (let i = 0; i < ecPerBlock; i++) finalCw.push(e1[i], e2[i]);
    }

    const size = ver * 4 + 17;
    const mat = Array.from({ length: size }, () => new Uint8Array(size));
    const used = Array.from({ length: size }, () => new Uint8Array(size));
    const setMod = (r, c, dark) => {
      if (r >= 0 && r < size && c >= 0 && c < size) {
        mat[r][c] = dark ? 1 : 0;
        used[r][c] = 1;
      }
    };

    const placeFinder = (oy, ox) => {
      for (let dy = -1; dy <= 7; dy++) {
        for (let dx = -1; dx <= 7; dx++) {
          const r = oy + dy, c = ox + dx;
          if (r < 0 || r >= size || c < 0 || c >= size) continue;
          const inOuter = dy >= 0 && dy <= 6 && dx >= 0 && dx <= 6;
          const dark = inOuter && (dy === 0 || dy === 6 || dx === 0 || dx === 6 || (dy >= 2 && dy <= 4 && dx >= 2 && dx <= 4));
          setMod(r, c, dark);
        }
      }
    };
    placeFinder(0, 0);
    placeFinder(0, size - 7);
    placeFinder(size - 7, 0);

    for (let i = 8; i < size - 8; i++) {
      if (!used[6][i]) setMod(6, i, i % 2 === 0);
      if (!used[i][6]) setMod(i, 6, i % 2 === 0);
    }

    if (ver >= 2) {
      const ALIGN = { 2: [6, 18], 3: [6, 22], 4: [6, 26], 5: [6, 30], 6: [6, 34], 7: [6, 22, 38] }[ver] || [];
      for (const ay of ALIGN) {
        for (const ax of ALIGN) {
          if (used[ay][ax]) continue;
          for (let dy = -2; dy <= 2; dy++) {
            for (let dx = -2; dx <= 2; dx++) {
              const d = Math.max(Math.abs(dy), Math.abs(dx));
              setMod(ay + dy, ax + dx, d !== 1);
            }
          }
        }
      }
    }

    for (let i = 0; i < 9; i++) {
      if (i !== 6) { used[8][i] = 1; used[i][8] = 1; }
    }
    for (let i = 0; i < 8; i++) {
      used[8][size - 1 - i] = 1;
      used[size - 1 - i][8] = 1;
    }
    setMod(size - 8, 8, true);

    const allBits = [];
    finalCw.forEach(cw => {
      for (let i = 7; i >= 0; i--) allBits.push((cw >>> i) & 1);
    });
    let bitIdx = 0, upward = true;
    for (let col = size - 1; col > 0; col -= 2) {
      if (col === 6) col--;
      for (let step = 0; step < size; step++) {
        const r = upward ? (size - 1 - step) : step;
        for (let dc = 0; dc < 2; dc++) {
          const c = col - dc;
          if (used[r][c]) continue;
          const bit = bitIdx < allBits.length ? allBits[bitIdx++] : 0;
          mat[r][c] = bit ^ ((r + c) % 2 === 0 ? 1 : 0);
        }
      }
      upward = !upward;
    }

    const fmt = 0x77C4;
    const f1 = [[8,0],[8,1],[8,2],[8,3],[8,4],[8,5],[8,7],[8,8],[7,8],[5,8],[4,8],[3,8],[2,8],[1,8],[0,8]];
    const f2 = [[size-1,8],[size-2,8],[size-3,8],[size-4,8],[size-5,8],[size-6,8],[size-7,8],[8,size-8],[8,size-7],[8,size-6],[8,size-5],[8,size-4],[8,size-3],[8,size-2],[8,size-1]];
    for (let i = 0; i < 15; i++) {
      const b = (fmt >>> (14 - i)) & 1;
      mat[f1[i][0]][f1[i][1]] = b;
      mat[f2[i][0]][f2[i][1]] = b;
    }
    return mat;
  }

  function drawQrToCanvas(canvas, text, opts) {
    if (!canvas) return;
    const cfg = Object.assign({ sizePx: 260, quiet: 4, fg: "#161412", bg: "#ffffff" }, opts || {});
    const mat = qrEncodeMatrix(text);
    const n = mat.length;
    const total = n + cfg.quiet * 2;
    const scale = Math.max(4, Math.floor(cfg.sizePx / total));
    canvas.width = canvas.height = total * scale;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = cfg.bg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = cfg.fg;
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) {
          ctx.fillRect((c + cfg.quiet) * scale, (r + cfg.quiet) * scale, scale, scale);
        }
      }
    }
  }

  function qrToSvg(text, opts) {
    const cfg = Object.assign({ quiet: 4, fg: "#161412", bg: "#ffffff" }, opts || {});
    const mat = qrEncodeMatrix(text);
    const n = mat.length;
    const total = n + cfg.quiet * 2;
    let d = "";
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (mat[r][c]) {
          d += "M" + (c + cfg.quiet) + "," + (r + cfg.quiet) + "h1v1h-1z";
        }
      }
    }
    return '<?xml version="1.0" encoding="UTF-8"?>' +
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" shape-rendering="crispEdges">' +
      '<rect width="100%" height="100%" fill="' + cfg.bg + '"/>' +
      '<path d="' + d + '" fill="' + cfg.fg + '"/>' +
      '</svg>';
  }

  function roundRectPath(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawPosterCanvas(text, opts) {
    const cfg = Object.assign({
      logoSrc: "assets/logo-dark.png",
      eyebrow: "18 ОБЕКТА В СОФИЯ · ПОД 2 МИН.",
      titleLine1: "Стани част от екипа",
      titleLine2: "на PizzaLab!",
      scanCta: "Сканирай с камерата на телефона",
      scanSub: "4 бързи стъпки · без нужно CV",
      footerContact: "0700 42 888  ·  help@pizzalab.bg"
    }, opts || {});

    return new Promise((resolve) => {
      const W = 1240;
      const H = 1754;
      const canvas = document.createElement("canvas");
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext("2d");

      const finishDraw = (logoImg) => {
        // Warm PizzaLab background + subtle yellow/red aura
        ctx.fillStyle = "#F7F7F5";
        ctx.fillRect(0, 0, W, H);

        const g1 = ctx.createRadialGradient(140, 120, 20, 140, 120, 620);
        g1.addColorStop(0, "rgba(251, 203, 49, 0.34)");
        g1.addColorStop(1, "rgba(251, 203, 49, 0)");
        ctx.fillStyle = g1;
        ctx.fillRect(0, 0, W, H);

        const g2 = ctx.createRadialGradient(W - 120, 260, 20, W - 120, 260, 560);
        g2.addColorStop(0, "rgba(204, 28, 34, 0.14)");
        g2.addColorStop(1, "rgba(204, 28, 34, 0)");
        ctx.fillStyle = g2;
        ctx.fillRect(0, 0, W, H);

        // Top yellow -> red brand stripe
        const bar = ctx.createLinearGradient(0, 0, W, 0);
        bar.addColorStop(0, "#FBCB31");
        bar.addColorStop(0.55, "#F59E0B");
        bar.addColorStop(1, "#CC1C22");
        ctx.fillStyle = bar;
        ctx.fillRect(0, 0, W, 22);

        // Logo centered at top
        let cursorY = 92;
        if (logoImg && logoImg.naturalWidth > 0) {
          const lh = 92;
          const lw = Math.round((logoImg.naturalWidth / logoImg.naturalHeight) * lh);
          ctx.drawImage(logoImg, (W - lw) / 2, cursorY, lw, lh);
          cursorY += lh + 38;
        } else {
          ctx.fillStyle = "#1A1A1A";
          ctx.font = "900 54px Montserrat, Manrope, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("PIZZALAB", W / 2, cursorY + 54);
          cursorY += 108;
        }

        // Eyebrow pill
        ctx.font = "800 24px Manrope, sans-serif";
        ctx.textAlign = "center";
        const pillW = Math.min(W - 160, ctx.measureText(cfg.eyebrow).width + 64);
        roundRectPath(ctx, (W - pillW) / 2, cursorY, pillW, 50, 25);
        ctx.fillStyle = "rgba(204, 28, 34, 0.1)";
        ctx.fill();
        ctx.strokeStyle = "rgba(204, 28, 34, 0.25)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.fillStyle = "#CC1C22";
        ctx.fillText(cfg.eyebrow, W / 2, cursorY + 33);
        cursorY += 86;

        // Main headline with yellow highlight under PizzaLab!
        ctx.fillStyle = "#161614";
        ctx.font = "900 78px Montserrat, Manrope, sans-serif";
        ctx.fillText(cfg.titleLine1, W / 2, cursorY + 62);
        cursorY += 94;

        const hlW = 424;
        ctx.fillStyle = "#FBCB31";
        roundRectPath(ctx, (W - hlW) / 2 + 82, cursorY + 34, hlW, 38, 10);
        ctx.fill();
        ctx.fillStyle = "#161614";
        ctx.fillText(cfg.titleLine2, W / 2, cursorY + 62);
        cursorY += 116;

        // White floating QR card (NO raw URL printed underneath!)
        const cardW = 790;
        const cardH = 815;
        const cardX = (W - cardW) / 2;
        const cardY = cursorY;

        ctx.save();
        ctx.shadowColor = "rgba(24, 24, 22, 0.12)";
        ctx.shadowBlur = 42;
        ctx.shadowOffsetY = 16;
        roundRectPath(ctx, cardX, cardY, cardW, cardH, 42);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.restore();

        roundRectPath(ctx, cardX, cardY, cardW, cardH, 42);
        ctx.strokeStyle = "rgba(24, 24, 22, 0.08)";
        ctx.lineWidth = 3;
        ctx.stroke();

        // Draw crisp QR matrix inside card
        const qrCanvas = document.createElement("canvas");
        drawQrToCanvas(qrCanvas, text, { sizePx: 590, quiet: 3, fg: "#161412", bg: "#FFFFFF" });
        const qrBox = 590;
        const qrX = (W - qrBox) / 2;
        const qrY = cardY + 46;

        roundRectPath(ctx, qrX - 16, qrY - 16, qrBox + 32, qrBox + 32, 26);
        ctx.strokeStyle = "#FBCB31";
        ctx.lineWidth = 6;
        ctx.stroke();

        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(qrCanvas, qrX, qrY, qrBox, qrBox);
        ctx.imageSmoothingEnabled = true;

        // Scan instruction inside card
        ctx.fillStyle = "#CC1C22";
        ctx.font = "800 34px Montserrat, Manrope, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText(cfg.scanCta, W / 2, qrY + qrBox + 74);

        ctx.fillStyle = "#5C5C5A";
        ctx.font = "700 25px Manrope, sans-serif";
        ctx.fillText(cfg.scanSub, W / 2, qrY + qrBox + 116);

        // 4 Perks grid (NO food vouchers!)
        const perks = [
          "Безплатна консумация",
          "График 4 / 6 / 8 ч.",
          "Платено обучение",
          "Бонуси и развитие"
        ];
        const pY0 = cardY + cardH + 54;
        const pW = 480;
        const pH = 74;
        const gapX = 36;
        const gapY = 22;
        const startX = (W - (pW * 2 + gapX)) / 2;

        perks.forEach((lbl, idx) => {
          const col = idx % 2;
          const row = Math.floor(idx / 2);
          const x = startX + col * (pW + gapX);
          const y = pY0 + row * (pH + gapY);

          roundRectPath(ctx, x, y, pW, pH, 20);
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.strokeStyle = "rgba(24, 24, 22, 0.1)";
          ctx.lineWidth = 2;
          ctx.stroke();

          ctx.beginPath();
          ctx.arc(x + 38, y + pH / 2, 14, 0, Math.PI * 2);
          ctx.fillStyle = "#FBCB31";
          ctx.fill();
          ctx.strokeStyle = "#CC1C22";
          ctx.lineWidth = 3;
          ctx.stroke();

          ctx.fillStyle = "#1A1A1A";
          ctx.font = "800 27px Manrope, sans-serif";
          ctx.textAlign = "left";
          ctx.fillText(lbl, x + 70, y + 46);
        });

        // Bottom contact footer
        ctx.fillStyle = bar;
        ctx.fillRect(0, H - 14, W, 14);
        ctx.textAlign = "center";
        ctx.fillStyle = "#5C5C5A";
        ctx.font = "700 26px Manrope, sans-serif";
        ctx.fillText("PizzaLab  ·  " + cfg.footerContact, W / 2, H - 46);

        resolve(canvas);
      };

      if (cfg.logoSrc) {
        const img = new Image();
        img.crossOrigin = "anonymous";
        img.onload = () => finishDraw(img);
        img.onerror = () => finishDraw(null);
        img.src = cfg.logoSrc;
      } else {
        finishDraw(null);
      }
    });
  }

  window.PL_QR = { encode: qrEncodeMatrix, drawToCanvas: drawQrToCanvas, toSvg: qrToSvg, drawPoster: drawPosterCanvas };
})();
