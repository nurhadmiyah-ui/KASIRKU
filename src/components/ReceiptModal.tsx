import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  Loader2,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { APP_IDENTITY, formatRupiah } from '../config/appConfig';
import { useAuth } from '../contexts/AuthContext';
import {
  exportReceiptToPdf,
  formatReceiptDateTime,
  getReceiptPaperMeta,
  RECEIPT_PAPER_OPTIONS,
  shareReceipt,
} from '../services/receiptExportService';
import { loadStoreSettings } from '../services/settingsService';
import { ReceiptPaperSize, StoreSettings } from '../types/settings';
import { SaleTransaction } from '../types/transaction';

interface ReceiptModalProps {
  transaction: SaleTransaction | null;
  onClose: () => void;
  primaryActionLabel?: string;
  isPostSale?: boolean;
  isReprint?: boolean;
  settingsOverride?: StoreSettings;
}

const DYNAMIC_PAGE_STYLE_ID = 'kasirku-dynamic-page-size';

function injectPrintPageSize(pageSizeCss: string) {
  if (typeof document === 'undefined') return;
  let styleEl = document.getElementById(
    DYNAMIC_PAGE_STYLE_ID
  ) as HTMLStyleElement | null;
  if (!styleEl) {
    styleEl = document.createElement('style');
    styleEl.id = DYNAMIC_PAGE_STYLE_ID;
    document.head.appendChild(styleEl);
  }
  styleEl.textContent = `@media print { @page { size: ${pageSizeCss}; margin: ${
    pageSizeCss.startsWith('A4') ? '10mm' : '0'
  }; } }`;
}

function removePrintPageSize() {
  if (typeof document === 'undefined') return;
  const styleEl = document.getElementById(DYNAMIC_PAGE_STYLE_ID);
  if (styleEl) styleEl.remove();
}

