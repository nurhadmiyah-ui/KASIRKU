import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  HelpCircle,
  Lightbulb,
  LogIn,
  Package,
  Search,
  ShoppingCart,
  Wallet,
  X,
} from 'lucide-react';
import {
  FAQ_HELP_ITEMS,
  FaqHelpItem,
  GUIDE_SECTIONS,
  GuideSection,
  GuideSectionId,
  GuideStepItem,
  MENU_AVAILABILITY_LIST,
  MenuAvailabilityItem,
} from '../data/userGuideData';
import { NavItemId } from '../types/navigation';

interface UserGuidePageProps {
  onSelectNav: (id: NavItemId) => void;
}

type GuideTabFilter = 'semua' | GuideSectionId;

const FILTER_TABS: { id: GuideTabFilter; label: string }[] = [
  { id: 'semua', label: 'Semua' },
  { id: 'awal', label: 'Panduan Awal' },
  { id: 'produk', label: 'Produk' },
  { id: 'stok', label: 'Stok Barang' },
  { id: 'kasir', label: 'Kasir' },
  { id: 'keuangan', label: 'Keuangan' },
  { id: 'laporan', label: 'Laporan' },
  { id: 'bantuan', label: 'Pusat Bantuan' },
];

interface WorkflowNode {
  step: string;
  label: string;
  detail: string;
  navId?: NavItemId;
  icon: React.ComponentType<{ className?: string }>;
}

const WORKFLOW_NODES: WorkflowNode[] = [
  {
    step: '01',
    label: 'Masuk Akun',
    detail: 'Login kasir / admin',
    navId: 'dashboard',
    icon: LogIn,
  },
  {
    step: '02',
    label: 'Produk & Stok',
    detail: 'Isi barang & persediaan',
    navId: 'produk',
    icon: Package,
  },
  {
    step: '03',
    label: 'Transaksi Kasir',
    detail: 'Bayar & cetak struk',
    navId: 'kasir',
    icon: ShoppingCart,
  },
  {
    step: '04',
    label: 'Laporan Penjualan',
    detail: 'Cek omzet & ekspor',
    navId: 'laporan',
    icon: BarChart3,
  },
  {
    step: '05',
    label: 'Keuangan Usaha',
    detail: 'Pantau kas & laba',
    navId: 'keuangan',
    icon: Wallet,
  },
];

function matchesQuery(textParts: string[], normalizedQuery: string): boolean {
  if (!normalizedQuery) return true;
  const combined = textParts.join(' ').toLowerCase();
  const tokens = normalizedQuery.split(/\s+/).filter(Boolean);
  return tokens.every((token) => combined.includes(token));
}

function filterSectionItems(
  section: GuideSection,
  normalizedQuery: string
): GuideStepItem[] {
  if (!normalizedQuery) return section.items;

  const sectionMatched = matchesQuery(
    [section.title, section.subtitle, ...section.keywords],
    normalizedQuery
  );

  const matchedItems = section.items.filter((item) =>
    matchesQuery(
      [
        section.title,
        ...section.keywords,
        item.title,
        item.summary,
        ...item.steps,
        item.tip ?? '',
      ],
      normalizedQuery
    )
  );

  if (matchedItems.length > 0) {
    return matchedItems;
  }

  return sectionMatched ? section.items : [];
}

function filterMenuAvailability(
  items: MenuAvailabilityItem[],
  normalizedQuery: string
): MenuAvailabilityItem[] {
  if (!normalizedQuery) return items;
  return items.filter((item) =>
    matchesQuery(
      [
        item.name,
        item.summary,
        item.available ? 'tersedia aktif siap' : 'belum tersedia',
      ],
      normalizedQuery
    )
  );
}

function filterFaqItems(
  items: FaqHelpItem[],
  normalizedQuery: string
): FaqHelpItem[] {
  if (!normalizedQuery) return items;
  return items.filter((item) =>
    matchesQuery(
      [
        item.category,
        item.question,
        item.answer,
        ...item.solutionSteps,
        ...item.keywords,
      ],
      normalizedQuery
    )
  );
}

