/**
 * niche-config.js v8.1.1
 * Konfigurasi khusus @kabarsetengahsadar & lembar gaya flat vector.
 */
(function () {
  'use strict';

  const CHANNEL_PROFILES = {
    kabar_setengah_sadar: {
      id: 'kabar_setengah_sadar',
      namaChannel: 'Kabar Setengah Sadar',
      handle: '@kabarsetengahsadar',
      defaultVoice: 'Puck',
      watermarkText: '',
      palette: {
        langitSiang: '#8EC9F0',
        tanah: '#8B5A3C',
        rumput: '#6DBE45',
        merah: '#D64545',
        biru: '#3A7BD5',
        kuning: '#F2C14E',
        hijauDaun: '#4CAF50',
        kremKartu: '#FFF3D6',
        garisTepi: '#2B1E1A',
        teksGelap: '#2B1E1A',
        teksTerang: '#FFFFFF',
        overlaySore: 'rgba(246, 178, 107, 0.25)',
        overlayMalam: 'rgba(31, 42, 77, 0.45)',
        overlayHujan: 'rgba(127, 147, 168, 0.22)'
      }
    }
  };

  const baseProfile = CHANNEL_PROFILES.kabar_setengah_sadar;

  const NICHE_CONFIG = {
    version: '8.1.1',
    activeProfileId: baseProfile.id,
    CHANNEL_PROFILES: CHANNEL_PROFILES,
    channel: { ...baseProfile, palette: { ...baseProfile.palette } },
    gaya: {
      width: 720,
      height: 1280,
      fps: 30,
      strokeWidth: 4,
      strokeColor: '#2B1E1A',
      bubbleFontSize: 28,
      fontUtama: 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
      safeArea: {
        topPct: 0.08,
        bottomPct: 0.18,
        rightPct: 0.14
      }
    },
    audioRules: {
      radiusCutSec: 0.50,
      crossfadeSec: 0.020,
      bgmIdleGain: 0.24,
      bgmDuckGain: 0.11,
      sfxRainGain: 0.12,
      sfxPopGain: 0.20,
      sfxWhooshGain: 0.16
    },
    daftarLatar: [
      'jalan',
      'ruang_rapat',
      'warung_kopi',
      'kantor_kelurahan',
      'pasar_tradisional',
      'studio_berita',
      'perumahan',
      'gedung_dpr',
      'ruang_tamu',
      'dapur',
      'spbu',
      'loket_bank',
      'sekolah'
    ],
    daftarBenda: [
      'lubang_jalan',
      'pita_peresmian',
      'grafik_naik_turun',
      'papan_proyek_baru',
      'gerobak_kopi',
      'mikrofon_berita',
      'tumpukan_berkas',
      'spanduk_protes',
      'meja_rapat',
      'tiang_listrik',
      'kerucut_jalan',
      'hp',
      'megafon',
      'tv_berita',
      'ember_galon',
      'tabung_gas',
      'layar_harga_merah',
      'komentar_netizen',
      'jam_dinding'
    ],
    applyProfile: function (profileId) {
      const p = CHANNEL_PROFILES[profileId] || CHANNEL_PROFILES.kabar_setengah_sadar;
      this.activeProfileId = p.id;
      this.channel = { ...p, palette: { ...p.palette } };
      return this.channel;
    }
  };

  window.NICHE_CONFIG = NICHE_CONFIG;
})();
