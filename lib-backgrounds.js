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
    },
    ruang_tamu: {
      id: 'ruang_tamu',
      nama: 'Ruang Tamu Rumah',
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
    dapur: {
      id: 'dapur',
      nama: 'Dapur Rumah',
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
    loket_bank: {
      id: 'loket_bank',
      nama: 'Loket Layanan Nasabah',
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
    spbu: {
      id: 'spbu',
      nama: 'Pom Bensin',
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
    sekolah: {
      id: 'sekolah',
      nama: 'Halaman Sekolah',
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

  // Latar dalam ruangan tambahan (digambar sekali lalu di-cache).
  const EXTRA_BG = {
    ruang_tamu: function (c, s, ox, oy, ow, oh) {
      c.fillStyle = '#F6E7CB'; c.fillRect(ox, oy, ow, 915 - oy);
      c.fillStyle = '#E6CFA6'; c.fillRect(ox, 700, ow, 215);
      c.fillStyle = s; c.fillRect(ox, 696, ow, 6);
      c.fillStyle = '#CBE4F9'; c.fillRect(70, 230, 190, 250); c.strokeRect(70, 230, 190, 250);
      c.beginPath(); c.moveTo(165, 230); c.lineTo(165, 480); c.moveTo(70, 355); c.lineTo(260, 355); c.stroke();
      c.fillStyle = '#D64545';
      c.fillRect(40, 215, 50, 290); c.strokeRect(40, 215, 50, 290);
      c.fillRect(240, 215, 50, 290); c.strokeRect(240, 215, 50, 290);
      c.fillStyle = '#FFF3D6'; c.fillRect(335, 250, 90, 110); c.strokeRect(335, 250, 90, 110);
      c.fillStyle = '#4CAF50'; c.fillRect(347, 262, 66, 50);
      c.fillStyle = '#8B5A3C'; c.fillRect(470, 420, 215, 495); c.strokeRect(470, 420, 215, 495);
      ['#D64545', '#F2C14E', '#3A7BD5', '#4CAF50', '#FFF3D6'].forEach(function (col, r) {
        c.fillStyle = '#6E452C'; c.fillRect(480, 480 + r * 90, 195, 8);
        for (let b = 0; b < 6; b++) {
          c.fillStyle = [col, '#FFF3D6', '#3A7BD5'][(b + r) % 3];
          c.fillRect(486 + b * 31, 438 + r * 90 + (b % 2) * 6, 24, 42 - (b % 2) * 6);
        }
      });
      c.fillStyle = '#B58B63'; c.fillRect(ox, 915, ow, oh - 915);
      c.fillStyle = s; c.fillRect(ox, 912, ow, 5);
      c.fillStyle = '#D64545'; c.beginPath(); c.ellipse(360, 1060, 270, 52, 0, 0, Math.PI * 2); c.fill(); c.stroke();
    },
    dapur: function (c, s, ox, oy, ow, oh) {
      c.fillStyle = '#FDF1E3'; c.fillRect(ox, oy, ow, 915 - oy);
      c.lineWidth = 2;
      for (let y = 480; y < 915; y += 55) {
        for (let x = -250; x < 980; x += 55) {
          c.fillStyle = ((Math.floor(x / 55) + Math.floor(y / 55)) % 2 === 0) ? '#FFFFFF' : '#DBEAFE';
          c.fillRect(x, y, 55, 55); c.strokeRect(x, y, 55, 55);
        }
      }
      c.lineWidth = 4;
      c.fillStyle = '#A0674B';
      c.fillRect(30, 215, 300, 175); c.strokeRect(30, 215, 300, 175);
      c.fillRect(390, 215, 300, 175); c.strokeRect(390, 215, 300, 175);
      c.beginPath(); c.moveTo(180, 215); c.lineTo(180, 390); c.moveTo(540, 215); c.lineTo(540, 390); c.stroke();
      c.fillStyle = '#8B5A3C'; c.fillRect(ox, 735, ow, 180); c.strokeRect(ox, 735, ow, 180);
      c.fillStyle = '#E5E7EB'; c.fillRect(ox, 712, ow, 28); c.strokeRect(ox, 712, ow, 28);
      c.fillStyle = '#94A3B8'; c.fillRect(50, 690, 150, 24); c.strokeRect(50, 690, 150, 24);
      c.strokeStyle = '#64748B'; c.lineWidth = 10; c.beginPath(); c.moveTo(125, 692); c.lineTo(125, 630); c.lineTo(160, 630); c.lineTo(160, 656); c.stroke();
      c.strokeStyle = s; c.lineWidth = 4;
      c.fillStyle = '#374151'; c.fillRect(470, 690, 170, 24); c.strokeRect(470, 690, 170, 24);
      c.fillStyle = '#9CA3AF'; c.fillRect(505, 625, 100, 65); c.strokeRect(505, 625, 100, 65);
      c.fillStyle = '#6B7280'; c.fillRect(495, 612, 120, 16); c.strokeRect(495, 612, 120, 16);
      c.fillStyle = '#CBD5E1'; c.fillRect(ox, 915, ow, oh - 915);
      c.fillStyle = s; c.fillRect(ox, 912, ow, 5);
    },
    loket_bank: function (c, s, ox, oy, ow, oh) {
      c.fillStyle = '#E3EEFB'; c.fillRect(ox, oy, ow, 915 - oy);
      c.fillStyle = '#1E3A8A'; c.fillRect(120, 215, 480, 88); c.strokeRect(120, 215, 480, 88);
      c.fillStyle = '#FFFFFF'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center';
      c.fillText('LAYANAN NASABAH', 360, 272); c.textAlign = 'left';
      c.fillStyle = 'rgba(203, 228, 249, 0.7)';
      c.fillRect(70, 450, 210, 315); c.strokeRect(70, 450, 210, 315);
      c.fillRect(440, 450, 210, 315); c.strokeRect(440, 450, 210, 315);
      c.fillStyle = '#111827'; c.fillRect(300, 340, 120, 70); c.strokeRect(300, 340, 120, 70);
      c.fillStyle = '#F2C14E'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.fillText('087', 360, 392); c.textAlign = 'left';
      c.fillStyle = '#8B5A3C'; c.fillRect(ox, 790, ow, 125); c.strokeRect(ox, 790, ow, 125);
      c.fillStyle = '#F3F4F6'; c.fillRect(ox, 765, ow, 28); c.strokeRect(ox, 765, ow, 28);
      c.fillStyle = '#94A3B8'; c.fillRect(ox, 915, ow, oh - 915);
      c.fillStyle = s; c.fillRect(ox, 912, ow, 5);
    }
  };

  // Latar luar ruangan tambahan (di atas langit dan sebelum trotoar bersama).
  const EXTRA_OUTDOOR = {
    spbu: function (c, s) {
      c.fillStyle = '#D64545'; c.fillRect(-260, 250, 1240, 70); c.strokeRect(-260, 250, 1240, 70);
      c.fillStyle = '#FFFFFF'; c.fillRect(-260, 320, 1240, 22); c.strokeRect(-260, 320, 1240, 22);
      c.fillStyle = '#CBD5E1';
      c.fillRect(100, 342, 36, 573); c.strokeRect(100, 342, 36, 573);
      c.fillRect(584, 342, 36, 573); c.strokeRect(584, 342, 36, 573);
      [165, 465].forEach(function (px) {
        c.fillStyle = '#D64545'; c.fillRect(px, 600, 90, 315); c.strokeRect(px, 600, 90, 315);
        c.fillStyle = '#2B1E1A'; c.fillRect(px + 12, 620, 66, 50);
        c.fillStyle = '#4CAF50'; c.fillRect(px + 18, 632, 54, 10);
        c.strokeStyle = '#2B1E1A'; c.lineWidth = 6; c.beginPath(); c.moveTo(px + 90, 700); c.quadraticCurveTo(px + 125, 760, px + 100, 840); c.stroke();
        c.lineWidth = 4;
      });
      c.fillStyle = '#2B1E1A'; c.fillRect(250, 385, 220, 125); c.strokeRect(250, 385, 220, 125);
      c.fillStyle = '#F2C14E'; c.font = 'bold 28px sans-serif'; c.textAlign = 'center'; c.fillText('HARGA BBM', 360, 425); c.textAlign = 'left';
      c.fillRect(272, 445, 176, 12); c.fillRect(272, 468, 176, 12);
    },
    sekolah: function (c, s) {
      c.fillStyle = '#FDE8C8'; c.fillRect(50, 470, 620, 445); c.strokeRect(50, 470, 620, 445);
      c.fillStyle = '#B45309'; c.fillRect(30, 428, 660, 52); c.strokeRect(30, 428, 660, 52);
      c.fillStyle = '#CBE4F9';
      [[85, 560], [225, 560], [450, 560], [590, 560], [85, 720], [225, 720], [450, 720], [590, 720]].forEach(function (p) {
        c.fillRect(p[0], p[1], 90, 110); c.strokeRect(p[0], p[1], 90, 110);
      });
      c.fillStyle = '#8B5A3C'; c.fillRect(310, 700, 100, 215); c.strokeRect(310, 700, 100, 215);
      c.fillStyle = '#1E3A8A'; c.fillRect(250, 492, 220, 46); c.strokeRect(250, 492, 220, 46);
      c.fillStyle = '#FFFFFF'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.fillText('SEKOLAH', 360, 525); c.textAlign = 'left';
      c.fillStyle = '#9CA3AF'; c.fillRect(688, 300, 10, 615); c.strokeRect(688, 300, 10, 615);
      c.fillStyle = '#D64545'; c.fillRect(698, 310, 70, 28); c.strokeRect(698, 310, 70, 28);
      c.fillStyle = '#FFFFFF'; c.fillRect(698, 338, 70, 28); c.strokeRect(698, 338, 70, 28);
    }
  };

  function drawStaticBackdrop(ctx, bgId, timeOfDay, weather, w, h) {
    const cfg = window.NICHE_CONFIG || {
      channel: {
        palette: {
          langitSiang: '#8EC9F0',
          garisTepi: '#2B1E1A',
          overlaySore: 'rgba(246, 178, 107, 0.25)',
          overlayMalam: 'rgba(31, 42, 77, 0.45)',
          overlayHujan: 'rgba(100, 120, 145, 0.34)'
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

    if (EXTRA_BG[id]) {
      EXTRA_BG[id](ctx, strokeCol, ox, oy, ow, oh);
    } else if (id === 'ruang_rapat' || id === 'kantor_kelurahan' || id === 'studio_berita') {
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
      } else if (EXTRA_OUTDOOR[id]) {
        EXTRA_OUTDOOR[id](ctx, strokeCol);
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
      ctx.fillStyle = pal.overlayHujan || 'rgba(100, 120, 145, 0.34)';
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
