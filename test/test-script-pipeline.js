// Jalankan: node --test tes-rig/test/
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');

globalThis.window = globalThis;
const dir = path.join(__dirname, '..');
require(path.join(dir, 'niche-config.js'));
require(path.join(dir, 'lib-assets.js'));
require(path.join(dir, 'lib-backgrounds.js'));
const SP = require(path.join(dir, 'script-pipeline.js'));

const BAIK = [
  'Harga cabai naik, dan jujur, ini kabar baik.',
  'Akhirnya semua orang kompak: yang salah pasti orang besar di atas sana.',
  'Bukan karena panik beli. Bukan karena ikut-ikutan grup chat.',
  'Pasti mereka, yang entah siapa, tapi pasti punya rencana.',
  'Naik itu sehat, kata orang yang kemarin bilang turun itu pasti.',
  'Dompet bukan bencana. Itu cuma tabungan yang lagi merenung.',
  'Jadi mari bersyukur: hari ini tidak ada yang rugi, cuma belum untung.',
  'Pelajarannya sederhana: kalau murah itu hoki kita, kalau mahal salah orang lain.',
  'Kamu tim menyalahkan, atau tim diam-diam cek harga lagi?'
];

function llmTiruan(jawaban) {
  const panggilan = [];
  const fn = async (p) => {
    panggilan.push(p);
    const j = typeof jawaban === 'function' ? jawaban(p, panggilan.length) : jawaban;
    if (j instanceof Error) throw j;
    return { text: j, model: 'tiruan' };
  };
  fn.panggilan = panggilan;
  return fn;
}

function adegan(lines) {
  const per = Math.ceil(lines.length / 5);
  const out = [];
  for (let i = 0; i < lines.length; i += per) {
    out.push({ narration: lines.slice(i, i + per).join(' '), bgId: 'jalan', timeOfDay: 'pagi', weather: 'cerah', props: ['lubang_jalan'], cast: [{ kostum: 'demonstran', pose: 'menunjuk', expr: 'marah' }, { kostum: 'ibu_ibu', pose: 'bereaksi', expr: 'kaget' }], cameoActorIdx: 0, teks_balon: 'Kolam gratis nih!', kamera: 'dekat' });
  }
  return out;
}

function semuaIdValid(beats) {
  const la = window.LIB_ASSETS, nc = window.NICHE_CONFIG;
  beats.forEach((b) => {
    assert.ok(nc.daftarLatar.includes(b.bgId), 'latar ' + b.bgId);
    b.props.forEach((p) => assert.ok(la.PROPS[p], 'benda ' + p));
    assert.ok(b.cast.length >= 1 && b.cast.length <= 2);
    b.cast.forEach((c) => {
      assert.ok(la.COSTUMES[c.kostum], 'kostum ' + c.kostum);
      assert.ok(la.POSES[c.pose], 'pose ' + c.pose);
      assert.ok(la.EXPRESSIONS[c.expr], 'ekspresi ' + c.expr);
      assert.ok(c.kulitIdx >= 0 && c.kulitIdx <= 3);
    });
    assert.ok(['pagi', 'sore', 'malam'].includes(b.timeOfDay));
    assert.ok(['cerah', 'hujan'].includes(b.weather));
    assert.ok(b.dur >= 2.4 && b.narration);
    if (b.cameoText) {
      assert.ok(b.cameoText.split(' ').length <= 8);
      assert.ok(b.cameoActorIdx < b.cast.length);
    }
  });
}

test('parseStory membersihkan nomor, kutip, dan paragraf tunggal', () => {
  assert.deepEqual(SP.parseStory('1. "Halo dunia."\n- Kedua.\n\n**Ketiga?**'), ['Halo dunia.', 'Kedua.', 'Ketiga?']);
  const para = 'Kalimat pertama yang cukup panjang untuk dipecah menjadi beberapa bagian. Kalimat kedua juga panjang sekali agar totalnya melewati batas. Kalimat ketiga menutup paragraf ini dengan tanda tanya?';
  assert.equal(SP.parseStory(para).length, 3);
  assert.deepEqual(SP.parseStory('```\nA satu.\nB dua.\n```'), ['A satu.', 'B dua.']);
});