export function ReceiptModal({
  transaction,
  onClose,
  primaryActionLabel = 'Lewati',
  isPostSale = false,
  isReprint = false,
  settingsOverride,
}: ReceiptModalProps) {
  const { user } = useAuth();
  const settings = useMemo(
    () =>
      settingsOverride ?? loadStoreSettings(user?.storeId, user?.storeName),
    [settingsOverride, user?.storeId, user?.storeName, transaction?.id]
  );

  const [paperSize, setPaperSize] = useState<ReceiptPaperSize>(
    settings.receipt.paperSize
  );
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [isSharing, setIsSharing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useEffect(() => {
    setPaperSize(settings.receipt.paperSize);
    setStatusMessage(null);
  }, [transaction?.id, settings.receipt.paperSize]);

  useEffect(() => {
    if (!transaction) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      removePrintPageSize();
    };
  }, [transaction, onClose]);

  if (!transaction) return null;

  const { storeProfile, receipt } = settings;
  const paperMeta = getReceiptPaperMeta(paperSize);
  const isA4 = paperSize === 'a4';
  const isCompact58 = paperSize === '58mm';

  const subtotalAmount =
    transaction.subtotalAmount ??
    transaction.items.reduce((sum, item) => sum + item.subtotal, 0);
  const discountAmount = transaction.discountAmount ?? 0;

  const handlePrint = () => {
    setStatusMessage(null);
    injectPrintPageSize(paperMeta.printPageSize);
    window.print();
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setStatusMessage(null);
    try {
      const fileName = await exportReceiptToPdf(
        transaction,
        settings,
        paperSize
      );
      setStatusMessage({
        type: 'success',
        text: `PDF berhasil diunduh: ${fileName}`,
      });
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Gagal membuat berkas PDF. Silakan coba kembali.',
      });
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleShare = async () => {
    if (isSharing) return;
    setIsSharing(true);
    setStatusMessage(null);
    try {
      const result = await shareReceipt(transaction, settings, paperSize);
      if (result.method === 'unsupported') {
        setStatusMessage({ type: 'error', text: result.message });
      } else if (result.method !== 'cancelled') {
        setStatusMessage({ type: 'success', text: result.message });
      }
    } catch {
      setStatusMessage({
        type: 'error',
        text: 'Tidak dapat membagikan struk saat ini.',
      });
    } finally {
      setIsSharing(false);
    }
  };

  const headerTitle = isPostSale
    ? 'Transaksi Berhasil'
    : isReprint
      ? 'Cetak Ulang Struk'
      : 'Struk Pembelian';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="receipt-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px] no-print"
        onClick={onClose}
        aria-hidden="true"
      />

      <div
        className={`relative z-10 w-full ${
          isA4 ? 'sm:max-w-xl' : 'sm:max-w-md'
        } bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl max-h-[94vh] flex flex-col`}
      >
        {/* Header Modal */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-neutral-200 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 text-[#134E3A] min-w-0">
            <CheckCircle2 className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h2
                id="receipt-modal-title"
                className="font-display text-base font-bold text-neutral-900 truncate"
              >
                {headerTitle}
              </h2>
              {isReprint && (
                <p className="text-[11px] text-neutral-500 truncate">
                  Salinan dari riwayat tanpa mengubah data penjualan
                </p>
              )}
              {isPostSale && (
                <p className="text-[11px] text-neutral-500 truncate">
                  Pilih cetak, simpan PDF, bagikan, atau lewati
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela struk"
            className="min-w-[40px] min-h-[40px] -mr-1 flex items-center justify-center rounded-lg text-neutral-400 hover:text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Pilihan Ukuran Kertas */}
        <div className="px-4 sm:px-5 py-2.5 border-b border-neutral-200 bg-[#F5F7F6] flex flex-wrap items-center justify-between gap-2 no-print">
          <span className="text-xs font-medium text-neutral-600">
            Ukuran Kertas:
          </span>
          <div className="flex items-center gap-1.5" role="group" aria-label="Pilih ukuran kertas struk">
            {RECEIPT_PAPER_OPTIONS.map((opt) => {
              const active = paperSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setPaperSize(opt.id);
                    setStatusMessage(null);
                  }}
                  aria-pressed={active}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#134E3A] text-white border-[#134E3A]'
                      : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
                  }`}
                >
                  {opt.shortLabel}
                </button>
              );
            })}
          </div>
        </div>

        {/* Pesan Status Unduh PDF / Bagikan */}
        {statusMessage && (
          <div
            role={statusMessage.type === 'error' ? 'alert' : 'status'}
            className={`mx-4 sm:mx-5 mt-3 rounded-xl border px-3.5 py-2.5 text-xs flex items-center gap-2 no-print ${
              statusMessage.type === 'success'
                ? 'border-[#134E3A]/30 bg-[#ECFDF5] text-[#134E3A]'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-medium">{statusMessage.text}</span>
          </div>
        )}

        {/* Area Pratinjau Struk (Dipakai saat dialog cetak) */}
        <div className="overflow-y-auto p-4 sm:p-5 bg-[#F5F7F6]/60">
          <div
            id="kasirku-receipt-print"
            data-paper-size={paperSize}
            className={`mx-auto w-full ${paperMeta.previewMaxWidthClass} rounded-xl border border-dashed border-neutral-300 bg-white ${
              isA4 ? 'p-5 sm:p-6' : isCompact58 ? 'p-3.5' : 'p-4 sm:p-5'
            } space-y-3.5 text-neutral-900`}
          >
            {/* Header Toko */}
            <div
              className={`${
                isA4
                  ? 'flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 text-left pb-3.5 border-b-2 border-[#C89B3C]'
                  : 'text-center space-y-1 pb-3 border-b border-dashed border-neutral-300'
              }`}
            >
              <div className={isA4 ? 'flex items-start gap-3' : 'space-y-1'}>
                {storeProfile.storeLogoDataUrl && (
                  <img
                    src={storeProfile.storeLogoDataUrl}
                    alt={`Logo ${receipt.receiptStoreName || storeProfile.storeName}`}
                    className={`${
                      isA4
                        ? 'w-14 h-14'
                        : isCompact58
                          ? 'w-10 h-10 mx-auto'
                          : 'w-12 h-12 mx-auto'
                    } object-contain rounded-lg shrink-0`}
                  />
                )}
                <div className={isA4 ? 'space-y-0.5' : 'space-y-0.5'}>
                  <p
                    className={`font-display font-extrabold tracking-tight text-[#134E3A] ${
                      isA4 ? 'text-xl' : isCompact58 ? 'text-base' : 'text-lg'
                    }`}
                  >
                    {receipt.receiptStoreName ||
                      storeProfile.storeName ||
                      APP_IDENTITY.name}
                  </p>
                  {receipt.showAddressAndPhone && (
                    <>
                      {storeProfile.storeAddress && (
                        <p className="text-[11px] text-neutral-600 leading-snug">
                          {storeProfile.storeAddress}
                        </p>
                      )}
                      {storeProfile.storePhone && (
                        <p className="text-[11px] text-neutral-600 font-mono tabular-nums">
                          Telp: {storeProfile.storePhone}
                        </p>
                      )}
                    </>
                  )}
                  {receipt.openingMessage && (
                    <p className="text-[11px] text-neutral-500 pt-0.5">
                      {receipt.openingMessage}
                    </p>
                  )}
                </div>
              </div>

              {isA4 && (
                <div className="sm:text-right shrink-0">
                  <p className="font-display text-xs font-bold tracking-wider uppercase text-neutral-800">
                    Bukti Transaksi
                  </p>
                  {receipt.showInvoiceNumber && (
                    <p className="font-mono text-xs font-semibold text-neutral-600 mt-0.5">
                      {transaction.invoiceNumber}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Metadata Transaksi */}
            <div
              className={`${
                isA4
                  ? 'grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-lg bg-[#F5F7F6] p-3 text-xs'
                  : 'space-y-1 text-xs pb-3 border-b border-dashed border-neutral-300'
              }`}
            >
              {!isA4 && receipt.showInvoiceNumber && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-neutral-500">No. Transaksi</span>
                  <span className="font-mono font-bold text-neutral-900">
                    {transaction.invoiceNumber}
                  </span>
                </div>
              )}
              {receipt.showDateTime && (
                <div
                  className={
                    isA4
                      ? 'space-y-0.5'
                      : 'flex items-center justify-between gap-2'
                  }
                >
                  <span className="text-neutral-500 block">Tanggal &amp; Waktu</span>
                  <span
                    className={`${
                      isA4 ? 'font-medium' : 'text-right'
                    } text-neutral-800 tabular-nums`}
                  >
                    {formatReceiptDateTime(transaction.createdAt)}
                  </span>
                </div>
              )}
              <div
                className={
                  isA4
                    ? 'space-y-0.5'
                    : 'flex items-center justify-between gap-2'
                }
              >
                <span className="text-neutral-500 block">Kasir</span>
                <span
                  className={`${isA4 ? 'font-medium' : ''} text-neutral-800`}
                >
                  {transaction.cashierName}
                </span>
              </div>
              <div
                className={
                  isA4
                    ? 'space-y-0.5'
                    : 'flex items-center justify-between gap-2'
                }
              >
                <span className="text-neutral-500 block">Metode Bayar</span>
                <span
                  className={`${isA4 ? 'font-medium' : ''} text-neutral-800`}
                >
                  {transaction.paymentMethod}
                </span>
              </div>
            </div>

            {/* Rincian Daftar Barang */}
            {isA4 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-xs border-collapse">
                  <thead>
                    <tr className="bg-[#134E3A] text-white">
                      <th className="text-left font-semibold px-2.5 py-2 rounded-tl-md">
                        Nama Barang
                      </th>
                      <th className="text-right font-semibold px-2 py-2">
                        Jml
                      </th>
                      <th className="text-right font-semibold px-2 py-2">
                        Harga Satuan
                      </th>
                      <th className="text-right font-semibold px-2.5 py-2 rounded-tr-md">
                        Total
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-200">
                    {transaction.items.map((item) => (
                      <tr key={`${transaction.id}_${item.productId}`}>
                        <td className="px-2.5 py-2 font-medium text-neutral-900">
                          {item.name}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-neutral-700">
                          {item.quantity}
                        </td>
                        <td className="px-2 py-2 text-right font-mono tabular-nums text-neutral-700">
                          {formatRupiah(item.price)}
                        </td>
                        <td className="px-2.5 py-2 text-right font-mono tabular-nums font-semibold text-neutral-900">
                          {formatRupiah(item.subtotal)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="space-y-2 pb-3 border-b border-dashed border-neutral-300">
                <p className="text-[11px] font-semibold text-neutral-700">
                  Rincian Barang
                </p>
                <ul className="space-y-2">
                  {transaction.items.map((item) => (
                    <li
                      key={`${transaction.id}_${item.productId}`}
                      className={isCompact58 ? 'text-[11px]' : 'text-xs'}
                    >
                      <div className="font-medium text-neutral-900 leading-snug">
                        {item.name}
                      </div>
                      <div className="flex items-center justify-between gap-2 text-neutral-600 font-mono tabular-nums mt-0.5">
                        <span>
                          {item.quantity} × {formatRupiah(item.price)}
                        </span>
                        <span className="font-semibold text-neutral-900">
                          {formatRupiah(item.subtotal)}
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Total, Diskon, Pembayaran, Kembalian */}
            <div
              className={`space-y-1.5 ${
                isCompact58 ? 'text-[11px]' : 'text-xs'
              } ${isA4 ? 'pt-2 border-t border-neutral-200 max-w-xs ml-auto' : ''}`}
            >
              {discountAmount > 0 && (
                <>
                  <div className="flex items-center justify-between text-neutral-600">
                    <span>Subtotal</span>
                    <span className="font-mono tabular-nums">
                      {formatRupiah(subtotalAmount)}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-amber-700">
                    <span>Diskon</span>
                    <span className="font-mono tabular-nums">
                      -{formatRupiah(discountAmount)}
                    </span>
                  </div>
                </>
              )}

              <div
                className={`flex items-center justify-between font-bold text-[#134E3A] pt-1 ${
                  isCompact58 ? 'text-xs' : 'text-sm'
                }`}
              >
                <span>Total Belanja</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(transaction.totalAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between text-neutral-700 pt-0.5">
                <span>Uang Pembayaran</span>
                <span className="font-mono tabular-nums font-medium">
                  {formatRupiah(transaction.paidAmount)}
                </span>
              </div>

              <div className="flex items-center justify-between text-neutral-900 font-semibold">
                <span>Uang Kembalian</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(transaction.changeAmount)}
                </span>
              </div>
            </div>

            <p className="text-center text-[11px] text-neutral-500 pt-3 border-t border-dashed border-neutral-300">
              {receipt.closingMessage || 'Terima kasih telah berbelanja.'}
            </p>
          </div>
        </div>

        {/* Tombol Tindakan: Cetak Struk, Simpan PDF, Bagikan, Lewati / Tutup */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-neutral-200 bg-white rounded-b-2xl space-y-2.5 no-print">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4 text-[#E5C16C] shrink-0" />
              <span>Cetak Struk</span>
            </button>

            <button
              type="button"
              disabled={isExportingPdf}
              onClick={() => void handleDownloadPdf()}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-[#134E3A] bg-white hover:bg-[#F5F7F6] disabled:opacity-60 text-[#134E3A] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isExportingPdf ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Download className="w-4 h-4 text-[#C89B3C] shrink-0" />
              )}
              <span>Simpan PDF</span>
            </button>

            <button
              type="button"
              disabled={isSharing}
              onClick={() => void handleShare()}
              className="min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] disabled:opacity-60 text-neutral-800 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {isSharing ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <Share2 className="w-4 h-4 text-[#134E3A] shrink-0" />
              )}
              <span>Bagikan</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#F5F7F6] hover:bg-neutral-200/70 text-neutral-700 text-sm font-semibold inline-flex items-center justify-center transition-colors cursor-pointer"
          >
            {primaryActionLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
