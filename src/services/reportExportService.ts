import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { APP_IDENTITY, formatRupiah } from '../config/appConfig';
import { SalesReportResult } from './reportService';

function buildSafeFilename(prefix: string, report: SalesReportResult, ext: string): string {
  const slug = report.periodRangeLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `${prefix}-${report.period}-${slug || 'terbaru'}.${ext}`;
}

function formatExportTimestamp(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(now);
}

export function exportReportToExcel(report: SalesReportResult): string {
  const wb = XLSX.utils.book_new();
  const generatedAt = formatExportTimestamp();

  // Sheet 1: Ringkasan
  const summaryRows: (string | number)[][] = [
    [APP_IDENTITY.name, report.periodTitle],
    ['Periode', report.periodRangeLabel],
    ['Waktu Unduh', generatedAt],
    ['Mata Uang', APP_IDENTITY.currencyLabel],
    [],
    ['Indikator', 'Nilai'],
    ['Total Penjualan (IDR)', report.totalSales],
    ['Jumlah Transaksi', report.transactionCount],
    ['Produk Terjual (Unit)', report.totalItemsSold],
    ['Rata-Rata Transaksi (IDR)', report.averageTransaction],
    ['Total Diskon (IDR)', report.totalDiscount],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 28 }, { wch: 34 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan');

  // Sheet 2: Rincian Periode
  const periodRows: (string | number)[][] = [
    ['Waktu', 'Jumlah Transaksi', 'Produk Terjual (Unit)', 'Total Penjualan (IDR)'],
    ...report.buckets.map((bucket) => [
      bucket.fullLabel,
      bucket.transactionCount,
      bucket.itemsSold,
      bucket.totalSales,
    ]),
  ];
  const wsPeriod = XLSX.utils.aoa_to_sheet(periodRows);
  wsPeriod['!cols'] = [{ wch: 28 }, { wch: 18 }, { wch: 22 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsPeriod, 'Rincian Periode');

  // Sheet 3: Barang Terlaris
  const topProductRows: (string | number)[][] = [
    [
      'Peringkat',
      'Kode Produk',
      'Nama Barang',
      'Jumlah Terjual (Unit)',
      'Frekuensi Nota',
      'Total Nilai (IDR)',
    ],
    ...(report.topProducts.length > 0
      ? report.topProducts.map((item, idx) => [
          idx + 1,
          item.code,
          item.name,
          item.quantitySold,
          item.transactionCount,
          item.grossSales,
        ])
      : [['-', '-', 'Belum ada barang terjual pada periode ini', 0, 0, 0]]),
  ];
  const wsProducts = XLSX.utils.aoa_to_sheet(topProductRows);
  wsProducts['!cols'] = [
    { wch: 12 },
    { wch: 14 },
    { wch: 32 },
    { wch: 22 },
    { wch: 16 },
    { wch: 20 },
  ];
  XLSX.utils.book_append_sheet(wb, wsProducts, 'Barang Terlaris');

  // Sheet 4: Daftar Transaksi
  const transactionRows: (string | number)[][] = [
    [
      'Nomor Nota',
      'Tanggal & Waktu',
      'Kasir',
      'Metode Bayar',
      'Subtotal (IDR)',
      'Diskon (IDR)',
      'Total (IDR)',
      'Daftar Barang',
    ],
    ...(report.transactions.length > 0
      ? report.transactions.map((trx) => [
          trx.invoiceNumber,
          formatExportTimestamp(new Date(trx.createdAt)),
          trx.cashierName,
          trx.paymentMethod,
          trx.subtotalAmount ?? trx.totalAmount,
          trx.discountAmount ?? 0,
          trx.totalAmount,
          trx.items.map((i) => `${i.name} (${i.quantity}x)`).join(', '),
        ])
      : [['-', '-', '-', '-', 0, 0, 0, 'Belum ada transaksi pada periode ini']]),
  ];
  const wsTransactions = XLSX.utils.aoa_to_sheet(transactionRows);
  wsTransactions['!cols'] = [
    { wch: 20 },
    { wch: 20 },
    { wch: 18 },
    { wch: 14 },
    { wch: 16 },
    { wch: 14 },
    { wch: 16 },
    { wch: 44 },
  ];
  XLSX.utils.book_append_sheet(wb, wsTransactions, 'Daftar Transaksi');

  const filename = buildSafeFilename('KASIRKU-Laporan', report, 'xlsx');
  XLSX.writeFile(wb, filename);
  return filename;
}

export function exportReportToPdf(report: SalesReportResult): string {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 14;
  const contentWidth = pageWidth - margin * 2;
  let cursorY = 14;

  const ensureSpace = (neededMm: number) => {
    if (cursorY + neededMm > pageHeight - 16) {
      doc.addPage();
      cursorY = 16;
    }
  };

  // Header Merek KASIRKU
  doc.setFillColor(19, 78, 58); // #134E3A
  doc.rect(margin, cursorY, contentWidth, 22, 'F');
  doc.setFillColor(200, 155, 60); // #C89B3C
  doc.rect(margin, cursorY + 22, contentWidth, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`${APP_IDENTITY.name} — ${report.periodTitle}`, margin + 5, cursorY + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Periode: ${report.periodRangeLabel}`,
    margin + 5,
    cursorY + 16
  );
  doc.text(
    `Dicetak: ${formatExportTimestamp()}`,
    pageWidth - margin - 5,
    cursorY + 16,
    { align: 'right' }
  );

  cursorY += 30;

  // Kartu Ringkasan 2x2
  const boxW = (contentWidth - 4) / 2;
  const boxH = 16;
  const kpis = [
    { label: 'Total Penjualan', value: formatRupiah(report.totalSales) },
    { label: 'Jumlah Transaksi', value: `${report.transactionCount} kali` },
    { label: 'Produk Terjual', value: `${report.totalItemsSold} unit` },
    { label: 'Rata-Rata Transaksi', value: formatRupiah(report.averageTransaction) },
  ];

  kpis.forEach((kpi, index) => {
    const col = index % 2;
    const row = Math.floor(index / 2);
    const x = margin + col * (boxW + 4);
    const y = cursorY + row * (boxH + 3);

    doc.setFillColor(245, 247, 246);
    doc.setDrawColor(224, 229, 226);
    doc.roundedRect(x, y, boxW, boxH, 2, 2, 'FD');

    doc.setTextColor(90, 98, 95);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(kpi.label, x + 4, y + 5.5);

    doc.setTextColor(19, 78, 58);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text(kpi.value, x + 4, y + 12.5);
  });

  cursorY += boxH * 2 + 10;

  const drawSectionTitle = (title: string) => {
    ensureSpace(14);
    doc.setTextColor(23, 29, 27);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(title, margin, cursorY);
    cursorY += 4;
  };

  const drawTable = (
    headers: { label: string; width: number; align?: 'left' | 'right' }[],
    rows: string[][]
  ) => {
    const rowH = 7;
    ensureSpace(rowH + 6);

    // Header Row
    doc.setFillColor(19, 78, 58);
    doc.rect(margin, cursorY, contentWidth, rowH, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);

    let colX = margin;
    headers.forEach((col) => {
      const textX = col.align === 'right' ? colX + col.width - 2.5 : colX + 2.5;
      doc.text(col.label, textX, cursorY + 4.8, {
        align: col.align ?? 'left',
      });
      colX += col.width;
    });
    cursorY += rowH;

    if (rows.length === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, cursorY, contentWidth, rowH + 1, 'F');
      doc.setTextColor(110, 115, 112);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text('Belum ada data pada periode ini.', margin + 3, cursorY + 5);
      cursorY += rowH + 5;
      return;
    }

    rows.forEach((row, rIdx) => {
      ensureSpace(rowH + 2);
      if (rIdx % 2 === 1) {
        doc.setFillColor(247, 249, 248);
        doc.rect(margin, cursorY, contentWidth, rowH, 'F');
      }
      doc.setDrawColor(232, 236, 234);
      doc.line(margin, cursorY + rowH, margin + contentWidth, cursorY + rowH);

      doc.setTextColor(32, 38, 36);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.2);

      let x = margin;
      headers.forEach((col, cIdx) => {
        const rawText = row[cIdx] ?? '';
        const clipped = doc.splitTextToSize(rawText, col.width - 4)[0] ?? '';
        const textX = col.align === 'right' ? x + col.width - 2.5 : x + 2.5;
        doc.text(clipped, textX, cursorY + 4.8, {
          align: col.align ?? 'left',
        });
        x += col.width;
      });
      cursorY += rowH;
    });

    cursorY += 6;
  };

  // Tabel 1: Barang Terlaris
  drawSectionTitle('Barang Terlaris');
  drawTable(
    [
      { label: 'No', width: 12 },
      { label: 'Kode', width: 24 },
      { label: 'Nama Barang', width: 76 },
      { label: 'Terjual', width: 28, align: 'right' },
      { label: 'Total Nilai', width: contentWidth - 140, align: 'right' },
    ],
    report.topProducts.slice(0, 15).map((item, idx) => [
      String(idx + 1),
      item.code,
      item.name,
      `${item.quantitySold} unit`,
      formatRupiah(item.grossSales),
    ])
  );

  // Tabel 2: Rincian Waktu
  const visibleBuckets =
    report.period === 'harian' || report.period === 'bulanan'
      ? report.buckets.filter((b) => b.transactionCount > 0)
      : report.buckets;

  drawSectionTitle('Rincian Penjualan per Waktu');
  drawTable(
    [
      { label: 'Waktu', width: 74 },
      { label: 'Transaksi', width: 30, align: 'right' },
      { label: 'Item Terjual', width: 34, align: 'right' },
      { label: 'Total Penjualan', width: contentWidth - 138, align: 'right' },
    ],
    visibleBuckets.map((b) => [
      b.fullLabel,
      `${b.transactionCount}x`,
      `${b.itemsSold} unit`,
      formatRupiah(b.totalSales),
    ])
  );

  // Tabel 3: Daftar Transaksi
  drawSectionTitle('Daftar Transaksi');
  drawTable(
    [
      { label: 'Nomor Nota', width: 42 },
      { label: 'Waktu', width: 44 },
      { label: 'Metode', width: 28 },
      { label: 'Kasir', width: 30 },
      { label: 'Total', width: contentWidth - 144, align: 'right' },
    ],
    report.transactions.map((trx) => [
      trx.invoiceNumber,
      formatExportTimestamp(new Date(trx.createdAt)),
      trx.paymentMethod,
      trx.cashierName,
      formatRupiah(trx.totalAmount),
    ])
  );

  // Nomor Halaman
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(120, 126, 123);
    doc.text(
      `${APP_IDENTITY.name} · Halaman ${p} dari ${totalPages}`,
      pageWidth / 2,
      pageHeight - 8,
      { align: 'center' }
    );
  }

  const filename = buildSafeFilename('KASIRKU-Laporan', report, 'pdf');
  doc.save(filename);
  return filename;
}
