<div align="center">
  <img src="./assets/images/icon.png" alt="TriGym Logo" width="120" style="border-radius: 24px;" />

  # TriGym

  **Aplikasi Mobile Manajemen Gym, Check-in QR, dan Pelacakan Kebiasaan Latihan**

  [![Expo](https://img.shields.io/badge/Expo-58.0-000020?style=flat-square&logo=expo&logoColor=white)](https://expo.dev)
  [![React Native](https://img.shields.io/badge/React%20Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=black)](https://reactnative.dev)
  [![TypeScript](https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org)
  [![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL-3FCF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com)
  [![EAS Build](https://img.shields.io/badge/EAS%20Build-Android%20APK-C52D70?style=flat-square&logo=android&logoColor=white)](https://expo.dev/eas)

</div>

---

## Tentang TriGym

**TriGym** adalah aplikasi mobile berbasis **Expo / React Native** yang dirancang untuk mempermudah operasional gym sehari-hari — baik dari sisi **member** maupun **admin**.

Member dapat melakukan **check-in cepat menggunakan QR code**, memantau **tingkat keramaian gym secara real-time**, menjaga konsistensi latihan lewat **streak mingguan**, hingga melakukan **perpanjangan membership via QRIS**. Sementara itu, admin memiliki dashboard khusus untuk **memindai QR member** dan **mengelola daftar keanggotaan**.

---

## Fitur Utama

### Member
- **Autentikasi Akun** — Login dan registrasi member terintegrasi dengan **Supabase Auth** (pembuatan profil & kode member otomatis melalui database trigger).
- **Check-in & Check-out QR** — Pindai kode QR pintu masuk gym (`TRIGYM-CHECKIN`) atau gunakan kartu member digital berisi QR code unik untuk check-in cepat, lengkap dengan *auto check-out* setelah **2 jam**.
- **Status Keramaian Gym Real-time** — Memantau jumlah pengunjung yang sedang aktif berlatih dengan indikator otomatis:
  - **Sepi** (`< 10` orang)
  - **Normal** (`10–19` orang)
  - **Ramai** (`≥ 20` orang)
- **Streak Mingguan & Grafik Kunjungan** — Target latihan **3 hari/minggu** (Senin–Minggu) lengkap dengan grafik batang mingguan dan modal ringkasan streak untuk menjaga konsistensi.
- **Riwayat Kunjungan** — Daftar lengkap sesi latihan dan check-in sebelumnya.
- **Perpanjangan Membership via QRIS** — Pilihan paket fleksibel (1, 3, 6, hingga 12 bulan), tampilan QRIS yang bisa disimpan ke galeri, serta simulasi konfirmasi pembayaran.
- **Kartu Motivasi Harian** — Kutipan penyemangat untuk menemani rutinitas latihan.

### Admin
- **Dashboard Admin** — Ringkasan operasional gym termasuk jumlah member aktif, member yang akan segera berakhir (`≤ 7` hari), dan keramaian saat ini.
- **Scanner QR Member** — Memindai QR code milik member menggunakan kamera untuk validasi keanggotaan dan pencatatan check-in langsung.
- **Manajemen Member** — Melihat daftar seluruh member beserta status masa aktifnya.
- **Push Token Panel** — Menampilkan/mengelola push token perangkat untuk pengujian notifikasi.

### Pengalaman Pengguna & Notifikasi
- **Tema Terang & Gelap (Light / Dark Mode)** — Pergantian tema mulus dengan tombol toggle di aplikasi.
- **Animasi & Haptics** — Transisi halus dengan Reanimated dan umpan balik getaran (Expo Haptics).
- **Notifikasi Lokal & Push** — Pengingat motivasi dan notifikasi check-in menggunakan Expo Notifications (terintegrasi konfigurasi Firebase Cloud Messaging).

---

## Paket Membership

Pengaturan paket dan aturan gym tersimpan terpusat di [`src/const/gymConfig.ts`](src/const/gymConfig.ts):

| Paket | Durasi | Harga | Keterangan |
| :--- | :---: | :---: | :--- |
| 1 Bulan | 1 bulan | Rp 150.000 | — |
| 3 Bulan | 3 bulan | Rp 400.000 | Hemat 11% |
| 6 Bulan | 6 bulan | Rp 750.000 | Hemat 17% |
| 12 Bulan | 12 bulan | Rp 1.400.000 | Paling hemat |

---

## Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Framework** | Expo SDK 58 & React Native 0.88 |
| **Routing** | Expo Router (file-based routing) |
| **Bahasa** | TypeScript 6 |
| **Backend & Database** | Supabase (Auth, PostgreSQL, Views, RPC & RLS) |
| **QR & Kamera** | `expo-camera`, `react-native-qrcode-svg`, `expo-media-library` |
| **Notifikasi** | `expo-notifications`, `expo-device`, Firebase (`google-services.json`) |
| **UI & Animasi** | `react-native-reanimated`, `expo-haptics`, `expo-image`, `@expo/vector-icons` |
| **Penyimpanan Lokal** | `expo-secure-store` |
| **Build & Distribusi** | EAS Build (Android APK preview & production) |

---

## Struktur Proyek

```text
trigymhebat/
├── assets/                 # Logo, ikon aplikasi, gambar kelas & fasilitas
├── docs/                   # Halaman statis pendukung (simulasi konfirmasi QRIS)
├── supabase/
│   └── schema.sql          # Skema database PostgreSQL (tabel, view, trigger, RPC, RLS, seed)
├── src/
│   ├── app/                # Halaman Expo Router
│   │   ├── admin/          # Dashboard admin, daftar member, scanner QR
│   │   ├── home.tsx        # Beranda member (keramaian, streak, motivasi)
│   │   ├── qr.tsx          # Kartu QR & pemindaian check-in
│   │   ├── histori.tsx     # Riwayat kunjungan member
│   │   ├── perpanjang*.tsx # Alur perpanjangan membership & QRIS
│   │   ├── login.tsx       # Halaman masuk
│   │   └── signup.tsx      # Halaman pendaftaran
│   ├── components/         # Komponen UI reusable (gym, admin, ui)
│   ├── const/              # Konfigurasi aturan gym & tema warna
│   ├── context/            # State global (AuthContext, GymContext, ThemeContext)
│   ├── hooks/              # Custom hooks (keramaian, motivasi)
│   ├── notifications/      # Layanan notifikasi lokal & push token
│   ├── services/           # Integrasi Supabase, member, pembayaran, quote
│   ├── styles/             # Stylesheet per fitur
│   ├── types/              # Definisi tipe TypeScript
│   └── utils/              # Helper tanggal, streak, haptics, utilitas gym
├── app.json                # Konfigurasi Expo (nama: TriGym, ikon, plugin)
├── eas.json                # Profil build EAS (development, preview APK, production)
└── package.json
```

---

## Cara Menjalankan di Lokal

### 1. Prasyarat
- **Node.js** (LTS direkomendasikan)
- Akun & project **Supabase**
- **Expo Go** atau **Development Build** di perangkat Android / emulator

### 2. Clone & Install Dependensi
```bash
git clone <url-repository-kamu>
cd trigymhebat
npm install
```

### 3. Konfigurasi Environment Variable
Salin `.env.example` menjadi `.env`, lalu isi kredensial project Supabase milikmu:
```bash
cp .env.example .env
```
```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-supabase-anon-or-publishable-key
```

### 4. Setup Database Supabase
1. Buka dashboard [Supabase](https://supabase.com/dashboard) → pilih project kamu.
2. Masuk ke menu **SQL Editor** → klik **New Query**.
3. Paste seluruh isi file [`supabase/schema.sql`](supabase/schema.sql), lalu klik **Run**.

### 5. Jalankan Aplikasi
```bash
npx expo start
```
Tekan `a` untuk membuka di emulator Android, atau scan QR yang muncul di terminal menggunakan **Expo Go** / **Development Build**.

### Pemeriksaan Kode
```bash
npx expo lint       # ESLint
npx tsc --noEmit    # TypeScript typecheck
```

---

## Build Android APK (EAS)

Konfigurasi profil `preview` pada [`eas.json`](eas.json) sudah diatur untuk menghasilkan file **`.apk`** yang bisa langsung diinstal:

```bash
npx eas-cli@latest build --platform android --profile preview
```

> Pastikan environment variable Supabase (`EXPO_PUBLIC_SUPABASE_URL` dan `EXPO_PUBLIC_SUPABASE_ANON_KEY`) sudah ditambahkan di pengaturan environment **EAS** sebelum menjalankan build cloud.

---

## Lisensi

Proyek ini dirilis di bawah lisensi yang tercantum pada file [LICENSE](LICENSE).

<div align="center">
  <sub>Dibangun dengan ❤️ menggunakan Expo, React Native, dan Supabase.</sub>
</div>
