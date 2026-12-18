import { NavItemId } from '../types/navigation';

export type GuideSectionId =
  | 'awal'
  | 'produk'
  | 'stok'
  | 'kasir'
  | 'keuangan'
  | 'laporan'
  | 'bantuan';

export interface GuideStepItem {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  tip?: string;
}

export interface GuideSection {
  id: GuideSectionId;
  title: string;
  subtitle: string;
  targetNav?: NavItemId;
  targetNavLabel?: string;
  keywords: string[];
  items: GuideStepItem[];
}

export interface MenuAvailabilityItem {
  navId: NavItemId;
  name: string;
  available: boolean;
  summary: string;
}

export interface FaqHelpItem {
  id: string;
  category: string;
  question: string;
  answer: string;
  solutionSteps: string[];
  relatedNav?: NavItemId;
  keywords: string[];
}

export const MENU_AVAILABILITY_LIST: MenuAvailabilityItem[] = [
  {
    navId: 'dashboard',
    name: 'Dashboard',
    available: true,
    summary:
      'Menampilkan sapaan pengguna, info mata uang IDR, pantauan stok menipis maupun habis, serta pintasan menu.',
  },
  {
    navId: 'kasir',
    name: 'Kasir',
    available: true,
    summary:
      'Memilih barang, mengisi keranjang, memberi diskon, menghitung kembalian, serta mencetak struk belanja.',
  },
  {
    navId: 'produk',
    name: 'Produk',
    available: true,
    summary:
      'Menambah, mengubah, menghapus, mencari barang, serta menentukan kategori, harga beli, harga jual, dan stok.',
  },
  {
    navId: 'kategori',
    name: 'Kategori',
    available: true,
    summary:
      'Menambah, mengubah nama, mencari, melihat produk terhubung, dan menghapus kategori yang tidak dipakai.',
  },
  {
    navId: 'stok-barang',
    name: 'Stok Barang',
    available: true,
    summary:
      'Mengatur batas minimum, mencatat barang masuk maupun keluar, serta memantau seluruh riwayat pergerakan.',
  },
  {
    navId: 'transaksi',
    name: 'Transaksi',
    available: true,
    summary:
      'Melihat riwayat nota penjualan dari terbaru ke lama, mencari nomor bukti, dan mencetak ulang struk.',
  },
  {
    navId: 'laporan',
    name: 'Laporan',
    available: true,
    summary:
      'Menampilkan rekap penjualan harian hingga tahunan, barang terlaris, grafik omzet, cetak, PDF, serta Excel.',
  },
  {
    navId: 'keuangan',
    name: 'Keuangan',
    available: true,
    summary:
      'Mencatat pemasukan maupun pengeluaran, memisahkan saldo kas dan laba bersih, grafik arus uang, serta ekspor.',
  },
  {
    navId: 'pengguna',
    name: 'Pengguna',
    available: true,
    summary:
      'Mengatur daftar akun tim toko (Pemilik Toko, Admin, Kasir, Karyawan), status aktif, serta pembagian hak akses.',
  },
  {
    navId: 'pengaturan',
    name: 'Pengaturan',
    available: true,
    summary:
      'Mengatur profil toko, akun pribadi, format struk belanja, batas stok, tema tampilan, notifikasi, serta keamanan.',
  },
  {
    navId: 'panduan',
    name: 'Panduan',
    available: true,
    summary:
      'Berisi petunjuk pemakaian lengkap setiap modul, daftar status fitur, pencarian cepat, serta pusat bantuan.',
  },
];

