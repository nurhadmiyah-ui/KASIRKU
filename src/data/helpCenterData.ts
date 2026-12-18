import { TroubleshootingItem, UsageGuideItem } from '../types/support';

export const HELP_USAGE_GUIDES: UsageGuideItem[] = [
  {
    id: 'guide-produk-kategori',
    title: 'Cara mengelola produk dan kategori',
    category: 'Produk & Stok',
    summary:
      'Kelola daftar kategori pada menu khusus Kategori serta tambah atau ubah produk agar mudah ditemukan saat transaksi.',
    steps: [
      'Buka menu Kategori untuk menambah kategori baru, mengubah nama, mencari kelompok barang, atau menghapus kategori yang sudah tidak dipakai produk.',
      'Buka menu Produk pada bilah navigasi samping atau menu bawah di HP untuk mengelola daftar barang toko.',
      'Tekan tombol Tambah Produk, lalu lengkapi kode, nama barang, pilihan kategori, harga beli, harga jual, serta stok awal.',
      'Gunakan kolom pencarian atau saringan kategori untuk menemukan produk tertentu dengan cepat, lalu tekan Edit bila perlu penyesuaian.',
    ],
    keywords: ['produk', 'barang', 'kategori', 'harga', 'tambah', 'ubah', 'hapus', 'kelola'],
  },
  {
    id: 'guide-stok',
    title: 'Cara menambah dan mengurangi stok',
    category: 'Produk & Stok',
    summary:
      'Catat stok masuk dari pembelian maupun penyesuaian stok keluar secara tercatat dan rapi.',
    steps: [
      'Masuk ke menu Stok Barang untuk melihat status stok Aman, Menipis, serta Habis.',
      'Tekan Stok Masuk saat barang baru tiba, isi jumlah unit beserta catatan sumber barang.',
      'Bila pembelian perlu dicatat sebagai beban usaha, centang opsi pencatatan pengeluaran Pembelian Barang.',
      'Gunakan tombol Stok Keluar atau penyesuaian bila terdapat barang rusak, retur, atau koreksi hitung fisik.',
    ],
    keywords: ['stok', 'gudang', 'masuk', 'keluar', 'penyesuaian', 'habis', 'menipis'],
  },
  {
    id: 'guide-kasir',
    title: 'Cara melakukan transaksi penjualan',
    category: 'Kasir & Transaksi',
    summary:
      'Proses belanja pelanggan mulai dari memilih produk hingga menerima pembayaran dan kembalian otomatis.',
    steps: [
      'Buka menu Kasir, lalu cari atau ketuk produk untuk memasukkannya ke keranjang belanja.',
      'Sesuaikan jumlah pembelian serta isi diskon dalam Rupiah apabila ada potongan harga.',
      'Pilih metode pembayaran seperti Tunai, QRIS, Transfer Bank, atau Kartu.',
      'Untuk pembayaran tunai, masukkan uang yang diterima agar kembalian terhitung otomatis, lalu tekan Proses Pembayaran.',
    ],
    keywords: ['kasir', 'transaksi', 'jual', 'keranjang', 'bayar', 'diskon', 'kembalian'],
  },
  {
    id: 'guide-riwayat-transaksi',
    title: 'Cara melihat riwayat transaksi',
    category: 'Kasir & Transaksi',
    summary:
      'Periksa seluruh bukti penjualan terdahulu beserta detail barang dan opsi cetak ulang struk.',
    steps: [
      'Buka menu Riwayat Transaksi melalui navigasi utama.',
      'Gunakan kolom pencarian nomor transaksi atau saringan tanggal maupun metode bayar.',
      'Tekan Detail & Struk pada transaksi pilihan untuk membuka salinan struk tanpa mengubah data penjualan.',
    ],
    keywords: ['riwayat', 'transaksi', 'invoice', 'nomor', 'salinan', 'cek'],
  },
  {
    id: 'guide-cetak-struk-pdf',
    title: 'Cara mencetak dan menyimpan struk PDF',
    category: 'Struk & Printer',
    summary:
      'Cetak struk pada printer biasa A4 atau thermal 58 mm dan 80 mm, simpan menjadi berkas PDF, atau bagikan ke pelanggan.',
    steps: [
      'Setelah transaksi selesai, jendela Struk Pembelian terbuka dengan pilihan Cetak Struk, Simpan PDF, Bagikan, dan Lewati.',
      'Pilih ukuran kertas 58 mm, 80 mm, atau A4 sesuai printer yang terhubung di perangkat Anda.',
      'Tekan Cetak Struk untuk membuka dialog printer, atau tekan Simpan PDF agar berkas terunduh langsung.',
      'Untuk cetak ulang transaksi lama, buka menu Riwayat Transaksi lalu tekan Detail & Struk.',
    ],
    keywords: ['struk', 'cetak', 'print', 'pdf', 'thermal', '58', '80', 'a4', 'bagikan'],
  },
  {
    id: 'guide-keuangan',
    title: 'Cara mengelola keuangan',
    category: 'Keuangan & Data',
    summary:
      'Pantau arus kas masuk, catat pengeluaran operasional toko, dan periksa selisih saldo secara teratur.',
    steps: [
      'Buka menu Keuangan (tersedia khusus untuk Owner serta Admin).',
      'Pilih tab Pemasukan untuk melihat uang masuk dari penjualan Kasir maupun pendapatan tambahan.',
      'Pilih tab Pengeluaran lalu tekan Catat Pengeluaran untuk mencatat biaya sewa, listrik, gaji, atau belanja stok.',
      'Gunakan saringan periode dan kategori guna mengevaluasi arus kas toko.',
    ],
    keywords: ['keuangan', 'pemasukan', 'pengeluaran', 'kas', 'saldo', 'biaya', 'laba'],
  },
  {
    id: 'guide-cetak-laporan-keuangan',
    title: 'Cara Mencetak Laporan Keuangan',
    category: 'Keuangan & Data',
    summary:
      'Panduan sederhana untuk memeriksa, mencetak melalui printer, maupun menyimpan laporan keuangan dalam bentuk PDF.',
    steps: [
      'Buka menu Keuangan pada aplikasi KASIRKU.',
      'Pilih laporan keuangan yang ingin dilihat.',
      'Tentukan periode laporan, seperti harian, mingguan, bulanan, atau tahunan.',
      'Atur tanggal jika ingin melihat laporan pada waktu tertentu.',
      'Periksa kembali jumlah pemasukan, pengeluaran, saldo kas, dan keuntungan.',
      'Klik tombol Cetak atau Print untuk mencetak laporan menggunakan printer.',
      'Jika tidak ingin langsung mencetak, pilih Simpan sebagai PDF jika tersedia.',
      'Tentukan tempat penyimpanan file PDF.',
      'Setelah tersimpan, laporan bisa dibuka kembali atau dicetak kapan saja.',
    ],
    troubleshootingTips: [
      {
        issue: 'Printer tidak terdeteksi',
        solution:
          'Pastikan printer menyala, kabel USB atau sambungan Bluetooth aktif, dan driver maupun layanan cetak pada perangkat sudah terpasang. Muat ulang dialog cetak atau simpan laporan menjadi PDF terlebih dahulu untuk dicetak dari perangkat lain.',
      },
      {
        issue: 'Laporan tidak muncul',
        solution:
          'Periksa kembali pilihan periode dan rentang tanggal agar sesuai waktu pencatatan transaksi. Pastikan juga Anda masuk memakai akun Owner atau Admin toko yang benar serta sudah menekan tombol Reset bila ada saringan aktif.',
      },
      {
        issue: 'File PDF gagal disimpan',
        solution:
          'Pastikan browser mengizinkan unduhan otomatis dan ruang penyimpanan laptop atau HP masih mencukupi. Tutup tab berat yang tidak digunakan, muat ulang halaman, lalu ulangi pilihan Simpan sebagai PDF.',
      },
    ],
    keywords: [
      'cetak',
      'laporan',
      'keuangan',
      'print',
      'pdf',
      'printer',
      'harian',
      'mingguan',
      'bulanan',
      'tahunan',
      'saldo',
      'pemasukan',
      'pengeluaran',
      'keuntungan',
    ],
  },
  {
    id: 'guide-pengguna',
    title: 'Cara mengelola pengguna',
    category: 'Akun & Login',
    summary:
      'Tambahkan Admin, Kasir, atau Pegawai agar tim bisa masuk memakai akun pribadi sesuai hak aksesnya.',
    steps: [
      'Masuk ke menu Pengguna dari bilah navigasi samping.',
      'Owner atau Admin menekan tombol Tambah Pengguna, lalu isi nama lengkap, email pribadi, nomor HP, jabatan, serta kata sandi.',
      'Gunakan tombol Ubah, Aktifkan/Nonaktifkan, atau Hapus sesuai wewenang jabatan Anda.',
      'Admin maupun Kasir tidak diizinkan menghapus akun Owner (Pemilik Toko).',
    ],
    keywords: ['pengguna', 'user', 'owner', 'admin', 'kasir', 'pegawai', 'karyawan', 'hak akses'],
  },
  {
    id: 'guide-toko-akun',
    title: 'Cara mengatur informasi toko dan akun',
    category: 'Akun & Login',
    summary:
      'Sesuaikan nama toko, logo, alamat, kontak struk, profil pribadi, kata sandi, tema layar, serta batas minimum stok.',
    steps: [
      'Buka menu Pengaturan dan pilih bagian Pengaturan Toko untuk mengubah nama, alamat, telepon, email, serta logo toko.',
      'Pilih Pengaturan Akun untuk mengganti foto profil, nama tampilan, nomor HP, atau kata sandi pribadi.',
      'Buka Pengaturan Struk untuk memilih ukuran kertas 58 mm, 80 mm, maupun A4 serta pesan pembuka dan penutup.',
      'Tekan tombol Simpan pada setiap bagian supaya perubahan langsung tersimpan dan diterapkan.',
    ],
    keywords: ['pengaturan', 'toko', 'akun', 'profil', 'logo', 'tema', 'sandi', 'simpan'],
  },
];