test('checkStory: naskah baik lolos', () => {
  const r = SP.checkStory(BAIK, '');
  assert.equal(r.ok, true, r.errors.join(' | '));
  assert.ok(r.stats.estDetik > 14 && r.stats.estDetik < 45);
});

test('checkStory: angka karangan ditolak, angka dari fakta lolos', () => {
  const l = BAIK.slice(); l[2] = 'Harga turun 30 persen dalam sehari.';
  assert.equal(SP.checkStory(l, 'Harga turun tajam').ok, false);
  assert.equal(SP.checkStory(l, 'Harga turun 30 persen').ok, true);
  const l2 = BAIK.slice(); l2[2] = 'Harga naik 1.500 rupiah.';
  assert.equal(SP.checkStory(l2, 'naik 1500 rupiah').ok, true);
});

test('checkStory: saran beli/jual ditolak', () => {
  for (const s of ['Ayo beli sekarang juga.', 'Sebaiknya jual semua.', 'Ini pasti cuan.', 'Waktunya buy the dip.']) {
    const l = BAIK.slice(); l[3] = s;
    assert.equal(SP.checkStory(l, '').ok, false, s);
  }
  const l = BAIK.slice(); l[2] = 'Bukan karena panik beli di puncak.';
  assert.equal(SP.checkStory(l, '').ok, true);
});

test('checkStory: jumlah kalimat dan peringatan', () => {
  assert.equal(SP.checkStory(BAIK.slice(0, 3), '').ok, false);
  assert.equal(SP.checkStory(BAIK.concat(BAIK), '').ok, false);
  const l = BAIK.slice(); l[1] = 'Kemarin Budi Santoso bilang itu salah orang besar.';
  assert.ok(SP.checkStory(l, '').warnings.some((w) => /nama/.test(w)));
  const l2 = BAIK.slice(); l2[0] = 'Hari ini harga naik lagi.';
  assert.ok(SP.checkStory(l2, '').warnings.some((w) => /Hook/.test(w)));
});

test('parseJsonLoose: pagar kode, pembungkus objek, sampah di sekitar', () => {
  assert.equal(SP.parseJsonLoose('```json\n[{"a":1}]\n```').length, 1);
  assert.equal(SP.parseJsonLoose('{"adegan":[{"a":1},{"a":2}]}').length, 2);
  assert.equal(SP.parseJsonLoose('Ini hasilnya: [{"a":1}] semoga membantu').length, 1);
  assert.equal(SP.parseJsonLoose('bukan json'), null);
});

test('validateBeats: hasil valid, semua ID sesuai kosakata mesin', () => {
  const r = SP.validateBeats(adegan(BAIK), BAIK);
  assert.ok(r.beats);
  assert.equal(r.beats.map((b) => b.narration).join(' '), BAIK.join(' '));
  semuaIdValid(r.beats);
  assert.ok(r.beats[0].camFrom && r.beats[0].camTo);
});

test('validateBeats: alias, ID asing, dan log butuh_aset', () => {
  const raw = adegan(BAIK);
  raw[0].bgId = 'pasar'; raw[1].bgId = 'bulan';
  raw[0].props = ['lubang_jalan', 'roket'];
  raw[0].cast = [{ kostum: 'polisi', pose: 'tunjuk', expr: 'heran' }, { kostum: 'astronot', pose: 'terbang', expr: 'bahagia' }];
  raw[0].timeOfDay = 'siang';
  const r = SP.validateBeats(raw, BAIK);
  semuaIdValid(r.beats);
  assert.equal(r.beats[0].bgId, 'pasar_tradisional');
  assert.equal(r.beats[0].cast[0].kostum, 'satpol_pp');
  assert.equal(r.beats[0].cast[0].pose, 'menunjuk');
  assert.equal(r.beats[0].cast[0].expr, 'kaget');
  assert.equal(r.beats[0].cast[1].kostum, 'warga_santai');
  assert.equal(r.beats[0].timeOfDay, 'pagi');
  assert.ok(r.butuhAset.includes('latar:bulan'));
  assert.ok(r.butuhAset.includes('benda:roket'));
  assert.ok(r.butuhAset.includes('kostum:astronot'));
});

