import { jsPDF } from 'jspdf';
import * as XLSX from 'xlsx';
import { APP_IDENTITY, formatRupiah } from '../config/appConfig';
import { FinanceReportResult } from './financeService';

function buildSafeFilename(
  prefix: string,
  report: FinanceReportResult,
  ext: string
): string {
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

export function exportFinanceReportToExcel(report: FinanceReportResult): string {
  const wb = XLSX.utils.book_new();
  const generatedAt = formatExportTimestamp();
  const s = report.summary;

  // Sheet 1: Ringkasan Keuangan
  const summaryRows: (string | number)[][] = [
    [APP_IDENTITY.name, report.periodTitle],
    ['Periode', report.periodRangeLabel],
    ['Waktu Unduh', generatedAt],
    ['Mata Uang', APP_IDENTITY.currencyLabel],
    [],
    ['Indikator Keuangan', 'Nilai (IDR)'],
    ['Total Pemasukan', s.totalIncome],
    ['  - Penjualan Kasir', s.salesRevenue],
    ['  - Pemasukan Manual', s.manualIncome],
    ['Total Pengeluaran', s.totalExpense],
    ['  - Pembelian Barang', s.inventoryPurchaseExpenses],
    ['  - Biaya Operasional', s.operationalExpenses],
    ['Sisa Saldo Kas (Masuk - Keluar)', s.cashBalance],
    ['Modal Barang Terjual (HPP)', s.costOfGoodsSold],
    [
      'Keuntungan Usaha (Penjualan - Modal Terjual - Operasional)',
      s.businessProfit,
    ],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryRows);
  wsSummary['!cols'] = [{ wch: 52 }, { wch: 24 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Ringkasan Keuangan');

  // Sheet 2: Rincian Periode
  const periodRows: (string | number)[][] = [
    ['Waktu', 'Pemasukan (IDR)', 'Pengeluaran (IDR)', 'Selisih Kas (IDR)'],
    ...report.buckets.map((b) => [
      b.fullLabel,
      b.income,
      b.expense,
      b.netCashFlow,
    ]),
  ];
  const wsPeriod = XLSX.utils.aoa_to_sheet(periodRows);
  wsPeriod['!cols'] = [{ wch: 28 }, { wch: 20 }, { wch: 20 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsPeriod, 'Rincian Periode');

  // Sheet 3: Riwayat Keuangan
  const entryRows: (string | number)[][] = [
    ['Tanggal', 'Jenis', 'Sumber', 'Kategori', 'Nominal (IDR)', 'Keterangan'],
    ...(report.entries.length > 0
      ? report.entries.map((item) => [
          item.date,
          item.type === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran',
          item.source === 'kasir' ? 'Kasir Otomatis' : 'Manual',
          item.category,
          item.amount,
          item.description,
        ])
      : [['-', '-', '-', '-', 0, 'Belum ada catatan pada periode ini']]),
  ];
  const wsEntries = XLSX.utils.aoa_to_sheet(entryRows);
  wsEntries['!cols'] = [
    { wch: 14 },
    { wch: 14 },
    { wch: 16 },
    { wch: 22 },
    { wch: 18 },
    { wch: 44 },
  ];
  XLSX.utils.book_append_sheet(wb, wsEntries, 'Riwayat Keuangan');

  const filename = buildSafeFilename('KASIRKU-Keuangan', report, 'xlsx');
  XLSX.writeFile(wb, filename);
  return filename;
}

export function exportFinanceReportToPdf(report: FinanceReportResult): string {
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
  doc.setFillColor(19, 78, 58);
  doc.rect(margin, cursorY, contentWidth, 22, 'F');
  doc.setFillColor(200, 155, 60);
  doc.rect(margin, cursorY + 22, contentWidth, 1.2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`${APP_IDENTITY.name} — ${report.periodTitle}`, margin + 5, cursorY + 9);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Periode: ${report.periodRangeLabel}`, margin + 5, cursorY + 16);
  doc.text(`Dicetak: ${formatExportTimestamp()}`, pageWidth - margin - 5, cursorY + 16, {
    align: 'right',
  });

  cursorY += 30;

  // Kartu Ringkasan 2x2
  const s = report.summary;
  const boxW = (contentWidth - 4) / 2;
  const boxH = 16;
  const kpis = [
    { label: 'Total Pemasukan', value: formatRupiah(s.totalIncome) },
    { label: 'Total Pengeluaran', value: formatRupiah(s.totalExpense) },
    { label: 'Sisa Saldo Kas (Masuk - Keluar)', value: formatRupiah(s.cashBalance) },
    { label: 'Keuntungan Usaha', value: formatRupiah(s.businessProfit) },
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

  cursorY += boxH * 2 + 8;

  // Rincian Rumus Keuntungan
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(80, 88, 84);
  doc.text(
    `Rincian Keuntungan: Penjualan (${formatRupiah(s.salesRevenue)}) - Modal Terjual (${formatRupiah(s.costOfGoodsSold)}) - Operasional (${formatRupiah(s.operationalExpenses)})`,
    margin,
    cursorY
  );
  cursorY += 8;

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

    doc.setFillColor(19, 78, 58);
    doc.rect(margin, cursorY, contentWidth, rowH, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);

    let colX = margin;
    headers.forEach((col) => {
      const textX = col.align === 'right' ? colX + col.width - 2.5 : colX + 2.5;
      doc.text(col.label, textX, cursorY + 4.8, { align: col.align ?? 'left' });
      colX += col.width;
    });
    cursorY += rowH;

    if (rows.length === 0) {
      doc.setFillColor(250, 250, 250);
      doc.rect(margin, cursorY, contentWidth, rowH + 1, 'F');
      doc.setTextColor(110, 115, 112);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text('Belum ada catatan pada periode ini.', margin + 3, cursorY + 5);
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
        doc.text(clipped, textX, cursorY + 4.8, { align: col.align ?? 'left' });
        x += col.width;
      });
      cursorY += rowH;
    });

    cursorY += 6;
  };

  const visibleBuckets =
    report.period === 'harian' || report.period === 'bulanan'
      ? report.buckets.filter((b) => b.income > 0 || b.expense > 0)
      : report.buckets;

  drawSectionTitle('Rincian Arus Kas per Waktu');
  drawTable(
    [
      { label: 'Waktu', width: 64 },
      { label: 'Pemasukan', width: 39, align: 'right' },
      { label: 'Pengeluaran', width: 39, align: 'right' },
      { label: 'Selisih', width: contentWidth - 142, align: 'right' },
    ],
    visibleBuckets.map((b) => [
      b.fullLabel,
      formatRupiah(b.income),
      formatRupiah(b.expense),
      formatRupiah(b.netCashFlow),
    ])
  );

  drawSectionTitle('Riwayat Pemasukan & Pengeluaran');
  drawTable(
    [
      { label: 'Tanggal', width: 24 },
      { label: 'Jenis', width: 24 },
      { label: 'Kategori', width: 34 },
      { label: 'Keterangan', width: 66 },
      { label: 'Nominal', width: contentWidth - 148, align: 'right' },
    ],
    report.entries.map((item) => [
      item.date,
      item.type === 'pemasukan' ? 'Masuk' : 'Keluar',
      item.category,
      item.description,
      formatRupiah(item.amount),
    ])
  );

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

  const filename = buildSafeFilename('KASIRKU-Keuangan', report, 'pdf');
  doc.save(filename);
  return filename;
}
