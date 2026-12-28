# Sumber papan 3D

Yang dipakai halaman cuma `../lib/papan3d.js` (hasil bundel). Folder ini hanya perlu kalau mau mengubah tampilannya.

- `papan3d.js`: papan, bidak, kayu, cahaya, kamera. Warna kayu ada di `brownWood` dan `whiteWood`, terang lampu di `sun` dan `env`.
- `kuda.py`: memahat bidak kuda, hasilnya `kuda.json`.
- Bikin ulang: `npm install` lalu `npm run build`.

Pustaka: three.js (MIT). HDRI "studio" dari paket @pmndrs/assets (CC0).

## Karakter

Gambar ada di `../gambar/<kunci>.webp`: 800x800, transparan, tampak atas, tangan menghadap bawah dan celah kedua tangan pas di tengah. Daftar nama ada di `ORANG` pada `../index.html`.
Huruf: Lilita One dan Fredoka (SIL Open Font License).