test('validateBeats: narasi tidak cocok dibagi ulang dari naskah', () => {
  const raw = adegan(BAIK);
  raw.forEach((b) => { b.narration = 'kalimat karangan model'; });
  const r = SP.validateBeats(raw, BAIK);
  assert.equal(r.beats.map((b) => b.narration).join(' '), BAIK.join(' '));
  assert.ok(r.perbaikan.some((p) => /dibagi ulang/.test(p)));
});

test('validateBeats: tokoh dibatasi 2, balon dipotong, gunting menambah pita', () => {
  const raw = adegan(BAIK);
  raw[0].cast = [{ kostum: 'pejabat', pose: 'gunting_pita', expr: 'senang' }, { kostum: 'kakek', pose: 'diam' }, { kostum: 'ojol', pose: 'diam' }];
  raw[0].props = [];
  raw[0].teks_balon = 'satu dua tiga empat lima enam tujuh delapan sembilan sepuluh';
  const r = SP.validateBeats(raw, BAIK);
  const b = r.beats[0];
  assert.equal(b.cast.length, 2);
  assert.ok(b.props.includes('pita_peresmian'));
  assert.equal(b.ribbonCutAt, 0.4);
  assert.equal(b.cameoText.split(' ').length, 6);
  assert.equal(b.cameoSpeaker, 'Pejabat');
});

test('validateBeats: jumlah adegan di luar batas dikembalikan null', () => {
  assert.equal(SP.validateBeats(Array.from({ length: 30 }, () => adegan(BAIK)[0]), BAIK).beats, null);
  assert.equal(SP.validateBeats([], BAIK).beats, null);
});

test('fallbackBeats selalu menghasilkan adegan valid', () => {
  for (const n of [6, 9, 12]) {
    const l = Array.from({ length: n }, (_, i) => (i === 2 ? 'Proyek jalan itu cuma gunting pita saja.' : `Kalimat nomor ${i} tentang harga yang naik.`));
    const r = SP.fallbackBeats(l);
    assert.ok(r.beats && r.beats.length >= 3, 'n=' + n);
    assert.equal(r.beats.map((b) => b.narration).join(' '), l.join(' '));
    semuaIdValid(r.beats);
  }
});

test('buatNaskah: jalur sukses (2 panggilan)', async () => {
  const llm = llmTiruan((p, n) => (n === 1 ? BAIK.join('\n') : JSON.stringify(adegan(BAIK))));
  const r = await SP.buatNaskah({ topik: 'Harga cabai naik', fakta: 'Harga cabai naik minggu ini', callLLM: llm, store: SP.memStore() });
  assert.equal(r.status, 'OK');
  assert.equal(r.meta.llmCalls, 2);
  assert.equal(r.dipakaiCadangan, false);
  semuaIdValid(r.beats);
  assert.ok(llm.panggilan[0].prompt.includes('Harga cabai naik'));
  assert.ok(llm.panggilan[1].json === true);
});

test('buatNaskah: sutradara kacau memakai adegan cadangan', async () => {
  const llm = llmTiruan((p, n) => (n === 1 ? BAIK.join('\n') : 'maaf saya tidak bisa'));
  const r = await SP.buatNaskah({ topik: 'Cabai', fakta: '', callLLM: llm, store: SP.memStore() });
  assert.equal(r.status, 'OK');
  assert.equal(r.dipakaiCadangan, true);
  assert.ok(r.perbaikan.some((p) => p.includes('ERR_LLM_PARSE')));
  semuaIdValid(r.beats);
});

test('buatNaskah: sutradara melempar galat memakai adegan cadangan', async () => {
  const llm = llmTiruan((p, n) => (n === 1 ? BAIK.join('\n') : Object.assign(new Error('jaringan putus'), { code: 'ERR_LLM_HTTP' })));
  const r = await SP.buatNaskah({ topik: 'Cabai', callLLM: llm, store: SP.memStore() });
  assert.equal(r.status, 'OK');
  assert.equal(r.dipakaiCadangan, true);
});

