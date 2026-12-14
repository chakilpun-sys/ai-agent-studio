/**
 * script-pipeline.js v1.0.0
 * Pembuat naskah satir ironi + sutradara adegan untuk @kabarsetengahsadar.
 * Dua panggilan LLM per video: (1) naskah, (2) JSON adegan.
 * Semua keluaran model diperiksa dan dibersihkan di kode; bila sutradara gagal,
 * adegan dibuat otomatis dari kata kunci (mesin tidak berhenti).
 * Dipakai di browser (window.SCRIPT_PIPELINE) dan di Node untuk uji.
 */
(function (root, factory) {
  const api = factory(root);
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SCRIPT_PIPELINE = api;
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  const VERSION = '1.1.0';
  const PROMPT_VERSION = 'v3-alur';

  const ERR = {
    LLM_HTTP: 'ERR_LLM_HTTP',
    LLM_QUOTA: 'ERR_LLM_QUOTA',
    LLM_EMPTY: 'ERR_LLM_EMPTY',
    LLM_PARSE: 'ERR_LLM_PARSE',
    SCRIPT_CHECK: 'ERR_SCRIPT_CHECK',
    INPUT: 'ERR_INPUT'
  };

  const CONFIG = {
    minKalimat: 5,
    maxKalimat: 8,
    targetKalimat: '7',
    maxKataPerKalimat: 14,
    maxKataHook: 8,
    batasKerasHook: 10,
    kataPerDetik: 2.7,
    maxCast: 2,
    maxProps: 2,
    minBeats: 4,
    maxBeats: 12,
    maxKalimatPerAdegan: 2,
    maxKataBalon: 6,
    modelCerita: ['gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3-flash'],
    modelSutradara: ['gemini-3.5-flash-lite']
  };

  const SUASANA = ['santai_ironis', 'upbeat_usil', 'tegang_lucu', 'datar_dramatis'];
  const SUASANA_BAWAAN = 'santai_ironis';
  const RE_SENSITIF = /(rusuh|kerusuhan|korban|buli|perundungan|bully|tewas|meninggal|bencana|gempa|banjir|longsor|kekerasan|pembunuhan|bunuh|diskriminasi|\bsara\b|pelecehan|penculikan|bunuh diri)/i;
  const deteksiSensitif = (t) => RE_SENSITIF.test(String(t || ''));

  // ---------- kosakata asli mesin ----------
  function vocab() {
    const nc = root.NICHE_CONFIG || {};
    const la = root.LIB_ASSETS || {};
    return {
      latar: nc.daftarLatar || ['jalan'],
      benda: nc.daftarBenda || [],
      kostum: Object.keys(la.COSTUMES || { warga_santai: 1 }),
      pose: Object.keys(la.POSES || { diam: 1 }),
      expr: Object.keys(la.EXPRESSIONS || { netral: 1 })
    };
  }

  const ALIAS = {
    latar: { pasar: 'pasar_tradisional', kantor: 'kantor_kelurahan', kelurahan: 'kantor_kelurahan', dpr: 'gedung_dpr', gedung: 'gedung_dpr', rapat: 'ruang_rapat', warung: 'warung_kopi', kopi: 'warung_kopi', studio: 'studio_berita', berita: 'studio_berita', rumah: 'perumahan', kompleks: 'perumahan', jalan_raya: 'jalan', tamu: 'ruang_tamu', ruang_keluarga: 'ruang_tamu', rumah_tangga: 'dapur', bank: 'loket_bank', loket: 'loket_bank', pom_bensin: 'spbu', bensin: 'spbu', halaman_sekolah: 'sekolah', kelas: 'sekolah' },
    kostum: { pejabat: 'pejabat_berjas', pejabat_berjas: 'pejabat_berjas', warga: 'warga_santai', polisi: 'satpol_pp', satpol: 'satpol_pp', driver_ojol: 'ojol', pengemudi: 'ojol', presenter: 'presenter_berita', reporter: 'presenter_berita', anak_muda: 'netizen_hoodie', netizen: 'netizen_hoodie', hoodie: 'netizen_hoodie', karyawan: 'karyawan_kantor', pegawai: 'karyawan_kantor', siswa: 'pelajar', murid: 'pelajar', nenek: 'ibu_ibu', ibu: 'ibu_ibu', bapak: 'warga_santai', kakek: 'kakek' },
    pose: { berdiri: 'diam', bicara_keras: 'berteriak', teriak: 'berteriak', tunjuk: 'menunjuk', kaget: 'kaget_mundur', sedih: 'berdiri_sedih', lipat_tangan: 'silang_tangan', tepuk: 'tepuk_tangan', hp: 'angkat_hp', gunting: 'gunting_pita', bereaksi: 'bereaksi' },
    expr: { tersenyum: 'senang', gembira: 'senang', bahagia: 'senang', heran: 'kaget', bingung: 'kaget', terkejut: 'kaget', lelah: 'sedih', kesal: 'marah', marah_besar: 'marah', cemas: 'takut' },
    waktu: { siang: 'pagi', pagi: 'pagi', sore: 'sore', malam: 'malam' }
  };

  const PEMBICARA = {
    pejabat_berjas: 'Pejabat', demonstran: 'Demonstran', ibu_ibu: 'Ibu-ibu', ojol: 'Driver Ojol',
    presenter_berita: 'Presenter', warga_santai: 'Warga', satpol_pp: 'Satpol PP', kakek: 'Kakek',
    netizen_hoodie: 'Netizen', pedagang: 'Pedagang', karyawan_kantor: 'Karyawan', pelajar: 'Pelajar'
  };

  const norm = (s) => String(s || '').trim().toLowerCase().replace(/[\s-]+/g, '_');
  const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
  const normText = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9À-ɏ]+/g, ' ').trim();

  // ---------- prompt ----------
  const CONTOH_BAWAAN = [
    'Kripto anjlok, dan itu kabar baik.',
    'Akhirnya semua orang kompak: yang salah pasti orang besar di sana.',
    'Bukan karena beli di puncak. Bukan karena ikut-ikutan grup chat.',
    'Turun itu sehat, kata orang yang kemarin bilang naik itu pasti.',
    'Grafik merah bukan bencana. Itu hijau yang lagi merenung.',
    'Pelajarannya sederhana: kalau naik, itu skill kita. Kalau turun, itu salah orang lain.',
    'Jadi, kripto anjlok itu kabar baik, atau kamu masih menyalahkan?'
  ];

  function buildStoryPrompt(o) {
    const contoh = (o.contoh && o.contoh.length ? o.contoh : [CONTOH_BAWAAN]).slice(0, 3)
      .map((c, i) => `CONTOH ${i + 1}:\n${c.join('\n')}`).join('\n\n');
    return [
      'Kamu penulis naskah komedi satir untuk video pendek vertikal berdurasi sekitar 30 detik, dibacakan satu narator.',
      '',
      `TOPIK TREN: ${o.topik}`,
      `FAKTA YANG BOLEH DIPAKAI (hanya ini): ${o.fakta || '(tidak ada fakta tambahan; jangan menyebut angka sama sekali)'}`,
      '',
      'GAYA: ironi dengan sudut pandang terbalik. Saat semua orang menyalahkan satu pihak besar, narator justru pura-pura mendukung atau bersyukur atas kejadiannya, dengan nada datar dan percaya diri. Tiap "alasan" terdengar masuk akal tetapi sebenarnya menyindir cara orang banyak bereaksi (menyalahkan pihak lain, lupa pada keputusan sendiri, ikut-ikutan).',
      'Narator tidak pernah mengaku sedang menyindir dan tetap serius sampai akhir.',
      '',
      `TULIS ${CONFIG.targetKalimat} kalimat (tidak lebih), tiap kalimat maksimal 12 kata dan memuat SATU gagasan saja, dengan alur tetap:`,
      `1. Hook (1 kalimat, MAKSIMAL ${CONFIG.maxKataHook} kata): pernyataan terbalik yang mengejutkan dan langsung ke inti. Jangan buka dengan "Halo", "Hari ini", atau "Pernah nggak sih".`,
      '2. Konteks (1 kalimat): situasi sehari-hari yang dikenali semua orang, supaya penonton langsung paham ini soal apa.',
      '3. Tiga petunjuk (3 kalimat): tiga kebiasaan orang banyak yang makin absurd. Dua pertama wajar, yang ketiga paling absurd. Satu kalimat = satu kebiasaan, pakai kata sehari-hari.',
      '4. Twist (1 kalimat): pembalikan yang membuat orang tertohok, bukan ringkasan.',
      '5. Penutup (1 kalimat): pertanyaan singkat yang memancing komentar dan memakai kata kunci dari hook.',
      '',
      'KEJELASAN: ironi cukup satu lapis. Dilarang metafora bertumpuk, istilah sulit, atau kalimat yang butuh dibaca dua kali. Penonton harus mengerti sekali dengar.',
      '',
      'BATASAN KERAS:',
      '- Pihak yang disalahkan disebut generik ("orang besar itu", "mereka di atas sana"). Jangan sebut nama orang, partai, atau merek sungguhan.',
      '- Jangan mengarang angka, tanggal, kutipan, atau peristiwa. Pakai hanya FAKTA di atas.',
      '- Jangan menyarankan membeli, menjual, atau menahan aset apa pun, bahkan sebagai lelucon. Jangan mengklaim penyebab pergerakan harga. Ironi hanya pada reaksi orang banyak.',
      '- Jangan menyinggung SARA, kondisi fisik, atau korban musibah.',
      '',
      'Contoh gaya (jangan menyalin kalimatnya):',
      contoh,
      '',
      'Pikirkan dulu perilaku absurd apa yang dilakukan banyak orang di topik ini, lalu tulis dari sudut itu.',
      'KELUARAN: hanya naskah, satu kalimat per baris, tanpa nomor, tanpa judul, tanpa tanda kutip.'
    ].join('\n');
  }

  function buildDirectorPrompt(lines, v) {
    v = v || vocab();
    return [
      'Kamu sutradara animasi. Ubah naskah berikut menjadi JSON adegan. Gunakan HANYA ID dari daftar di bawah.',
      '',
      `Latar: ${v.latar.join(', ')}`,
      `Benda: ${v.benda.join(', ')}`,
      `Kostum: ${v.kostum.join(', ')}`,
      `Pose: ${v.pose.join(', ')}`,
      `Ekspresi: ${v.expr.join(', ')}`,
      'Waktu: pagi, sore, malam    Cuaca: cerah, hujan    Kamera: dekat, sedang, lebar',
      '',
      'ATURAN:',
      '- 6 sampai 8 adegan. Satu adegan memuat 1 atau 2 kalimat naskah (tidak boleh lebih dari 2), disalin PERSIS tanpa diubah ke "narration", urut dari atas ke bawah, tidak ada kalimat yang terlewat.',
      '- 1 sampai 2 tokoh per adegan; pilih tokoh dan pose yang cocok dengan isi kalimat (pose menunjuk bila menyebut sesuatu, gunting_pita bila soal peresmian, angkat_hp bila soal live atau viral, berteriak bila soal protes, pegang_kepala bila bingung).',
      '- 0 sampai 2 benda per adegan yang relevan dengan kalimat.',
      '- Pilih latar sesuai topik: ruang_tamu (nonton TV, warganet), dapur (air, gas, harga pangan), spbu (BBM, energi), loket_bank (uang, kripto, bank), sekolah (pendidikan), kantor_kelurahan (bansos, layanan). Pakai gedung_dpr HANYA bila naskah menyebut DPR atau parlemen.',
      '- Adegan pertama adalah hook visual: tunjukkan benda atau situasi paling absurd. Ganti latar dan tokoh antar adegan.',
      '- "teks_balon": maksimal 5 kata, dialog pendek tokoh yang BERBEDA dari narasi (reaksi, seruan, komentar), bukan salinan narasi. Kosongkan bila tak ada yang lucu.',
      '- Kamera "dekat" untuk dialog dan punchline; "lebar" hanya untuk pembuka.',
      '- Bila adegan memuat 2 kalimat, beri tiap tokoh utama "pose2" dan "expr2" (pose dan ekspresi pada kalimat kedua) yang berbeda dari "pose"/"expr".',
      '- "masuk": "kiri" atau "kanan" bila tokoh utama berjalan masuk ke adegan itu (pakai di adegan pertama), selain itu kosong.',
      '- "teks_hook" (di tingkat atas): 3 sampai 6 kata, inti kalimat pertama untuk teks besar di layar.',
      `- "suasana" (di tingkat atas): pilih satu dari ${SUASANA.join(', ')} sesuai nada naskah (santai_ironis untuk harga dan ekonomi, upbeat_usil untuk hal ringan, tegang_lucu untuk krisis, datar_dramatis untuk sindiran serius).`,
      '- "sensitif" (di tingkat atas): true bila topik menyangkut korban, kekerasan, kerusuhan, bencana, SARA, atau anak; selain itu false.',
      '',
      '- "judul": judul video untuk platform, maksimal 90 karakter, berbentuk pertanyaan atau klaim aneh yang memancing komentar, tanpa nama orang sungguhan, tanpa angka yang tidak ada di naskah.',
      '- "deskripsi": 1-2 kalimat pendek yang ditutup ajakan berkomentar.',
      '- "hashtag": 4 sampai 6 tagar relevan (satir, komedi, topik).',
      '',
      'FORMAT (satu objek JSON valid, tanpa komentar):',
      '{"judul":"...","deskripsi":"...","hashtag":["#satir","#komedi"],"teks_hook":"...","suasana":"santai_ironis","sensitif":false,"adegan":[{"narration":"...","bgId":"jalan","timeOfDay":"pagi","weather":"cerah","props":["lubang_jalan"],"cast":[{"kostum":"demonstran","pose":"menunjuk","expr":"marah","pose2":"berteriak","expr2":"kaget"},{"kostum":"ibu_ibu","pose":"bereaksi","expr":"kaget"}],"cameoActorIdx":0,"teks_balon":"Kolam gratis nih!","kamera":"dekat","masuk":"kiri"}]}',
      '',
      'NASKAH:',
      lines.map((l, i) => `${i + 1}. ${l}`).join('\n')
    ].join('\n');
  }

  function bersihkanCaption(raw, lines) {
    raw = raw && typeof raw === 'object' ? raw : {};
    const potong = (t, n) => { t = String(t || '').replace(/\s+/g, ' ').trim(); return t.length > n ? t.slice(0, n - 1).trim() + '…' : t; };
    let title = potong(raw.judul || raw.title, 90);
    if (!title) title = potong(lines[0] || 'Satir hari ini', 90);
    let description = potong(raw.deskripsi || raw.description, 220);
    if (!description) description = potong(lines[lines.length - 1] || '', 220);
    let tags = Array.isArray(raw.hashtag || raw.hashtags) ? (raw.hashtag || raw.hashtags)
      : String(raw.hashtag || raw.hashtags || '').split(/[\s,]+/);
    tags = tags.map((t) => String(t).replace(/[^\p{L}\p{N}_#]/gu, '')).filter(Boolean)
      .map((t) => (t[0] === '#' ? t : '#' + t)).filter((t) => t.length > 1);
    ['#satir', '#komedi', '#shorts'].forEach((t) => { if (tags.length < 4 && !tags.includes(t)) tags.push(t); });
    tags = tags.filter((t, i) => tags.indexOf(t) === i).slice(0, 6);
    const hashtags = tags.join(' ');
    return { title, description, hashtags, fullCaption: `${title}\n\n${description}\n\n${hashtags}` };
  }

  // ---------- parsing & pemeriksaan naskah ----------
  function parseStory(text) {
    let t = String(text || '').replace(/```[a-z]*\n?|```/gi, '').trim();
    let lines = t.split(/\n+/).map((l) => l
      .replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '')
      .replace(/^["'“‘]+|["'”’]+$/g, '')
      .replace(/\*\*/g, '')
      .trim()).filter(Boolean);
    lines = lines.filter((l) => !/^(naskah|judul|hook|punchline|penutup|setup|catatan)\s*[:\-]/i.test(l));
    if (lines.length <= 2 && lines.join(' ').length > 160) {
      lines = lines.join(' ').split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
    }
    return lines;
  }

  const NASIHAT = [
    /\b(ayo|yuk|segera|sebaiknya|waktunya|saatnya)\s+(beli|jual|borong|serok|tahan|hold|buy|sell)\b/i,
    /\b(beli|jual|borong|serok)\s+(sekarang|saja|aja|dulu|mumpung|lagi mumpung)\b/i,
    /\b(rekomendasi|saran(nya)?)\s+(untuk\s+)?(beli|jual|tahan)\b/i,
    /\b(buy|sell|hold|to the moon)\b/i,
    /\bpasti\s+(cuan|untung)\b/i,
    /\b(investasi|invest)\s+(sekarang|di)\b/i
  ];
  const SARA = /\b(cina|china|kafir|pribumi|bodoh banget|goblok|tolol|idiot|cacat)\b/i;
  const NAMA_OK = new Set(['indonesia', 'rupiah', 'google', 'ai']);

  function angkaDalam(s) {
    return (String(s).match(/\d+(?:[.,]\d+)*/g) || []).map((x) => x.replace(/[.,]/g, ''));
  }

  function checkStory(lines, fakta, opt) {
    const c = Object.assign({}, CONFIG, opt || {});
    const errors = [];
    const warnings = [];
    const n = lines.length;
    const totalKata = lines.reduce((s, l) => s + words(l).length, 0);
    const estDetik = Math.round((totalKata / c.kataPerDetik) * 10) / 10;

    if (n < c.minKalimat) errors.push(`Terlalu sedikit kalimat (${n}, minimal ${c.minKalimat}).`);
    if (n > c.maxKalimat) errors.push(`Terlalu banyak kalimat (${n}, maksimal ${c.maxKalimat}); video akan lebih dari 35 detik.`);

    const faktaAngka = new Set(angkaDalam(fakta));
    lines.forEach((l, i) => {
      const w = words(l).length;
      if (w > c.maxKataPerKalimat) warnings.push(`Kalimat ${i + 1} panjang (${w} kata).`);
      angkaDalam(l).forEach((a) => {
        if (!faktaAngka.has(a)) errors.push(`Kalimat ${i + 1} memuat angka "${a}" yang tidak ada di fakta.`);
      });
      NASIHAT.forEach((re) => { if (re.test(l)) errors.push(`Kalimat ${i + 1} terbaca seperti saran beli/jual/tahan.`); });
      if (SARA.test(l)) errors.push(`Kalimat ${i + 1} memuat kata yang berpotensi menyinggung (SARA/hinaan).`);
      const toks = l.split(/\s+/);
      toks.forEach((tk, k) => {
        const clean = tk.replace(/[^A-Za-zÀ-ɏ]/g, '');
        if (k === 0 || clean.length < 3) return;
        if (/^[A-Z][a-z]+$/.test(clean) && !NAMA_OK.has(clean.toLowerCase()) && !normText(fakta).includes(clean.toLowerCase()) && !/[.!?:]$/.test(toks[k - 1])) {
          warnings.push(`Kalimat ${i + 1}: "${clean}" mungkin nama; pastikan bukan orang sungguhan.`);
        }
      });
    });
    if (lines[0] && /^(halo|hai|hari ini|pernah nggak sih|tahukah)/i.test(lines[0])) warnings.push('Hook generik di kalimat pertama.');
    if (lines[0]) {
      const wh = words(lines[0]).length;
      if (wh > c.batasKerasHook) errors.push(`Hook terlalu panjang (${wh} kata, maksimal ${c.maxKataHook}).`);
      else if (wh > c.maxKataHook) warnings.push(`Hook agak panjang (${wh} kata, target ${c.maxKataHook}).`);
    }
    if (lines.length > 1) {
      const kunci = normText(lines[0]).split(' ').filter((x) => x.length >= 4);
      const akhir = ' ' + normText(lines[lines.length - 1]) + ' ';
      if (kunci.length && !kunci.some((k) => akhir.includes(' ' + k + ' '))) warnings.push('Penutup belum menyambung ke kata kunci hook.');
    }
    if (lines.length && !/\?\s*$/.test(lines[lines.length - 1])) warnings.push('Penutup bukan pertanyaan pemancing komentar.');
    if (estDetik > 42) warnings.push(`Perkiraan durasi ${estDetik} detik, agak panjang.`);
    if (estDetik < 14) warnings.push(`Perkiraan durasi ${estDetik} detik, agak pendek.`);

    return { ok: errors.length === 0, errors, warnings, stats: { kalimat: n, kata: totalKata, estDetik } };
  }

  // ---------- sutradara: parse, validasi, cadangan ----------
  function parseJsonLoose(text) {
    let t = String(text || '').replace(/```[a-z]*\n?|```/gi, '').trim();
    const tryParse = (s) => { try { return JSON.parse(s); } catch (_) { return undefined; } };
    let v = tryParse(t);
    if (v === undefined) {
      const a = t.indexOf('['), b = t.lastIndexOf(']');
      if (a >= 0 && b > a) v = tryParse(t.slice(a, b + 1));
    }
    if (v === undefined) {
      const a = t.indexOf('{'), b = t.lastIndexOf('}');
      if (a >= 0 && b > a) v = tryParse(t.slice(a, b + 1));
    }
    if (v && !Array.isArray(v)) v = v.adegan || v.beats || v.scenes || v.cerita || null;
    return Array.isArray(v) ? v : null;
  }

  const KAMERA = {
    dekat: [{ zoom: 1.10, panX: 0, panY: 14 }, { zoom: 1.20, panX: 40, panY: 24 }],
    sedang: [{ zoom: 1.06, panX: 0, panY: 10 }, { zoom: 1.14, panX: 24, panY: 18 }],
    lebar: [{ zoom: 1.02, panX: 0, panY: 8 }, { zoom: 1.09, panX: 12, panY: 12 }]
  };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

  function mapId(val, list, alias, log, jenis) {
    const k = norm(val);
    if (list.includes(k)) return k;
    if (alias && alias[k] && list.includes(alias[k])) return alias[k];
    if (val) log.push(`${jenis}:${k || val}`);
    return null;
  }

  function perkiraDurasi(narr) {
    return Math.max(2.4, Math.round((words(narr).length / CONFIG.kataPerDetik + 0.4) * 10) / 10);
  }

  function splitKalimat(t) {
    return String(t || '').split(/(?<=[.!?…])\s+/).map((x) => x.trim()).filter(Boolean);
  }

  function validateBeats(raw, lines, opt) {
    const v = (opt && opt.vocab) || vocab();
    const butuh = [];
    const perbaikan = [];
    let src = Array.isArray(raw) ? raw.filter((b) => b && typeof b === 'object') : [];

    if (src.length < 1 || src.length > CONFIG.maxBeats * 2) {
      return { beats: null, butuhAset: butuh, perbaikan: [`Jumlah adegan ${src.length} tidak wajar.`] };
    }

    // narasi harus memuat semua kalimat naskah, urut
    const joinedRaw = normText(src.map((b) => b.narration || b.narasi || '').join(' '));
    const joinedLines = normText(lines.join(' '));
    let narrs = src.map((b) => String(b.narration || b.narasi || '').trim());
    if (joinedRaw !== joinedLines) {
      perbaikan.push('Narasi dari sutradara tidak sama dengan naskah; narasi dibagi ulang dari naskah.');
      const per = Math.ceil(lines.length / src.length);
      narrs = src.map((_, i) => lines.slice(i * per, (i + 1) * per).join(' '));
      if (narrs.some((x) => !x)) {
        // jumlah adegan lebih banyak dari kalimat yang tersisa: buang adegan kosong
        const keep = narrs.map((x, i) => (x ? i : -1)).filter((i) => i >= 0);
        src = keep.map((i) => src[i]);
        narrs = keep.map((i) => narrs[i]);
      }
    }

    // satu adegan maksimal 2 kalimat: pecah yang lebih panjang
    const src2 = [];
    const narr2 = [];
    src.forEach((b, i) => {
      const ks = splitKalimat(narrs[i]);
      if (ks.length <= CONFIG.maxKalimatPerAdegan) { src2.push(b); narr2.push(narrs[i]); return; }
      perbaikan.push(`Adegan ${i + 1}: dipecah (maksimal ${CONFIG.maxKalimatPerAdegan} kalimat per adegan).`);
      for (let k = 0; k < ks.length; k += CONFIG.maxKalimatPerAdegan) {
        src2.push(k === 0 ? b : Object.assign({}, b, { teks_balon: '', cameoText: '' }));
        narr2.push(ks.slice(k, k + CONFIG.maxKalimatPerAdegan).join(' '));
      }
    });
    src = src2;
    narrs = narr2;
    if (src.length < CONFIG.minBeats || src.length > CONFIG.maxBeats) {
      return { beats: null, butuhAset: butuh, perbaikan: [...perbaikan, `Jumlah adegan ${src.length} di luar ${CONFIG.minBeats}-${CONFIG.maxBeats}.`] };
    }

    const beats = src.map((b, idx) => {
      const bgKey = mapId(b.bgId || b.latar, v.latar, ALIAS.latar, butuh, 'latar');
      const bgId = bgKey || kataKunciLatar(narrs[idx]) || 'jalan';
      const waktu = ALIAS.waktu[norm(b.timeOfDay || b.waktu)] || 'pagi';
      const cuaca = norm(b.weather || b.cuaca) === 'hujan' ? 'hujan' : 'cerah';

      let props = (Array.isArray(b.props || b.benda) ? (b.props || b.benda) : [])
        .map((p) => mapId(p, v.benda, null, butuh, 'benda')).filter(Boolean);
      props = props.filter((p, i) => props.indexOf(p) === i);

      let castRaw = Array.isArray(b.cast || b.tokoh) ? (b.cast || b.tokoh) : [];
      if (castRaw.length > CONFIG.maxCast) { perbaikan.push(`Adegan ${idx + 1}: tokoh dibatasi ${CONFIG.maxCast}.`); castRaw = castRaw.slice(0, CONFIG.maxCast); }
      if (!castRaw.length) castRaw = [{ kostum: 'warga_santai', pose: 'bicara', expr: 'netral' }];
      const cast = castRaw.map((c, ci) => {
        const kostum = mapId(c.kostum || c.peran, v.kostum, ALIAS.kostum, butuh, 'kostum') || 'warga_santai';
        const pose = mapId(c.pose, v.pose, ALIAS.pose, butuh, 'pose') || 'diam';
        const expr = mapId(c.expr || c.ekspresi, v.expr, ALIAS.expr, butuh, 'ekspresi') || 'netral';
        const out = {
          kostum,
          kulitIdx: Number.isInteger(c.kulitIdx) ? clamp(c.kulitIdx, 0, 3) : (idx + ci) % 4,
          facing: c.facing === -1 ? -1 : (castRaw.length > 1 ? (ci === 0 ? 1 : -1) : 1),
          pose,
          expr
        };
        if (typeof c.walkFromX === 'number' && typeof c.walkToX === 'number') { out.walkFromX = c.walkFromX; out.walkToX = c.walkToX; }
        const pose2 = mapId(c.pose2, v.pose, ALIAS.pose, butuh, 'pose');
        const expr2 = mapId(c.expr2, v.expr, ALIAS.expr, butuh, 'ekspresi');
        if (pose2 && pose2 !== pose) out.pose2 = pose2;
        if (expr2 && expr2 !== expr) out.expr2 = expr2;
        return out;
      });

      const adaGunting = cast.some((c) => c.pose === 'gunting_pita');
      if (adaGunting && !props.includes('pita_peresmian')) props.unshift('pita_peresmian');
      props = props.slice(0, CONFIG.maxProps);

      const beat = { id: `K${idx + 1}`, dur: perkiraDurasi(narrs[idx]), narration: narrs[idx], bgId, timeOfDay: waktu, weather: cuaca, props, cast };
      if (adaGunting) beat.ribbonCutAt = 0.4;

      let balon = String(b.teks_balon || b.cameoText || '').trim();
      if (balon) {
        const w = words(balon);
        if (w.length > CONFIG.maxKataBalon) { balon = w.slice(0, CONFIG.maxKataBalon).join(' '); perbaikan.push(`Adegan ${idx + 1}: teks balon dipotong.`); }
        const spk = Number.isInteger(b.cameoActorIdx) ? clamp(b.cameoActorIdx, 0, cast.length - 1) : 0;
        beat.cameoActorIdx = spk;
        beat.cameoSpeaker = b.cameoSpeaker || PEMBICARA[cast[spk].kostum] || 'Warga';
        beat.cameoText = balon;
      }

      const cam = KAMERA[norm(b.kamera)] || KAMERA.dekat;
      beat.camFrom = Object.assign({}, cam[0]);
      beat.camTo = Object.assign({}, cam[1]);
      const masuk = norm(b.masuk);
      if (masuk === 'kiri' || masuk === 'kanan') beat.masuk = masuk;
      return beat;
    });

    batasiLatar(beats, v.latar);
    if (beats.length) {
      if (!beats[0].masuk) beats[0].masuk = 'kiri';
      beats[beats.length - 1].keluar = 'kanan';
    }
    return { beats, butuhAset: Array.from(new Set(butuh)), perbaikan };
  }

  // Satu latar maksimal dua kali per video; sisanya diganti latar sejenis (dalam/luar ruang) yang belum penuh.
  const LATAR_LUAR = ['jalan', 'pasar_tradisional', 'perumahan', 'spbu', 'sekolah'];
  const LATAR_DALAM = ['warung_kopi', 'ruang_tamu', 'dapur', 'kantor_kelurahan', 'loket_bank', 'studio_berita', 'ruang_rapat'];
  function batasiLatar(beats, daftar) {
    const pakai = {};
    const ada = (id) => !daftar || daftar.indexOf(id) !== -1;
    beats.forEach((b, i) => {
      const n = pakai[b.bgId] || 0;
      if (n >= 2) {
        const sejenis = LATAR_LUAR.indexOf(b.bgId) !== -1 ? LATAR_LUAR : LATAR_DALAM;
        const sebut = /\b(dpr|dewan|parlemen)\b/i.test(b.narration || '');
        const pilih = sejenis.concat(LATAR_LUAR, LATAR_DALAM)
          .filter((id, k, a) => a.indexOf(id) === k && ada(id) && (pakai[id] || 0) < 2 && id !== 'gedung_dpr' && id !== b.bgId)
          .filter((id) => id !== (beats[i - 1] && beats[i - 1].bgId));
        if (pilih.length) b.bgId = pilih[0];
        else if (sebut && ada('gedung_dpr')) b.bgId = 'gedung_dpr';
      }
      pakai[b.bgId] = (pakai[b.bgId] || 0) + 1;
    });
  }

  // Topik cuaca (hujan/banjir/mendung...) -> semua adegan hujan; selain itu, adegan yang menyebut hujan saja.
  const RE_CUACA_TOPIK = /\b(hujan|gerimis|badai|banjir|mendung|cuaca buruk|payung)\b/i;
  const RE_CUACA_ADEGAN = /\b(hujan|gerimis|badai|mendung)\b/i;
  function terapkanCuaca(beats, topik, fakta) {
    if (!beats || !beats.length) return;
    const semua = RE_CUACA_TOPIK.test(`${topik || ''} ${fakta || ''}`);
    beats.forEach((b) => { if (semua || RE_CUACA_ADEGAN.test(b.narration || '')) b.weather = 'hujan'; });
  }

  function kataKunciLatar(t) {
    const s = String(t || '').toLowerCase();
    if (/(aspal|lubang|jalan|macet|proyek jalan)/.test(s)) return 'jalan';
    if (/(rapat|anggaran|sidang|dewan)/.test(s)) return /dewan|dpr/.test(s) ? 'gedung_dpr' : 'ruang_rapat';
    if (/(kopi|warung|ojol|live|orderan)/.test(s)) return 'warung_kopi';
    if (/(kripto|saham|bank|nasabah|investasi|kredit|pinjol|bunga|rupiah)/.test(s)) return 'loket_bank';
    if (/(sekolah|murid|siswa|guru|belajar|ujian|perundungan|buli)/.test(s)) return 'sekolah';
    if (/(bensin|bbm|spbu|solar|energi|migas|listrik)/.test(s)) return 'spbu';
    if (/(air mati|keran|dapur|elpiji|tabung|masak|gas)/.test(s)) return 'dapur';
    if (/(warganet|netizen|komentar|medsos|televisi|nonton|timeline)/.test(s)) return 'ruang_tamu';
    if (/(bansos|bantuan|subsidi)/.test(s)) return 'kantor_kelurahan';
    if (/(pasar|cabai|harga|dagang|sembako)/.test(s)) return 'pasar_tradisional';
    if (/(berita|viral|media|wartawan|trending)/.test(s)) return 'studio_berita';
    if (/(kelurahan|surat|ktp|berkas)/.test(s)) return 'kantor_kelurahan';
    if (/(rumah|tetangga|kompleks|perumahan)/.test(s)) return 'perumahan';
    return null;
  }

  function kataKunciBenda(t) {
    const s = String(t || '').toLowerCase();
    if (/(lubang|aspal)/.test(s)) return 'lubang_jalan';
    if (/(anjlok|rontok|longsor|merah|ambruk)/.test(s)) return 'layar_harga_merah';
    if (/(komentar|netizen|warganet|medsos|ribut)/.test(s)) return 'komentar_netizen';
    if (/(air|galon|ember|keran)/.test(s)) return 'ember_galon';
    if (/(gas|elpiji|tabung)/.test(s)) return 'tabung_gas';
    if (/(menunggu|antre|jam|lama|disetop)/.test(s)) return 'jam_dinding';
    if (/(grafik|harga|turun|naik|kripto|saham|chart)/.test(s)) return 'grafik_naik_turun';
    if (/(pita|gunting|peresmian|resmi)/.test(s)) return 'pita_peresmian';
    if (/(spanduk|protes|demo)/.test(s)) return 'spanduk_protes';
    if (/(berkas|dokumen|laporan)/.test(s)) return 'tumpukan_berkas';
    if (/(viral|live|hp|video|rekam)/.test(s)) return 'hp';
    if (/(proyek|papan)/.test(s)) return 'papan_proyek_baru';
    return null;
  }

  function parseCaptionRaw(text) {
    const t = String(text || '').replace(/```[a-z]*\n?|```/gi, '').trim();
    try { const v = JSON.parse(t); return v && !Array.isArray(v) ? v : null; } catch (_) {}
    const a = t.indexOf('{'), b = t.lastIndexOf('}');
    if (a >= 0 && b > a) { try { const v = JSON.parse(t.slice(a, b + 1)); return Array.isArray(v) ? null : v; } catch (_) {} }
    return null;
  }

  function fallbackBeats(lines, opt) {
    const v = (opt && opt.vocab) || vocab();
    const kost = ['demonstran', 'ibu_ibu', 'warga_santai', 'ojol', 'pejabat_berjas', 'kakek'].filter((k) => v.kostum.includes(k));
    const pasanganPose = ['menunjuk', 'bereaksi', 'bicara', 'kaget_mundur', 'silang_tangan', 'pegang_kepala'];
    const expr = ['kaget', 'marah', 'senang', 'sedih', 'netral'];
    const per = lines.length > 9 ? 2 : 1;
    const groups = [];
    for (let i = 0; i < lines.length; i += per) groups.push(lines.slice(i, i + per));
    const raw = groups.map((g, i) => {
      const narr = g.join(' ');
      const benda = kataKunciBenda(narr);
      const reaksi = ['Hah?', 'Serius nih?', 'Masa sih?', 'Wah, iya ya!', 'Ya ampun!'];
      const balon = i % 2 === 1 ? reaksi[(i >> 1) % reaksi.length] : '';
      return {
        narration: narr,
        bgId: kataKunciLatar(narr) || ['jalan', 'warung_kopi', 'ruang_rapat'][i % 3],
        timeOfDay: ['pagi', 'sore', 'malam'][Math.min(2, Math.floor((i / groups.length) * 3))],
        weather: 'cerah',
        props: benda ? [benda] : [],
        cast: [
          { kostum: kost[i % kost.length], pose: pasanganPose[i % pasanganPose.length], expr: expr[i % expr.length] },
          { kostum: kost[(i + 2) % kost.length], pose: 'bereaksi', expr: expr[(i + 1) % expr.length] }
        ],
        cameoActorIdx: 0,
        teks_balon: balon,
        kamera: i === 0 ? 'sedang' : 'dekat'
      };
    });
    return validateBeats(raw, lines, { vocab: v });
  }

  // ---------- panggilan LLM (Gemini) ----------
  async function callGemini(o) {
    const f = o.fetchImpl || (typeof fetch === 'function' ? fetch.bind(root) : null);
    if (!f) throw Object.assign(new Error('fetch tidak tersedia'), { code: ERR.LLM_HTTP });
    const models = Array.isArray(o.models) ? o.models : [o.model];
    let lastErr = null;
    const riwayat = o._riwayat || [];
    for (let m = 0; m < models.length; m++) {
      const model = models[m];
      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl ? setTimeout(() => ctrl.abort(), o.timeoutMs || 90000) : null;
      try {
        const res = await f(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': o.apiKey },
          body: JSON.stringify({
            contents: [{ role: 'user', parts: [{ text: o.prompt }] }],
            generationConfig: Object.assign({ temperature: o.temperature == null ? 0.8 : o.temperature }, o.json ? { responseMimeType: 'application/json' } : {})
          }),
          signal: ctrl ? ctrl.signal : undefined
        });
        if (timer) clearTimeout(timer);
        if (res.status === 429 || res.status === 404 || res.status >= 500) {
          lastErr = Object.assign(new Error(`HTTP ${res.status} (${model})`), { code: res.status === 429 ? ERR.LLM_QUOTA : ERR.LLM_HTTP });
          riwayat.push(`${model}: HTTP ${res.status}`);
          continue;
        }
        if (!res.ok) throw Object.assign(new Error(`HTTP ${res.status} (${model})`), { code: ERR.LLM_HTTP, fatal: true });
        const data = await res.json();
        const parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
        const text = (parts || []).map((p) => p.text || '').join('').trim();
        if (!text) { lastErr = Object.assign(new Error(`Jawaban kosong (${model})`), { code: ERR.LLM_EMPTY }); riwayat.push(`${model}: jawaban kosong`); continue; }
        if (o.onCall) o.onCall(model);
        return { text, model };
      } catch (e) {
        if (timer) clearTimeout(timer);
        if (e.fatal) throw e;
        // DOMException (AbortError/NetworkError) punya properti `code` read-only: bungkus dengan Error baru.
        const abort = e && e.name === 'AbortError';
        const pesan = abort ? `Waktu habis menunggu Gemini (${model})` : `${(e && e.message) || 'Jaringan gagal'} (${model})`;
        lastErr = Object.assign(new Error(pesan), { code: (e && typeof e.code === 'string' && e.code) || ERR.LLM_HTTP });
        riwayat.push(`${model}: ${abort ? 'waktu habis' : ((e && e.message) || 'jaringan gagal')}`);
      }
    }
    // Semua model yang dikenal 404 (nama model berubah/tidak tersedia untuk kunci ini):
    // tanya Google model apa yang tersedia, lalu coba yang cocok.
    if (!o._sudahCari && lastErr && /HTTP 404/.test(lastErr.message)) {
      const tersedia = await cariModelTersedia(f, o.apiKey);
      const baru = tersedia.filter((n) => models.indexOf(n) === -1).slice(0, 4);
      if (baru.length) return callGemini(Object.assign({}, o, { models: baru, _sudahCari: true, _riwayat: riwayat }));
    }
    if (lastErr && riwayat.length > 1) lastErr.message = riwayat.join(' | ');
    throw lastErr || Object.assign(new Error('Semua model gagal'), { code: ERR.LLM_HTTP });
  }

  let cacheModelTersedia = null;
  async function cariModelTersedia(f, apiKey) {
    if (cacheModelTersedia) return cacheModelTersedia;
    try {
      const res = await f('https://generativelanguage.googleapis.com/v1beta/models?pageSize=200', { headers: { 'x-goog-api-key': apiKey } });
      if (!res.ok) return [];
      const data = await res.json();
      const hasil = (data.models || [])
        .filter((m) => (m.supportedGenerationMethods || []).indexOf('generateContent') !== -1)
        .map((m) => String(m.name || '').replace(/^models\//, ''))
        .filter((n) => /^gemini-[\d.]+-flash/.test(n) && !/tts|image|live|audio|embed|robot|exp|preview-\d|vision/.test(n));
      const ver = (n) => parseFloat((n.match(/^gemini-([\d.]+)/) || [0, 0])[1]) || 0;
      hasil.sort((x, y) => (ver(y) - ver(x)) || (/lite/.test(x) - /lite/.test(y)));
      cacheModelTersedia = hasil;
      return hasil;
    } catch (_) { return []; }
  }

  // ---------- penilaian & contoh few-shot ----------
  const KEY_RATING = 'studio_script_ratings';
  const KEY_COUNT = 'studio_llm_calls';

  function memStore() {
    const m = {};
    return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } };
  }
  function getStore(s) { return s || (typeof localStorage !== 'undefined' ? localStorage : memStore()); }

  function loadRatings(store) {
    try { const a = JSON.parse(getStore(store).getItem(KEY_RATING) || '[]'); return Array.isArray(a) ? a : []; } catch (_) { return []; }
  }

  function rateScript(o, store) {
    const s = getStore(store);
    const all = loadRatings(s);
    if (o.id) {
      const idx = all.findIndex((r) => r.id === o.id);
      if (idx >= 0) all.splice(idx, 1);
    }
    all.push({ id: o.id || '', ts: new Date().toISOString(), topik: o.topik, rating: o.rating, tag: o.tag || '', versiPrompt: o.versiPrompt || PROMPT_VERSION, lines: o.lines });
    while (all.length > 200) all.shift();
    s.setItem(KEY_RATING, JSON.stringify(all));
    return all.length;
  }

  function contohLucu(store, n) {
    const all = loadRatings(store).filter((r) => r.rating === 'lucu' && Array.isArray(r.lines) && r.lines.length);
    const seen = new Set();
    const out = [];
    for (let i = all.length - 1; i >= 0 && out.length < (n || 3); i--) {
      if (seen.has(all[i].topik)) continue;
      seen.add(all[i].topik);
      out.push(all[i].lines);
    }
    return out;
  }

  function hitungPanggilan(model, store) {
    const s = getStore(store);
    const hari = new Date().toISOString().slice(0, 10);
    let d = {};
    try { d = JSON.parse(s.getItem(KEY_COUNT) || '{}'); } catch (_) { d = {}; }
    if (d.hari !== hari) d = { hari, model: {} };
    if (model) d.model[model] = (d.model[model] || 0) + 1;
    s.setItem(KEY_COUNT, JSON.stringify(d));
    return d;
  }

  // Hook cadangan dari kalimat pertama: utuh bila muat, kalau tidak dipotong di batas yang wajar
  // (tidak berhenti di kata sambung seperti "sungguh", "yang", "dan").
  const KATA_SAMBUNG = /^(yang|dan|di|ke|dari|untuk|pada|dengan|atau|sungguh|sangat|sebuah|bahwa|karena|jadi|itu|ini|adalah|bukan|tapi|tetapi|saat|ketika|kalau|jika)$/i;
  function potongHook(w) {
    const maks = CONFIG.maxKataHook;
    if (w.length <= maks) return w.join(' ');
    let n = maks;
    // utamakan potong di tanda baca bila ada dalam jangkauan
    for (let i = Math.min(maks, w.length) - 1; i >= 3; i--) { if (/[,;:]$/.test(w[i])) { n = i + 1; break; } }
    while (n > 3 && KATA_SAMBUNG.test(String(w[n - 1]).replace(/[^\p{L}]/gu, ''))) n--;
    return w.slice(0, n).join(' ');
  }

  function susunMeta(capRaw, lines, topik, fakta) {
    capRaw = capRaw && typeof capRaw === 'object' ? capRaw : {};
    const sensitif = capRaw.sensitif === true || deteksiSensitif([topik, fakta, lines.join(' ')].join(' '));
    let suasana = norm(capRaw.suasana);
    if (!SUASANA.includes(suasana)) suasana = SUASANA_BAWAAN;
    if (sensitif) suasana = 'datar_dramatis';
    let hook = String(capRaw.teks_hook || '').replace(/\s+/g, ' ').trim();
    if (!hook || words(hook).length > CONFIG.maxKataHook) hook = potongHook(words(lines[0] || ''));
    hook = hook.replace(/[.,;:!?…]+$/, '');
    return { suasana, sensitif, teksHook: hook };
  }

  // ---------- tahap sutradara (dipakai juga bila naskah diedit tangan) ----------
  async function susunAdegan(o) {
    const lines = o.lines;
    const count = o.count || ((r) => r);
    let hasil = null;
    let dipakaiCadangan = false;
    let capRaw = null;
    const catatan = [];
    try {
      const rd = count(await o.llm({ models: o.modelSutradara || CONFIG.modelSutradara, prompt: buildDirectorPrompt(lines), temperature: 0.4, json: true }));
      const arr = parseJsonLoose(rd.text);
      capRaw = parseCaptionRaw(rd.text);
      if (!arr) { catatan.push(`${ERR.LLM_PARSE}: JSON sutradara tidak terbaca.`); }
      else {
        hasil = validateBeats(arr, lines);
        if (!hasil.beats) { catatan.push(...hasil.perbaikan); hasil = null; }
      }
    } catch (e) {
      catatan.push(`${e.code || ERR.LLM_HTTP}: ${e.message}`);
    }
    if (!hasil) {
      dipakaiCadangan = true;
      hasil = fallbackBeats(lines);
    }
    const meta = susunMeta(capRaw, lines, o.topik, o.fakta);
    if (hasil.beats && hasil.beats.length) {
      hasil.beats[0].hookText = meta.teksHook;
      terapkanCuaca(hasil.beats, o.topik, o.fakta);
      if (dipakaiCadangan) batasiLatar(hasil.beats, null);
    }
    return { hasil, dipakaiCadangan, catatan, caption: bersihkanCaption(capRaw, lines), meta };
  }

  // Dipakai UI: naskah sudah ada (mungkin diedit pemilik), tinggal disutradarai.
  async function adegankanNaskah(o) {
    const llm = o.callLLM || ((p) => callGemini(Object.assign({ apiKey: o.apiKey, fetchImpl: o.fetchImpl }, p)));
    const lines = Array.isArray(o.lines) ? o.lines.map((l) => String(l).trim()).filter(Boolean) : parseStory(o.lines);
    const cek = checkStory(lines, o.fakta || '', o.config);
    const log = { llmCalls: 0, models: [] };
    const count = (r) => { log.llmCalls++; log.models.push(r.model); hitungPanggilan(r.model, o.store); return r; };
    if (!lines.length) return { status: 'GAGAL', kode: ERR.INPUT, pesan: 'Naskah kosong.' };
    if (!cek.ok && !o.lanjutMeski) return { status: 'PERLU_TINJAU', kode: ERR.SCRIPT_CHECK, lines, cek, meta: Object.assign({ versiPrompt: PROMPT_VERSION }, log) };
    const sd = await susunAdegan({ lines, llm, modelSutradara: o.modelSutradara, count, topik: o.topik, fakta: o.fakta });
    return { status: 'OK', lines, cek, beats: sd.hasil.beats, caption: sd.caption, butuhAset: sd.hasil.butuhAset, perbaikan: sd.catatan.concat(sd.hasil.perbaikan), dipakaiCadangan: sd.dipakaiCadangan, suasana: sd.meta.suasana, sensitif: sd.meta.sensitif, teksHook: sd.meta.teksHook, meta: Object.assign({ versiPrompt: PROMPT_VERSION, topik: o.topik || '' }, log) };
  }

  // ---------- alur utama ----------
  async function buatNaskah(o) {
    const llm = o.callLLM || ((p) => callGemini(Object.assign({ apiKey: o.apiKey, fetchImpl: o.fetchImpl }, p)));
    const progress = o.onProgress || (() => {});
    const topik = String(o.topik || '').trim();
    const fakta = String(o.fakta || '').trim();
    const log = { llmCalls: 0, models: [] };
    if (!topik) return { status: 'GAGAL', kode: ERR.INPUT, pesan: 'Topik kosong.' };
    if (!o.callLLM && !o.apiKey) return { status: 'GAGAL', kode: ERR.INPUT, pesan: 'Kunci API Gemini belum diisi.' };

    const store = o.store;
    const modelCerita = o.modelCerita || CONFIG.modelCerita;
    const modelSutradara = o.modelSutradara || CONFIG.modelSutradara;
    const count = (r) => { log.llmCalls++; log.models.push(r.model); hitungPanggilan(r.model, store); return r; };
    const contoh = contohLucu(store, 3);

    try {
      // 1. naskah
      progress('Menulis naskah...');
      let prompt = buildStoryPrompt({ topik, fakta, contoh });
      let r = count(await llm({ models: modelCerita, prompt, temperature: 0.9 }));
      let lines = parseStory(r.text);
      let cek = checkStory(lines, fakta, o.config);

      // satu kali perbaikan bila pemeriksaan gagal
      if (!cek.ok && !o.tanpaUlang) {
        progress('Memperbaiki naskah...');
        const umpan = 'PERBAIKI naskah di bawah. Masalah yang harus hilang:\n- ' + cek.errors.join('\n- ') + '\n\nNaskah sebelumnya:\n' + lines.join('\n') + '\n\n' + prompt;
        r = count(await llm({ models: modelCerita, prompt: umpan, temperature: 0.7 }));
        lines = parseStory(r.text);
        cek = checkStory(lines, fakta, o.config);
      }
      if (!cek.ok && !o.lanjutMeski) {
        return { status: 'PERLU_TINJAU', kode: ERR.SCRIPT_CHECK, lines, cek, meta: Object.assign({ versiPrompt: PROMPT_VERSION }, log) };
      }

      // 2. sutradara
      progress('Menyusun adegan...');
      const sd = await susunAdegan({ lines, llm, modelSutradara, count, topik, fakta });
      const hasil = sd.hasil;
      const dipakaiCadangan = sd.dipakaiCadangan;
      const catatan = sd.catatan;

      return {
        status: 'OK', lines, cek, beats: hasil.beats,
        caption: sd.caption, butuhAset: hasil.butuhAset, perbaikan: catatan.concat(hasil.perbaikan),
        dipakaiCadangan, suasana: sd.meta.suasana, sensitif: sd.meta.sensitif, teksHook: sd.meta.teksHook,
        meta: Object.assign({ versiPrompt: PROMPT_VERSION, topik }, log)
      };
    } catch (e) {
      return { status: 'GAGAL', kode: e.code || ERR.LLM_HTTP, pesan: e.message, meta: Object.assign({ versiPrompt: PROMPT_VERSION }, log) };
    }
  }

  return {
    VERSION, PROMPT_VERSION, ERR, CONFIG, vocab,
    buildStoryPrompt, buildDirectorPrompt,
    parseStory, checkStory, parseJsonLoose, validateBeats, fallbackBeats,
    bersihkanCaption, splitKalimat, deteksiSensitif, susunMeta, potongHook, batasiLatar, terapkanCuaca, SUASANA, callGemini, buatNaskah, adegankanNaskah, rateScript, contohLucu, loadRatings, hitungPanggilan, memStore
  };
});