export const GUIDE_SECTIONS: GuideSection[] = [
  {
    id: 'awal',
    title: '1. Panduan Awal',
    subtitle:
      'Langkah pertama masuk ke aplikasi, mengenal beranda, hingga fungsi setiap menu.',
    targetNav: 'dashboard',
    targetNavLabel: 'Buka Dashboard',
    keywords: [
      'login',
      'masuk',
      'logout',
      'keluar',
      'dashboard',
      'beranda',
      'menu',
      'awal',
      'akun',
      'password',
    ],
    items: [
      {
        id: 'awal-login-logout',
        title: 'Cara Login dan Logout',
        summary:
          'Gunakan akun terdaftar untuk membuka kasir, lalu keluar saat selesai bertugas.',
        steps: [
          'Buka halaman awal KASIRKU, lalu masukkan alamat Email serta Password pada kolom yang tersedia.',
          'Tekan ikon mata di sisi kanan kolom Password bila ingin memeriksa huruf sandi sebelum masuk.',
          'Klik tombol Masuk. Jika muncul pesan salah, periksa kembali penulisan email ataupun kata sandi.',
          'Untuk keluar (logout), tekan tombol Keluar di pojok kanan atas layar komputer, bagian bawah bilah kiri, atau di laci Menu pada HP.',
        ],
        tip: 'Setelah keluar, sesi langsung bersih sehingga kasir lain dapat masuk memakai akun berbeda.',
      },
      {
        id: 'awal-dashboard',
        title: 'Mengenal Tampilan Dashboard',
        summary:
          'Halaman utama merangkum kondisi persediaan barang dan pintasan menuju fitur inti.',
        steps: [
          'Bagian atas menampilkan kartu sambutan berisi nama akun aktif serta tombol cepat menuju halaman Kasir.',
          'Tiga kartu informasi di bawahnya memperlihatkan identitas aplikasi, mata uang aktif Rupiah (IDR), dan peran pengguna.',
          'Panel Pemantauan Stok Barang merangkum Total Stok, Menipis, Habis, beserta Aman secara otomatis.',
          'Bagian Struktur Menu Aplikasi berisi kartu pintasan agar Anda bisa berpindah halaman dengan satu sentuhan.',
        ],
      },
      {
        id: 'awal-menu',
        title: 'Penjelasan Fungsi Seluruh Menu Aplikasi',
        summary:
          'Kenali fungsi modul utama yang sudah siap dipakai untuk operasional harian toko.',
        steps: [
          'Seluruh menu aktif meliputi Dashboard, Kasir, Produk, Kategori, Stok Barang, Transaksi, Laporan, Keuangan, Pengguna, Pengaturan, dan Panduan.',
          'Pada komputer, menu tersusun rapi di bilah hijau sebelah kiri. Pada HP, gunakan bilah bawah atau tombol Menu di kiri atas.',
          'Menu Kategori terhubung langsung ke halaman Produk dan Kasir agar pengelompokan barang selalu selaras.',
        ],
        tip: 'Lihat tabel Status Ketersediaan Menu tepat di bawah bagian ini untuk rincian singkat setiap menu.',
      },
    ],
  },
  {
    id: 'produk',
    title: '2. Panduan Produk & Kategori',
    subtitle:
      'Kelola daftar barang dagangan beserta kelompok kategori, harga beli, harga jual, dan persediaan awal.',
    targetNav: 'kategori',
    targetNavLabel: 'Buka Menu Kategori',
    keywords: [
      'produk',
      'barang',
      'tambah produk',
      'edit',
      'hapus',
      'cari',
      'kategori',
      'harga beli',
      'harga jual',
    ],
    items: [
      {
        id: 'produk-kelola-kategori',
        title: 'Cara Mengelola Kategori Produk',
        summary:
          'Susun kelompok barang khusus toko melalui halaman Kategori sebelum atau saat menambah produk.',
        steps: [
          'Buka menu Kategori dari bilah navigasi kiri (komputer) atau tombol Menu (HP), maupun tombol Kelola Kategori di halaman Produk.',
          'Tekan Tambah Kategori, lalu ketik nama serta keterangan opsional atau pilih salah satu saran cepat yang tersedia.',
          'Klik tombol Ubah untuk mengganti nama kategori; seluruh produk yang memakainya otomatis ikut diperbarui.',
          'Klik tombol Hapus untuk kategori kosong. Kategori yang masih terhubung ke produk akan terlindungi agar data barang tetap aman.',
        ],
        tip: 'Setiap toko menyimpan daftar kategori secara terpisah sehingga tidak tercampur dengan akun toko lain.',
      },
      {
        id: 'produk-tambah',
        title: 'Cara Menambahkan Produk Baru',
        summary:
          'Setiap item wajib terdaftar di menu Produk agar muncul di kasir dan pemantauan stok.',
        steps: [
          'Buka menu Produk, lalu klik tombol Tambah Produk di kanan atas.',
          'Isi Kode Produk (contoh: PRD-006), pilih Kategori, kemudian ketik Nama Barang.',
          'Masukkan Harga Beli (modal satuan) serta Harga Jual ke pelanggan dalam Rupiah.',
          'Isi Jumlah Stok awal yang dimiliki toko, lalu tekan Simpan Produk.',
        ],
        tip: 'Kode produk bersifat unik agar pencarian barang di kasir maupun gudang tidak tertukar.',
      },
      {
        id: 'produk-edit-hapus',
        title: 'Cara Mengedit dan Menghapus Produk',
        summary:
          'Perbarui harga ataupun detail barang sewaktu-waktu, serta hapus item yang tidak dijual lagi.',
        steps: [
          'Cari baris produk pada tabel (komputer) atau kartu (HP), lalu tekan tombol Edit.',
          'Ubah data yang diperlukan seperti nama, kategori, ataupun nominal harga, kemudian klik Simpan.',
          'Untuk menghapus barang, tekan tombol Hapus pada baris terkait.',
          'Baca kotak konfirmasi yang muncul, lalu klik Ya, Hapus Produk bila sudah yakin.',
        ],
      },
      {
        id: 'produk-cari-kategori',
        title: 'Cara Mencari dan Menyaring Produk Berdasarkan Kategori',
        summary:
          'Temukan item secara cepat melalui pencarian nama/kode dan pilihan kategori toko.',
        steps: [
          'Ketik nama atau kode barang pada kolom pencarian di halaman Produk atau Kasir untuk menyaring daftar secara langsung.',
          'Gunakan menu pilih Semua Kategori untuk menampilkan satu jenis barang saja, atau klik Filter Menipis untuk melihat item hampir habis.',
          'Tekan tombol Kelola Kategori di bagian atas halaman Produk kapan saja bila ingin menambah atau mengubah kelompok barang.',
        ],
      },
    ],
  },
  {
    id: 'stok',
    title: '3. Panduan Stok Barang',
    subtitle:
      'Pantau sisa barang, catat penambahan stok masuk, pengeluaran manual, dan atur batas peringatan.',
    targetNav: 'stok-barang',
    targetNavLabel: 'Buka Stok Barang',
    keywords: [
      'stok',
      'stok masuk',
      'stok keluar',
      'riwayat stok',
      'menipis',
      'habis',
      'batas minimum',
      'persediaan',
    ],
    items: [
      {
        id: 'stok-lihat',
        title: 'Cara Melihat Jumlah Stok',
        summary:
          'Sisa unit setiap barang terpantau seketika pada menu Stok Barang maupun Dashboard.',
        steps: [
          'Buka menu Stok Barang untuk melihat empat kartu ringkasan: Total Produk, Stok Aman, Menipis, serta Habis.',
          'Periksa kolom Stok Tersisa dan Status Stok pada tabel atau kartu di bawahnya.',
          'Gunakan tab filter (Semua, Bermasalah, Menipis, Habis, Aman) atau kolom cari agar pengecekan lebih cepat.',
        ],
      },
      {
        id: 'stok-masuk',
        title: 'Cara Menambahkan Stok Masuk',
        summary:
          'Penambahan baru otomatis dijumlahkan ke sisa sebelumnya, bukan menimpanya.',
        steps: [
          'Klik tombol Stok Masuk di pojok kanan atas atau langsung pada baris produk yang ingin ditambah.',
          'Pilih produk sasaran, lalu masukkan Jumlah Stok Masuk dalam satuan unit (atau tekan tombol cepat +5, +10, +20, +50).',
          'Isi keterangan opsional seperti asal pemasok, cek pratinjau total baru, lalu tekan Simpan Stok Masuk.',
        ],
      },
      {
        id: 'stok-keluar',
        title: 'Cara Mencatat Stok Keluar',
        summary:
          'Catat pengurangan barang di luar penjualan, misalnya rusak, kedaluwarsa, atau retur.',
        steps: [
          'Tekan tombol Stok Keluar untuk membuka formulir pengeluaran.',
          'Pilih produk, periksa info Stok Saat Ini, lalu masukkan jumlah keluar (tidak boleh melebihi sisa tersedia).',
          'Tentukan tanggal keluar serta isi Keterangan / Alasan wajib (bisa memilih tombol alasan cepat), lalu tekan Simpan.',
        ],
        tip: 'Penjualan melalui menu Kasir tidak perlu diinput manual di sini karena sistem otomatis memotong stok dan mencatat riwayat keluar.',
      },
      {
        id: 'stok-riwayat-alert',
        title: 'Melihat Riwayat & Mengenal Peringatan Menipis atau Habis',
        summary:
          'Lacak pergerakan historis barang sekaligus atur batas peringatan isi ulang.',
        steps: [
          'Pilih tab Riwayat Stok Keluar untuk melihat catatan pengurangan barang, atau Semua Riwayat untuk melihat arus masuk beserta keluar.',
          'Produk dengan jumlah sama atau di bawah batas minimum (awal 5 unit) otomatis bertanda kuning Menipis.',
          'Produk berjumlah 0 bertanda merah HABIS dan langsung diblokir agar tidak bisa dijual di kasir sebelum diisi ulang.',
          'Ubah angka pada panel Pengaturan Batas Minimum Stok lalu tekan Simpan Batas untuk menyesuaikan ambang peringatan toko.',
        ],
      },
    ],
  },
  {
    id: 'kasir',
    title: '4. Panduan Transaksi Kasir',
    subtitle:
      'Proses belanja pelanggan mulai pemilihan barang, pembayaran, kembalian, hingga cetak struk.',
    targetNav: 'kasir',
    targetNavLabel: 'Buka Halaman Kasir',
    keywords: [
      'kasir',
      'keranjang',
      'diskon',
      'pembayaran',
      'kembalian',
      'struk',
      'cetak',
      'tunai',
      'qris',
      'transfer',
      'transaksi',
    ],
    items: [
      {
        id: 'kasir-pilih-keranjang',
        title: 'Memilih Produk, Memasukkan ke Keranjang & Mengubah Jumlah',
        summary:
          'Tambahkan beberapa item dalam satu nota dengan pengaman agar tidak melebihi stok.',
        steps: [
          'Buka menu Kasir, cari produk memakai kolom pencarian nama/kode atau saring kategori di panel kiri.',
          'Klik kartu produk atau tombol + Tambah untuk memasukkannya ke Keranjang Belanja di sebelah kanan (pada HP berada di bagian bawah).',
          'Produk berstatus HABIS berwarna merah tidak bisa dipilih ke keranjang.',
          'Di dalam keranjang, tekan tombol - / + atau ketik angka langsung untuk mengatur jumlah beli. Tekan ikon tempat sampah bila ingin menghapus item.',
        ],
      },
      {
        id: 'kasir-hitung-bayar',
        title: 'Menghitung Total, Menerima Pembayaran & Kembalian',
        summary:
          'Subtotal, diskon, dan uang kembalian dihitung otomatis oleh sistem.',
        steps: [
          'Periksa Subtotal Belanja yang otomatis dihitung dari seluruh isi keranjang.',
          'Jika memberikan potongan harga, ketik nominal Rupiah pada kolom Diskon untuk melihat Total Pembayaran akhir.',
          'Pilih metode bayar: Tunai, QRIS, atau Transfer.',
          'Untuk Tunai, masukkan nominal pada kolom Uang Pembayaran (atau klik tombol cepat Uang Pas dan pecahan). Kembalian otomatis tampil, dan pembayaran ditahan jika uang masih kurang.',
        ],
      },
      {
        id: 'kasir-struk-riwayat',
        title: 'Menyelesaikan Transaksi, Mencetak Struk & Cetak Ulang',
        summary:
          'Nota tersimpan permanen dan langsung mengurangi stok serta masuk ke Keuangan dan Laporan.',
        steps: [
          'Klik tombol Proses Pembayaran. Nomor transaksi unik otomatis dibuat sementara stok berkurang seketika.',
          'Jendela Struk Pembelian akan muncul. Tekan Cetak Struk untuk mencetak nota, atau Transaksi Baru untuk melayani pembeli berikutnya.',
          'Jika perlu melihat rincian nota lama atau mencetak ulang struk, buka menu Transaksi lalu klik baris nota yang diinginkan.',
        ],
      },
    ],
  },
  {
    id: 'keuangan',
    title: '5. Panduan Keuangan',
    subtitle:
      'Pantau arus uang masuk, biaya usaha, perbedaan saldo kas dan keuntungan, hingga laporan keuangan.',
    targetNav: 'keuangan',
    targetNavLabel: 'Buka Menu Keuangan',
    keywords: [
      'keuangan',
      'pemasukan',
      'pengeluaran',
      'saldo kas',
      'keuntungan',
      'laba',
      'modal',
      'operasional',
      'grafik',
    ],
    items: [
      {
        id: 'keuangan-pemasukan',
        title: 'Cara Mencatat Pemasukan',
        summary:
          'Penjualan kasir masuk otomatis tanpa ganda; dana tambahan dicatat manual.',
        steps: [
          'Setiap transaksi berhasil di menu Kasir otomatis masuk ke buku Keuangan sebagai Penjualan Kasir tanpa perlu dicatat ulang.',
          'Untuk uang masuk di luar penjualan (seperti Modal Tambahan atau Pelunasan Piutang), klik tombol Catat Pemasukan.',
          'Isi Tanggal, pilih Kategori, masukkan Nominal Uang serta Keterangan, lalu tekan Simpan Catatan.',
        ],
      },
      {
        id: 'keuangan-pengeluaran',
        title: 'Cara Mencatat Pengeluaran',
        summary:
          'Rekam seluruh belanja stok maupun biaya operasional toko secara rapi.',
        steps: [
          'Klik tombol Catat Pengeluaran di bagian atas halaman Keuangan.',
          'Tentukan Tanggal keluarnya dana dan pilih Kategori (Pembelian Barang, Listrik & Air, Transportasi, Gaji Karyawan, Sewa Tempat, Perlengkapan Usaha, atau Biaya Lainnya).',
          'Ketik Nominal Uang beserta Keterangan jelas, lalu klik Simpan Catatan.',
        ],
      },
      {
        id: 'keuangan-saldo-laba',
        title: 'Cara Melihat Saldo Kas & Keuntungan Usaha',
        summary:
          'Saldo kas dan laba bersih dipisahkan agar pemilik usaha tidak keliru membaca hasil.',
        steps: [
          'Kartu Sisa Saldo Kas menghitung Total Pemasukan dikurangi Total Pengeluaran (menggambarkan uang tunai/kas nyata yang tersisa).',
          'Kartu Keuntungan Usaha menghitung Hasil Penjualan dikurangi Modal Barang Terjual (harga beli item laku) dan Biaya Operasional.',
          'Pembelian Barang memengaruhi Saldo Kas, namun tidak dihitung ganda sebagai biaya operasional pada Keuntungan Usaha.',
        ],
      },
      {
        id: 'keuangan-laporan-riwayat',
        title: 'Cara Membaca Laporan & Riwayat Keuangan',
        summary:
          'Bandingkan pemasukan versus pengeluaran melalui grafik periodik dan tabel riwayat.',
        steps: [
          'Pilih periode Harian, Mingguan, Bulanan, Tahunan, atau Rentang Tanggal pada panel Laporan & Grafik Keuangan.',
          'Amati Grafik Pemasukan & Pengeluaran (batang hijau tua untuk masuk, emas untuk keluar) atau sentuh batang untuk detail angka.',
          'Gunakan tombol Cetak, Unduh PDF, maupun Unduh Excel untuk menyimpan dokumen keuangan.',
          'Pada bagian Riwayat Keuangan di bawahnya, saring daftar berdasarkan jenis, kategori, tanggal, atau kata kunci keterangan.',
        ],
      },
    ],
  },
  {
    id: 'laporan',
    title: '6. Panduan Laporan Penjualan',
    subtitle:
      'Evaluasi omzet toko, jumlah nota, produk paling laku, dan unduh arsip PDF ataupun Excel.',
    targetNav: 'laporan',
    targetNavLabel: 'Buka Menu Laporan',
    keywords: [
      'laporan',
      'penjualan',
      'harian',
      'mingguan',
      'bulanan',
      'tahunan',
      'terlaris',
      'pdf',
      'excel',
      'cetak',
      'grafik',
    ],
    items: [
      {
        id: 'laporan-lihat',
        title: 'Cara Melihat Laporan Penjualan',
        summary:
          'Seluruh angka diambil dari transaksi nyata dan langsung berubah ketika ada penjualan baru.',
        steps: [
          'Buka menu Laporan untuk melihat 4 ringkasan: Total Penjualan, Jumlah Transaksi, Barang Terjual, serta Rata-Rata Belanja.',
          'Periksa Grafik Penjualan (bisa diganti antara tampilan Garis untuk tren naik turun atau Batang) guna memantau performa omzet.',
          'Lihat panel Barang Terlaris di sebelah kiri bawah untuk mengetahui produk paling banyak dibeli pelanggan.',
          'Periksa Rincian per Periode dan Daftar Nota Terkait untuk meninjau rincian hingga membuka struk masing-masing nota.',
        ],
      },
      {
        id: 'laporan-periode',
        title: 'Cara Memilih Periode & Tanggal Laporan',
        summary:
          'Tersedia tampilan harian, mingguan, bulanan, tahunan, serta rentang tanggal bebas.',
        steps: [
          'Klik salah satu tab periode: Harian, Mingguan, Bulanan, Tahunan, atau Rentang Tanggal.',
          'Atur tanggal acuan, bulan, tahun, ataupun tanggal awal hingga akhir pada pemilih waktu di sisi kanan.',
          'Tekan tombol Hari Ini kapan saja untuk kembali melihat laporan waktu berjalan.',
        ],
      },
      {
        id: 'laporan-cetak-unduh',
        title: 'Cara Mencetak dan Mengunduh Laporan (PDF & Excel)',
        summary:
          'Ekspor rekap penjualan siap cetak ataupun diolah ulang di komputer.',
        steps: [
          'Klik tombol Cetak di kanan atas halaman Laporan untuk mencetak langsung lewat dialog printer atau simpan ke PDF bawaan browser.',
          'Klik tombol Unduh PDF untuk langsung mengunduh berkas dokumen PDF resmi berformat A4.',
          'Klik tombol Unduh Excel untuk mengunduh berkas .xlsx berisi lembar Ringkasan, Rincian Periode, Barang Terlaris, serta Daftar Transaksi.',
        ],
      },
    ],
  },
];