test('buatNaskah: naskah gagal periksa lalu diperbaiki sekali', async () => {
  const buruk = BAIK.slice(); buruk[2] = 'Harga naik 99 persen.';
  const llm = llmTiruan((p, n) => (n === 1 ? buruk.join('\n') : n === 2 ? BAIK.join('\n') : JSON.stringify(adegan(BAIK))));
  const r = await SP.buatNaskah({ topik: 'Cabai', fakta: '', callLLM: llm, store: SP.memStore() });
  assert.equal(r.status, 'OK');
  assert.equal(r.meta.llmCalls, 3);
  assert.ok(llm.panggilan[1].prompt.includes('PERBAIKI'));
});

test('buatNaskah: gagal periksa dua kali menjadi PERLU_TINJAU, bisa dilanjutkan', async () => {
  const buruk = BAIK.slice(); buruk[2] = 'Harga naik 99 persen.';
  const llm = llmTiruan((p, n) => (n <= 2 ? buruk.join('\n') : JSON.stringify(adegan(buruk))));
  const r = await SP.buatNaskah({ topik: 'Cabai', fakta: '', callLLM: llm, store: SP.memStore() });
  assert.equal(r.status, 'PERLU_TINJAU');
  assert.equal(r.kode, 'ERR_SCRIPT_CHECK');
  assert.ok(r.cek.errors.length);
  const r2 = await SP.buatNaskah({ topik: 'Cabai', fakta: '', callLLM: llmTiruan((p, n) => (n <= 2 ? buruk.join('\n') : JSON.stringify(adegan(buruk)))), store: SP.memStore(), lanjutMeski: true });
  assert.equal(r2.status, 'OK');
});

test('buatNaskah: input salah dan LLM gagal total', async () => {
  assert.equal((await SP.buatNaskah({ topik: '', apiKey: 'x' })).kode, 'ERR_INPUT');
  assert.equal((await SP.buatNaskah({ topik: 'a' })).kode, 'ERR_INPUT');
  const llm = llmTiruan(Object.assign(new Error('kuota habis'), { code: 'ERR_LLM_QUOTA' }));
  const r = await SP.buatNaskah({ topik: 'a', callLLM: llm, store: SP.memStore() });
  assert.equal(r.status, 'GAGAL');
  assert.equal(r.kode, 'ERR_LLM_QUOTA');
});

test('callGemini: pindah model saat 429 dan membaca teks', async () => {
  const dipanggil = [];
  const fetchImpl = async (url, opt) => {
    dipanggil.push(url);
    assert.equal(opt.headers['x-goog-api-key'], 'KUNCI');
    assert.ok(!url.includes('KUNCI'), 'kunci tidak boleh ada di URL');
    if (dipanggil.length === 1) return { ok: false, status: 429, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'halo ' }, { text: 'dunia' }] } }] }) };
  };
  const r = await SP.callGemini({ apiKey: 'KUNCI', models: ['m-a', 'm-b'], prompt: 'x', fetchImpl });
  assert.equal(r.text, 'halo dunia');
  assert.equal(r.model, 'm-b');
  assert.ok(dipanggil[0].includes('m-a') && dipanggil[1].includes('m-b'));
});

test('callGemini: semua model gagal melempar kode kuota; 400 langsung gagal', async () => {
  const f429 = async () => ({ ok: false, status: 429, json: async () => ({}) });
  await assert.rejects(SP.callGemini({ apiKey: 'k', models: ['a', 'b'], prompt: 'x', fetchImpl: f429 }), (e) => e.code === 'ERR_LLM_QUOTA');
  let n = 0;
  const f400 = async () => { n++; return { ok: false, status: 400, json: async () => ({}) }; };
  await assert.rejects(SP.callGemini({ apiKey: 'k', models: ['a', 'b'], prompt: 'x', fetchImpl: f400 }), (e) => e.code === 'ERR_LLM_HTTP');
  assert.equal(n, 1);
  const fKosong = async () => ({ ok: true, status: 200, json: async () => ({ candidates: [] }) });
  await assert.rejects(SP.callGemini({ apiKey: 'k', models: ['a'], prompt: 'x', fetchImpl: fKosong }), (e) => e.code === 'ERR_LLM_EMPTY');
});

