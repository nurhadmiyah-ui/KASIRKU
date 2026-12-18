import { jsPDF } from 'jspdf';
import { APP_IDENTITY, formatRupiah } from '../config/appConfig';
import { ReceiptPaperSize, StoreSettings } from '../types/settings';
import { SaleTransaction } from '../types/transaction';

export interface ReceiptPaperMeta {
  id: ReceiptPaperSize;
  label: string;
  shortLabel: string;
  description: string;
  widthMm: number;
  previewMaxWidthClass: string;
  printPageSize: string;
}

export const RECEIPT_PAPER_OPTIONS: ReceiptPaperMeta[] = [
  {
    id: '58mm',
    label: '58 mm Thermal',
    shortLabel: '58 mm',
    description: 'Printer kasir saku atau bluetooth kecil',
    widthMm: 58,
    previewMaxWidthClass: 'max-w-[235px]',
    printPageSize: '58mm auto',
  },
  {
    id: '80mm',
    label: '80 mm Thermal',
    shortLabel: '80 mm',
    description: 'Printer kasir meja standar',
    widthMm: 80,
    previewMaxWidthClass: 'max-w-[315px]',
    printPageSize: '80mm auto',
  },
  {
    id: 'a4',
    label: 'A4 Printer Biasa',
    shortLabel: 'A4',
    description: 'Kertas kantor lewat komputer atau laptop',
    widthMm: 210,
    previewMaxWidthClass: 'max-w-[440px]',
    printPageSize: 'A4 portrait',
  },
];

export function getReceiptPaperMeta(
  paperSize: ReceiptPaperSize
): ReceiptPaperMeta {
  return (
    RECEIPT_PAPER_OPTIONS.find((item) => item.id === paperSize) ??
    RECEIPT_PAPER_OPTIONS[1]
  );
}

export function formatReceiptDateTime(isoString: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(new Date(isoString));
  } catch {
    return isoString;
  }
}

export function sanitizeInvoiceFilename(invoiceNumber: string): string {
  const cleaned = invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned || 'transaksi';
}

export function buildReceiptFileName(
  transaction: SaleTransaction,
  paperSize: ReceiptPaperSize
): string {
  return `Struk-${sanitizeInvoiceFilename(transaction.invoiceNumber)}-${paperSize}.pdf`;
}

export function buildReceiptShareText(
  transaction: SaleTransaction,
  settings: StoreSettings
): string {
  const { storeProfile, receipt } = settings;
  const storeTitle = receipt.receiptStoreName || storeProfile.storeName || APP_IDENTITY.name;
  const subtotalAmount =
    transaction.subtotalAmount ??
    transaction.items.reduce((sum, item) => sum + item.subtotal, 0);
  const discountAmount = transaction.discountAmount ?? 0;

  const lines: string[] = [storeTitle.toUpperCase()];

  if (receipt.showAddressAndPhone) {
    if (storeProfile.storeAddress) lines.push(storeProfile.storeAddress);
    if (storeProfile.storePhone) lines.push(`Telp: ${storeProfile.storePhone}`);
  }
  if (receipt.openingMessage) {
    lines.push(receipt.openingMessage);
  }

  lines.push('--------------------------------');

  if (receipt.showInvoiceNumber) {
    lines.push(`No. Transaksi: ${transaction.invoiceNumber}`);
  }
  if (receipt.showDateTime) {
    lines.push(`Tanggal: ${formatReceiptDateTime(transaction.createdAt)}`);
  }
  lines.push(`Kasir: ${transaction.cashierName}`);
  lines.push(`Metode Bayar: ${transaction.paymentMethod}`);
  lines.push('--------------------------------');

  transaction.items.forEach((item) => {
    lines.push(item.name);
    lines.push(
      `  ${item.quantity} x ${formatRupiah(item.price)} = ${formatRupiah(item.subtotal)}`
    );
  });

  lines.push('--------------------------------');

  if (discountAmount > 0) {
    lines.push(`Subtotal: ${formatRupiah(subtotalAmount)}`);
    lines.push(`Diskon: -${formatRupiah(discountAmount)}`);
  }
  lines.push(`Total Belanja: ${formatRupiah(transaction.totalAmount)}`);
  lines.push(`Pembayaran: ${formatRupiah(transaction.paidAmount)}`);
  lines.push(`Kembalian: ${formatRupiah(transaction.changeAmount)}`);

  lines.push('--------------------------------');
  lines.push(
    receipt.closingMessage || 'Terima kasih telah berbelanja.'
  );

  return lines.join('\n');
}

