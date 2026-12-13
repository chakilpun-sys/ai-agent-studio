/**
 * adegan.js — penghubung antara studio v6.6 dan mesin karakter (rig-engine).
 * Menggambar satu adegan (beat) ke kanvas 720x1280 berdasarkan waktu lokal adegan.
 * Logika animasi disalin dari studio uji (tes-rig/index.html: renderAt).
 */
(function () {
  'use strict';

  let renderer = null;
  let engine = null;
  let assets = null;

  function init(canvas) {
    engine = window.RIG_ENGINE;
    assets = window.LIB_ASSETS;
    if (!engine || !assets || !window.NICHE_CONFIG) throw new Error('Modul mesin karakter belum termuat');
    const cek = engine.checkModuleIntegrity();
    if (!cek.ok) throw new Error('Versi modul tidak cocok: ' + cek.mismatched.join(', '));
    renderer = engine.createStudioRenderer(canvas, window.NICHE_CONFIG);
    return cek;
  }

  // Aktor runtime per adegan (pose berubah tiap frame, jadi tidak disimpan di draf).
  function prepare(scenes) {
    return scenes.map((b, idx) => (b.cast && b.cast.length ? b.cast : [{ kostum: 'warga_santai', pose: 'diam', expr: 'netral' }])
      .map((c, cIdx) => ({
        x: 360,
        facing: c.facing || 1,
        kostum: c.kostum || 'warga_santai',
        kulitIdx: typeof c.kulitIdx === 'number' ? c.kulitIdx : (cIdx % 4),
        ekspresi: c.expr || 'netral',
        poseName: c.pose || 'diam',
        walkFromX: c.walkFromX,
        walkToX: c.walkToX,
        walkOffsetX: 0,
        talkOpen: 0,
        seed: idx * 1.7 + cIdx * 0.9,
        pose: Object.assign({}, assets.POSES.diam)
      })));
  }

  // Apakah balon dialog tampil pada waktu lokal tertentu.
  function cameoAktif(sc, localT, dur) {
    return Boolean(sc.cameoText) && localT >= 0.30 && localT <= (dur - 0.30);
  }

  function draw(sc, cast, localT, dur, nowSec) {
    const T = engine.Tween;
    localT = T.clamp(localT, 0, dur);
    const showCameo = cameoAktif(sc, localT, dur);

    const camEase = T.easeInOutCubic(T.clamp(localT / 0.65, 0, 1));
    const camFrom = sc.camFrom || { zoom: 1.06, panX: 0, panY: 12 };
    const camTo = sc.camTo || (showCameo ? { zoom: 1.20, panX: 35, panY: 24 } : { zoom: 1.12, panX: 0, panY: 14 });
    const zoom = T.lerp(camFrom.zoom, camTo.zoom, camEase);
    const panX = T.lerp(camFrom.panX, camTo.panX, camEase);
    const panY = T.lerp(camFrom.panY, camTo.panY, camEase);

    const walkProgress = T.easeInOutCubic(T.clamp(localT / 1.1, 0, 1));
    for (let i = 0; i < cast.length; i++) {
      const a = cast[i];
      a.talkOpen = (showCameo && i === (sc.cameoActorIdx || 0))
        ? engine.computeLipSyncPhase(true, localT, sc.cameoText)
        : 0;
      if (typeof a.walkFromX === 'number' && typeof a.walkToX === 'number') {
        a.walkOffsetX = T.lerp(a.walkFromX, a.walkToX, walkProgress);
        const key = walkProgress < 0.85 ? 'jalan' : a.poseName;
        engine.blendPosesInto(a.pose, assets.POSES.diam, assets.POSES[key] || assets.POSES.diam, 1);
      } else {
        const poseEase = T.easeOutBack(T.clamp(localT / 0.38, 0, 1));
        engine.blendPosesInto(a.pose, assets.POSES.diam, assets.POSES[a.poseName] || assets.POSES.diam, poseEase);
      }
    }

    const ribbonCut = typeof sc.ribbonCutAt === 'number' && (localT / dur) >= sc.ribbonCutAt;
    const popScale = T.easeOutBack(T.clamp((localT - 0.22) / 0.2, 0, 1));

    renderer.renderScene({
      nowSec,
      bgId: sc.bgId || 'jalan',
      timeOfDay: sc.timeOfDay || 'pagi',
      weather: sc.weather || 'cerah',
      showRain: sc.weather === 'hujan',
      props: sc.props || [],
      ribbonCut,
      camera: { zoom, panX, panY },
      dialogue: showCameo ? {
        speakerIdx: sc.cameoActorIdx || 0,
        speakerName: sc.cameoSpeaker || 'Warga',
        text: sc.cameoText,
        popScale
      } : null,
      actors: cast
    });
  }

  window.ADEGAN = { init, prepare, draw, cameoAktif, W: 720, H: 1280 };
})();