export const FAQ_HELP_ITEMS: FaqHelpItem[] = [
  {
    id: 'faq-habis-kasir',
    category: 'Kasir & Stok',
    question: 'Mengapa produk tidak bisa dipilih atau ditambahkan di halaman Kasir?',
    answer:
      'Produk tersebut memiliki sisa stok 0 (berstatus HABIS). Sistem otomatis memblokir barang habis agar tidak terjadi penjualan fiktif.',
    solutionSteps: [
      'Buka menu Stok Barang, lalu temukan produk bertanda merah HABIS.',
      'Klik tombol Stok Masuk pada produk tersebut, masukkan jumlah barang baru, lalu simpan.',
      'Kembali ke menu Kasir; produk kini siap ditambahkan ke keranjang.',
    ],
    relatedNav: 'stok-barang',
    keywords: ['tidak bisa', 'kasir', 'habis', 'diblokir', 'keranjang', 'stok 0'],
  },
  {
    id: 'faq-bayar-gagal',
    category: 'Kasir & Pembayaran',
    question: 'Mengapa muncul peringatan saat menekan tombol Proses Pembayaran?',
    answer:
      'Tombol pembayaran menahan transaksi apabila keranjang masih kosong atau nominal uang tunai pelanggan lebih kecil dari total belanja.',
    solutionSteps: [
      'Pastikan minimal ada 1 barang di dalam Keranjang Belanja.',
      'Jika memakai metode Tunai, isi kolom Uang Pembayaran minimal sama dengan Total Pembayaran (atau klik tombol Uang Pas).',
      'Jika nominal Diskon melebihi subtotal, kurangi angka diskon sebelum memproses.',
    ],
    relatedNav: 'kasir',
    keywords: ['pembayaran', 'kurang', 'gagal', 'tombol', 'diskon', 'tunai'],
  },
  {
    id: 'faq-stok-keluar-ditolak',
    category: 'Stok Barang',
    question: 'Mengapa formulir Stok Keluar menolak penyimpanan?',
    answer:
      'Sistem memeriksa tiga syarat wajib: jumlah keluar tidak boleh melebihi sisa stok tersedia, tanggal harus terisi, dan keterangan alasan tidak boleh kosong.',
    solutionSteps: [
      'Periksa angka Stok Saat Ini di bagian atas formulir Stok Keluar.',
      'Pastikan jumlah pengeluaran bernilai bulat minimal 1 dan maksimal sama dengan stok tersedia.',
      'Pilih tanggal yang benar serta isi alasan (misalnya Barang rusak atau Kedaluwarsa).',
    ],
    relatedNav: 'stok-barang',
    keywords: ['stok keluar', 'ditolak', 'gagal', 'melebihi', 'alasan', 'error'],
  },
  {
    id: 'faq-saldo-vs-laba',
    category: 'Keuangan',
    question: 'Mengapa Sisa Saldo Kas berbeda dengan Keuntungan Usaha?',
    answer:
      'Keduanya mengukur hal berbeda. Saldo Kas menghitung seluruh uang tunai masuk dikurangi uang keluar, sedangkan Keuntungan Usaha mengukur laba bersih dagang.',
    solutionSteps: [
      'Uang modal tambahan dari pemilik menambah Saldo Kas, tetapi tidak dihitung sebagai laba penjualan.',
      'Pengeluaran Pembelian Barang mengurangi Saldo Kas saat dibayar, sedangkan pada Keuntungan Usaha modal barang baru dihitung ketika barangnya laku terjual.',
      'Gunakan Saldo Kas untuk mengecek kecocokan uang fisik/rekening, dan Keuntungan Usaha untuk menilai hasil dagang.',
    ],
    relatedNav: 'keuangan',
    keywords: ['saldo', 'keuntungan', 'laba', 'beda', 'selisih', 'modal', 'keuangan'],
  },
  {
    id: 'faq-hapus-catatan-keuangan',
    category: 'Keuangan',
    question: 'Bagaimana cara memperbaiki kesalahan input catatan di menu Keuangan?',
    answer:
      'Catatan yang dibuat manual dapat dihapus lalu dicatat ulang dengan angka yang benar. Catatan otomatis dari Kasir terkunci permanen demi menjaga keaslian nota.',
    solutionSteps: [
      'Buka tabel Riwayat Keuangan di halaman Keuangan.',
      'Pada catatan manual yang salah, klik tombol Hapus lalu konfirmasi penghapusan.',
      'Klik Catat Pemasukan atau Catat Pengeluaran untuk memasukkan nominal yang benar.',
    ],
    relatedNav: 'keuangan',
    keywords: ['salah input', 'hapus', 'keuangan', 'manual', 'terkunci'],
  },
  {
    id: 'faq-kelola-kategori',
    category: 'Produk & Kategori',
    question: 'Mengapa suatu kategori tidak bisa dihapus dari daftar?',
    answer:
      'Demi menjaga keamanan data barang, sistem menahan penghapusan kategori apabila masih dipakai oleh produk aktif di toko Anda.',
    solutionSteps: [
      'Lihat daftar produk terkait yang tampil pada jendela konfirmasi hapus di halaman Kategori.',
      'Buka halaman Produk lalu ubah kategori barang tersebut ke kelompok lain yang sesuai.',
      'Kembali ke menu Kategori; kategori yang kini berstatus kosong sudah dapat dihapus dengan aman.',
    ],
    relatedNav: 'kategori',
    keywords: ['kategori', 'tidak bisa dihapus', 'terpakai', 'produk', 'kelola'],
  },
  {
    id: 'faq-data-tersimpan',
    category: 'Penyimpanan Data',
    question: 'Apakah data produk, transaksi, dan keuangan aman jika halaman dimuat ulang?',
    answer:
      'Ya. Seluruh data tersimpan secara lokal di penyimpanan peramban perangkat Anda sehingga tetap ada saat halaman dimuat ulang ataupun aplikasi ditutup.',
    solutionSteps: [
      'Gunakan peramban dan perangkat yang sama saat membuka kembali KASIRKU.',
      'Hindari menekan Hapus Data Situs / Clear Site Data di pengaturan peramban sebelum mengunduh laporan PDF atau Excel.',
      'Lakukan unduh cadangan laporan berkala melalui menu Laporan dan Keuangan.',
    ],
    relatedNav: 'laporan',
    keywords: ['hilang', 'simpan', 'reload', 'muat ulang', 'tutup', 'backup', 'data'],
  },
];