async function convertDataUrlToPng(
  dataUrl: string
): Promise<{ dataUrl: string; width: number; height: number } | null> {
  if (!dataUrl || typeof document === 'undefined') return null;
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const maxSide = 220;
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(null);
          return;
        }
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        resolve({
          dataUrl: canvas.toDataURL('image/png'),
          width,
          height,
        });
      } catch {
        resolve(null);
      }
    };
    img.onerror = () => resolve(null);
    img.src = dataUrl;
  });
}

function drawThermalPdf(
  transaction: SaleTransaction,
  settings: StoreSettings,
  widthMm: 58 | 80,
  logoPng: { dataUrl: string; width: number; height: number } | null
): jsPDF {
  const { storeProfile, receipt } = settings;
  const storeTitle =
    receipt.receiptStoreName || storeProfile.storeName || APP_IDENTITY.name;
  const subtotalAmount =
    transaction.subtotalAmount ??
    transaction.items.reduce((sum, item) => sum + item.subtotal, 0);
  const discountAmount = transaction.discountAmount ?? 0;

  const isNarrow = widthMm === 58;
  const marginX = isNarrow ? 3.5 : 5;
  const contentWidth = widthMm - marginX * 2;
  const baseFont = isNarrow ? 7.2 : 8.5;
  const smallFont = isNarrow ? 6.4 : 7.5;
  const titleFont = isNarrow ? 10.5 : 12.5;
  const lineGap = isNarrow ? 3.3 : 4;

  // Hitung estimasi tinggi kertas thermal agar tidak terpotong
  const measureDoc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [widthMm, 200],
  });

  const estimateLines = (text: string, fontSize: number, bold = false): number => {
    measureDoc.setFont('helvetica', bold ? 'bold' : 'normal');
    measureDoc.setFontSize(fontSize);
    return measureDoc.splitTextToSize(text, contentWidth).length;
  };

  let estHeight = 14;
  if (logoPng) estHeight += isNarrow ? 14 : 16;
  estHeight += estimateLines(storeTitle, titleFont, true) * (lineGap + 1.1);
  if (receipt.showAddressAndPhone) {
    if (storeProfile.storeAddress) {
      estHeight += estimateLines(storeProfile.storeAddress, smallFont) * (lineGap - 0.3);
    }
    if (storeProfile.storePhone) estHeight += lineGap;
  }
  if (receipt.openingMessage) {
    estHeight += estimateLines(receipt.openingMessage, smallFont) * (lineGap - 0.2);
  }
  estHeight += 6; // pemisah
  if (receipt.showInvoiceNumber) estHeight += lineGap + 0.5;
  if (receipt.showDateTime) estHeight += lineGap + 0.5;
  estHeight += lineGap * 2 + 6;

  transaction.items.forEach((item) => {
    estHeight += estimateLines(item.name, baseFont, true) * (lineGap - 0.1);
    estHeight += lineGap + 1.3;
  });

  estHeight += 6;
  if (discountAmount > 0) estHeight += lineGap * 2;
  estHeight += lineGap * 3 + 10;
  estHeight +=
    estimateLines(
      receipt.closingMessage || 'Terima kasih telah berbelanja.',
      smallFont
    ) *
      (lineGap - 0.2) +
    12;

  const finalHeight = Math.max(95, Math.ceil(estHeight));
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: [widthMm, finalHeight],
  });

  let y = 6;
  const centerX = widthMm / 2;
  const rightX = widthMm - marginX;

  const drawDashedDivider = () => {
    doc.setDrawColor(120, 120, 120);
    doc.setLineDashPattern([1, 1], 0);
    doc.setLineWidth(0.25);
    doc.line(marginX, y, rightX, y);
    doc.setLineDashPattern([], 0);
    y += 3.5;
  };

  const drawKeyValue = (
    label: string,
    value: string,
    options?: { bold?: boolean; fontSize?: number; color?: [number, number, number] }
  ) => {
    const fSize = options?.fontSize ?? baseFont;
    doc.setFont('helvetica', options?.bold ? 'bold' : 'normal');
    doc.setFontSize(fSize);
    const [r, g, b] = options?.color ?? [20, 20, 20];
    doc.setTextColor(r, g, b);
    doc.text(label, marginX, y);
    doc.text(value, rightX, y, { align: 'right' });
    y += lineGap + (options?.bold ? 0.5 : 0);
  };

  if (logoPng) {
    try {
      const targetH = isNarrow ? 11 : 13;
      const aspect = logoPng.width / Math.max(1, logoPng.height);
      const targetW = Math.min(contentWidth * 0.55, targetH * aspect);
      doc.addImage(
        logoPng.dataUrl,
        'PNG',
        centerX - targetW / 2,
        y,
        targetW,
        targetH
      );
      y += targetH + 3.5;
    } catch {
      // Lanjutkan tanpa logo bila gambar gagal dibaca
    }
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(titleFont);
  doc.setTextColor(19, 78, 58);
  const titleLines = doc.splitTextToSize(storeTitle, contentWidth);
  doc.text(titleLines, centerX, y, { align: 'center' });
  y += titleLines.length * (lineGap + 1);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(smallFont);
  doc.setTextColor(65, 65, 65);

  if (receipt.showAddressAndPhone) {
    if (storeProfile.storeAddress) {
      const addrLines = doc.splitTextToSize(storeProfile.storeAddress, contentWidth);
      doc.text(addrLines, centerX, y, { align: 'center' });
      y += addrLines.length * (lineGap - 0.35);
    }
    if (storeProfile.storePhone) {
      doc.text(`Telp: ${storeProfile.storePhone}`, centerX, y, { align: 'center' });
      y += lineGap;
    }
  }

  if (receipt.openingMessage) {
    const openLines = doc.splitTextToSize(receipt.openingMessage, contentWidth);
    doc.text(openLines, centerX, y, { align: 'center' });
    y += openLines.length * (lineGap - 0.3);
  }

  y += 1.5;
  drawDashedDivider();

  if (receipt.showInvoiceNumber) {
    drawKeyValue('No. Transaksi', transaction.invoiceNumber, {
      bold: true,
      fontSize: smallFont,
    });
  }
  if (receipt.showDateTime) {
    drawKeyValue('Waktu', formatReceiptDateTime(transaction.createdAt), {
      fontSize: smallFont,
    });
  }
  drawKeyValue('Kasir', transaction.cashierName, { fontSize: smallFont });
  drawKeyValue('Metode Bayar', transaction.paymentMethod, {
    fontSize: smallFont,
  });

  y += 0.5;
  drawDashedDivider();

  transaction.items.forEach((item) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(baseFont);
    doc.setTextColor(20, 20, 20);
    const nameLines = doc.splitTextToSize(item.name, contentWidth);
    doc.text(nameLines, marginX, y);
    y += nameLines.length * (lineGap - 0.15);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(smallFont);
    doc.setTextColor(60, 60, 60);
    doc.text(
      `${item.quantity} x ${formatRupiah(item.price)}`,
      marginX,
      y
    );
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(20, 20, 20);
    doc.text(formatRupiah(item.subtotal), rightX, y, { align: 'right' });
    y += lineGap + 1.1;
  });

  drawDashedDivider();

  if (discountAmount > 0) {
    drawKeyValue('Subtotal', formatRupiah(subtotalAmount), {
      fontSize: smallFont,
    });
    drawKeyValue('Diskon', `-${formatRupiah(discountAmount)}`, {
      fontSize: smallFont,
      color: [160, 90, 0],
    });
  }

  drawKeyValue('Total Belanja', formatRupiah(transaction.totalAmount), {
    bold: true,
    fontSize: isNarrow ? 8.5 : 10,
    color: [19, 78, 58],
  });
  drawKeyValue('Pembayaran', formatRupiah(transaction.paidAmount), {
    fontSize: baseFont,
  });
  drawKeyValue('Kembalian', formatRupiah(transaction.changeAmount), {
    bold: true,
    fontSize: baseFont,
  });

  y += 1.5;
  drawDashedDivider();

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(smallFont);
  doc.setTextColor(70, 70, 70);
  const closingLines = doc.splitTextToSize(
    receipt.closingMessage || 'Terima kasih telah berbelanja.',
    contentWidth
  );
  doc.text(closingLines, centerX, y, { align: 'center' });

  return doc;
}

