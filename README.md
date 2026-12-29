# MotionLab 1.0
Butuh Node 18+.

    npm install
    npm run dev      # buka alamat yang muncul
    npm run build    # cek TypeScript + build ke dist/

## Cara animasi
Pilih objek, tekan ◆ pada properti, geser playhead, ubah nilainya, lalu Putar.

## Sudah ada
Kotak, elips, segitiga, bintang, teks; geser & resize (mouse/sentuh); properti; duplikat, hapus, urutan;
keyframe + 5 easing; timeline dengan keyframe bisa digeser; undo/redo; simpan otomatis IndexedDB;
impor/ekspor .mlab; ekspor PNG dan WebM; tata letak HP.

Juga: 6 benda 3D (rotasi X/Y bisa di-keyframe), partikel, 3 animasi teks.

Audio MP3/WAV (waveform, volume, fade, reaksi skala), ekspor MP4 (WebCodecs) dan GIF (maks. 480 px, 20 fps, loop).
Berkas audio tidak ikut tersimpan di proyek; impor ulang setelah memuat.

Zoom/geser (scroll atau cubit), grid, snap ke tengah, 6 preset animasi, panel bawah di HP.

## Belum ada
Orbit kamera, model kustom, lab efek, pustaka preset lengkap, pilihan resolusi/kualitas ekspor, multi-proyek, multi-seleksi,
group, lock/hide, ruler, rotasi lewat handle, poligon/garis/SVG, kurva bezier kustom.

## Kompatibilitas & batasan
- WebM direkam real-time (bukan render deterministik); biarkan tab aktif. Dukungan Safari bervariasi.
- Keyframe warna belum ada. Font memakai font sistem.

## Tambahan
Layar loading, tutorial, bot asisten (kata kunci, offline), backsound editor, 5 template, hati dan segi enam, glow, blur, sembunyikan, kunci, preset baru.

## v3
Beranda, Lab gerak, 54 gerakan, 12 bentuk tambahan, 24 warna, 40 petunjuk, asisten perintah, loading dan UI bergerak.

## v4
Desain ulang: font Archivo, ikon Lucide, halaman pengantar, menu baru, asisten sebagai panel.

## v5
Layer berdurasi (geser, pangkas, potong), impor gambar, blending, border, gradasi, bayangan, grafik easing, tab properti.

## v6
Intro motion grafis, tombol Keyframe, impor PNG transparan, 3 backsound bawaan yang ikut ke video (GIF tanpa suara).

## v7
Backsound dikencangkan, slider volume, lintasan gerak, petunjuk keyframe, kontrol putar baru.

## Pembaruan
Ukuran lewat pegangan sudut tercatat sebagai keyframe, menu Proyek dan Misi, pemutaran lebih mulus.

## Membuat APK (lewat GitHub, tanpa Android Studio)
1. Buat repo GitHub kosong, lalu unggah seluruh isi folder ini (termasuk .github).
2. Buka tab Actions, tunggu "Build APK" selesai.
3. Unduh artifact MotionLab-APK, ekstrak, pasang app-debug.apk.
APK ini versi debug (untuk dicoba, belum untuk Play Store). Ekspor di APK membuka menu Bagikan.

## 1.0
Font Chakra Petch (logo tetap Archivo), pemandu editor dan Proyek, gerakan cepat, tanda tangan APK tetap.

## 1.1
Durasi cepat, musik menu, 17 template berkategori, tab Alat (rata, salin gerakan, balik, cermin), menu Beranda baru.
