/**
 * lib-assets.js v8.1.1
 * 8 kostum peran, 6 ekspresi wajah, 15 pose sendi bahu-siku,
 * dan 13 benda beranimasi (termasuk hp & megafon + interaksi langsung).
 */
(function () {
  'use strict';

  const SKIN_TONES = ['#F2C9A0', '#D9A066', '#B5754A', '#7A4A2B'];

  const COSTUMES = {
    pejabat_berjas: {
      nama: 'Pejabat Berjas',
      baju: '#1E293B',
      dalam: '#FFFFFF',
      dasi: '#D64545',
      celana: '#0F172A',
      topi: 'peci'
    },
    demonstran: {
      nama: 'Demonstran',
      baju: '#D64545',
      dalam: '#FFF3D6',
      dasi: null,
      celana: '#2B1E1A',
      topi: 'ikat_kepala'
    },
    ibu_ibu: {
      nama: 'Ibu-ibu Warga',
      baju: '#F2C14E',
      dalam: '#FFF3D6',
      dasi: null,
      celana: '#8B5A3C',
      topi: 'kerudung'
    },
    ojol: {
      nama: 'Driver Ojol',
      baju: '#4CAF50',
      dalam: '#2B1E1A',
      dasi: null,
      celana: '#1F2937',
      topi: 'helm_ojol'
    },
    presenter_berita: {
      nama: 'Presenter Berita',
      baju: '#3A7BD5',
      dalam: '#FFFFFF',
      dasi: '#F2C14E',
      celana: '#1E3A8A',
      topi: null
    },
    warga_santai: {
      nama: 'Warga Santai',
      baju: '#3A7BD5',
      dalam: '#FFF3D6',
      dasi: null,
      celana: '#334155',
      topi: null
    },
    satpol_pp: {
      nama: 'Petugas Lapangan',
      baju: '#6DBE45',
      dalam: '#FFF3D6',
      dasi: null,
      celana: '#365314',
      topi: 'topi_petugas'
    },
    kakek: {
      nama: 'Kakek Warga',
      baju: '#8B5A3C',
      dalam: '#FFF3D6',
      dasi: null,
      celana: '#2B1E1A',
      topi: 'peci'
    },
    netizen_hoodie: {
      nama: 'Netizen Berhoodie',
      baju: '#6B7280',
      dalam: '#E5E7EB',
      dasi: null,
      celana: '#1F2937',
      topi: 'tudung_hoodie'
    },
    pedagang: {
      nama: 'Pedagang',
      baju: '#F2994A',
      dalam: '#FFF3D6',
      dasi: null,
      celana: '#4B3621',
      topi: 'caping'
    },
    karyawan_kantor: {
      nama: 'Karyawan Kantor',
      baju: '#E5E7EB',
      dalam: '#FFFFFF',
      dasi: '#1E3A8A',
      celana: '#1F2937',
      topi: null,
      lanyard: true
    },
    pelajar: {
      nama: 'Pelajar',
      baju: '#FFFFFF',
      dalam: '#FFFFFF',
      dasi: '#D64545',
      celana: '#B91C1C',
      topi: null
    }
  };

  const EXPRESSIONS = {
    netral: { alis: 0, mata: 'normal', mulut: 'datar' },
    senang: { alis: -2, mata: 'lengkungan', mulut: 'senyum' },
    marah: { alis: 6, mata: 'tajam', mulut: 'geram' },
    kaget: { alis: -5, mata: 'lebar', mulut: 'bulat' },
    takut: { alis: -4, mata: 'kecil', mulut: 'gelombang' },
    sedih: { alis: -4, mata: 'sayu', mulut: 'murung' }
  };

  const POSES = {
    netral: { badanTilt: 0, kepalaTilt: 0, bahuKiri: 0.08, sikuKiri: -0.15, bahuKanan: -0.08, sikuKanan: -0.15, kakiKiri: 0, kakiKanan: 0, bobOffset: 0 },
    diam: { badanTilt: 0, kepalaTilt: 0.02, bahuKiri: 0.06, sikuKiri: -0.12, bahuKanan: -0.06, sikuKanan: -0.12, kakiKiri: 0, kakiKanan: 0, bobOffset: 0 },
    bicara: { badanTilt: 0.03, kepalaTilt: -0.03, bahuKiri: 0.12, sikuKiri: -0.45, bahuKanan: -0.55, sikuKanan: -0.85, kakiKiri: 0, kakiKanan: 0, bobOffset: -3 },
    menunjuk: { badanTilt: 0.08, kepalaTilt: 0.06, bahuKiri: 0.15, sikuKiri: -0.25, bahuKanan: -0.78, sikuKanan: -0.12, kakiKiri: -0.05, kakiKanan: 0.06, bobOffset: -2, pointsDown: true },
    bereaksi: { badanTilt: -0.06, kepalaTilt: 0.05, bahuKiri: 0.45, sikuKiri: -1.1, bahuKanan: -0.45, sikuKanan: -1.1, kakiKiri: -0.06, kakiKanan: 0.06, bobOffset: -5 },
    jalan: { badanTilt: 0.04, kepalaTilt: 0, bahuKiri: 0.35, sikuKiri: -0.35, bahuKanan: -0.35, sikuKanan: -0.35, kakiKiri: 0.24, kakiKanan: -0.24, bobOffset: -3, isWalking: true },
    gunting_pita: { badanTilt: 0.05, kepalaTilt: 0.03, bahuKiri: 0.12, sikuKiri: -0.25, bahuKanan: -0.88, sikuKanan: -0.35, kakiKiri: 0, kakiKanan: 0, bobOffset: -2, heldItem: 'gunting' },
    angkat_hp: { badanTilt: -0.02, kepalaTilt: -0.04, bahuKiri: 0.10, sikuKiri: -0.20, bahuKanan: -0.95, sikuKanan: -0.75, kakiKiri: 0, kakiKanan: 0, bobOffset: -2, heldItem: 'hp' },
    berteriak: { badanTilt: -0.04, kepalaTilt: -0.06, bahuKiri: 0.25, sikuKiri: -0.40, bahuKanan: -0.92, sikuKanan: -0.68, kakiKiri: -0.05, kakiKanan: 0.05, bobOffset: -4, heldItem: 'megafon' },
    berdiri_sedih: { badanTilt: 0.07, kepalaTilt: 0.12, bahuKiri: 0.05, sikuKiri: -0.08, bahuKanan: -0.05, sikuKanan: -0.08, kakiKiri: 0, kakiKanan: 0, bobOffset: 4 },
    silang_tangan: { badanTilt: -0.02, kepalaTilt: 0.03, bahuKiri: -0.25, sikuKiri: -1.25, bahuKanan: 0.25, sikuKanan: -1.25, kakiKiri: 0, kakiKanan: 0, bobOffset: 0 },
    membungkuk: { badanTilt: 0.20, kepalaTilt: 0.15, bahuKiri: -0.25, sikuKiri: -0.20, bahuKanan: -0.35, sikuKanan: -0.20, kakiKiri: 0, kakiKanan: 0, bobOffset: 8 },
    kaget_mundur: { badanTilt: -0.12, kepalaTilt: -0.08, bahuKiri: 0.55, sikuKiri: -0.95, bahuKanan: -0.55, sikuKanan: -0.95, kakiKiri: -0.12, kakiKanan: 0.04, bobOffset: -4 },
    tepuk_tangan: { badanTilt: 0.02, kepalaTilt: -0.02, bahuKiri: -0.45, sikuKiri: -1.05, bahuKanan: -0.45, sikuKanan: -1.05, kakiKiri: 0, kakiKanan: 0, bobOffset: -3 },
    pegang_kepala: { badanTilt: 0.04, kepalaTilt: 0.09, bahuKiri: 0.10, sikuKiri: -0.20, bahuKanan: -1.85, sikuKanan: -1.15, kakiKiri: 0, kakiKanan: 0, bobOffset: 2 }
  };

  const PROPS = {
    lubang_jalan: { nama: 'Lubang Aspal Tergenang', anchor: 'lantai_tengah', blocksFeet: false },
    pita_peresmian: { nama: 'Pita Peresmian', anchor: 'pita_tengah', blocksFeet: false },
    grafik_naik_turun: { nama: 'Papan Grafik Ekonomi', anchor: 'dinding_atas', blocksFeet: false },
    papan_proyek_baru: { nama: 'Papan Proyek Baru', anchor: 'pinggir_kanan', blocksFeet: true },
    gerobak_kopi: { nama: 'Gerobak Kopi Keliling', anchor: 'pinggir_kiri', blocksFeet: true },
    mikrofon_berita: { nama: 'Mikrofon Liputan', anchor: 'meja_depan', blocksFeet: false },
    tumpukan_berkas: { nama: 'Tumpukan Berkas Rapat', anchor: 'pinggir_kanan', blocksFeet: true },
    spanduk_protes: { nama: 'Spanduk Tuntutan Warga', anchor: 'dinding_atas', blocksFeet: false },
    meja_rapat: { nama: 'Meja Sidang Panjang', anchor: 'meja_depan', blocksFeet: false },
    tiang_listrik: { nama: 'Tiang Kabel Semrawut', anchor: 'pinggir_kiri', blocksFeet: true },
    kerucut_jalan: { nama: 'Kerucut Pembatas Jalan', anchor: 'pinggir_kanan', blocksFeet: true },
    hp: { nama: 'HP Live Streaming', anchor: 'meja_depan', blocksFeet: false },
    megafon: { nama: 'Megafon Orasi', anchor: 'meja_depan', blocksFeet: false },
    tv_berita: { nama: 'Televisi Berita', anchor: 'pinggir_kanan', blocksFeet: true },
    ember_galon: { nama: 'Ember & Galon', anchor: 'pinggir_kiri', blocksFeet: true },
    tabung_gas: { nama: 'Tabung Gas', anchor: 'pinggir_kanan', blocksFeet: true },
    layar_harga_merah: { nama: 'Layar Harga Merah', anchor: 'dinding_atas', blocksFeet: false },
    komentar_netizen: { nama: 'Komentar Netizen', anchor: 'dinding_atas', blocksFeet: false },
    jam_dinding: { nama: 'Jam Dinding', anchor: 'dinding_atas', blocksFeet: false }
  };

  window.LIB_ASSETS = {
    version: '8.1.1',
    SKIN_TONES: SKIN_TONES,
    COSTUMES: COSTUMES,
    EXPRESSIONS: EXPRESSIONS,
    POSES: POSES,
    PROPS: PROPS
  };
})();