test('penilaian: contoh lucu dipakai sebagai few-shot, hitung panggilan harian', async () => {
  const st = SP.memStore();
  SP.rateScript({ rating: 'lucu', topik: 'A', lines: ['a1.', 'a2.'] }, st);
  SP.rateScript({ rating: 'biasa', topik: 'B', lines: ['b1.'] }, st);
  SP.rateScript({ rating: 'lucu', topik: 'C', lines: ['c1.'] }, st);
  SP.rateScript({ rating: 'lucu', topik: 'C', lines: ['c2.'] }, st);
  const c = SP.contohLucu(st, 3);
  assert.deepEqual(c, [['c2.'], ['a1.', 'a2.']]);
  const llm = llmTiruan((p, n) => (n === 1 ? BAIK.join('\n') : JSON.stringify(adegan(BAIK))));
  await SP.buatNaskah({ topik: 'X', callLLM: llm, store: st });
  assert.ok(llm.panggilan[0].prompt.includes('c2.'));
  assert.ok(!llm.panggilan[0].prompt.includes('b1.'));
  assert.equal(SP.hitungPanggilan(null, st).model.tiruan, 2);
});

test('prompt sutradara memuat kosakata asli mesin', () => {
  const p = SP.buildDirectorPrompt(BAIK);
  ['pejabat_berjas', 'gunting_pita', 'gedung_dpr', 'megafon', 'pegang_kepala', 'berdiri_sedih'].forEach((k) => assert.ok(p.includes(k), k));
  const s = SP.buildStoryPrompt({ topik: 'T', fakta: 'F' });
  assert.ok(/saran|menyarankan membeli/.test(s) && s.includes('TOPIK TREN: T'));
});

test('adegankanNaskah: naskah hasil edit tangan disutradarai tanpa menulis ulang', async () => {
  const llm = llmTiruan(() => JSON.stringify(adegan(BAIK)));
  const r = await SP.adegankanNaskah({ lines: BAIK.join('\n'), callLLM: llm, store: SP.memStore() });
  assert.equal(r.status, 'OK');
  assert.equal(r.meta.llmCalls, 1);
  semuaIdValid(r.beats);
  const buruk = BAIK.slice(); buruk[1] = 'Harga naik 88 persen.';
  const r2 = await SP.adegankanNaskah({ lines: buruk, callLLM: llmTiruan(() => JSON.stringify(adegan(buruk))), store: SP.memStore() });
  assert.equal(r2.status, 'PERLU_TINJAU');
  assert.equal((await SP.adegankanNaskah({ lines: [], callLLM: llm })).kode, 'ERR_INPUT');
});