function drawA4Pdf(
  transaction: SaleTransaction,
  settings: StoreSettings,
  logoPng: { dataUrl: string; width: number; height: number } | null
): jsPDF {
  const { storeProfile, receipt } = settings;
  const storeTitle =
    receipt.receiptStoreName || storeProfile.storeName || APP_IDENTITY.name;
  const subtotalAmount =
    transaction.subtotalAmount ??
    transaction.items.reduce((sum, item) => sum + item.subtotal, 0);
  const discountAmount = transaction.discountAmount ?? 0;

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const pageWidth = 210;
  const marginX = 18;
  const contentWidth = pageWidth - marginX * 2;
  const rightX = pageWidth - marginX;
  let y = 18;

  // Header A4 dengan aksen hijau tua & garis emas
  if (logoPng) {
    try {
      const targetH = 18;
      const aspect = logoPng.width / Math.max(1, logoPng.height);
      const targetW = Math.min(36, targetH * aspect);
      doc.addImage(logoPng.dataUrl, 'PNG', marginX, y - 2, targetW, targetH);
    } catch {
      // Abaikan bila logo gagal dimuat
    }
  }

  const textStartX = logoPng ? marginX + 26 : marginX;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(19, 78, 58);
  doc.text(storeTitle, textStartX, y + 4);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(75, 85, 82);
  let headerMetaY = y + 9.5;
  if (receipt.showAddressAndPhone) {
    if (storeProfile.storeAddress) {
      doc.text(storeProfile.storeAddress, textStartX, headerMetaY);
      headerMetaY += 4.5;
    }
    if (storeProfile.storePhone) {
      doc.text(`Telp: ${storeProfile.storePhone}`, textStartX, headerMetaY);
      headerMetaY += 4.5;
    }
  }
  if (receipt.openingMessage) {
    doc.text(receipt.openingMessage, textStartX, headerMetaY);
    headerMetaY += 4.5;
  }

  // Label Struk di kanan atas
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(23, 29, 27);
  doc.text('BUKTI TRANSAKSI', rightX, y + 4, { align: 'right' });

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(90, 96, 94);
  if (receipt.showInvoiceNumber) {
    doc.text(`No. ${transaction.invoiceNumber}`, rightX, y + 10, {
      align: 'right',
    });
  }

  y = Math.max(y + 24, headerMetaY + 4);

  doc.setDrawColor(200, 155, 60);
  doc.setLineWidth(0.8);
  doc.line(marginX, y, rightX, y);
  y += 8;

  // Ringkasan metadata transaksi
  doc.setFillColor(245, 247, 246);
  doc.roundedRect(marginX, y, contentWidth, 20, 2, 2, 'F');
  doc.setFontSize(9);
  doc.setTextColor(90, 96, 94);
  doc.text('Tanggal & Waktu', marginX + 5, y + 6.5);
  doc.text('Kasir', marginX + 75, y + 6.5);
  doc.text('Metode Pembayaran', marginX + 125, y + 6.5);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(23, 29, 27);
  doc.text(
    receipt.showDateTime ? formatReceiptDateTime(transaction.createdAt) : '-',
    marginX + 5,
    y + 13.5
  );
  doc.text(transaction.cashierName, marginX + 75, y + 13.5);
  doc.text(transaction.paymentMethod, marginX + 125, y + 13.5);

  y += 28;

  // Header tabel barang
  doc.setFillColor(19, 78, 58);
  doc.rect(marginX, y, contentWidth, 9, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(255, 255, 255);
  doc.text('Nama Barang', marginX + 4, y + 6);
  doc.text('Jumlah', marginX + 102, y + 6, { align: 'right' });
  doc.text('Harga Satuan', marginX + 136, y + 6, { align: 'right' });
  doc.text('Subtotal', rightX - 4, y + 6, { align: 'right' });
  y += 14;

  transaction.items.forEach((item, index) => {
    if (y > 250) {
      doc.addPage();
      y = 20;
    }

    if (index % 2 === 1) {
      doc.setFillColor(248, 250, 249);
      doc.rect(marginX, y - 5, contentWidth, 8.5, 'F');
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(23, 29, 27);
    const nameLines = doc.splitTextToSize(item.name, 82);
    doc.text(nameLines, marginX + 4, y);
    doc.text(String(item.quantity), marginX + 102, y, { align: 'right' });
    doc.text(formatRupiah(item.price), marginX + 136, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatRupiah(item.subtotal), rightX - 4, y, { align: 'right' });

    y += Math.max(8.5, nameLines.length * 4.8 + 3);
  });

  doc.setDrawColor(215, 222, 219);
  doc.setLineWidth(0.3);
  doc.line(marginX, y, rightX, y);
  y += 8;

  const summaryLabelX = marginX + 115;
  const drawSummaryRow = (
    label: string,
    value: string,
    bold = false,
    color: [number, number, number] = [40, 45, 43]
  ) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11 : 9.5);
    doc.setTextColor(color[0], color[1], color[2]);
    doc.text(label, summaryLabelX, y);
    doc.text(value, rightX - 4, y, { align: 'right' });
    y += bold ? 8 : 6;
  };

  if (discountAmount > 0) {
    drawSummaryRow('Subtotal', formatRupiah(subtotalAmount));
    drawSummaryRow('Diskon', `-${formatRupiah(discountAmount)}`, false, [
      160, 90, 0,
    ]);
  }
  drawSummaryRow(
    'Total Belanja',
    formatRupiah(transaction.totalAmount),
    true,
    [19, 78, 58]
  );
  drawSummaryRow('Uang Pembayaran', formatRupiah(transaction.paidAmount));
  drawSummaryRow('Uang Kembalian', formatRupiah(transaction.changeAmount), true);

  y += 10;
  doc.setDrawColor(225, 229, 227);
  doc.setLineDashPattern([1.5, 1.5], 0);
  doc.line(marginX, y, rightX, y);
  doc.setLineDashPattern([], 0);
  y += 8;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(85, 92, 89);
  const closingLines = doc.splitTextToSize(
    receipt.closingMessage || 'Terima kasih telah berbelanja.',
    contentWidth
  );
  doc.text(closingLines, pageWidth / 2, y, { align: 'center' });

  return doc;
}