export function UserGuidePage({ onSelectNav }: UserGuidePageProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<GuideTabFilter>('semua');
  const [expandedFaqIds, setExpandedFaqIds] = useState<Record<string, boolean>>({
    'faq-habis-kasir': true,
  });

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredSections = useMemo(() => {
    return GUIDE_SECTIONS.filter(
      (section) => activeTab === 'semua' || activeTab === section.id
    )
      .map((section) => ({
        section,
        items: filterSectionItems(section, normalizedQuery),
      }))
      .filter(({ items }) => items.length > 0);
  }, [activeTab, normalizedQuery]);

  const showMenuAvailabilitySection = useMemo(() => {
    if (activeTab !== 'semua' && activeTab !== 'awal') return false;
    return filterMenuAvailability(MENU_AVAILABILITY_LIST, normalizedQuery).length > 0;
  }, [activeTab, normalizedQuery]);

  const filteredMenus = useMemo(
    () => filterMenuAvailability(MENU_AVAILABILITY_LIST, normalizedQuery),
    [normalizedQuery]
  );

  const filteredFaqs = useMemo(() => {
    if (activeTab !== 'semua' && activeTab !== 'bantuan') return [];
    return filterFaqItems(FAQ_HELP_ITEMS, normalizedQuery);
  }, [activeTab, normalizedQuery]);

  const totalMatches =
    filteredSections.reduce((sum, entry) => sum + entry.items.length, 0) +
    filteredFaqs.length +
    (showMenuAvailabilitySection && normalizedQuery ? filteredMenus.length : 0);

  const hasAnyResult =
    filteredSections.length > 0 ||
    filteredFaqs.length > 0 ||
    showMenuAvailabilitySection;

  const toggleFaq = (faqId: string) => {
    setExpandedFaqIds((prev) => ({
      ...prev,
      [faqId]: !prev[faqId],
    }));
  };

  const resetFilters = () => {
    setSearchQuery('');
    setActiveTab('semua');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Header Utama Panduan */}
      <section className="rounded-2xl bg-[#134E3A] text-white p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#E5C16C] uppercase tracking-wide">
              <BookOpen className="w-4 h-4" />
              <span>Dokumentasi Resmi Aplikasi</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-snug [text-wrap:balance]">
              Panduan Penggunaan KASIRKU
            </h2>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              Pelajari cara memakai seluruh fitur aktif mulai dari masuk akun,
              pengaturan barang, stok, kasir, keuangan, hingga ekspor laporan.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onSelectNav('kasir')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-[#C89B3C] hover:bg-[#B88D30] text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <span>Mulai Transaksi</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('bantuan')}
              className="min-h-[44px] px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm inline-flex items-center gap-2 transition-colors cursor-pointer"
            >
              <HelpCircle className="w-4 h-4 text-[#E5C16C]" />
              <span>Pusat Bantuan</span>
            </button>
          </div>
        </div>

        {/* Diagram Alur Kerja Singkat */}
        <div
          aria-label="Alur Kerja Penggunaan KASIRKU"
          className="pt-2 border-t border-white/15"
        >
          <p className="text-xs font-medium text-white/75 mb-3">
            Alur Penggunaan Harian (Klik langkah untuk membuka halaman):
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
            {WORKFLOW_NODES.map((node) => {
              const Icon = node.icon;
              return (
                <button
                  key={node.step}
                  type="button"
                  onClick={() => {
                    if (node.navId) onSelectNav(node.navId);
                  }}
                  className="text-left rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 p-3.5 transition-colors cursor-pointer flex items-start gap-3 min-h-[44px]"
                >
                  <div className="w-9 h-9 rounded-lg bg-[#C89B3C]/20 border border-[#C89B3C]/40 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4 text-[#E5C16C]" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[11px] font-mono text-[#E5C16C] tabular-nums">
                      Langkah {node.step}
                    </p>
                    <p className="text-sm font-semibold text-white truncate">
                      {node.label}
                    </p>
                    <p className="text-xs text-white/75 leading-snug mt-0.5">
                      {node.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Panel Pencarian & Filter Topik */}
      <section
        aria-label="Pencarian dan Filter Panduan"
        className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Cari nama menu, fitur, atau kendala (misal: stok keluar, struk, saldo)..."
              aria-label="Cari panduan penggunaan"
              className="w-full min-h-[46px] pl-10 pr-10 py-2.5 rounded-xl border border-neutral-300 bg-[#F5F7F6] focus:bg-white focus:border-[#134E3A] focus:outline-none text-sm text-neutral-900 placeholder:text-neutral-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Bersihkan kata kunci"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-8 h-8 rounded-lg hover:bg-neutral-200/70 flex items-center justify-center text-neutral-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {(searchQuery || activeTab !== 'semua') && (
            <button
              type="button"
              onClick={resetFilters}
              className="min-h-[46px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-700 whitespace-nowrap cursor-pointer"
            >
              Reset Filter
            </button>
          )}
        </div>

        {/* Tab Navigasi Topik */}
        <div
          role="tablist"
          aria-label="Kategori Panduan"
          className="flex flex-wrap gap-2"
        >
          {FILTER_TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                  isActive
                    ? 'bg-[#134E3A] text-white'
                    : 'bg-[#F5F7F6] text-neutral-700 hover:bg-neutral-200/70'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {normalizedQuery && (
          <p className="text-xs text-neutral-600 tabular-nums">
            Menampilkan {totalMatches} hasil cocok untuk kata kunci{' '}
            <span className="font-semibold text-[#134E3A]">"{searchQuery.trim()}"</span>.
          </p>
        )}
      </section>

      {/* Kondisi Pencarian Kosong */}
      {!hasAnyResult && (
        <section className="rounded-2xl bg-white border border-neutral-200 p-8 text-center space-y-3">
          <div className="w-12 h-12 rounded-xl bg-[#F5F7F6] border border-neutral-200 flex items-center justify-center mx-auto text-neutral-500">
            <Compass className="w-6 h-6" />
          </div>
          <h3 className="font-display text-lg font-bold text-neutral-900">
            Topik Panduan Tidak Ditemukan
          </h3>
          <p className="text-sm text-neutral-600 max-w-md mx-auto">
            Coba gunakan kata kunci lain seperti kasir, stok masuk, struk, laporan,
            atau buka seluruh topik panduan.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0F3F2E] text-white text-sm font-semibold cursor-pointer"
          >
            Tampilkan Semua Panduan
          </button>
        </section>
      )}

      {/* Bagian Panduan Step-by-Step */}
      {filteredSections.map(({ section, items }) => (
        <React.Fragment key={section.id}>
          <section
            aria-labelledby={`guide-heading-${section.id}`}
            className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
          >
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-neutral-200">
              <div className="space-y-1">
                <h3
                  id={`guide-heading-${section.id}`}
                  className="font-display text-xl font-bold text-[#134E3A]"
                >
                  {section.title}
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  {section.subtitle}
                </p>
              </div>

              {section.targetNav && section.targetNavLabel && (
                <button
                  type="button"
                  onClick={() => onSelectNav(section.targetNav!)}
                  className="min-h-[44px] px-4 py-2 rounded-xl border border-[#134E3A]/30 bg-[#134E3A]/5 hover:bg-[#134E3A] text-[#134E3A] hover:text-white text-sm font-semibold inline-flex items-center gap-2 transition-colors self-start sm:self-center shrink-0 cursor-pointer"
                >
                  <span>{section.targetNavLabel}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {items.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-neutral-200 bg-[#F5F7F6]/60 p-4 sm:p-5 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div>
                      <h4 className="font-display text-base font-bold text-neutral-900">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-neutral-600 mt-1 leading-relaxed">
                        {item.summary}
                      </p>
                    </div>

                    <ol className="space-y-2.5">
                      {item.steps.map((stepText, idx) => (
                        <li key={idx} className="flex items-start gap-3">
                          <span className="w-6 h-6 rounded-lg bg-[#134E3A] text-white font-mono text-xs font-semibold flex items-center justify-center shrink-0 mt-0.5 tabular-nums">
                            {idx + 1}
                          </span>
                          <span className="text-sm text-neutral-800 leading-relaxed">
                            {stepText}
                          </span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  {item.tip && (
                    <div className="rounded-xl bg-[#FDF9EE] border border-[#C89B3C]/35 p-3 flex items-start gap-2.5">
                      <Lightbulb className="w-4 h-4 text-[#A67C22] shrink-0 mt-0.5" />
                      <p className="text-xs text-neutral-800 leading-relaxed">
                        <span className="font-semibold text-[#8A6518]">Catatan: </span>
                        {item.tip}
                      </p>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>

          {/* Status Ketersediaan Menu ditempatkan tepat setelah Panduan Awal */}
          {section.id === 'awal' && showMenuAvailabilitySection && (
            <section
              aria-label="Status Ketersediaan Menu Aplikasi"
              className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 border-b border-neutral-200">
                <div>
                  <h3 className="font-display text-lg font-bold text-neutral-900">
                    Status Ketersediaan Setiap Menu
                  </h3>
                  <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
                    Daftar fungsi aktif saat ini pada seluruh menu aplikasi KASIRKU.
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1.5 text-[#134E3A]">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      Tersedia (
                      {MENU_AVAILABILITY_LIST.filter((m) => m.available).length} Menu)
                    </span>
                  </span>
                  {MENU_AVAILABILITY_LIST.some((m) => !m.available) && (
                    <span className="inline-flex items-center gap-1.5 text-[#A67C22]">
                      <Clock className="w-4 h-4" />
                      <span>
                        Belum Tersedia (
                        {MENU_AVAILABILITY_LIST.filter((m) => !m.available).length} Menu)
                      </span>
                    </span>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {filteredMenus.map((menu) => (
                  <div
                    key={menu.navId}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                      menu.available
                        ? 'border-neutral-200 bg-white'
                        : 'border-[#C89B3C]/40 bg-[#FDF9EE]/60'
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-sm font-bold text-neutral-900">
                          {menu.name}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg text-[11px] font-semibold ${
                            menu.available
                              ? 'bg-[#134E3A]/10 text-[#134E3A]'
                              : 'bg-[#C89B3C]/20 text-[#8A6518]'
                          }`}
                        >
                          {menu.available ? (
                            <>
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              <span>Tersedia</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-3.5 h-3.5" />
                              <span>Belum Tersedia</span>
                            </>
                          )}
                        </span>
                      </div>
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {menu.summary}
                      </p>
                    </div>

                    {menu.available && menu.navId !== 'panduan' && (
                      <button
                        type="button"
                        onClick={() => onSelectNav(menu.navId)}
                        className="text-xs font-semibold text-[#134E3A] hover:underline inline-flex items-center gap-1 self-start cursor-pointer min-h-[36px]"
                      >
                        <span>Buka Halaman {menu.name}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </React.Fragment>
      ))}

      {/* Jika pengguna mengetik query yang cocok ke Status Menu tetapi tidak ke item Panduan Awal */}
      {filteredSections.every((entry) => entry.section.id !== 'awal') &&
        showMenuAvailabilitySection && (
          <section
            aria-label="Status Ketersediaan Menu Aplikasi"
            className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4"
          >
            <h3 className="font-display text-lg font-bold text-neutral-900">
              Status Ketersediaan Menu Terkait
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredMenus.map((menu) => (
                <div
                  key={menu.navId}
                  className={`rounded-xl border p-4 space-y-2 ${
                    menu.available
                      ? 'border-neutral-200 bg-white'
                      : 'border-[#C89B3C]/40 bg-[#FDF9EE]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-sm font-bold text-neutral-900">
                      {menu.name}
                    </span>
                    <span
                      className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-lg ${
                        menu.available
                          ? 'bg-[#134E3A]/10 text-[#134E3A]'
                          : 'bg-[#C89B3C]/20 text-[#8A6518]'
                      }`}
                    >
                      {menu.available ? 'Tersedia' : 'Belum Tersedia'}
                    </span>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {menu.summary}
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

      {/* Bagian 7: Pusat Bantuan & FAQ */}
      {filteredFaqs.length > 0 && (
        <section
          aria-labelledby="guide-heading-bantuan"
          className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-neutral-200">
            <div>
              <h3
                id="guide-heading-bantuan"
                className="font-display text-xl font-bold text-[#134E3A]"
              >
                7. Pusat Bantuan & Solusi Masalah
              </h3>
              <p className="text-sm text-neutral-600 mt-1">
                Pertanyaan umum beserta langkah penyelesaian cepat saat menemui kendala.
              </p>
            </div>
            <span className="text-xs font-semibold text-neutral-500 tabular-nums">
              {filteredFaqs.length} Topik Bantuan
            </span>
          </div>

          <div className="space-y-3">
            {filteredFaqs.map((faq) => {
              const isOpen = Boolean(expandedFaqIds[faq.id]) || Boolean(normalizedQuery);
              return (
                <div
                  key={faq.id}
                  className="rounded-xl border border-neutral-200 overflow-hidden bg-white"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(faq.id)}
                    className="w-full min-h-[52px] px-4 py-3.5 text-left flex items-center justify-between gap-3 hover:bg-[#F5F7F6] transition-colors cursor-pointer"
                  >
                    <div className="space-y-1 min-w-0">
                      <span className="inline-block text-[11px] font-semibold text-[#A67C22] uppercase tracking-wide">
                        {faq.category}
                      </span>
                      <p className="font-display text-sm sm:text-base font-bold text-neutral-900">
                        {faq.question}
                      </p>
                    </div>
                    <span className="w-8 h-8 rounded-lg bg-[#F5F7F6] border border-neutral-200 flex items-center justify-center shrink-0 text-neutral-600">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="px-4 pb-4 pt-2 border-t border-neutral-200 bg-[#F5F7F6]/60 space-y-3">
                      <p className="text-sm text-neutral-700 leading-relaxed">
                        {faq.answer}
                      </p>

                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#134E3A]">
                          Langkah Penyelesaian:
                        </p>
                        <ol className="space-y-1.5">
                          {faq.solutionSteps.map((stepText, idx) => (
                            <li
                              key={idx}
                              className="flex items-start gap-2.5 text-xs sm:text-sm text-neutral-800 leading-relaxed"
                            >
                              <span className="font-mono font-semibold text-[#134E3A] tabular-nums">
                                {idx + 1}.
                              </span>
                              <span>{stepText}</span>
                            </li>
                          ))}
                        </ol>
                      </div>

                      {faq.relatedNav && (
                        <button
                          type="button"
                          onClick={() => onSelectNav(faq.relatedNav!)}
                          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0F3F2E] text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>Buka Menu Terkait</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