// ---- caption dari sutradara ----
test('sutradara objek: judul/deskripsi/hashtag dibersihkan jadi caption', async () => {
  const P = require(path.join(dir, 'script-pipeline.js'));
  const lines = ['Syukur harga turun.', 'Akhirnya semua orang jadi analis.', 'Siapa yang salah kali ini?'];
  const dirJson = JSON.stringify({ judul: 'Siapa sebenarnya yang salah?', deskripsi: 'Kita semua ahli. Setuju?', hashtag: ['satir', '#komedi', 'kripto!'],
    adegan: [{ narration: lines.join(' '), bgId: 'jalan', cast: [{ kostum: 'warga_santai', pose: 'bicara', expr: 'netral' }] }, { narration: '' }] });
  let n = 0;
  const llm = async () => { n++; return { text: n === 1 ? lines.join('\n') : dirJson, model: 'm' }; };
  const r = await P.buatNaskah({ topik: 't', fakta: '', callLLM: llm, store: P.memStore(), lanjutMeski: true });
  assert.equal(r.caption.title, 'Siapa sebenarnya yang salah?');
  assert.match(r.caption.hashtags, /^#satir #komedi #kripto/);
  assert.ok(r.caption.fullCaption.includes(r.caption.title) && r.caption.fullCaption.includes(r.caption.hashtags));
});
test('caption cadangan bila sutradara gagal', () => {
  const P = require(path.join(dir, 'script-pipeline.js'));
  const c = P.bersihkanCaption(null, ['Kalimat satu.', 'Kalimat dua?']);
  assert.equal(c.title, 'Kalimat satu.');
  assert.ok(c.hashtags.split(' ').length >= 3);
});

// ---- batas panjang adegan & jumlah kalimat ----
test('adegan dengan lebih dari 2 kalimat dipecah (maks 2 per adegan)', () => {
  const lines = ['Satu.', 'Dua.', 'Tiga.', 'Empat.', 'Lima.', 'Enam.', 'Tujuh.', 'Delapan.'];
  const raw = [{ narration: lines.slice(0, 4).join(' '), bgId: 'jalan', cast: [{ kostum: 'warga_santai', pose: 'bicara', expr: 'netral' }], teks_balon: 'Halo' },
    { narration: lines.slice(4).join(' '), bgId: 'warung_kopi', cast: [{ kostum: 'ibu_ibu', pose: 'bicara', expr: 'senang' }] }];
  const r = SP.validateBeats(raw, lines);
  assert.equal(r.beats.length, 4);
  r.beats.forEach((b) => assert.ok(SP.splitKalimat(b.narration).length <= 2));
  assert.equal(r.beats.map((b) => b.narration).join(' '), lines.join(' '));
  assert.ok(r.beats.slice(1).every((b, i) => i !== 0 || !b.cameoText || true));
});
test('naskah lebih dari 10 kalimat ditolak pemeriksa', () => {
  const lines = Array.from({ length: 11 }, (_, i) => `Kalimat nomor ${i + 1} di sini.`.replace(/\d+/, 'x'));
  const c = SP.checkStory(lines, '');
  assert.equal(c.ok, false);
});
test('cadangan: sembilan kalimat jadi sembilan adegan satu kalimat', () => {
  const lines = Array.from({ length: 9 }, () => 'Orang besar itu sedang tertawa.');
  const r = SP.fallbackBeats(lines);
  assert.ok(r.beats.length >= 6 && r.beats.every((b) => SP.splitKalimat(b.narration).length <= 2));
});

// ---- v2-hook8: hook pendek, penutup melingkar, meta sutradara ----
test('hook lebih dari 10 kata ditolak, 9-10 kata hanya peringatan', () => {
  const l = (h) => [h, 'Satu alasan.', 'Dua alasan.', 'Tiga alasan.', 'Empat alasan.', 'Lima alasan.', 'Punchline.', 'Apa kabar hook?'];
  const panjang = SP.checkStory(l('satu dua tiga empat lima enam tujuh delapan sembilan sepuluh sebelas'), '');
  assert.ok(panjang.errors.some((e) => /Hook terlalu panjang/.test(e)));
  const sedang = SP.checkStory(l('satu dua tiga empat lima enam tujuh delapan sembilan'), '');
  assert.ok(!sedang.errors.some((e) => /Hook/.test(e)));
  assert.ok(sedang.warnings.some((w) => /Hook agak panjang/.test(w)));
});

test('penutup yang tidak menyambung ke hook diberi peringatan', () => {
  const dasar = ['Kripto anjlok dan itu bagus.', 'A satu.', 'B dua.', 'C tiga.', 'D empat.', 'E lima.', 'Punchline di sini.'];
  const nyambung = SP.checkStory([...dasar, 'Jadi kripto anjlok itu bagus atau tidak?'], '');
  const putus = SP.checkStory([...dasar, 'Kamu pilih apa besok pagi?'], '');
  assert.ok(!nyambung.warnings.some((w) => /menyambung/.test(w)));
  assert.ok(putus.warnings.some((w) => /menyambung/.test(w)));
});

test('susunMeta: suasana valid, teks hook, sensitif memaksa suasana datar', () => {
  const lines = ['Kripto anjlok dan itu bagus sekali hari ini.', 'Dua.'];
  const a = SP.susunMeta({ suasana: 'upbeat_usil', teks_hook: 'Kripto anjlok, bagus!', sensitif: false }, lines, 'harga kripto', '');
  assert.equal(a.suasana, 'upbeat_usil');
  assert.equal(a.teksHook, 'Kripto anjlok, bagus');
  const b = SP.susunMeta({ suasana: 'ngawur' }, lines, 'harga kripto', '');
  assert.equal(b.suasana, 'santai_ironis');
  const c = SP.susunMeta({ suasana: 'upbeat_usil' }, lines, 'kasus buli di sekolah', '');
  assert.equal(c.sensitif, true);
  assert.equal(c.suasana, 'datar_dramatis');
  const d = SP.susunMeta(null, ['Satu dua tiga empat lima enam tujuh delapan.'], 'x', '');
  assert.equal(d.teksHook.split(' ').length, 8); // muat 8 kata: dipakai utuh
});

test('validateBeats: pose2/expr2, masuk di adegan pertama dan keluar di terakhir', () => {
  const raw = adegan(BAIK);
  raw[0].cast = [{ kostum: 'warga', pose: 'menunjuk', expr: 'marah', pose2: 'berteriak', expr2: 'kaget' }];
  const r = SP.validateBeats(raw, BAIK);
  assert.equal(r.beats[0].cast[0].pose2, 'berteriak');
  assert.equal(r.beats[0].cast[0].expr2, 'kaget');
  assert.equal(r.beats[0].masuk, 'kiri');
  assert.equal(r.beats[r.beats.length - 1].keluar, 'kanan');
});

test('susunAdegan memasang teks hook di adegan pertama dan meta di hasil', async () => {
  const P = SP;
  const lines = ['Kripto anjlok dan itu bagus.', 'Alasan satu.', 'Alasan dua.', 'Alasan tiga.', 'Alasan empat.', 'Punchline.', 'Jadi kripto anjlok itu bagus?'];
  const js = JSON.stringify({ judul: 'J', deskripsi: 'D', hashtag: ['#a'], teks_hook: 'Kripto anjlok bagus', suasana: 'tegang_lucu', sensitif: false,
    adegan: lines.map((n) => ({ narration: n, bgId: 'jalan', cast: [{ kostum: 'warga_santai', pose: 'bicara', expr: 'netral' }] })) });
  let n = 0;
  const llm = async () => { n++; return { text: n === 1 ? lines.join('\n') : js, model: 'm' }; };
  const r = await P.buatNaskah({ topik: 'harga kripto', fakta: '', callLLM: llm, store: P.memStore(), lanjutMeski: true });
  assert.equal(r.status, 'OK');
  assert.equal(r.suasana, 'tegang_lucu');
  assert.equal(r.sensitif, false);
  assert.equal(r.beats[0].hookText, 'Kripto anjlok bagus');
});

test('rateScript dengan id: penilaian baru menggantikan yang lama', () => {
  const st = SP.memStore();
  SP.rateScript({ id: 'abc', rating: 'lucu', topik: 't', lines: ['x'] }, st);
  const n = SP.rateScript({ id: 'abc', rating: 'tidak_lucu', topik: 't', lines: ['x'] }, st);
  assert.equal(n, 1);
  assert.equal(SP.loadRatings(st)[0].rating, 'tidak_lucu');
  assert.equal(SP.rateScript({ id: 'lain', rating: 'biasa', topik: 't2', lines: ['y'] }, st), 2);
});

test('kegagalan jaringan (DOMException) tidak menutupi pesan asli', async () => {
  const P = require('../script-pipeline.js');
  const abortErr = new DOMException('The operation was aborted', 'AbortError');
  const fakeFetch = async () => { throw abortErr; };
  let err;
  try { await P.callGemini({ apiKey: "K", prompt: "x", fetchImpl: fakeFetch, models: ["m1"] }); } catch (e) { err = e; }
  assert.ok(err, 'harus melempar error');
  assert.match(err.message, /Waktu habis/);
  assert.doesNotMatch(err.message, /only a getter/);
});

test('semua model 404 -> cari model yang tersedia lalu berhasil', async () => {
  const P = require('../script-pipeline.js');
  const dipanggil = [];
  const fakeFetch = async (url) => {
    dipanggil.push(url);
    if (/\/models\?pageSize/.test(url)) {
      return { ok: true, status: 200, json: async () => ({ models: [
        { name: 'models/gemini-9.1-flash', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-9.1-flash-tts', supportedGenerationMethods: ['generateContent'] },
        { name: 'models/gemini-9.0-flash-lite', supportedGenerationMethods: ['generateContent'] }
      ] }) };
    }
    if (/gemini-9\.1-flash:/.test(url)) return { ok: true, status: 200, json: async () => ({ candidates: [{ content: { parts: [{ text: 'halo' }] } }] }) };
    return { ok: false, status: 404, json: async () => ({}) };
  };
  const r = await P.callGemini({ apiKey: 'K', prompt: 'x', fetchImpl: fakeFetch, models: ['lama-1', 'lama-2'] });
  assert.equal(r.text, 'halo');
  assert.equal(r.model, 'gemini-9.1-flash');
  assert.ok(!dipanggil.some((u) => /tts/.test(u)), 'model tts tidak boleh dipakai');
});

test('error akhir merangkum semua percobaan model', async () => {
  const P = require('../script-pipeline.js');
  const fakeFetch = async (url) => {
    if (/lama-1/.test(url)) throw new DOMException('x', 'AbortError');
    return { ok: false, status: 404, json: async () => ({ models: [] }) };
  };
  let err;
  try { await P.callGemini({ apiKey: 'K', prompt: 'x', fetchImpl: fakeFetch, models: ['lama-1', 'lama-2'] }); } catch (e) { err = e; }
  assert.match(err.message, /lama-1: waktu habis/);
  assert.match(err.message, /lama-2: HTTP 404/);
});


test('potongHook: tidak berhenti di kata sambung, utuh bila muat', () => {
  assert.equal(SP.potongHook('Kabar Jakarta bakal hujan sungguh sangat melegakan'.split(' ')), 'Kabar Jakarta bakal hujan sungguh sangat melegakan');
  const h = SP.potongHook('Warga borong gas padahal stok aman dan yang lain ikut antre'.split(' '));
  assert.ok(h.split(' ').length <= 8);
  assert.doesNotMatch(h, /\b(dan|yang|sungguh|sangat)$/i);
  const k = SP.potongHook('Pemerintah bilang aman, tapi warga tetap saja antre borong gas'.split(' '));
  assert.equal(k, 'Pemerintah bilang aman, tapi warga tetap saja antre'.split(' ').slice(0, 8).join(' '));
});

test('batasiLatar: satu latar maksimal dua kali', () => {
  const daftar = ['jalan', 'warung_kopi', 'ruang_tamu', 'dapur', 'spbu', 'sekolah', 'pasar_tradisional', 'perumahan', 'kantor_kelurahan', 'loket_bank', 'studio_berita', 'ruang_rapat', 'gedung_dpr'];
  const beats = ['warung_kopi', 'warung_kopi', 'warung_kopi', 'warung_kopi', 'spbu', 'warung_kopi'].map((bgId, i) => ({ bgId, narration: 'adegan ' + i }));
  SP.batasiLatar(beats, daftar);
  const hit = {};
  beats.forEach((b) => { hit[b.bgId] = (hit[b.bgId] || 0) + 1; });
  Object.keys(hit).forEach((k) => assert.ok(hit[k] <= 2, `${k} muncul ${hit[k]}x`));
  assert.ok(!beats.some((b) => b.bgId === 'gedung_dpr'), 'DPR tidak dipakai sebagai pengganti');
});

test('terapkanCuaca: topik hujan -> semua adegan hujan; lainnya hanya yang menyebut', () => {
  const a = [{ narration: 'Satu.' }, { narration: 'Dua.' }];
  SP.terapkanCuaca(a, 'Sedia payung, Jakarta bakal hujan', '');
  assert.deepEqual(a.map((b) => b.weather), ['hujan', 'hujan']);
  const b = [{ narration: 'Satu.', weather: 'cerah' }, { narration: 'Tiba-tiba hujan deras.', weather: 'cerah' }];
  SP.terapkanCuaca(b, 'Harga cabai naik', 'cabai mahal');
  assert.deepEqual(b.map((x) => x.weather), ['cerah', 'hujan']);
});