export function buildReceiptPdfDocument(
  transaction: SaleTransaction,
  settings: StoreSettings,
  paperSize: ReceiptPaperSize,
  logoPng: { dataUrl: string; width: number; height: number } | null = null
): jsPDF {
  if (paperSize === 'a4') {
    return drawA4Pdf(transaction, settings, logoPng);
  }
  return drawThermalPdf(
    transaction,
    settings,
    paperSize === '58mm' ? 58 : 80,
    logoPng
  );
}

export async function generateReceiptPdfBlob(
  transaction: SaleTransaction,
  settings: StoreSettings,
  paperSize: ReceiptPaperSize
): Promise<{ blob: Blob; fileName: string }> {
  const logoPng = settings.storeProfile.storeLogoDataUrl
    ? await convertDataUrlToPng(settings.storeProfile.storeLogoDataUrl)
    : null;
  const doc = buildReceiptPdfDocument(transaction, settings, paperSize, logoPng);
  const fileName = buildReceiptFileName(transaction, paperSize);
  return {
    blob: doc.output('blob'),
    fileName,
  };
}

export async function exportReceiptToPdf(
  transaction: SaleTransaction,
  settings: StoreSettings,
  paperSize: ReceiptPaperSize
): Promise<string> {
  const { blob, fileName } = await generateReceiptPdfBlob(
    transaction,
    settings,
    paperSize
  );
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  return fileName;
}