export const HELP_TROUBLESHOOTING_ITEMS: TroubleshootingItem[] = [
  {
    id: 'trouble-login',
    title: 'Tidak bisa login',
    category: 'Akun & Login',
    summary:
      'Sistem menolak akses masuk saat Anda menekan tombol Masuk di halaman awal.',
    causes: [
      'Penulisan email atau kata sandi keliru, termasuk huruf kapital.',
      'Akun belum menyelesaikan verifikasi email 6 digit.',
      'Akun berstatus nonaktif oleh Owner atau Admin toko.',
      'Sedang membuka KASIRKU di perangkat berbeda dari tempat akun didaftarkan.',
    ],
    steps: [
      'Periksa kembali ejaan email serta gunakan ikon mata untuk memastikan kata sandi sudah tepat.',
      'Apabila muncul permintaan verifikasi email, masukkan kode 6 digit yang tampil atau tekan Kirim Ulang Kode.',
      'Bila akun dinonaktifkan, hubungi Owner toko untuk mengaktifkannya kembali pada menu Pengguna.',
      'Jika Anda belum memiliki akun pada perangkat ini, daftar melalui tombol Daftar Akun Baru.',
    ],
    dataWarning:
      'Jangan menghapus penyimpanan browser agar akun beserta catatan usaha lokal tidak hilang.',
    keywords: ['login', 'masuk', 'gagal masuk', 'email', 'password', 'verifikasi', 'nonaktif'],
  },
  {
    id: 'trouble-lupa-sandi',
    title: 'Lupa kata sandi',
    category: 'Akun & Login',
    summary:
      'Anda tidak mengingat kata sandi sehingga tidak dapat masuk ke akun toko.',
    causes: [
      'Kata sandi baru belum dicatat atau berubah setelah pembaruan sebelumnya.',
      'Salah mengetik email terdaftar saat meminta kode pemulihan.',
    ],
    steps: [
      'Pada halaman Masuk, tekan tautan Lupa Kata Sandi?.',
      'Ketik alamat email yang terdaftar lalu tekan Kirim Kode Atur Ulang.',
      'Masukkan kode 6 digit yang diberikan, ketik kata sandi baru minimal 6 karakter, lalu konfirmasi.',
      'Kembali ke halaman Masuk dan login memakai kata sandi baru tersebut.',
    ],
    dataWarning:
      'Jangan membuat akun Owner duplikat untuk mengganti sandi lama karena toko baru akan terpisah dari data sebelumnya.',
    keywords: ['lupa', 'sandi', 'password', 'reset', 'kode', 'pemulihan'],
  },
  {
    id: 'trouble-gagal-simpan',
    title: 'Data gagal disimpan',
    category: 'Keuangan & Data',
    summary:
      'Perubahan produk, pengaturan, atau laporan tidak tersimpan ketika menekan tombol Simpan.',
    causes: [
      'Ada kolom wajib yang masih kosong atau format angka/email belum sesuai.',
      'Penyimpanan lokal browser sudah penuh akibat terlalu banyak unggahan gambar besar.',
      'Mode penyamaran (Incognito) browser membatasi penyimpanan lokal.',
    ],
    steps: [
      'Periksa pesan merah pada formulir lalu lengkapi seluruh kolom wajib dengan format benar.',
      'Hindari memakai mode penyamaran saat mengelola usaha agar data tersimpan permanen.',
      'Gunakan gambar logo atau screenshot berukuran wajar; sistem otomatis memperkecil berkas gambar.',
      'Muat ulang halaman sekali setelah memastikan koneksi perangkat stabil, lalu coba simpan kembali.',
    ],
    dataWarning:
      'Jangan menekan hapus riwayat atau bersihkan data situs browser sebelum mengekspor laporan penting ke Excel atau PDF.',
    keywords: ['simpan', 'gagal', 'penyimpanan', 'penuh', 'incognito', 'storage'],
  },
  {
    id: 'trouble-produk-tidak-muncul',
    title: 'Produk tidak muncul',
    category: 'Produk & Stok',
    summary:
      'Barang yang sebelumnya disimpan tidak terlihat di daftar Produk maupun menu Kasir.',
    causes: [
      'Kolom pencarian atau filter kategori masih aktif sehingga menyaring barang lain.',
      'Produk baru belum sempat disimpan sebelum berpindah menu.',
    ],
    steps: [
      'Kosongkan kolom pencarian serta ubah saringan kategori menjadi Semua.',
      'Periksa apakah stok produk berstatus Habis jika dicari pada daftar transaksi.',
      'Buka kembali menu Produk lalu muat ulang halaman bila baru saja berpindah tab.',
    ],
    dataWarning:
      'Jangan membuat produk kembar dengan kode berbeda sebelum memastikan hasil pencarian sudah dibersihkan.',
    keywords: ['produk', 'barang', 'hilang', 'tidak muncul', 'filter', 'cari'],
  },
  {
    id: 'trouble-stok-tidak-sesuai',
    title: 'Stok barang tidak sesuai',
    category: 'Produk & Stok',
    summary:
      'Jumlah unit yang tampil di aplikasi berbeda dengan jumlah fisik barang di rak atau gudang.',
    causes: [
      'Penjualan baru belum dicatat atau ada barang masuk yang belum dimasukkan ke menu Stok Barang.',
      'Barang rusak, kedaluwarsa, atau sampel belum dikurangi melalui fitur Stok Keluar.',
      'Batas minimum stok berbeda sehingga status Menipis terlihat berubah.',
    ],
    steps: [
      'Periksa riwayat mutasi stok pada menu Stok Barang untuk menelusuri perubahan terakhir.',
      'Cocokkan transaksi penjualan terbaru di menu Riwayat Transaksi.',
      'Lakukan penyesuaian jumlah melalui Stok Masuk atau Stok Keluar disertai catatan alasan yang jelas.',
    ],
    dataWarning:
      'Selalu sertakan catatan alasan pada setiap koreksi stok agar pembukuan tetap dapat diaudit.',
    keywords: ['stok', 'selisih', 'tidak sesuai', 'fisik', 'gudang', 'audit'],
  },
  {
    id: 'trouble-stok-masuk-keluar',
    title: 'Stok masuk atau keluar tidak berfungsi',
    category: 'Produk & Stok',
    summary:
      'Tombol simpan stok tidak merespons atau menampilkan peringatan ketika mengubah jumlah unit.',
    causes: [
      'Jumlah yang diisi nol, negatif, atau bukan angka bulat.',
      'Stok keluar melebihi sisa stok tersedia.',
      'Anda masuk dengan akun yang sedang dibatasi oleh pengaturan.',
    ],
    steps: [
      'Pastikan angka jumlah bernilai positif dan tidak melebihi stok tersedia untuk stok keluar.',
      'Pilih produk yang tepat dari daftar sebelum menekan tombol Simpan.',
      'Apabila mencentang pencatatan pengeluaran Pembelian Barang, pastikan nominal harga beli sudah terisi benar.',
    ],
    dataWarning:
      'Jangan menghapus produk untuk mengulang jumlah stok karena bisa memutus pencocokan catatan lama.',
    keywords: ['stok masuk', 'stok keluar', 'tidak berfungsi', 'tombol', 'penyesuaian'],
  },
  {
    id: 'trouble-transaksi-gagal',
    title: 'Transaksi gagal',
    category: 'Kasir & Transaksi',
    summary:
      'Proses pembayaran di halaman Kasir tidak selesai atau tombol Proses Pembayaran tidak aktif.',
    causes: [
      'Keranjang belanja masih kosong.',
      'Uang pembayaran tunai kurang dari total belanja setelah diskon.',
      'Diskon yang dimasukkan melebihi subtotal barang.',
      'Stok salah satu barang di keranjang sudah habis atau melebihi sisa unit.',
    ],
    steps: [
      'Pastikan minimal ada satu produk aktif di dalam keranjang.',
      'Periksa nilai diskon supaya tidak melebihi total harga barang.',
      'Untuk pembayaran tunai, masukkan nominal sama atau lebih besar dari Total Belanja.',
      'Sesuaikan jumlah item bila ada peringatan stok tidak mencukupi.',
    ],
    dataWarning:
      'Sebelum mengulang pembayaran, cek Riwayat Transaksi supaya penjualan yang sama tidak tercatat ganda.',
    keywords: ['transaksi', 'gagal', 'bayar', 'kasir', 'keranjang', 'tunai', 'kurang'],
  },
  {
    id: 'trouble-perhitungan-bayar',
    title: 'Perhitungan pembayaran tidak sesuai',
    category: 'Kasir & Transaksi',
    summary:
      'Total belanja, diskon, atau uang kembalian tampak berbeda dari perkiraan Anda.',
    causes: [
      'Harga jual satuan pada menu Produk belum diperbarui.',
      'Ada jumlah item lebih dari satu atau angka diskon masih terisi.',
      'Salah mengetik digit nol saat memasukkan uang tunai pelanggan.',
    ],
    steps: [
      'Periksa kembali harga satuan serta jumlah setiap barang di keranjang.',
      'Cek kolom diskon apakah bernilai nol bila memang tanpa potongan harga.',
      'Teliti ulang nominal uang pembayaran pelanggan sebelum menyelesaikan transaksi.',
      'Bila harga dasar memang keliru, perbarui dari menu Produk terlebih dahulu.',
    ],
    dataWarning:
      'Jangan mengubah atau menghapus transaksi selesai secara sembarangan; gunakan catatan keuangan bila perlu koreksi.',
    keywords: ['hitung', 'perhitungan', 'total', 'kembalian', 'diskon', 'rupiah', 'salah'],
  },
  {
    id: 'trouble-struk-gagal-cetak',
    title: 'Struk tidak bisa dicetak',
    category: 'Struk & Printer',
    summary:
      'Jendela cetak tidak terbuka atau hasil cetakan struk tampak terpotong dan kosong.',
    causes: [
      'Ukuran kertas di pratinjau tidak sesuai kertas pada printer (58 mm, 80 mm, atau A4).',
      'Browser memblokir jendela cetak atau aplikasi dibuka di dalam tampilan aplikasi chat terbatas.',
      'Kertas thermal habis atau penutup printer kurang rapat.',
    ],
    steps: [
      'Pilih ukuran kertas 58 mm, 80 mm, atau A4 yang tepat sebelum menekan Cetak Struk.',
      'Buka KASIRKU memakai browser penuh seperti Chrome terbaru di laptop atau HP.',
      'Matikan opsi header dan footer pada dialog cetak browser supaya tata letak struk bersih.',
      'Sebagai alternatif cepat, tekan Simpan PDF lalu cetak berkas PDF tersebut.',
    ],
    dataWarning:
      'Mencetak ulang dari Riwayat Transaksi aman dan tidak membuat transaksi baru maupun mengubah stok.',
    keywords: ['struk', 'cetak', 'print', 'potong', 'kosong', 'dialog'],
  },
  {
    id: 'trouble-printer-tidak-terdeteksi',
    title: 'Printer tidak terdeteksi',
    category: 'Struk & Printer',
    summary:
      'Nama printer biasa atau thermal tidak muncul pada pilihan perangkat saat mencetak.',
    causes: [
      'Kabel USB longgar, koneksi Bluetooth terputus, atau printer belum dinyalakan.',
      'Driver printer belum terpasang di komputer atau layanan cetak di HP nonaktif.',
    ],
    steps: [
      'Nyalakan ulang printer dan pastikan lampu indikator menyala normal.',
      'Untuk printer Bluetooth di HP, hubungkan perangkat melalui menu Bluetooth sebelum membuka dialog cetak.',
      'Untuk printer komputer, periksa kabel USB serta pastikan printer terdaftar di pengaturan sistem.',
      'Gunakan tombol Simpan PDF bila perlu mengirim struk ke perangkat lain yang terhubung ke printer.',
    ],
    dataWarning:
      'Tetap simpan transaksi terlebih dahulu; Anda bisa mencetak ulang kapan pun setelah printer terhubung.',
    keywords: ['printer', 'tidak terdeteksi', 'bluetooth', 'usb', 'thermal', 'driver'],
  },
  {
    id: 'trouble-pdf-gagal-unduh',
    title: 'PDF tidak bisa diunduh',
    category: 'Struk & Printer',
    summary:
      'Menekan tombol Simpan PDF tidak menyimpan berkas ke komputer maupun HP.',
    causes: [
      'Browser menahan unduhan otomatis atau izin penyimpanan HP belum diberikan.',
      'Ruang memori perangkat hampir penuh.',
    ],
    steps: [
      'Izinkan unduhan saat muncul pemberitahuan dari browser Anda.',
      'Periksa folder Unduhan (Downloads) di HP atau laptop karena berkas mungkin sudah masuk.',
      'Coba gunakan tombol Bagikan untuk mengirim rincian struk langsung ke aplikasi pesan.',
    ],
    dataWarning:
      'Gagal mengunduh PDF tidak memengaruhi catatan transaksi; data penjualan tetap aman tersimpan.',
    keywords: ['pdf', 'unduh', 'download', 'simpan pdf', 'gagal', 'berkas'],
  },
  {
    id: 'trouble-aplikasi-lambat',
    title: 'Aplikasi mengalami error atau lambat',
    category: 'Aplikasi & Perangkat',
    summary:
      'Halaman terasa berat saat berpindah menu atau muncul tampilan error sementara.',
    causes: [
      'Terlalu banyak tab browser terbuka atau memori HP sedang penuh.',
      'Versi browser sudah lama sehingga kurang optimal menjalankan fitur terbaru.',
      'Koneksi internet tidak stabil ketika memuat tampilan awal.',
    ],
    steps: [
      'Tutup tab browser yang tidak terpakai lalu muat ulang halaman KASIRKU.',
      'Pastikan browser Chrome, Safari, atau Edge sudah memakai versi terbaru.',
      'Gunakan tombol Laporkan Kendala dan sertakan screenshot bila pesan error masih berulang.',
    ],
    dataWarning:
      'Jangan membersihkan data situs atau cache penyimpanan lokal sebelum laporan usaha dicadangkan ke Excel.',
    keywords: ['error', 'lambat', 'berat', 'lag', 'crash', 'lemot', 'macet'],
  },
  {
    id: 'trouble-data-tidak-diperbarui',
    title: 'Data tidak muncul atau tidak diperbarui',
    category: 'Keuangan & Data',
    summary:
      'Ringkasan dashboard, keuangan, atau daftar laporan tampak belum berubah setelah aktivitas baru.',
    causes: [
      'Filter tanggal atau kategori masih terpasang pada periode sebelumnya.',
      'Perubahan terjadi pada tab browser lain yang belum disegarkan.',
      'Anda masuk dengan akun toko berbeda dari toko tempat data dicatat.',
    ],
    steps: [
      'Tekan tombol Reset atau hapus filter tanggal dan kata pencarian.',
      'Pastikan nama toko pada bagian atas layar sesuai dengan akun yang Anda gunakan.',
      'Muat ulang halaman agar ringkasan angka terbaru segera ditampilkan.',
    ],
    dataWarning:
      'Setiap toko memiliki ruang data terpisah; periksa kembali email login sebelum melaporkan data hilang.',
    keywords: ['data', 'tidak muncul', 'tidak diperbarui', 'update', 'kosong', 'refresh', 'filter'],
  },
];

export const SUPPORT_CONTACT_INFO = {
  teamName: 'Tim Dukungan KASIRKU',
  email: 'bantuan@kasirku.id',
  phone: '0812-0000-4567',
  serviceHours: 'Senin – Sabtu, 08.00 – 20.00 WIB',
  responseEstimate: 'Respons paling lambat 1 × 24 jam pada hari kerja',
  safetyNote:
    'Tim pengelola tidak pernah meminta kata sandi akun maupun kode verifikasi Anda.',
};
