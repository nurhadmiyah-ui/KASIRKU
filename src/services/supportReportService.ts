import {
  SupportReport,
  SupportReportStatus,
  CreateSupportReportInput,
} from '../types/support';
import { AuthUser } from '../types/auth';

export const SUPPORT_REPORTS_STORAGE_KEY = 'kasirku_support_reports_v1';
export const SUPPORT_REPORTS_UPDATED_EVENT = 'kasirku:support-reports-updated';

function hasWindow(): boolean {
  return (
    typeof window !== 'undefined' && typeof window.localStorage !== 'undefined'
  );
}

function generateTicketNumber(existingCount: number): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const seq = String(existingCount + 1).padStart(3, '0');
  const rand = Math.floor(10 + Math.random() * 89);
  return `BANTU-${y}${m}${d}-${seq}${rand}`;
}

function normalizeReport(raw: unknown): SupportReport | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<SupportReport>;
  if (!r.id || !r.storeId || !r.description) return null;

  const status: SupportReportStatus =
    r.status === 'diperiksa' || r.status === 'selesai' ? r.status : 'menunggu';

  return {
    id: String(r.id),
    ticketNumber: r.ticketNumber ? String(r.ticketNumber) : `BANTU-${r.id.slice(-6)}`,
    storeId: String(r.storeId),
    storeName: r.storeName ? String(r.storeName) : 'Toko',
    reporterUserId: r.reporterUserId ? String(r.reporterUserId) : '',
    reporterName: r.reporterName ? String(r.reporterName) : 'Pengguna',
    reporterEmail: r.reporterEmail ? String(r.reporterEmail) : '-',
    appSection: r.appSection ? String(r.appSection) : 'Lainnya',
    description: String(r.description),
    errorMessage: r.errorMessage ? String(r.errorMessage) : '',
    screenshotDataUrl:
      typeof r.screenshotDataUrl === 'string' ? r.screenshotDataUrl : '',
    status,
    createdAt: r.createdAt ? String(r.createdAt) : new Date().toISOString(),
    updatedAt: r.updatedAt ? String(r.updatedAt) : new Date().toISOString(),
  };
}

export function loadAllSupportReports(): SupportReport[] {
  if (!hasWindow()) return [];
  try {
    const raw = window.localStorage.getItem(SUPPORT_REPORTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(normalizeReport)
      .filter((item): item is SupportReport => item !== null)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  } catch {
    return [];
  }
}

function saveAllSupportReports(reports: SupportReport[]): boolean {
  if (!hasWindow()) return false;
  try {
    window.localStorage.setItem(
      SUPPORT_REPORTS_STORAGE_KEY,
      JSON.stringify(reports)
    );
    window.dispatchEvent(new CustomEvent(SUPPORT_REPORTS_UPDATED_EVENT));
    return true;
  } catch {
    return false;
  }
}

export function loadSupportReportsForStore(storeId: string): SupportReport[] {
  if (!storeId) return [];
  return loadAllSupportReports().filter((item) => item.storeId === storeId);
}

export interface SupportReportMutationResult {
  ok: boolean;
  error?: string;
  report?: SupportReport;
  reports?: SupportReport[];
}

export function createSupportReport(
  actor: AuthUser,
  input: CreateSupportReportInput
): SupportReportMutationResult {
  const reporterName = input.reporterName.trim();
  const reporterEmail = input.reporterEmail.trim().toLowerCase();
  const appSection = input.appSection.trim() || 'Lainnya';
  const description = input.description.trim();
  const errorMessage = (input.errorMessage || '').trim();

  if (reporterName.length < 2) {
    return { ok: false, error: 'Nama pengguna wajib diisi minimal 2 karakter.' };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) {
    return { ok: false, error: 'Format email pengguna belum valid.' };
  }
  if (description.length < 10) {
    return {
      ok: false,
      error: 'Penjelasan masalah wajib diisi minimal 10 karakter agar mudah ditangani.',
    };
  }

  const all = loadAllSupportReports();
  const now = new Date().toISOString();
  const newReport: SupportReport = {
    id: `rpt_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    ticketNumber: generateTicketNumber(all.length),
    storeId: actor.storeId,
    storeName: actor.storeName,
    reporterUserId: actor.uid,
    reporterName,
    reporterEmail,
    appSection,
    description,
    errorMessage,
    screenshotDataUrl: input.screenshotDataUrl || '',
    status: 'menunggu',
    createdAt: now,
    updatedAt: now,
  };

  const nextAll = [newReport, ...all];
  const saved = saveAllSupportReports(nextAll);
  if (!saved) {
    return {
      ok: false,
      error:
        'Gagal menyimpan laporan ke penyimpanan perangkat. Coba perkecil ukuran screenshot lalu kirim kembali.',
    };
  }

  return {
    ok: true,
    report: newReport,
    reports: nextAll.filter((item) => item.storeId === actor.storeId),
  };
}

export function updateSupportReportStatus(
  actor: AuthUser,
  reportId: string,
  nextStatus: SupportReportStatus
): SupportReportMutationResult {
  const canUpdate =
    actor.role === 'Pemilik Toko' || actor.role === 'Admin';
  if (!canUpdate) {
    return {
      ok: false,
      error: 'Hanya Owner atau Admin yang dapat memperbarui status laporan toko.',
    };
  }

  const all = loadAllSupportReports();
  const target = all.find((item) => item.id === reportId);
  if (!target) {
    return { ok: false, error: 'Laporan kendala tidak ditemukan.' };
  }
  if (target.storeId !== actor.storeId) {
    return {
      ok: false,
      error: 'Akses ditolak. Laporan bukan milik toko Anda.',
    };
  }

  const updated: SupportReport = {
    ...target,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };
  const nextAll = all.map((item) => (item.id === target.id ? updated : item));
  const saved = saveAllSupportReports(nextAll);
  if (!saved) {
    return { ok: false, error: 'Gagal memperbarui status laporan.' };
  }

  return {
    ok: true,
    report: updated,
    reports: nextAll.filter((item) => item.storeId === actor.storeId),
  };
}

export function formatSupportDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}
