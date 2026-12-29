# Sumber papan 3D

Yang dipakai halaman cuma `../lib/papan3d.js` (hasil bundel). Folder ini hanya perlu kalau mau mengubah tampilannya.

- `papan3d.js`: papan, bidak, kayu, cahaya, kamera. Warna kayu ada di `brownWood` dan `whiteWood`, terang lampu di `sun` dan `env`.
- `kuda.py`: memahat bidak kuda, hasilnya `kuda.json`.
- Bikin ulang: `npm install` lalu `npm run build`.

## Ular tangga

- `ular3d.js`: papan, pion, ular, tangga, kotak misteri, hiasan meja, semua animasinya. `utama.js` menggabungkannya dengan papan catur jadi satu berkas.
- `../ular-mesin.js`: aturan main. `../ular.js`: layar, komputer, online (tabel `ular_rooms`, fungsi `ular_*`). `../ular.css`: tampilan.
- Suara: semuanya dari pemilik, kecuali `langkah` (langkah pion) buatan sendiri. Ganti saja berkas di `../suara/` dengan nama yang sama.

Pustaka: three.js (MIT). HDRI "studio" dari paket @pmndrs/assets (CC0).

## Karakter

Gambar ada di `../gambar/<kunci>.webp`: 800x800, transparan, tampak atas, tangan menghadap bawah dan celah kedua tangan pas di tengah. Daftar nama ada di `ORANG` pada `../index.html`.
Huruf: Lilita One dan Fredoka (SIL Open Font License).

## Kartu Ronda

- `../kartu-mesin.js`: aturan & komputer (main sendiri). `../kartu.js`, `../kartu.css`: layar dan online (tabel `kartu_meja`, `kartu_pemain`, fungsi `kartu_*`; isi tangan hanya ada di server). `kartu3d.js`: meja 3D.
- Kartu: `../gambar/kartu/atlas.webp` (10 x 6, urut kode kartu). Suara `kartu` dan `kocok` buatan sendiri.
