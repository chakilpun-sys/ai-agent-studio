/**
 * adegan.js v2 — penghubung antara studio dan mesin karakter (rig-engine).
 * Menggambar satu adegan (beat) ke kanvas 720x1280 berdasarkan waktu lokal adegan.
 * Tambahan v2: kamera per kalimat (punch-in), geser bergantian, goyang saat kaget,
 * jalan masuk/keluar, pose berganti per kalimat, reaksi lawan bicara, transisi, teks hook.
 * Semua fungsi murni terhadap waktu (tanpa status), jadi aman untuk loncat waktu/pratinjau.
 */
(function () {
  'use strict';

  let renderer = null;
  let engine = null;
  let assets = null;
  let cctx = null;
  const cacheKalimat = new WeakMap();

  const ENTER_SEC = 1.0;
  const EXIT_SEC = 0.95;
  const CAM_SNAP_SEC = 0.18;

  function init(canvas) {
    engine = window.RIG_ENGINE;
    assets = window.LIB_ASSETS;
    if (!engine || !assets || !window.NICHE_CONFIG) throw new Error('Modul mesin karakter belum termuat');
    const cek = engine.checkModuleIntegrity();
    if (!cek.ok) throw new Error('Versi modul tidak cocok: ' + cek.mismatched.join(', '));
    renderer = engine.createStudioRenderer(canvas, window.NICHE_CONFIG);
    cctx = canvas.getContext('2d');
    return cek;
  }

  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const lerp = (a, b, t) => a + (b - a) * t;
  const easeOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  function indeksAdegan(sc) {
    const m = /(\d+)/.exec(String((sc && sc.id) || ''));
    return m ? Math.max(0, parseInt(m[1], 10) - 1) : 0;
  }

  // Pembagian waktu per kalimat (bobot = jumlah kata).
  function waktuKalimat(sc, dur) {
    let c = cacheKalimat.get(sc);
    if (!c || c.dur !== dur || c.narr !== sc.narration) {
      const ks = String(sc.narration || '').split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter(Boolean);
      // bobot sama dengan pemilih subtitle di studio supaya potongan kamera sejajar dengan subtitle
      const ws = ks.map((k) => k.split(/\s+/).filter(Boolean).reduce((sum, w) => {
        let x = Math.max(3, w.replace(/[^a-zA-Z0-9]/g, '').length);
        if (/[,;:]$/.test(w)) x += 4.5;
        if (/[.!?—…]+$/.test(w)) x += 7.5;
        return sum + x;
      }, 0) || 1);
      const tot = ws.reduce((a, b) => a + b, 0) || 1;
      let acc = 0;
      const seg = ks.map((k, i) => {
        const start = (acc / tot) * dur;
        acc += ws[i];
        return { start, end: (acc / tot) * dur };
      });
      if (!seg.length) seg.push({ start: 0, end: dur });
      c = { dur, narr: sc.narration, seg };
      cacheKalimat.set(sc, c);
    }
    return c.seg;
  }

  // Waktu (detik, lokal adegan) balon dialog muncul: pada kalimat terakhir bila ada 2 kalimat.
  function awalBalon(sc, dur) {
    const seg = waktuKalimat(sc, dur);
    return seg.length > 1 ? seg[seg.length - 1].start + 0.1 : 0.3;
  }

  function cameoAktif(sc, localT, dur) {
    return Boolean(sc.cameoText) && localT >= awalBalon(sc, dur) && localT <= (dur - 0.25);
  }

  // Aktor runtime per adegan (pose berubah tiap frame, jadi tidak disimpan di draf).
  function prepare(scenes) {
    return scenes.map((b, idx) => (b.cast && b.cast.length ? b.cast : [{ kostum: 'warga_santai', pose: 'diam', expr: 'netral' }])
      .map((c, cIdx) => {
        const facing0 = c.facing || 1;
        let enterFrom = null;
        if (b.masuk === 'kiri' || b.masuk === 'kanan') {
          const sisiKiri = (b.masuk === 'kiri') === (cIdx % 2 === 0);
          enterFrom = sisiKiri ? -400 : 400;
        }
        return {
          x: 360,
          facing: facing0,
          facing0,
          kostum: c.kostum || 'warga_santai',
          kulitIdx: typeof c.kulitIdx === 'number' ? c.kulitIdx : (cIdx % 4),
          ekspresi: c.expr || 'netral',
          expr0: c.expr || 'netral',
          expr2: c.expr2 || '',
          poseName: c.pose || 'diam',
          pose2Name: c.pose2 || '',
          walkFromX: c.walkFromX,
          walkToX: c.walkToX,
          walkOffsetX: 0,
          enterFrom,
          enterDelay: cIdx * 0.15,
          talkOpen: 0,
          seed: idx * 1.7 + cIdx * 0.9,
          pose: Object.assign({}, assets.POSES.diam)
        };
      }));
  }

  function gambarHook(sc, localT, dur) {
    if (!sc.hookText || !cctx) return;
    const tEnd = Math.min(dur, 3.2);
    if (localT > tEnd) return;
    const inP = engine.Tween.easeOutBack(clamp(localT / 0.28, 0, 1));
    const alpha = clamp((tEnd - localT) / 0.25, 0, 1);
    const teks = String(sc.hookText).toUpperCase();
    const c = cctx;
    c.save();
    c.translate(360, 395);
    c.scale(0.72 + 0.28 * inP, 0.72 + 0.28 * inP);
    c.globalAlpha = alpha;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.lineJoin = 'round';
    c.font = '900 78px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    const maxW = 640;
    const kata = teks.split(/\s+/);
    const bungkus = () => {
      const out = [];
      let cur = '';
      kata.forEach((k) => {
        const tes = cur ? cur + ' ' + k : k;
        if (c.measureText(tes).width > maxW && cur) { out.push(cur); cur = k; } else { cur = tes; }
      });
      if (cur) out.push(cur);
      return out;
    };
    let baris = bungkus();
    let lh = 88;
    if (baris.length > 4) {
      c.font = '900 62px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
      baris = bungkus();
      lh = 70;
    }
    const y0 = -((baris.length - 1) * lh) / 2;
    baris.forEach((b, i) => {
      const y = y0 + i * lh;
      c.strokeStyle = '#0B1020';
      c.lineWidth = 16;
      c.strokeText(b, 0, y);
      c.fillStyle = i === baris.length - 1 && baris.length > 1 ? '#FACC15' : '#FFFFFF';
      c.fillText(b, 0, y);
    });
    c.restore();
  }

  function draw(sc, cast, localT, dur, nowSec) {
    const T = engine.Tween;
    localT = clamp(localT, 0, dur);
    const idx = indeksAdegan(sc);
    const seg = waktuKalimat(sc, dur);
    let si = 0;
    for (let i = 0; i < seg.length; i++) if (localT >= seg[i].start - 1e-6) si = i;
    const segT = localT - seg[si].start;
    const dir = idx % 2 === 0 ? 1 : -1;
    const showCameo = cameoAktif(sc, localT, dur);
    const bStart = awalBalon(sc, dur);

    // ---- kamera: gerak pelan sepanjang adegan + snap zoom di kalimat ke-2 + goyang + transisi
    const prog = T.easeInOutCubic(clamp(localT / dur, 0, 1));
    const camFrom = sc.camFrom || { zoom: 1.06, panX: 0, panY: 12 };
    const camTo = sc.camTo || { zoom: 1.14, panX: 0, panY: 16 };
    let zoom = lerp(camFrom.zoom, camTo.zoom, prog);
    let panX = lerp(camFrom.panX, camTo.panX, prog) * dir;
    let panY = lerp(camFrom.panY, camTo.panY, prog);

    if (si >= 1) {
      const p = easeOut(segT / CAM_SNAP_SEC);
      zoom += 0.16 * p;
      panX += -dir * 34 * p;
      panY += 18 * p;
    }

    const kagetKalimat = si >= 1 && cast.some((a) => (a.expr2 || a.expr0) === 'kaget' || a.pose2Name === 'kaget_mundur');
    if (kagetKalimat && segT < 0.45) {
      const amp = 9 * Math.exp(-segT * 8);
      panX += Math.sin(segT * 70) * amp;
      panY += Math.cos(segT * 83) * amp * 0.7;
    }

    let kilat = 0;
    if (idx > 0 && localT < 0.22) {
      const q = easeOut(localT / 0.22);
      const jenis = idx % 3;
      if (jenis === 0) panX += dir * (1 - q) * 80;
      else if (jenis === 1) kilat = (1 - q) * 0.55;
      else zoom += 0.22 * (1 - q);
    }

    zoom = Math.max(1, zoom);
    const maxPanX = (zoom - 1) * 360;
    const maxPanY = (zoom - 1) * 640;
    panX = clamp(panX, -maxPanX, maxPanX);
    panY = clamp(panY, -maxPanY, maxPanY);

    // ---- aktor
    const bicaraIdx = sc.cameoActorIdx || 0;
    const reaksiU = clamp(segT / 0.5, 0, 1);
    const denyut = Math.sin(Math.PI * reaksiU);
    for (let i = 0; i < cast.length; i++) {
      const a = cast[i];
      a.talkOpen = (showCameo && i === bicaraIdx)
        ? engine.computeLipSyncPhase(true, localT - bStart, sc.cameoText)
        : 0;
      a.ekspresi = (si >= 1 && a.expr2) ? a.expr2 : a.expr0;

      let offset = 0;
      let jalan = false;
      let hadap = a.facing0;
      let tMasukSelesai = 0;
      if (typeof a.walkFromX === 'number' && typeof a.walkToX === 'number') {
        const wp = T.easeInOutCubic(clamp(localT / 1.1, 0, 1));
        offset = lerp(a.walkFromX, a.walkToX, wp);
        jalan = wp < 0.85;
        tMasukSelesai = 1.1 * 0.85;
      } else if (a.enterFrom !== null) {
        const wp = T.easeInOutCubic(clamp((localT - a.enterDelay) / ENTER_SEC, 0, 1));
        offset = lerp(a.enterFrom, 0, wp);
        jalan = wp < 1;
        if (jalan) hadap = a.enterFrom < 0 ? 1 : -1;
        tMasukSelesai = a.enterDelay + ENTER_SEC;
      }
      let keluarU = 0;
      if (sc.keluar === 'kanan' && i === cast.length - 1) {
        const tExit = dur - EXIT_SEC - 0.05;
        if (localT > tExit) {
          keluarU = clamp((localT - tExit) / EXIT_SEC, 0, 1);
          offset = lerp(0, 420, T.easeInOutCubic(keluarU));
          hadap = 1;
        }
      }
      a.walkOffsetX = offset;
      a.facing = hadap;

      let dari;
      let ke;
      let t;
      if (keluarU > 0) {
        dari = (si >= 1 && a.pose2Name) ? a.pose2Name : a.poseName;
        ke = 'jalan';
        t = clamp(keluarU / 0.25, 0, 1);
      } else if (jalan) {
        dari = 'jalan'; ke = 'jalan'; t = 1;
      } else if (si >= 1 && a.pose2Name) {
        dari = a.poseName; ke = a.pose2Name; t = T.easeOutBack(clamp(segT / 0.34, 0, 1));
      } else {
        dari = tMasukSelesai > 0 ? 'jalan' : 'diam'; ke = a.poseName;
        t = T.easeOutBack(clamp((localT - tMasukSelesai) / 0.38, 0, 1));
      }
      engine.blendPosesInto(a.pose, assets.POSES[dari] || assets.POSES.diam, assets.POSES[ke] || assets.POSES.diam, t);

      // gerak hidup: goyang halus + reaksi di awal tiap kalimat
      a.pose.badanTilt = (a.pose.badanTilt || 0) + Math.sin(nowSec * 1.7 + a.seed) * 0.012;
      if (!jalan && keluarU === 0) {
        if (i === bicaraIdx) {
          a.pose.bahuKanan = (a.pose.bahuKanan || 0) - 0.3 * denyut;
          a.pose.kepalaTilt = (a.pose.kepalaTilt || 0) + 0.05 * denyut;
        } else {
          a.pose.kepalaTilt = (a.pose.kepalaTilt || 0) + (i % 2 ? 1 : -1) * 0.14 * denyut;
          a.pose.bobOffset = (a.pose.bobOffset || 0) - 5 * denyut;
        }
      }
    }

    const ribbonCut = typeof sc.ribbonCutAt === 'number' && (localT / dur) >= sc.ribbonCutAt;
    const popScale = T.easeOutBack(clamp((localT - bStart) / 0.2, 0, 1));

    // Selama teks hook tampil, benda yang menempel di dinding disembunyikan agar teks bersih.
    let propsTampil = sc.props || [];
    if (sc.hookText && localT <= Math.min(dur, 3.2)) {
      propsTampil = propsTampil.filter((p) => {
        const meta = assets.PROPS[typeof p === 'string' ? p : p.id];
        return !meta || meta.anchor !== 'dinding_atas';
      });
    }

    renderer.renderScene({
      nowSec,
      bgId: sc.bgId || 'jalan',
      timeOfDay: sc.timeOfDay || 'pagi',
      weather: sc.weather || 'cerah',
      showRain: sc.weather === 'hujan',
      props: propsTampil,
      ribbonCut,
      camera: { zoom, panX, panY },
      dialogue: showCameo ? {
        speakerIdx: bicaraIdx,
        speakerName: sc.cameoSpeaker || 'Warga',
        text: sc.cameoText,
        popScale
      } : null,
      actors: cast
    });

    if (kilat > 0 && cctx) {
      cctx.save();
      cctx.fillStyle = 'rgba(255, 255, 255, ' + kilat.toFixed(3) + ')';
      cctx.fillRect(0, 0, 720, 1500);
      cctx.restore();
    }
    gambarHook(sc, localT, dur);
  }

  window.ADEGAN = { init, prepare, draw, cameoAktif, awalBalon, waktuKalimat, W: 720, H: 1280 };
})();
