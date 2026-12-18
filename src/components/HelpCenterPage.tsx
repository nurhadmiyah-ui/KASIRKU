import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  HelpCircle,
  Image as ImageIcon,
  Mail,
  MessageSquarePlus,
  Phone,
  Search,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  HELP_TROUBLESHOOTING_ITEMS,
  HELP_USAGE_GUIDES,
  SUPPORT_CONTACT_INFO,
} from '../data/helpCenterData';
import { compressImageFileToDataUrl } from '../services/settingsService';
import {
  createSupportReport,
  formatSupportDateTime,
  loadSupportReportsForStore,
  SUPPORT_REPORTS_UPDATED_EVENT,
  updateSupportReportStatus,
} from '../services/supportReportService';
import { AuthUser } from '../types/auth';
import {
  APP_PROBLEM_SECTIONS,
  HELP_CATEGORIES,
  HelpCategory,
  SUPPORT_STATUS_LABELS,
  SupportReport,
  SupportReportStatus,
  TroubleshootingItem,
  UsageGuideItem,
} from '../types/support';

interface HelpCenterPageProps {
  user: AuthUser;
}

type HelpTabId = 'kendala' | 'panduan' | 'laporan' | 'kontak';

function getStatusBadgeStyle(status: SupportReportStatus): string {
  switch (status) {
    case 'menunggu':
      return 'bg-amber-50 text-amber-800 border-amber-200';
    case 'diperiksa':
      return 'bg-blue-50 text-blue-800 border-blue-200';
    case 'selesai':
      return 'bg-[#ECFDF5] text-[#134E3A] border-[#134E3A]/25';
  }
}