export interface ReceiptShareResult {
  method: 'file' | 'text' | 'clipboard' | 'cancelled' | 'unsupported';
  message: string;
}

export async function shareReceipt(
  transaction: SaleTransaction,
  settings: StoreSettings,
  paperSize: ReceiptPaperSize
): Promise<ReceiptShareResult> {
  const shareText = buildReceiptShareText(transaction, settings);
  const shareTitle = `Struk ${transaction.invoiceNumber}`;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      const { blob, fileName } = await generateReceiptPdfBlob(
        transaction,
        settings,
        paperSize
      );
      const pdfFile = new File([blob], fileName, { type: 'application/pdf' });
      if (
        typeof navigator.canShare === 'function' &&
        navigator.canShare({ files: [pdfFile] })
      ) {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          files: [pdfFile],
        });
        return {
          method: 'file',
          message: 'Struk PDF siap dibagikan melalui aplikasi pilihan Anda.',
        };
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return {
          method: 'cancelled',
          message: 'Berbagi struk dibatalkan.',
        };
      }
    }

    try {
      await navigator.share({
        title: shareTitle,
        text: shareText,
      });
      return {
        method: 'text',
        message: 'Ringkasan struk berhasil dibagikan.',
      };
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return {
          method: 'cancelled',
          message: 'Berbagi struk dibatalkan.',
        };
      }
    }
  }

  if (
    typeof navigator !== 'undefined' &&
    navigator.clipboard &&
    typeof navigator.clipboard.writeText === 'function'
  ) {
    try {
      await navigator.clipboard.writeText(shareText);
      return {
        method: 'clipboard',
        message:
          'Rincian struk telah disalin. Anda dapat menempelkannya ke WhatsApp atau aplikasi pesan lain.',
      };
    } catch {
      // Lanjutkan ke status fallback
    }
  }

  return {
    method: 'unsupported',
    message:
      'Perangkat belum mendukung berbagi langsung. Silakan gunakan tombol Simpan PDF.',
  };
}
