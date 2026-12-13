/**
 * rig-engine.js v8.1.1
 * Mesin animasi flat vector 30 FPS dengan pembaca struktur EBML WebM yang presisi
 * (melompati setiap blok payload agar tidak pernah salah baca byte video).
 */
(function () {
  'use strict';

  const EXPECTED_VERSION = '8.1.1';

  const Tween = {
    clamp: function (v, min, max) { return Math.max(min, Math.min(max, v)); },
    lerp: function (a, b, t) { return a + (b - a) * t; },
    easeInOutCubic: function (t) {
      return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    },
    easeOutBack: function (t) {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
    }
  };

  function checkModuleIntegrity() {
    const mismatched = [];
    if (!window.NICHE_CONFIG || window.NICHE_CONFIG.version !== EXPECTED_VERSION) {
      mismatched.push(`niche-config.js (${window.NICHE_CONFIG ? window.NICHE_CONFIG.version : 'hilang'})`);
    }
    if (!window.LIB_BACKGROUNDS || window.LIB_BACKGROUNDS.version !== EXPECTED_VERSION) {
      mismatched.push(`lib-backgrounds.js (${window.LIB_BACKGROUNDS ? window.LIB_BACKGROUNDS.version : 'hilang'})`);
    }
    if (!window.LIB_ASSETS || window.LIB_ASSETS.version !== EXPECTED_VERSION) {
      mismatched.push(`lib-assets.js (${window.LIB_ASSETS ? window.LIB_ASSETS.version : 'hilang'})`);
    }
    return { ok: mismatched.length === 0, expected: EXPECTED_VERSION, mismatched };
  }

  function computeLipSyncPhase(active, localT, text) {
    if (!active || !text) return 0;
    const wave = Math.abs(Math.sin(localT * 13.5) * Math.cos(localT * 5.3));
    return Tween.clamp(wave * 1.15, 0, 1);
  }

  function blendPosesInto(target, fromPose, toPose, t) {
    const keys = ['badanTilt', 'kepalaTilt', 'bahuKiri', 'sikuKiri', 'bahuKanan', 'sikuKanan', 'kakiKiri', 'kakiKanan', 'bobOffset'];
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      target[k] = Tween.lerp(fromPose[k] || 0, toPose[k] || 0, t);
    }
    target.heldItem = toPose.heldItem || null;
    target.isWalking = Boolean(toPose.isWalking);
    target.pointsDown = Boolean(toPose.pointsDown);
  }

  function resolveSceneLayout(bgId, rawProps, actors) {
    const bgLib = window.LIB_BACKGROUNDS;
    const assetLib = window.LIB_ASSETS;
    const sceneMeta = (bgLib && bgLib.SCENES && bgLib.SCENES[bgId]) || {
      anchors: {
        dinding_atas: { x: 360, y: 500 },
        lantai_tengah: { x: 360, y: 1035 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 955 }
      }
    };

    const resolvedProps = [];
    const slotUsage = {};
    let leftOccupied = false;
    let rightOccupied = false;

    (rawProps || []).forEach((item) => {
      const propId = typeof item === 'string' ? item : item.id;
      const meta = assetLib && assetLib.PROPS ? assetLib.PROPS[propId] : null;
      if (!meta) return;

      const anchorKey = (typeof item === 'object' && item.anchor) ? item.anchor : (meta.anchor || 'lantai_tengah');
      const basePt = sceneMeta.anchors[anchorKey] || sceneMeta.anchors.lantai_tengah;
      const countInSlot = slotUsage[anchorKey] || 0;
      slotUsage[anchorKey] = countInSlot + 1;

      const autoShiftX = countInSlot * (anchorKey === 'pinggir_kanan' ? -45 : 45);
      const x = (typeof item === 'object' && typeof item.x === 'number') ? item.x : (basePt.x + autoShiftX);
      const y = (typeof item === 'object' && typeof item.y === 'number') ? item.y : (basePt.y - (anchorKey === 'dinding_atas' ? 60 : 0));

      if (meta.blocksFeet) {
        if (x < 250) leftOccupied = true;
        if (x > 470) rightOccupied = true;
      }
      resolvedProps.push({ id: propId, x, y, anchor: anchorKey });
    });

    const count = Math.max(1, actors.length);
    const minX = leftOccupied ? 255 : 210;
    const maxX = rightOccupied ? 465 : 510;
    const safeActorXs = actors.map((a, idx) => {
      if (typeof a.customX === 'number') return Tween.clamp(a.customX, 175, 545);
      if (count === 1) return 360;
      if (count === 2) return idx === 0 ? Math.max(minX, 255) : Math.min(maxX, 465);
      return Math.round(minX + (idx / (count - 1)) * (maxX - minX));
    });

    return { resolvedProps, safeActorXs };
  }

  function drawHeldItem(ctx, itemType, nowSec, strokeW) {
    ctx.save();
    ctx.lineWidth = strokeW || 4;
    ctx.strokeStyle = '#2B1E1A';

    if (itemType === 'gunting') {
      const snip = Math.abs(Math.sin(nowSec * 9)) * 0.35;
      ctx.fillStyle = '#CBD5E1';
      ctx.save();
      ctx.rotate(-snip);
      ctx.fillRect(0, -4, 42, 6);
      ctx.strokeRect(0, -4, 42, 6);
      ctx.restore();

      ctx.save();
      ctx.rotate(snip);
      ctx.fillRect(0, 0, 42, 6);
      ctx.strokeRect(0, 0, 42, 6);
      ctx.restore();

      ctx.fillStyle = '#D64545';
      ctx.beginPath();
      ctx.arc(-6, -6, 8, 0, Math.PI * 2);
      ctx.arc(-6, 8, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (itemType === 'hp') {
      ctx.fillStyle = '#2B1E1A';
      ctx.beginPath();
      ctx.roundRect(-14, -36, 28, 46, 5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#8EC9F0';
      ctx.fillRect(-10, -31, 20, 34);
      if (Math.sin(nowSec * 6) > 0) {
        ctx.fillStyle = '#D64545';
        ctx.beginPath();
        ctx.arc(0, -22, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (itemType === 'megafon') {
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.moveTo(0, -8);
      ctx.lineTo(38, -22);
      ctx.lineTo(38, 22);
      ctx.lineTo(0, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const wave = (nowSec * 24) % 18;
      ctx.strokeStyle = '#D64545';
      ctx.beginPath();
      ctx.arc(42 + wave, 0, 14, -0.5, 0.5);
      ctx.stroke();
    }

    ctx.restore();
  }

  function drawPropVector(ctx, prop, nowSec, strokeW, interactionState) {
    const id = prop.id;
    ctx.save();
    ctx.translate(prop.x, prop.y);
    ctx.lineWidth = strokeW || 4;
    ctx.strokeStyle = '#2B1E1A';
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (id === 'lubang_jalan') {
      ctx.fillStyle = '#2B1E1A';
      ctx.beginPath();
      ctx.ellipse(0, 0, 92, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#3A7BD5';
      ctx.beginPath();
      ctx.ellipse(0, 3, 76, 17, 0, 0, Math.PI * 2);
      ctx.fill();

      const ripple = (nowSec * 18) % 24;
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 3, 22 + ripple, 5 + ripple * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
    } else if (id === 'pita_peresmian') {
      [-105, 105].forEach((tx) => {
        ctx.fillStyle = '#F2C14E';
        ctx.fillRect(tx - 7, -86, 14, 86);
        ctx.strokeRect(tx - 7, -86, 14, 86);
      });

      const isCut = interactionState && interactionState.ribbonCut;
      ctx.strokeStyle = '#D64545';
      ctx.lineWidth = 10;
      if (isCut) {
        const sway = Math.sin(nowSec * 5) * 6;
        ctx.beginPath();
        ctx.moveTo(-98, -70);
        ctx.quadraticCurveTo(-55, -35, -24 + sway, -12);
        ctx.moveTo(98, -70);
        ctx.quadraticCurveTo(55, -35, 24 - sway, -12);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.moveTo(-98, -70);
        ctx.quadraticCurveTo(0, -56 + Math.sin(nowSec * 4) * 3, 98, -70);
        ctx.stroke();
      }
    } else if (id === 'grafik_naik_turun') {
      ctx.fillStyle = '#FFF3D6';
      ctx.fillRect(-105, -72, 210, 144);
      ctx.strokeRect(-105, -72, 210, 144);

      ctx.fillStyle = '#2B1E1A';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GRAFIK HARGA & DOMPET', 0, -46);

      ctx.strokeStyle = '#4CAF50';
      ctx.beginPath();
      ctx.moveTo(-82, 15);
      ctx.lineTo(-30, -10);
      ctx.lineTo(25, -22);
      ctx.lineTo(80, -34);
      ctx.stroke();

      ctx.strokeStyle = '#D64545';
      ctx.beginPath();
      ctx.moveTo(-82, 18);
      ctx.lineTo(-25, 32);
      ctx.lineTo(30, 44);
      ctx.lineTo(80, 52);
      ctx.stroke();
    } else if (id === 'papan_proyek_baru') {
      ctx.fillStyle = '#8B5A3C';
      ctx.fillRect(-44, -105, 10, 105);
      ctx.fillRect(34, -105, 10, 105);

      ctx.fillStyle = '#F2C14E';
      ctx.fillRect(-72, -145, 144, 86);
      ctx.strokeRect(-72, -145, 144, 86);

      ctx.fillStyle = '#2B1E1A';
      ctx.font = 'bold 14px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('PROYEK TAHAP II', 0, -116);
      ctx.font = 'bold 13px sans-serif';
      ctx.fillText('ANGGARAN CAIR', 0, -94);
      ctx.fillStyle = '#D64545';
      ctx.fillText('MOHON BERSABAR', 0, -73);
    } else if (id === 'gerobak_kopi') {
      ctx.fillStyle = '#8B5A3C';
      ctx.fillRect(-62, -92, 124, 72);
      ctx.strokeRect(-62, -92, 124, 72);

      ctx.fillStyle = '#FFF3D6';
      ctx.fillRect(-52, -80, 104, 26);
      ctx.fillStyle = '#2B1E1A';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KOPI & GORENGAN', 0, -62);

      [-38, 38].forEach((wx) => {
        ctx.fillStyle = '#2B1E1A';
        ctx.beginPath();
        ctx.arc(wx, -14, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    } else if (id === 'spanduk_protes') {
      const wave = Math.sin(nowSec * 3.5) * 3;
      ctx.fillStyle = '#FFF3D6';
      ctx.fillRect(-125, -52 + wave, 250, 92);
      ctx.strokeRect(-125, -52 + wave, 250, 92);
      ctx.fillStyle = '#D64545';
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('JANJI MANIS TERUS!', 0, -10 + wave);
      ctx.fillStyle = '#2B1E1A';
      ctx.font = 'bold 15px sans-serif';
      ctx.fillText('REALISASI KAPAN?', 0, 20 + wave);
    } else if (id === 'tumpukan_berkas') {
      for (let i = 0; i < 4; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#FFF3D6' : '#F2C14E';
        ctx.fillRect(-45 + (i % 2) * 4, -22 - i * 18, 90, 18);
        ctx.strokeRect(-45 + (i % 2) * 4, -22 - i * 18, 90, 18);
      }
    } else if (id === 'kerucut_jalan') {
      ctx.fillStyle = '#D64545';
      ctx.beginPath();
      ctx.moveTo(-26, 0);
      ctx.lineTo(-8, -68);
      ctx.lineTo(8, -68);
      ctx.lineTo(26, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'mikrofon_berita') {
      ctx.fillStyle = '#2B1E1A';
      ctx.fillRect(-4, -85, 8, 85);
      ctx.fillStyle = '#D64545';
      ctx.beginPath();
      ctx.arc(0, -92, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (id === 'tiang_listrik') {
      ctx.fillStyle = '#64748B';
      ctx.fillRect(-10, -240, 20, 240);
      ctx.strokeRect(-10, -240, 20, 240);
      ctx.beginPath();
      ctx.moveTo(-45, -210);
      ctx.lineTo(45, -210);
      ctx.stroke();
    } else if (id === 'hp') {
      ctx.fillStyle = '#2B1E1A';
      ctx.fillRect(-3, -75, 6, 75);
      ctx.fillStyle = '#3A7BD5';
      ctx.fillRect(-18, -118, 36, 54);
      ctx.strokeRect(-18, -118, 36, 54);
    } else if (id === 'megafon') {
      ctx.fillStyle = '#F2C14E';
      ctx.beginPath();
      ctx.moveTo(-25, -24);
      ctx.lineTo(24, -42);
      ctx.lineTo(24, -6);
      ctx.lineTo(-25, -16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (id === 'tv_berita') {
      ctx.fillStyle = '#8B5A3C';
      ctx.fillRect(-50, -58, 100, 58);
      ctx.strokeRect(-50, -58, 100, 58);
      ctx.fillStyle = '#1F2937';
      ctx.fillRect(-62, -168, 124, 100);
      ctx.strokeRect(-62, -168, 124, 100);
      ctx.fillStyle = '#3A7BD5';
      ctx.fillRect(-54, -160, 108, 84);
      ctx.fillStyle = '#D64545';
      ctx.fillRect(-54, -102, 108, 22);
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('BERITA', 0, -86);
      ctx.fillStyle = 'rgba(255, 255, 255, ' + (0.08 + Math.abs(Math.sin(nowSec * 7)) * 0.16) + ')';
      ctx.fillRect(-54, -160, 108, 58);
    } else if (id === 'ember_galon') {
      ctx.fillStyle = 'rgba(147, 197, 253, 0.9)';
      ctx.beginPath();
      ctx.roundRect(-72, -104, 52, 96, 10);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#3A7BD5';
      ctx.fillRect(-68, -50, 44, 38);
      ctx.fillStyle = '#3A7BD5';
      ctx.fillRect(-60, -124, 28, 20);
      ctx.strokeRect(-60, -124, 28, 20);
      ctx.fillStyle = '#D64545';
      ctx.beginPath();
      ctx.moveTo(8, -62);
      ctx.lineTo(62, -62);
      ctx.lineTo(55, -3);
      ctx.lineTo(15, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(35, -62, 27, Math.PI, 0);
      ctx.stroke();
    } else if (id === 'tabung_gas') {
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.roundRect(-27, -94, 54, 94, 18);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9CA3AF';
      ctx.fillRect(-10, -114, 20, 22);
      ctx.strokeRect(-10, -114, 20, 22);
      ctx.beginPath();
      ctx.arc(0, -124, 12, Math.PI, 0);
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('GAS', 0, -42);
    } else if (id === 'layar_harga_merah') {
      ctx.fillStyle = '#111827';
      ctx.fillRect(-115, -70, 230, 140);
      ctx.strokeRect(-115, -70, 230, 140);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)';
      ctx.lineWidth = 2;
      [-30, 5, 40].forEach((gy) => { ctx.beginPath(); ctx.moveTo(-100, gy); ctx.lineTo(100, gy); ctx.stroke(); });
      ctx.strokeStyle = '#EF4444';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-98, -36);
      ctx.lineTo(-62, -22);
      ctx.lineTo(-34, -30);
      ctx.lineTo(0, 8);
      ctx.lineTo(30, 0);
      ctx.lineTo(62, 38);
      ctx.lineTo(92, 52);
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.arc(92, 52, 6 + Math.abs(Math.sin(nowSec * 6)) * 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 15px sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('HARGA', -100, -48);
    } else if (id === 'komentar_netizen') {
      const kata = ['wkwk', 'parah', 'gila', 'kok bisa?'];
      for (let i = 0; i < 3; i++) {
        const ph = (nowSec * 0.45 + i / 3) % 1;
        const by = 70 - ph * 190;
        const bx = [-70, 15, 85][i];
        ctx.save();
        ctx.globalAlpha = Math.sin(Math.PI * ph);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.roundRect(bx - 48, by - 17, 96, 34, 15);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#2B1E1A';
        ctx.font = 'bold 16px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(kata[(i + Math.floor(nowSec * 0.45 + i / 3)) % kata.length], bx, by + 5);
        ctx.restore();
      }
    } else if (id === 'jam_dinding') {
      ctx.fillStyle = '#FFF3D6';
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      for (let t = 0; t < 12; t++) {
        const a = (t / 12) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(Math.sin(a) * 42, -Math.cos(a) * 42);
        ctx.lineTo(Math.sin(a) * 48, -Math.cos(a) * 48);
        ctx.stroke();
      }
      const am = nowSec * 2.4;
      const ah = nowSec * 0.2;
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(am) * 38, -Math.cos(am) * 38); ctx.stroke();
      ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(Math.sin(ah) * 24, -Math.cos(ah) * 24); ctx.stroke();
    } else {
      ctx.fillStyle = '#8B5A3C';
      ctx.fillRect(-95, -62, 190, 62);
      ctx.strokeRect(-95, -62, 190, 62);
    }

    ctx.restore();
  }

  function drawArticulatedArm(ctx, shoulderX, shoulderY, upperAngle, elbowAngle, sleeveColor, skinColor, heldItem, nowSec, strokeW) {
    ctx.save();
    ctx.translate(shoulderX, shoulderY);
    ctx.rotate(upperAngle);

    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.roundRect(-8, 0, 16, 40, 7);
    ctx.fill();
    ctx.stroke();

    ctx.translate(0, 38);
    ctx.rotate(elbowAngle);

    ctx.fillStyle = sleeveColor;
    ctx.beginPath();
    ctx.roundRect(-7, 0, 14, 38, 6);
    ctx.fill();
    ctx.stroke();

    ctx.translate(0, 40);
    ctx.fillStyle = skinColor;
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(7, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (heldItem) {
      drawHeldItem(ctx, heldItem, nowSec, strokeW);
    }

    ctx.restore();
  }

  function drawActorCharacter(ctx, actor, groundY, nowSec, strokeW) {
    const assetLib = window.LIB_ASSETS;
    const costume = assetLib.COSTUMES[actor.kostum] || assetLib.COSTUMES.warga_santai;
    const expr = assetLib.EXPRESSIONS[actor.ekspresi] || assetLib.EXPRESSIONS.netral;
    const skin = assetLib.SKIN_TONES[actor.kulitIdx % assetLib.SKIN_TONES.length];
    const pose = actor.pose || assetLib.POSES.netral;
    const strokeCol = '#2B1E1A';

    const walkSwing = pose.isWalking ? Math.sin(nowSec * 10) * 0.35 : 0;
    const breathe = Math.sin(nowSec * 3.2 + (actor.seed || 0)) * 2.2;
    const baseY = groundY + (pose.bobOffset || 0) - Math.abs(walkSwing) * 6;

    const blinkCycle = (nowSec + (actor.seed || 0) * 1.3) % 3.2;
    const isBlinking = blinkCycle > 3.06;

    ctx.save();
    ctx.translate(actor.x, baseY);
    ctx.lineWidth = strokeW || 4;
    ctx.strokeStyle = strokeCol;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    ctx.fillStyle = 'rgba(43, 30, 26, 0.22)';
    ctx.beginPath();
    ctx.ellipse(0, 4, 40, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    [-15, 15].forEach((kx, idx) => {
      const kAngle = (idx === 0 ? (pose.kakiKiri || 0) + walkSwing : (pose.kakiKanan || 0) - walkSwing);
      ctx.save();
      ctx.translate(kx, -86);
      ctx.rotate(kAngle);
      ctx.fillStyle = costume.celana;
      ctx.fillRect(-10, 0, 20, 76);
      ctx.strokeRect(-10, 0, 20, 76);
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.roundRect(-12, 70, 26, 15, 6);
      ctx.fill();
      ctx.restore();
    });

    ctx.save();
    ctx.translate(0, -86 + breathe);
    ctx.rotate(pose.badanTilt || 0);

    drawArticulatedArm(
      ctx,
      -28,
      -88,
      (pose.bahuKiri || 0.08) - walkSwing * 0.6,
      pose.sikuKiri || -0.15,
      costume.baju,
      skin,
      null,
      nowSec,
      strokeW
    );

    ctx.fillStyle = costume.baju;
    ctx.beginPath();
    ctx.roundRect(-33, -102, 66, 104, 15);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = costume.dalam;
    ctx.beginPath();
    ctx.moveTo(-13, -102);
    ctx.lineTo(0, -76);
    ctx.lineTo(13, -102);
    ctx.closePath();
    ctx.fill();

    if (costume.dasi) {
      ctx.fillStyle = costume.dasi;
      ctx.beginPath();
      ctx.moveTo(-5, -88);
      ctx.lineTo(5, -88);
      ctx.lineTo(7, -42);
      ctx.lineTo(0, -34);
      ctx.lineTo(-7, -42);
      ctx.closePath();
      ctx.fill();
    }

    if (costume.lanyard) {
      ctx.save();
      ctx.strokeStyle = '#3A7BD5';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-14, -102);
      ctx.lineTo(0, -48);
      ctx.lineTo(14, -102);
      ctx.stroke();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 3;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(-10, -50, 20, 26);
      ctx.strokeRect(-10, -50, 20, 26);
      ctx.restore();
    }

    drawArticulatedArm(
      ctx,
      28,
      -88,
      (pose.bahuKanan || -0.08) + walkSwing * 0.6,
      pose.sikuKanan || -0.15,
      costume.baju,
      skin,
      pose.heldItem || null,
      nowSec,
      strokeW
    );

    ctx.save();
    ctx.translate(0, -142);
    ctx.rotate(pose.kepalaTilt || 0);

    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(0, 0, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (costume.topi === 'peci') {
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.roundRect(-33, -52, 66, 25, 6);
      ctx.fill();
    } else if (costume.topi === 'helm_ojol') {
      ctx.fillStyle = '#4CAF50';
      ctx.beginPath();
      ctx.arc(0, -8, 45, Math.PI, 0);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = strokeCol;
      ctx.fillRect(-43, -12, 86, 10);
    } else if (costume.topi === 'kerudung') {
      ctx.strokeStyle = '#8B5A3C';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(0, 2, 44, Math.PI * 0.85, Math.PI * 2.15);
      ctx.stroke();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = strokeW || 4;
    } else if (costume.topi === 'tudung_hoodie') {
      ctx.strokeStyle = costume.baju;
      ctx.lineWidth = 13;
      ctx.beginPath();
      ctx.arc(0, 0, 45, Math.PI * 0.82, Math.PI * 2.18);
      ctx.stroke();
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = strokeW || 4;
    } else if (costume.topi === 'caping') {
      ctx.fillStyle = '#E6C27A';
      ctx.beginPath();
      ctx.ellipse(0, -30, 58, 13, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-33, -30);
      ctx.lineTo(0, -76);
      ctx.lineTo(33, -30);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (costume.topi === 'ikat_kepala') {
      ctx.fillStyle = '#D64545';
      ctx.fillRect(-41, -24, 82, 13);
      ctx.strokeRect(-41, -24, 82, 13);
    } else {
      ctx.fillStyle = strokeCol;
      ctx.beginPath();
      ctx.arc(0, -12, 40, Math.PI * 1.05, Math.PI * 1.95);
      ctx.fill();
    }

    const dir = actor.facing || 1;
    const eyeCenterX = dir * 10;

    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 3.5;
    [-12, 12].forEach((ox, idx) => {
      const tilt = idx === 0 ? expr.alis : -expr.alis;
      ctx.beginPath();
      ctx.moveTo(eyeCenterX + ox - 8, -14 - tilt * 0.4);
      ctx.lineTo(eyeCenterX + ox + 8, -14 + tilt * 0.4);
      ctx.stroke();
    });

    [-12, 12].forEach((ox) => {
      if (isBlinking) {
        ctx.beginPath();
        ctx.moveTo(eyeCenterX + ox - 6, -2);
        ctx.lineTo(eyeCenterX + ox + 6, -2);
        ctx.stroke();
      } else {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(eyeCenterX + ox, -2, expr.mata === 'lebar' ? 7 : 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = strokeCol;
        ctx.beginPath();
        ctx.arc(eyeCenterX + ox + dir * 1.5, -2, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    const open = actor.talkOpen || 0;
    ctx.fillStyle = '#D64545';
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 3;
    if (open > 0.08) {
      ctx.beginPath();
      ctx.ellipse(eyeCenterX, 18, 9, 3 + open * 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (expr.mulut === 'senyum') {
      ctx.beginPath();
      ctx.arc(eyeCenterX, 13, 10, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    } else if (expr.mulut === 'murung' || expr.mulut === 'geram') {
      ctx.beginPath();
      ctx.arc(eyeCenterX, 24, 10, 1.15 * Math.PI, 1.85 * Math.PI);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(eyeCenterX - 9, 18);
      ctx.lineTo(eyeCenterX + 9, 18);
      ctx.stroke();
    }

    ctx.restore();
    ctx.restore();
    ctx.restore();
  }

  function drawDialogueBubble(ctx, actor, dialogue, cfg) {
    if (!dialogue || !dialogue.text) return;
    const fontSize = (cfg && cfg.gaya && cfg.gaya.bubbleFontSize) || 28;
    const strokeCol = (cfg && cfg.gaya && cfg.gaya.strokeColor) || '#2B1E1A';
    const cardBg = (cfg && cfg.channel && cfg.channel.palette && cfg.channel.palette.kremKartu) || '#FFF3D6';
    const scale = dialogue.popScale || 1;

    const bx = Tween.clamp(actor.x, 225, 430);
    const by = 585;

    ctx.save();
    ctx.translate(bx, by);
    ctx.scale(scale, scale);

    ctx.font = `bold ${fontSize}px sans-serif`;
    const measuredW = ctx.measureText(dialogue.text).width;
    const boxW = Tween.clamp(measuredW + 46, 230, 390);
    const boxH = 92;

    ctx.fillStyle = cardBg;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(-boxW / 2, -boxH / 2, boxW, boxH, 16);
    ctx.fill();
    ctx.stroke();

    const tailOffset = Tween.clamp(actor.x - bx, -boxW / 2 + 26, boxW / 2 - 26);
    ctx.fillStyle = cardBg;
    ctx.beginPath();
    ctx.moveTo(tailOffset - 12, boxH / 2 - 2);
    ctx.lineTo(tailOffset, boxH / 2 + 18);
    ctx.lineTo(tailOffset + 12, boxH / 2 - 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#D64545';
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(String(dialogue.speakerName || '').toUpperCase(), 0, -16);

    ctx.fillStyle = strokeCol;
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillText(dialogue.text, 0, 22, boxW - 24);

    ctx.restore();
  }

  function createStudioRenderer(canvas, cfg) {
    const ctx = canvas.getContext('2d');
    const w = cfg.gaya.width || 720;
    const h = cfg.gaya.height || 1280;
    const strokeW = cfg.gaya.strokeWidth || 4;

    function renderScene(opts) {
      const nowSec = opts.nowSec || 0;
      const bgId = opts.bgId || 'jalan';
      const cam = opts.camera || { zoom: 1, panX: 0, panY: 0 };
      const actors = opts.actors || [];

      const layout = resolveSceneLayout(bgId, opts.props || [], actors);
      const sceneMeta = (window.LIB_BACKGROUNDS && window.LIB_BACKGROUNDS.SCENES[bgId]) || { groundY: 940 };
      const groundY = sceneMeta.groundY || 940;

      const interactionState = {
        ribbonCut: Boolean(opts.ribbonCut)
      };

      ctx.save();
      ctx.clearRect(0, 0, w, h);

      const safePanX = Tween.clamp(cam.panX || 0, -110, 110);
      const safePanY = Tween.clamp(cam.panY || 0, -80, 80);
      // Pivot zoom di y=900 (dekat kaki tokoh) supaya kaki tidak turun ke zona subtitle saat zoom.
      const pivotY = 900;
      ctx.translate(w / 2 + safePanX, pivotY + safePanY);
      ctx.scale(cam.zoom || 1, cam.zoom || 1);
      ctx.translate(-w / 2, -pivotY);

      if (window.LIB_BACKGROUNDS) {
        window.LIB_BACKGROUNDS.drawBackground(ctx, bgId, opts.timeOfDay || 'pagi', opts.weather || 'cerah', nowSec, w, h);
      }

      layout.resolvedProps.forEach((p) => {
        if (p.anchor === 'dinding_atas' || p.anchor === 'lantai_tengah') {
          drawPropVector(ctx, p, nowSec, strokeW, interactionState);
        }
      });

      actors.forEach((actor, idx) => {
        const walkShift = typeof actor.walkOffsetX === 'number' ? actor.walkOffsetX : 0;
        const clone = Object.assign({}, actor, { x: layout.safeActorXs[idx] + walkShift });
        drawActorCharacter(ctx, clone, groundY, nowSec, strokeW);
      });

      layout.resolvedProps.forEach((p) => {
        if (p.anchor !== 'dinding_atas' && p.anchor !== 'lantai_tengah') {
          drawPropVector(ctx, p, nowSec, strokeW, interactionState);
        }
      });

      if (opts.showRain || opts.weather === 'hujan') {
        ctx.save();
        ctx.strokeStyle = 'rgba(219, 234, 254, 0.65)';
        ctx.lineWidth = 2.5;
        for (let i = 0; i < 65; i++) {
          const rx = ((i * 73 + nowSec * 240) % (w + 180)) - 90;
          const ry = ((i * 137 + nowSec * 820) % (h + 180)) - 90;
          ctx.beginPath();
          ctx.moveTo(rx, ry);
          ctx.lineTo(rx - 8, ry + 26);
          ctx.stroke();
        }
        ctx.restore();
      }

      if (opts.dialogue) {
        const spIdx = Tween.clamp(opts.dialogue.speakerIdx || 0, 0, Math.max(0, actors.length - 1));
        const walkShift = typeof actors[spIdx].walkOffsetX === 'number' ? actors[spIdx].walkOffsetX : 0;
        const speakerClone = Object.assign({}, actors[spIdx], { x: layout.safeActorXs[spIdx] + walkShift });
        drawDialogueBubble(ctx, speakerClone, opts.dialogue, cfg);
      }

      ctx.restore();
    }

    return { renderScene };
  }

  /**
   * Parser Struktur EBML WebM Presisi:
   * Melompati ukuran tiap blok EBML sehingga tidak pernah salah membaca byte acak di dalam bitstream video.
   */
  async function analyzeVideoBlobTiming(blob, fallbackFrameTimesMs) {
    const buf = await blob.arrayBuffer();
    const bytes = new Uint8Array(buf);
    let deltas = [];

    if (blob.type && blob.type.includes('webm')) {
      deltas = parseWebmEbmlStructure(bytes);
    } else {
      deltas = parseMp4FrameDeltas(bytes);
    }

    if (!deltas || deltas.length < 5) {
      if (Array.isArray(fallbackFrameTimesMs) && fallbackFrameTimesMs.length > 2) {
        deltas = [];
        for (let i = 1; i < fallbackFrameTimesMs.length; i++) {
          deltas.push(fallbackFrameTimesMs[i] - fallbackFrameTimesMs[i - 1]);
        }
      } else {
        return { ok: false, avgFps: 0, p95Ms: 0, p99Ms: 0, pausesOver50: 0, maxPauseMs: 0, frameCount: 0 };
      }
    }

    const sorted = [...deltas].sort((a, b) => a - b);
    const sum = deltas.reduce((a, b) => a + b, 0);
    const meanMs = sum / deltas.length;
    const avgFps = meanMs > 0 ? (1000 / meanMs) : 0;
    const p95Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.95))];
    const p99Ms = sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))];
    const pausesOver50 = deltas.filter(d => d > 50).length;
    const maxPauseMs = sorted[sorted.length - 1];

    return {
      ok: true,
      frameCount: deltas.length + 1,
      avgFps: Number(avgFps.toFixed(1)),
      p95Ms: Number(p95Ms.toFixed(1)),
      p99Ms: Number(p99Ms.toFixed(1)),
      pausesOver50,
      maxPauseMs: Number(maxPauseMs.toFixed(1))
    };
  }

  function parseWebmEbmlStructure(bytes) {
    const len = bytes.length;
    const times = [];
    let clusterTime = 0;

    function readEbmlId(pos) {
      if (pos >= len) return null;
      const b0 = bytes[pos];
      if (b0 === 0) return null;
      let width = 1;
      let mask = 0x80;
      while (width <= 4 && (b0 & mask) === 0) {
        width++;
        mask >>= 1;
      }
      if (width > 4 || pos + width > len) return null;
      let id = 0;
      for (let k = 0; k < width; k++) id = (id * 256) + bytes[pos + k];
      return { id, width };
    }

    function readVintSize(pos) {
      if (pos >= len) return null;
      const b0 = bytes[pos];
      if (b0 === 0) return null;
      let width = 1;
      let mask = 0x80;
      while (width <= 8 && (b0 & mask) === 0) {
        width++;
        mask >>= 1;
      }
      if (width > 8 || pos + width > len) return null;
      let val = b0 & (mask - 1);
      let allOnes = (val === (mask - 1));
      for (let k = 1; k < width; k++) {
        val = val * 256 + bytes[pos + k];
        if (bytes[pos + k] !== 0xFF) allOnes = false;
      }
      // Unknown size (live streaming WebM)
      if (allOnes) return { val: -1, width };
      return { val, width };
    }

    let i = 0;
    while (i < len - 4) {
      const el = readEbmlId(i);
      if (!el) { i++; continue; }
      const sz = readVintSize(i + el.width);
      if (!sz) { i++; continue; }

      const headerLen = el.width + sz.width;

      // Kontainer yang dimasuki: Segment (0x18538067), Cluster (0x1F43B675), BlockGroup (0xA0)
      if (el.id === 0x18538067 || el.id === 0x1F43B675 || el.id === 0xA0) {
        i += headerLen;
        continue;
      }

      // Timecode Cluster (0xE7)
      if (el.id === 0xE7 && sz.val >= 1 && sz.val <= 8 && i + headerLen + sz.val <= len) {
        let tc = 0;
        for (let k = 0; k < sz.val; k++) tc = tc * 256 + bytes[i + headerLen + k];
        clusterTime = tc;
        i += headerLen + sz.val;
        continue;
      }

      // SimpleBlock (0xA3) atau Block (0xA1)
      if ((el.id === 0xA3 || el.id === 0xA1) && sz.val > 4 && i + headerLen + sz.val <= len) {
        const p = i + headerLen;
        const trk = readVintSize(p);
        if (trk && trk.val === 1 && p + trk.width + 2 < len) {
          const rel = (bytes[p + trk.width] << 8) | bytes[p + trk.width + 1];
          const signedRel = rel >= 0x8000 ? rel - 0x10000 : rel;
          times.push(clusterTime + signedRel);
        }
        i += headerLen + sz.val;
        continue;
      }

      // Elemen lainnya (EBML Header, Tracks, Info, Cues, Void, dll.): lompati penuh!
      if (sz.val >= 0 && i + headerLen + sz.val <= len) {
        i += headerLen + sz.val;
      } else {
        i += headerLen;
      }
    }

    if (times.length < 5) return [];
    const deltas = [];
    for (let k = 1; k < times.length; k++) {
      const d = times[k] - times[k - 1];
      if (d > 0 && d < 5000) deltas.push(d);
    }
    return deltas;
  }

  function parseMp4FrameDeltas(bytes) {
    const deltas = [];
    for (let i = 0; i < bytes.length - 24; i++) {
      if (bytes[i + 4] === 0x73 && bytes[i + 5] === 0x74 && bytes[i + 6] === 0x74 && bytes[i + 7] === 0x73) {
        const entryCount = (bytes[i + 12] << 24) | (bytes[i + 13] << 16) | (bytes[i + 14] << 8) | bytes[i + 15];
        if (entryCount > 0 && entryCount < 10000 && i + 16 + entryCount * 8 <= bytes.length) {
          for (let e = 0; e < entryCount; e++) {
            const off = i + 16 + e * 8;
            const sampleCount = ((bytes[off] << 24) | (bytes[off + 1] << 16) | (bytes[off + 2] << 8) | bytes[off + 3]) >>> 0;
            const sampleDelta = ((bytes[off + 4] << 24) | (bytes[off + 5] << 16) | (bytes[off + 6] << 8) | bytes[off + 7]) >>> 0;
            const ms = sampleDelta > 1000 ? (sampleDelta / 90) : sampleDelta;
            if (ms > 5 && ms < 1000 && sampleCount < 5000) {
              for (let c = 0; c < sampleCount; c++) deltas.push(ms);
            }
          }
          if (deltas.length >= 5) return deltas;
        }
      }
    }
    return deltas;
  }

  window.RIG_ENGINE = {
    version: EXPECTED_VERSION,
    Tween,
    checkModuleIntegrity,
    computeLipSyncPhase,
    blendPosesInto,
    resolveSceneLayout,
    createStudioRenderer,
    analyzeVideoBlobTiming
  };
})();