export function HelpCenterPage({ user }: HelpCenterPageProps) {
  const [activeTab, setActiveTab] = useState<HelpTabId>('kendala');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'semua' | HelpCategory>('semua');
  const [openGuideId, setOpenGuideId] = useState<string | null>(HELP_USAGE_GUIDES[0]?.id ?? null);
  const [openTroubleId, setOpenTroubleId] = useState<string | null>(
    HELP_TROUBLESHOOTING_ITEMS[0]?.id ?? null
  );

  // Laporan kendala
  const [reports, setReports] = useState<SupportReport[]>(() =>
    loadSupportReportsForStore(user.storeId)
  );
  const [isReportModalOpen, setIsReportModalOpen] = useState(false);
  const [reporterName, setReporterName] = useState(user.displayName);
  const [reporterEmail, setReporterEmail] = useState(user.email);
  const [appSection, setAppSection] = useState(APP_PROBLEM_SECTIONS[0]);
  const [description, setDescription] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [screenshotDataUrl, setScreenshotDataUrl] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [lightboxImage, setLightboxImage] = useState<string | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  const canManageReportStatus =
    user.role === 'Pemilik Toko' || user.role === 'Admin';

  useEffect(() => {
    setReports(loadSupportReportsForStore(user.storeId));
    const handleSync = () => {
      setReports(loadSupportReportsForStore(user.storeId));
    };
    window.addEventListener(SUPPORT_REPORTS_UPDATED_EVENT, handleSync);
    return () =>
      window.removeEventListener(SUPPORT_REPORTS_UPDATED_EVENT, handleSync);
  }, [user.storeId]);

  useEffect(() => {
    setReporterName(user.displayName);
    setReporterEmail(user.email);
  }, [user.displayName, user.email]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredGuides = useMemo(() => {
    return HELP_USAGE_GUIDES.filter((item) => {
      if (selectedCategory !== 'semua' && item.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const hay = [
        item.title,
        item.category,
        item.summary,
        ...item.steps,
        ...(item.troubleshootingTips ?? []).flatMap((tip) => [
          tip.issue,
          tip.solution,
        ]),
        ...item.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [normalizedQuery, selectedCategory]);

  const filteredTroubleshooting = useMemo(() => {
    return HELP_TROUBLESHOOTING_ITEMS.filter((item) => {
      if (selectedCategory !== 'semua' && item.category !== selectedCategory) {
        return false;
      }
      if (!normalizedQuery) return true;
      const hay = [
        item.title,
        item.category,
        item.summary,
        ...item.causes,
        ...item.steps,
        item.dataWarning,
        ...item.keywords,
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(normalizedQuery);
    });
  }, [normalizedQuery, selectedCategory]);

  const groupedGuides = useMemo(() => {
    const map = new Map<HelpCategory, UsageGuideItem[]>();
    filteredGuides.forEach((item) => {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    });
    return Array.from(map.entries());
  }, [filteredGuides]);

  const groupedTroubleshooting = useMemo(() => {
    const map = new Map<HelpCategory, TroubleshootingItem[]>();
    filteredTroubleshooting.forEach((item) => {
      const list = map.get(item.category) ?? [];
      list.push(item);
      map.set(item.category, list);
    });
    return Array.from(map.entries());
  }, [filteredTroubleshooting]);

  const hasActiveFilter =
    searchQuery.trim() !== '' || selectedCategory !== 'semua';

  const clearFilters = () => {
    setSearchQuery('');
    setSelectedCategory('semua');
  };

  const openReportForm = (presetSection?: string) => {
    setReporterName(user.displayName);
    setReporterEmail(user.email);
    setAppSection(
      presetSection && APP_PROBLEM_SECTIONS.includes(presetSection)
        ? presetSection
        : APP_PROBLEM_SECTIONS[0]
    );
    setDescription('');
    setErrorMessage('');
    setScreenshotDataUrl('');
    setFormError(null);
    setIsReportModalOpen(true);
  };

  const handleScreenshotUpload = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormError(null);
    try {
      const compressed = await compressImageFileToDataUrl(file, 720);
      setScreenshotDataUrl(compressed);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Gagal membaca berkas screenshot.'
      );
    } finally {
      e.target.value = '';
    }
  };

  const handleSubmitReport = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);

    const res = createSupportReport(user, {
      reporterName,
      reporterEmail,
      appSection,
      description,
      errorMessage,
      screenshotDataUrl,
    });

    if (!res.ok || !res.report) {
      setFormError(res.error ?? 'Laporan gagal dikirim. Silakan coba kembali.');
      return;
    }

    if (res.reports) {
      setReports(res.reports);
    }
    setIsReportModalOpen(false);
    setActiveTab('laporan');
    setFeedback({
      type: 'success',
      message: `Laporan kendala berhasil dikirim dengan nomor tiket ${res.report.ticketNumber}.`,
    });
  };

  const handleStatusChange = (
    reportId: string,
    nextStatus: SupportReportStatus
  ) => {
    const res = updateSupportReportStatus(user, reportId, nextStatus);
    if (!res.ok) {
      setFeedback({
        type: 'error',
        message: res.error ?? 'Gagal memperbarui status laporan.',
      });
      return;
    }
    if (res.reports) {
      setReports(res.reports);
    }
    setFeedback({
      type: 'success',
      message: `Status laporan diubah menjadi "${SUPPORT_STATUS_LABELS[nextStatus]}".`,
    });
  };

  const handleCopyContact = async (value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setFeedback({
        type: 'success',
        message: `${label} berhasil disalin: ${value}`,
      });
    } catch {
      setFeedback({
        type: 'error',
        message: `Tidak dapat menyalin otomatis. Silakan catat ${label}: ${value}`,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Header Pusat Bantuan */}
      <section className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-[#134E3A] text-[#E5C16C] flex items-center justify-center shrink-0">
              <HelpCircle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display text-lg sm:text-xl font-bold text-neutral-900">
                Pusat Bantuan KASIRKU
              </h3>
              <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-relaxed">
                Temukan panduan pemakaian, solusi kendala umum, atau kirim
                laporan teknis khusus toko <strong>{user.storeName}</strong>.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => openReportForm()}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4 text-[#E5C16C]" />
            <span>Laporkan Kendala</span>
          </button>
        </div>

        {/* Kolom Pencarian Bantuan */}
        <div className="space-y-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (activeTab === 'laporan' || activeTab === 'kontak') {
                  setActiveTab('kendala');
                }
              }}
              placeholder="Ketik kendala atau fitur, contoh: tidak bisa cetak, lupa sandi, stok..."
              aria-label="Cari panduan atau solusi kendala"
              className="w-full min-h-[46px] pl-10 pr-24 py-2.5 rounded-xl border border-neutral-300 bg-[#F5F7F6] focus:bg-white text-sm text-neutral-900 placeholder:text-neutral-500 focus:border-[#134E3A] focus:outline-none focus:ring-2 focus:ring-[#134E3A]/15"
            />
            {hasActiveFilter && (
              <button
                type="button"
                onClick={clearFilters}
                className="absolute right-2 top-1/2 -translate-y-1/2 min-h-[34px] px-3 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-neutral-700 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          {/* Saringan Kategori */}
          {(activeTab === 'kendala' || activeTab === 'panduan') && (
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Saring kategori bantuan">
              <button
                type="button"
                onClick={() => setSelectedCategory('semua')}
                aria-pressed={selectedCategory === 'semua'}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                  selectedCategory === 'semua'
                    ? 'bg-[#134E3A] text-white border-[#134E3A]'
                    : 'bg-white text-neutral-700 border-neutral-200 hover:bg-[#F5F7F6]'
                }`}
              >
                Semua Kategori
              </button>
              {HELP_CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    aria-pressed={active}
                    className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#134E3A] text-white border-[#134E3A]'
                        : 'bg-white text-neutral-700 border-neutral-200 hover:bg-[#F5F7F6]'
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Sub-tab Pusat Bantuan */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-neutral-200"
          role="tablist"
          aria-label="Bagian Pusat Bantuan"
        >
          {(
            [
              {
                id: 'kendala' as const,
                label: 'Solusi Kendala',
                count: filteredTroubleshooting.length,
                icon: Wrench,
              },
              {
                id: 'panduan' as const,
                label: 'Panduan',
                count: filteredGuides.length,
                icon: BookOpen,
              },
              {
                id: 'laporan' as const,
                label: 'Status Laporan',
                count: reports.length,
                icon: Clock,
              },
              {
                id: 'kontak' as const,
                label: 'Kontak',
                count: undefined,
                icon: Phone,
              },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#FDF9EE] text-[#6B4E12] border-[#C89B3C]'
                    : 'bg-[#F5F7F6] text-neutral-700 border-transparent hover:border-neutral-300'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#C89B3C]' : 'text-[#134E3A]'}`} />
                <span className="truncate">{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[11px] font-mono tabular-nums ${
                      active
                        ? 'bg-[#C89B3C]/20 text-[#6B4E12]'
                        : 'bg-white text-neutral-600'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Notifikasi Lokal */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'border-[#134E3A]/30 bg-[#ECFDF5] text-[#134E3A]'
              : 'border-red-200 bg-red-50 text-red-800'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {feedback.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 shrink-0" />
            )}
            <span className="font-medium">{feedback.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Tutup pemberitahuan"
            className="p-1 rounded-lg hover:bg-black/5 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* TAB 1: SOLUSI KENDALA */}
      {activeTab === 'kendala' && (
        <div className="space-y-5">
          {groupedTroubleshooting.length === 0 ? (
            <section className="rounded-2xl bg-white border border-neutral-200 p-8 text-center space-y-3">
              <Search className="w-8 h-8 text-neutral-400 mx-auto" />
              <p className="font-display text-base font-bold text-neutral-900">
                Solusi belum ditemukan
              </p>
              <p className="text-sm text-neutral-600 max-w-md mx-auto">
                Coba ubah kata pencarian atau laporkan langsung kendala tersebut
                agar dapat ditindaklanjuti.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 cursor-pointer"
                >
                  Hapus Pencarian
                </button>
                <button
                  type="button"
                  onClick={() => openReportForm()}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] text-white text-sm font-semibold cursor-pointer"
                >
                  Laporkan Kendala
                </button>
              </div>
            </section>
          ) : (
            groupedTroubleshooting.map(([category, items]) => (
              <section key={category} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h4 className="font-display text-sm font-bold text-[#134E3A] uppercase tracking-wide">
                    {category}
                  </h4>
                  <span className="text-xs text-neutral-500 tabular-nums">
                    {items.length} topik
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.map((item) => {
                    const isOpen = openTroubleId === item.id;
                    return (
                      <article
                        key={item.id}
                        className="rounded-2xl bg-white border border-neutral-200 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenTroubleId(isOpen ? null : item.id)
                          }
                          aria-expanded={isOpen}
                          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F5F7F6]/70 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-display text-sm sm:text-base font-bold text-neutral-900">
                              {item.title}
                            </p>
                            <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-snug">
                              {item.summary}
                            </p>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-5 h-5 text-[#134E3A] shrink-0" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-neutral-400 shrink-0" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="px-5 pb-5 pt-2 border-t border-neutral-100 space-y-4 text-sm">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="rounded-xl bg-[#F5F7F6] p-4 space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wide text-neutral-700">
                                  Kemungkinan Penyebab
                                </p>
                                <ul className="space-y-1.5 text-xs sm:text-sm text-neutral-700 list-disc pl-4 leading-relaxed">
                                  {item.causes.map((cause, idx) => (
                                    <li key={idx}>{cause}</li>
                                  ))}
                                </ul>
                              </div>

                              <div className="rounded-xl bg-[#ECFDF5]/60 border border-[#134E3A]/15 p-4 space-y-2">
                                <p className="text-xs font-bold uppercase tracking-wide text-[#134E3A]">
                                  Cara Mengatasi
                                </p>
                                <ol className="space-y-1.5 text-xs sm:text-sm text-neutral-800 list-decimal pl-4 leading-relaxed">
                                  {item.steps.map((step, idx) => (
                                    <li key={idx}>{step}</li>
                                  ))}
                                </ol>
                              </div>
                            </div>

                            <div className="rounded-xl border border-[#C89B3C]/40 bg-[#FDF9EE] px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#6B4E12]">
                              <AlertTriangle className="w-4 h-4 text-[#C89B3C] shrink-0 mt-0.5" />
                              <div>
                                <span className="font-bold">
                                  Peringatan Data:{' '}
                                </span>
                                <span>{item.dataWarning}</span>
                              </div>
                            </div>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* TAB 2: PANDUAN PENGGUNAAN */}
      {activeTab === 'panduan' && (
        <div className="space-y-5">
          {groupedGuides.length === 0 ? (
            <section className="rounded-2xl bg-white border border-neutral-200 p-8 text-center space-y-3">
              <BookOpen className="w-8 h-8 text-neutral-400 mx-auto" />
              <p className="font-display text-base font-bold text-neutral-900">
                Panduan tidak ditemukan
              </p>
              <button
                type="button"
                onClick={clearFilters}
                className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 cursor-pointer"
              >
                Tampilkan Semua Panduan
              </button>
            </section>
          ) : (
            groupedGuides.map(([category, items]) => (
              <section key={category} className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 px-1">
                  <h4 className="font-display text-sm font-bold text-[#134E3A] uppercase tracking-wide">
                    {category}
                  </h4>
                  <span className="text-xs text-neutral-500 tabular-nums">
                    {items.length} panduan
                  </span>
                </div>

                <div className="space-y-2.5">
                  {items.map((guide) => {
                    const isOpen = openGuideId === guide.id;
                    return (
                      <article
                        key={guide.id}
                        className="rounded-2xl bg-white border border-neutral-200 overflow-hidden"
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setOpenGuideId(isOpen ? null : guide.id)
                          }
                          aria-expanded={isOpen}
                          className="w-full px-5 py-4 flex items-center justify-between gap-3 text-left hover:bg-[#F5F7F6]/70 transition-colors cursor-pointer"
                        >
                          <div className="min-w-0">
                            <p className="font-display text-sm sm:text-base font-bold text-neutral-900">
                              {guide.title}
                            </p>
                            <p className="text-xs sm:text-sm text-neutral-600 mt-0.5 leading-snug">
                              {guide.summary}
                            </p>
                          </div>
                          {isOpen ? (
                            <ChevronUp className="w-5 h-5 text-[#134E3A] shrink-0" />
                          ) : (
                            <ChevronDown className="w-5 h-5 text-neutral-400 shrink-0" />
                          )}
                        </button>

                        {isOpen && (
                          <div className="px-5 pb-5 pt-3 border-t border-neutral-100 space-y-4">
                            <ol className="space-y-2 text-xs sm:text-sm text-neutral-800 list-decimal pl-5 leading-relaxed">
                              {guide.steps.map((step, idx) => (
                                <li key={idx}>{step}</li>
                              ))}
                            </ol>

                            {guide.troubleshootingTips &&
                              guide.troubleshootingTips.length > 0 && (
                                <div className="rounded-xl border border-[#C89B3C]/40 bg-[#FDF9EE] p-4 space-y-2.5">
                                  <p className="text-xs font-bold uppercase tracking-wide text-[#6B4E12] flex items-center gap-1.5">
                                    <AlertTriangle className="w-4 h-4 text-[#C89B3C] shrink-0" />
                                    <span>Jika Mengalami Kendala</span>
                                  </p>
                                  <div className="space-y-2.5">
                                    {guide.troubleshootingTips.map((tip, idx) => (
                                      <div
                                        key={idx}
                                        className="text-xs sm:text-sm leading-relaxed"
                                      >
                                        <p className="font-semibold text-[#6B4E12]">
                                          {tip.issue}
                                        </p>
                                        <p className="text-neutral-700 mt-0.5">
                                          {tip.solution}
                                        </p>
                                      </div>
                                    ))}
                                  </div>
                                </div>
                              )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            ))
          )}
        </div>
      )}

      {/* TAB 3: STATUS LAPORAN */}
      {activeTab === 'laporan' && (
        <section className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-neutral-200">
            <div>
              <h4 className="font-display text-base sm:text-lg font-bold text-neutral-900">
                Riwayat &amp; Status Laporan Kendala
              </h4>
              <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                Menampilkan laporan khusus toko{' '}
                <strong className="font-semibold text-neutral-800">
                  {user.storeName}
                </strong>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => openReportForm()}
              className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 shrink-0 cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4 text-[#E5C16C]" />
              <span>Kirim Laporan Baru</span>
            </button>
          </div>

          {reports.length === 0 ? (
            <div className="rounded-xl bg-[#F5F7F6] border border-dashed border-neutral-300 p-8 text-center space-y-2.5">
              <Clock className="w-8 h-8 text-neutral-400 mx-auto" />
              <p className="font-display text-sm sm:text-base font-bold text-neutral-900">
                Belum ada laporan terkirim
              </p>
              <p className="text-xs sm:text-sm text-neutral-600 max-w-md mx-auto">
                Jika menemukan gangguan atau tampilan error, tekan Laporkan
                Kendala agar perkembangannya dapat dipantau pada daftar ini.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((report) => (
                <article
                  key={report.id}
                  className="rounded-xl border border-neutral-200 bg-[#F5F7F6]/60 p-4 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#134E3A]">
                          {report.ticketNumber}
                        </span>
                        <span className="text-xs text-neutral-400">·</span>
                        <span className="text-xs font-medium text-neutral-700">
                          {report.appSection}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-500">
                        {report.reporterName} ({report.reporterEmail}) ·{' '}
                        <span className="tabular-nums">
                          {formatSupportDateTime(report.createdAt)}
                        </span>
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`px-2.5 py-1 rounded-lg border text-xs font-semibold ${getStatusBadgeStyle(
                          report.status
                        )}`}
                      >
                        {SUPPORT_STATUS_LABELS[report.status]}
                      </span>

                      {canManageReportStatus && (
                        <select
                          aria-label={`Ubah status tiket ${report.ticketNumber}`}
                          value={report.status}
                          onChange={(e) =>
                            handleStatusChange(
                              report.id,
                              e.target.value as SupportReportStatus
                            )
                          }
                          className="min-h-[34px] px-2.5 py-1 rounded-lg border border-neutral-300 bg-white text-xs font-medium text-neutral-800 cursor-pointer"
                        >
                          <option value="menunggu">Menunggu ditangani</option>
                          <option value="diperiksa">Sedang diperiksa</option>
                          <option value="selesai">Selesai ditangani</option>
                        </select>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-neutral-800 leading-relaxed whitespace-pre-line">
                    {report.description}
                  </p>

                  {report.errorMessage && (
                    <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs font-mono text-red-800 break-words">
                      Pesan error: {report.errorMessage}
                    </div>
                  )}

                  {report.screenshotDataUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setLightboxImage(report.screenshotDataUrl || null)
                      }
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 text-xs font-semibold text-[#134E3A] cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#C89B3C]" />
                      <span>Lihat Bukti Screenshot</span>
                    </button>
                  )}
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: KONTAK BANTUAN */}
      {activeTab === 'kontak' && (
        <section className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5">
          <div className="pb-3 border-b border-neutral-200">
            <h4 className="font-display text-base sm:text-lg font-bold text-neutral-900">
              Kontak Pengelola Aplikasi
            </h4>
            <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
              Hubungi kami bila kendala Anda belum terjawab pada panduan atau
              solusi yang tersedia.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 p-4 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#134E3A]" />
                  <span>Email Dukungan</span>
                </p>
                <p className="font-mono text-sm font-bold text-neutral-900 break-all">
                  {SUPPORT_CONTACT_INFO.email}
                </p>
                <p className="text-xs text-neutral-600">
                  {SUPPORT_CONTACT_INFO.responseEstimate}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopyContact(
                    SUPPORT_CONTACT_INFO.email,
                    'Email dukungan'
                  )
                }
                aria-label="Salin email dukungan"
                className="min-w-[38px] min-h-[38px] rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 flex items-center justify-center text-[#134E3A] shrink-0 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 p-4 flex items-start justify-between gap-3">
              <div className="space-y-1 min-w-0">
                <p className="text-xs text-neutral-500 flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#134E3A]" />
                  <span>Nomor Layanan</span>
                </p>
                <p className="font-mono text-sm font-bold text-neutral-900">
                  {SUPPORT_CONTACT_INFO.phone}
                </p>
                <p className="text-xs text-neutral-600">
                  {SUPPORT_CONTACT_INFO.serviceHours}
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  void handleCopyContact(
                    SUPPORT_CONTACT_INFO.phone,
                    'Nomor layanan'
                  )
                }
                aria-label="Salin nomor layanan"
                className="min-w-[38px] min-h-[38px] rounded-lg bg-white border border-neutral-300 hover:bg-neutral-50 flex items-center justify-center text-[#134E3A] shrink-0 cursor-pointer"
              >
                <Copy className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#134E3A]/20 bg-[#ECFDF5]/70 px-4 py-3.5 flex items-start gap-3 text-xs sm:text-sm text-[#134E3A]">
            <ShieldCheck className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Catatan Keamanan Akun</p>
              <p className="mt-0.5 leading-relaxed">
                {SUPPORT_CONTACT_INFO.safetyNote}
              </p>
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => openReportForm()}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
            >
              <MessageSquarePlus className="w-4 h-4 text-[#E5C16C]" />
              <span>Kirim Laporan Kendala</span>
            </button>
          </div>
        </section>
      )}

      {/* MODAL FORM LAPORKAN KENDALA */}
      {isReportModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-issue-modal-title"
        >
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
            onClick={() => setIsReportModalOpen(false)}
            aria-hidden="true"
          />

          <div className="relative z-10 w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-neutral-200 shadow-xl max-h-[92vh] flex flex-col">
            <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
              <div>
                <h3
                  id="report-issue-modal-title"
                  className="font-display text-base sm:text-lg font-bold text-neutral-900"
                >
                  Laporkan Kendala
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  Laporan tersimpan khusus untuk toko {user.storeName}.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsReportModalOpen(false)}
                aria-label="Tutup formulir laporan"
                className="min-w-[38px] min-h-[38px] rounded-lg flex items-center justify-center text-neutral-400 hover:text-neutral-700 hover:bg-[#F5F7F6] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitReport}
              noValidate
              className="overflow-y-auto p-5 space-y-4"
            >
              {formError && (
                <div
                  role="alert"
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs sm:text-sm text-red-800 flex items-start gap-2"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label
                    htmlFor="report-name"
                    className="block text-xs font-medium text-neutral-800 mb-1"
                  >
                    Nama Pengguna
                  </label>
                  <input
                    id="report-name"
                    type="text"
                    required
                    value={reporterName}
                    onChange={(e) => setReporterName(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="report-email"
                    className="block text-xs font-medium text-neutral-800 mb-1"
                  >
                    Email Pengguna
                  </label>
                  <input
                    id="report-email"
                    type="email"
                    required
                    value={reporterEmail}
                    onChange={(e) => setReporterEmail(e.target.value)}
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="report-section"
                  className="block text-xs font-medium text-neutral-800 mb-1"
                >
                  Bagian Aplikasi Bermasalah
                </label>
                <select
                  id="report-section"
                  value={appSection}
                  onChange={(e) => setAppSection(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm focus:border-[#134E3A] focus:outline-none"
                >
                  {APP_PROBLEM_SECTIONS.map((sec) => (
                    <option key={sec} value={sec}>
                      {sec}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="report-description"
                  className="block text-xs font-medium text-neutral-800 mb-1"
                >
                  Penjelasan Masalah
                </label>
                <textarea
                  id="report-description"
                  rows={4}
                  required
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ceritakan kronologi singkat kendala yang Anda alami..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm focus:border-[#134E3A] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="report-error-msg"
                  className="block text-xs font-medium text-neutral-800 mb-1"
                >
                  Pesan Error (Opsional)
                </label>
                <input
                  id="report-error-msg"
                  type="text"
                  value={errorMessage}
                  onChange={(e) => setErrorMessage(e.target.value)}
                  placeholder="Salin pesan peringatan apabila muncul di layar"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 text-sm font-mono focus:border-[#134E3A] focus:outline-none"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-xs font-medium text-neutral-800">
                  Unggah Screenshot Bukti (Opsional)
                </span>
                <input
                  ref={screenshotInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleScreenshotUpload}
                  className="hidden"
                />

                {screenshotDataUrl ? (
                  <div className="rounded-xl border border-neutral-200 bg-[#F5F7F6] p-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={screenshotDataUrl}
                        alt="Pratinjau screenshot"
                        className="w-14 h-14 object-cover rounded-lg border border-neutral-300 shrink-0"
                      />
                      <p className="text-xs font-medium text-neutral-700 truncate">
                        Screenshot siap dikirim
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setScreenshotDataUrl('')}
                      className="min-h-[36px] px-3 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 inline-flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => screenshotInputRef.current?.click()}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-xl border border-dashed border-neutral-300 bg-[#F5F7F6] hover:bg-neutral-200/60 text-xs sm:text-sm font-semibold text-neutral-700 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <Upload className="w-4 h-4 text-[#134E3A]" />
                    <span>Pilih Gambar Screenshot (PNG / JPG)</span>
                  </button>
                )}
              </div>

              <div className="pt-2 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsReportModalOpen(false)}
                  className="min-h-[44px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm font-semibold text-neutral-700 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <Send className="w-4 h-4 text-[#E5C16C]" />
                  <span>Kirim Laporan</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PRATINJAU SCREENSHOT */}
      {lightboxImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxImage(null)}
        >
          <div
            className="relative max-w-3xl max-h-[88vh] bg-white rounded-2xl p-2 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxImage(null)}
              aria-label="Tutup pratinjau gambar"
              className="absolute -top-3 -right-3 w-9 h-9 rounded-full bg-white border border-neutral-300 shadow flex items-center justify-center text-neutral-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
            <img
              src={lightboxImage}
              alt="Bukti screenshot laporan"
              className="max-h-[82vh] w-auto rounded-xl object-contain"
            />
          </div>
        </div>
      )}
    </div>
  );
}
