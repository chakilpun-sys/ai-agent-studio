# Studio v7.0 beta (cabang `feature/mesin-baru`)

Kerangka tetap v6.6 (subtitle per kata, SFX, BGM + ducking, caption, Cloudinary, webhook, share, draf, PWA).
Yang diganti:
- Visual: ilustrasi SVG buatan AI → karakter bersendi (`rig-engine.js`, `lib-assets.js`, `lib-backgrounds.js`, `niche-config.js`), dihubungkan lewat `adegan.js`. Kanvas 720x1280.
- Naskah: `script-pipeline.js` (2 panggilan LLM: naskah ironi + sutradara/caption, dengan pemeriksaan otomatis).
- Ide: berita nyata lewat Apps Script (`apps-script/berita.gs`), bukan ide karangan.
Alur persetujuan → Cloudinary → webhook tidak diubah.
