/**
 * lib-backgrounds.js v8.1.1
 * 8 latar flat vector berlapis dengan overbleed anti-garis-hitam
 * dan jangkar pinggir aman dari pemotongan zoom kamera.
 */
(function () {
  'use strict';

  const SCENES = {
    jalan: {
      id: 'jalan',
      nama: 'Jalan Raya & Trotoar',
      tipe: 'outdoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 360, y: 500 },
        lantai_tengah: { x: 360, y: 1035 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 955 }
      }
    },
    ruang_rapat: {
      id: 'ruang_rapat',
      nama: 'Ruang Rapat & Peresmian',
      tipe: 'indoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 360, y: 470 },
        lantai_tengah: { x: 360, y: 940 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 945 }
      }
    },
    warung_kopi: {
      id: 'warung_kopi',
      nama: 'Warung Kopi Pinggir Jalan',
      tipe: 'semi_indoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 255, y: 465 },
        lantai_tengah: { x: 360, y: 950 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 945 }
      }
    },
    kantor_kelurahan: {
      id: 'kantor_kelurahan',
      nama: 'Loket Kantor Pelayanan',
      tipe: 'indoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 360, y: 470 },
        lantai_tengah: { x: 360, y: 940 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 945 }
      }
    },
    pasar_tradisional: {
      id: 'pasar_tradisional',
      nama: 'Lorong Pasar Tradisional',
      tipe: 'outdoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 360, y: 495 },
        lantai_tengah: { x: 360, y: 1020 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 950 }
      }
    },
    studio_berita: {
      id: 'studio_berita',
      nama: 'Studio Siaran Berita',
      tipe: 'indoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 360, y: 465 },
        lantai_tengah: { x: 360, y: 940 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 945 }
      }
    },
    perumahan: {
      id: 'perumahan',
      nama: 'Gang Perumahan Warga',
      tipe: 'outdoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 360, y: 500 },
        lantai_tengah: { x: 360, y: 1030 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 950 }
      }
    },
    gedung_dpr: {
      id: 'gedung_dpr',
      nama: 'Gerbang Gedung Parlemen',
      tipe: 'outdoor',
      groundY: 940,
      anchors: {
        dinding_atas: { x: 360, y: 500 },
        lantai_tengah: { x: 360, y: 1030 },
        pita_tengah: { x: 360, y: 940 },
        pinggir_kiri: { x: 155, y: 940 },
        pinggir_kanan: { x: 555, y: 940 },
        meja_depan: { x: 360, y: 950 }
      }
    }
  };

  const staticCache = new Map();

  function drawStaticBackdrop(ctx, bgId, timeOfDay, weather, w, h) {
    const cfg = window.NICHE_CONFIG || {
      channel: {
        palette: {
          langitSiang: '#8EC9F0',
          garisTepi: '#2B1E1A',
          overlaySore: 'rgba(246, 178, 107, 0.25)',
          overlayMalam: 'rgba(31, 42, 77, 0.45)',
          overlayHujan: 'rgba(127, 147, 168, 0.22)'
        }
      }
    };
    const pal = cfg.channel.palette;
    const strokeCol = pal.garisTepi || '#2B1E1A';
    const id = SCENES[bgId] ? bgId : 'jalan';

    const ox = -260;
    const ow = w + 520;
    const oy = -160;
    const oh = h + 320;

    ctx.save();
    ctx.lineWidth = 4;
    ctx.strokeStyle = strokeCol;

    if (id === 'ruang_rapat' || id === 'kantor_kelurahan' || id === 'studio_berita') {
      const wallCol = id === 'ruang_rapat' ? '#EFE6D5' : (id === 'kantor_kelurahan' ? '#DBEAFE' : '#263244');
      const wainscotCol = id === 'ruang_rapat' ? '#D2BFA3' : (id === 'kantor_kelurahan' ? '#93C5FD' : '#18202C');
      const floorCol = id === 'ruang_rapat' ? '#8B5A3C' : (id === 'kantor_kelurahan' ? '#64748B' : '#334155');

      ctx.fillStyle = wallCol;
      ctx.fillRect(ox, oy, ow, 915 - oy);

      ctx.fillStyle = wainscotCol;
      ctx.fillRect(ox, 650, ow, 265);
      ctx.fillStyle = strokeCol;
      ctx.fillRect(ox, 646, ow, 6);

      ctx.fillStyle = id === 'studio_berita' ? '#3A7BD5' : '#CBE4F9';
      ctx.fillRect(65, 220, 210, 260);
      ctx.strokeRect(65, 220, 210, 260);
      ctx.beginPath();
      ctx.moveTo(170, 220);
      ctx.lineTo(170, 480);
      ctx.moveTo(65, 350);
      ctx.lineTo(275, 350);
      ctx.stroke();

      if (id === 'studio_berita') {
        ctx.fillStyle = '#D64545';
        ctx.fillRect(320, 235, 320, 72);
        ctx.strokeRect(320, 235, 320, 72);
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 26px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('SIARAN LANGSUNG', 480, 280);
        ctx.textAlign = 'left';
      } else {
        ctx.fillStyle = '#D64545';
        ctx.fillRect(475, 215, 165, 105);
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(475, 320, 165, 105);
        ctx.strokeRect(475, 215, 165, 210);
      }

      ctx.fillStyle = floorCol;
      ctx.fillRect(ox, 915, ow, oh - 915);
      ctx.fillStyle = strokeCol;
      ctx.fillRect(ox, 912, ow, 5);
    } else {
      ctx.fillStyle = pal.langitSiang || '#8EC9F0';
      ctx.fillRect(ox, oy, ow, oh);

      if (weather !== 'hujan' && timeOfDay !== 'malam') {
        ctx.fillStyle = '#F2C14E';
        ctx.beginPath();
        ctx.arc(timeOfDay === 'sore' ? 560 : 140, timeOfDay === 'sore' ? 270 : 190, 44, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      if (id === 'warung_kopi') {
        ctx.fillStyle = '#8B5A3C';
        ctx.fillRect(ox, 310, ow, 605);
        ctx.fillStyle = '#6E452C';
        for (let y = 340; y < 910; y += 48) {
          ctx.fillRect(ox, y, ow, 4);
        }
        for (let x = ox; x < ox + ow; x += 90) {
          ctx.fillStyle = (Math.abs(Math.floor(x / 90)) % 2 === 0) ? '#D64545' : '#FFF3D6';
          ctx.fillRect(x, 235, 90, 82);
          ctx.strokeRect(x, 235, 90, 82);
        }
        ctx.fillStyle = '#2B1E1A';
        ctx.fillRect(470, 360, 195, 130);
        ctx.strokeStyle = '#F2C14E';
        ctx.strokeRect(470, 360, 195, 130);
        ctx.strokeStyle = strokeCol;
        ctx.fillStyle = '#FFF3D6';
        ctx.font = 'bold 16px sans-serif';
        ctx.fillText('KOPI HITAM   4K', 486, 398);
        ctx.fillText('GORENGAN     2K', 486, 430);
        ctx.fillText('CURHAT      0K', 486, 462);
      } else if (id === 'gedung_dpr') {
        ctx.fillStyle = '#CBD5E1';
        ctx.fillRect(100, 440, 520, 475);
        ctx.strokeRect(100, 440, 520, 475);
        ctx.fillStyle = '#4CAF50';
        ctx.beginPath();
        ctx.arc(360, 440, 145, Math.PI, 0);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#94A3B8';
        for (let px = 145; px <= 545; px += 80) {
          ctx.fillRect(px, 470, 26, 445);
          ctx.strokeRect(px, 470, 26, 445);
        }
      } else if (id === 'pasar_tradisional') {
        ctx.fillStyle = '#D64545';
        ctx.fillRect(ox, 420, 480, 495);
        ctx.strokeRect(ox, 420, 480, 495);
        ctx.fillStyle = '#4CAF50';
        ctx.fillRect(500, 420, 480, 495);
        ctx.strokeRect(500, 420, 480, 495);
      } else {
        const buildings = [
          [-220, 460, 130, 455, '#94A3B8'],
          [-75, 410, 140, 505, '#CBD5E1'],
          [80, 475, 135, 440, '#94A3B8'],
          [230, 395, 150, 520, '#CBD5E1'],
          [395, 445, 135, 470, '#94A3B8'],
          [545, 380, 135, 535, '#CBD5E1'],
          [695, 450, 140, 465, '#94A3B8'],
          [845, 420, 135, 495, '#CBD5E1']
        ];
        buildings.forEach((b) => {
          ctx.fillStyle = b[4];
          ctx.fillRect(b[0], b[1], b[2], b[3]);
          ctx.strokeRect(b[0], b[1], b[2], b[3]);
        });
      }

      ctx.fillStyle = '#9CA3AF';
      ctx.fillRect(ox, 890, ow, 42);
      ctx.strokeRect(ox, 890, ow, 42);

      ctx.fillStyle = '#374151';
      ctx.fillRect(ox, 932, ow, oh - 932);

      ctx.fillStyle = '#F3F4F6';
      for (let mx = -180; mx < w + 220; mx += 135) {
        ctx.fillRect(mx, 1085, 75, 14);
      }
    }

    if (timeOfDay === 'sore') {
      ctx.fillStyle = pal.overlaySore || 'rgba(246, 178, 107, 0.25)';
      ctx.fillRect(ox, oy, ow, oh);
    } else if (timeOfDay === 'malam') {
      ctx.fillStyle = pal.overlayMalam || 'rgba(31, 42, 77, 0.45)';
      ctx.fillRect(ox, oy, ow, oh);
    }
    if (weather === 'hujan') {
      ctx.fillStyle = pal.overlayHujan || 'rgba(127, 147, 168, 0.22)';
      ctx.fillRect(ox, oy, ow, oh);
    }

    ctx.restore();
  }

  function getCachedBackdrop(bgId, timeOfDay, weather, w, h) {
    const key = `${bgId}|${timeOfDay}|${weather}|${w}x${h}`;
    if (staticCache.has(key)) return staticCache.get(key);
    const off = document.createElement('canvas');
    off.width = w;
    off.height = h;
    const octx = off.getContext('2d');
    drawStaticBackdrop(octx, bgId, timeOfDay, weather, w, h);
    staticCache.set(key, off);
    return off;
  }

  function drawBackground(ctx, bgId, timeOfDay, weather, nowSec, w, h) {
    const id = SCENES[bgId] ? bgId : 'jalan';
    const cached = getCachedBackdrop(id, timeOfDay, weather, w, h);
    ctx.drawImage(cached, 0, 0);

    const meta = SCENES[id];
    if (meta && meta.tipe !== 'indoor') {
      ctx.save();
      ctx.fillStyle = weather === 'hujan' ? '#64748B' : '#FFFFFF';
      ctx.strokeStyle = '#2B1E1A';
      ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) {
        const cx = ((i * 270 + nowSec * (10 + i * 2)) % (w + 260)) - 130;
        const cy = 125 + (i % 2) * 55;
        ctx.beginPath();
        ctx.ellipse(cx, cy, 74, 24, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  window.LIB_BACKGROUNDS = {
    version: '8.1.1',
    SCENES: SCENES,
    drawBackground: drawBackground,
    clearCache: function () { staticCache.clear(); }
  };
})();
