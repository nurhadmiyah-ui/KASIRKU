import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Lock,
  Pencil,
  Plus,
  Power,
  Search,
  Shield,
  Store,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  UserX,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  canActorAddUsers,
  canActorDeleteUser,
  canActorEditUser,
  canActorToggleStatus,
  createUserAccount,
  deleteUserAccount,
  filterUsers,
  formatJoinedDate,
  loadUsersForStore,
  summarizeUsers,
  toAuthUser,
  toggleUserAccountStatus,
  updateUserAccount,
  USERS_UPDATED_EVENT,
} from '../services/userService';
import { AuthUser, UserRole } from '../types/auth';
import {
  ALL_USER_ROLES,
  ROLE_PERMISSION_SPECS,
  RoleFilterOption,
  StatusFilterOption,
  StoreUserAccount,
  UserFormInput,
} from '../types/user';
import { DeleteUserModal } from './DeleteUserModal';
import { UserFormModal } from './UserFormModal';

interface UsersPageProps {
  user: AuthUser;
}

function getRoleBadgeStyle(role: UserRole): string {
  switch (role) {
    case 'Pemilik Toko':
      return 'bg-[#134E3A] text-white border border-[#134E3A]';
    case 'Admin':
      return 'bg-[#FDF9EE] text-[#8A6518] border border-[#C89B3C]/45';
    case 'Kasir':
      return 'bg-[#ECFDF5] text-[#134E3A] border border-[#134E3A]/25';
    case 'Karyawan':
      return 'bg-[#F5F7F6] text-neutral-700 border border-neutral-300';
  }
}

export function UsersPage({ user }: UsersPageProps) {
  const { refreshSessionUser } = useAuth();

  const [storeUsers, setStoreUsers] = useState<StoreUserAccount[]>(() =>
    loadUsersForStore(user.storeId)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<RoleFilterOption>('semua');
  const [statusFilter, setStatusFilter] = useState<StatusFilterOption>('semua');

  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<StoreUserAccount | null>(null);
  const [deletingUser, setDeletingUser] = useState<StoreUserAccount | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  useEffect(() => {
    setStoreUsers(loadUsersForStore(user.storeId));
  }, [user.storeId]);

  useEffect(() => {
    const handleSync = () => {
      setStoreUsers(loadUsersForStore(user.storeId));
    };
    window.addEventListener(USERS_UPDATED_EVENT, handleSync);
    return () => window.removeEventListener(USERS_UPDATED_EVENT, handleSync);
  }, [user.storeId]);

  const summary = useMemo(() => summarizeUsers(storeUsers), [storeUsers]);

  const filteredUsers = useMemo(
    () => filterUsers(storeUsers, searchQuery, roleFilter, statusFilter),
    [storeUsers, searchQuery, roleFilter, statusFilter]
  );

  const canAdd = canActorAddUsers(user);
  const hasActiveFilter =
    searchQuery.trim() !== '' ||
    roleFilter !== 'semua' ||
    statusFilter !== 'semua';

  const handleOpenAdd = () => {
    if (!canAdd) {
      setFeedback({
        type: 'error',
        message: 'Jabatan Anda hanya memiliki akses lihat untuk daftar pengguna.',
      });
      return;
    }
    setEditingUser(null);
    setModalError(null);
    setIsFormOpen(true);
  };

  const handleOpenEdit = (target: StoreUserAccount) => {
    if (!canActorEditUser(user, target)) {
      setFeedback({
        type: 'error',
        message: 'Anda tidak memiliki hak akses untuk mengubah akun ini.',
      });
      return;
    }
    setEditingUser(target);
    setModalError(null);
    setIsFormOpen(true);
  };

  const handleSubmitForm = (input: UserFormInput) => {
    setModalError(null);

    if (editingUser) {
      const result = updateUserAccount(user, editingUser.id, input);
      if (!result.ok || !result.users) {
        setModalError(result.error ?? 'Gagal menyimpan perubahan akun.');
        return;
      }

      setStoreUsers(result.users);
      if (result.affectedUser && result.affectedUser.id === user.uid) {
        refreshSessionUser(toAuthUser(result.affectedUser));
      }
      setIsFormOpen(false);
      setEditingUser(null);
      setFeedback({
        type: 'success',
        message: `Data pengguna "${input.fullName.trim()}" berhasil diperbarui.`,
      });
    } else {
      const result = createUserAccount(user, input);
      if (!result.ok || !result.users) {
        setModalError(result.error ?? 'Gagal menambahkan pengguna baru.');
        return;
      }

      setStoreUsers(result.users);
      setIsFormOpen(false);
      setFeedback({
        type: 'success',
        message: `Akun "${input.fullName.trim()}" (${input.role}) berhasil ditambahkan dan sudah bisa dipakai untuk masuk.`,
      });
    }
  };

  const handleToggleStatus = (target: StoreUserAccount) => {
    const result = toggleUserAccountStatus(user, target.id);
    if (!result.ok || !result.users || !result.affectedUser) {
      setFeedback({
        type: 'error',
        message: result.error ?? 'Gagal memperbarui status akun.',
      });
      return;
    }

    setStoreUsers(result.users);
    setFeedback({
      type: 'success',
      message:
        result.affectedUser.status === 'aktif'
          ? `Akun "${result.affectedUser.fullName}" berhasil diaktifkan.`
          : `Akun "${result.affectedUser.fullName}" dinonaktifkan sementara.`,
    });
  };

  const handleConfirmDelete = () => {
    if (!deletingUser) return;
    const targetName = deletingUser.fullName;
    const result = deleteUserAccount(user, deletingUser.id);
    setDeletingUser(null);

    if (!result.ok || !result.users) {
      setFeedback({
        type: 'error',
        message: result.error ?? 'Gagal menghapus akun pengguna.',
      });
      return;
    }

    setStoreUsers(result.users);
    setFeedback({
      type: 'success',
      message: `Akun "${targetName}" berhasil dihapus dari toko.`,
    });
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setRoleFilter('semua');
    setStatusFilter('semua');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      {/* Header Halaman & Tombol Tambah Pengguna di Kanan Atas */}
      <section className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#134E3A] mb-1">
            <Store className="w-3.5 h-3.5 text-[#C89B3C]" />
            <span>{user.storeName}</span>
          </div>
          <h2 className="font-display text-2xl font-bold text-neutral-900">
            Manajemen Pengguna
          </h2>
          <p className="text-sm text-neutral-600 mt-1">
            Kelola akun staf, jabatan, serta status akses toko Anda dengan aman.
          </p>
        </div>

        <div className="shrink-0">
          {canAdd ? (
            <button
              type="button"
              onClick={handleOpenAdd}
              className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] active:scale-[0.99] text-white font-semibold text-sm inline-flex items-center justify-center gap-2 transition-all whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4 text-[#E5C16C]" />
              <span>Tambah Pengguna</span>
            </button>
          ) : (
            <div className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-neutral-200 text-xs font-semibold text-neutral-600 inline-flex items-center gap-2">
              <Lock className="w-3.5 h-3.5 text-[#C89B3C]" />
              <span>Mode Lihat Saja ({user.role})</span>
            </div>
          )}
        </div>
      </section>

      {/* Ringkasan Pengguna */}
      <section
        aria-label="Ringkasan Pengguna"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
      >
        <div className="rounded-2xl bg-white border border-neutral-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-neutral-500">Semua Pengguna</p>
            <p className="font-display text-2xl font-bold text-[#134E3A] mt-1 tabular-nums">
              {summary.totalUsers}
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              Akun terdaftar di toko ini
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#134E3A]/10 text-[#134E3A] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-neutral-500">Pengguna Aktif</p>
            <p className="font-display text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
              {summary.activeUsers}
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              Dapat masuk ke aplikasi
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#ECFDF5] text-[#134E3A] flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5 flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-neutral-500">Tidak Aktif</p>
            <p className="font-display text-2xl font-bold text-neutral-900 mt-1 tabular-nums">
              {summary.inactiveUsers}
            </p>
            <p className="text-xs text-neutral-600 mt-1">
              Akses login ditangguhkan
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
            <UserX className="w-5 h-5" />
          </div>
        </div>

        <div className="rounded-2xl bg-white border border-neutral-200 p-5">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <p className="text-xs font-medium text-neutral-500">
              Jumlah per Jabatan
            </p>
            <Shield className="w-4 h-4 text-[#C89B3C]" />
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            {ALL_USER_ROLES.map((roleItem) => (
              <div
                key={roleItem}
                className="flex items-center justify-between gap-1.5"
              >
                <span className="text-neutral-600 truncate">{roleItem}</span>
                <span className="font-mono font-bold text-neutral-900 tabular-nums">
                  {summary.roleCounts[roleItem]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Notifikasi Status Operasi */}
      {feedback && (
        <div
          role={feedback.type === 'error' ? 'alert' : 'status'}
          className={`rounded-xl border px-4 py-3 text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'border-[#134E3A]/25 bg-[#ECFDF5] text-[#134E3A]'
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

      {/* Kolom Pencarian & Filter */}
      <section
        aria-label="Pencarian dan Filter Pengguna"
        className="rounded-2xl bg-white border border-neutral-200 p-4 sm:p-5 space-y-3"
      >
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama lengkap atau email..."
              aria-label="Cari pengguna berdasarkan nama atau email"
              className="w-full min-h-[44px] pl-10 pr-9 py-2 rounded-xl border border-neutral-300 bg-[#F5F7F6] focus:bg-white focus:border-[#134E3A] focus:outline-none text-sm text-neutral-900 placeholder:text-neutral-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Bersihkan pencarian"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-neutral-200/70 flex items-center justify-center text-neutral-500 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-3">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as RoleFilterOption)}
              aria-label="Saring berdasarkan jabatan"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-800 focus:border-[#134E3A] focus:outline-none"
            >
              <option value="semua">Semua Jabatan</option>
              {ALL_USER_ROLES.map((roleOpt) => (
                <option key={roleOpt} value={roleOpt}>
                  {roleOpt}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as StatusFilterOption)
              }
              aria-label="Saring berdasarkan status akun"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-800 focus:border-[#134E3A] focus:outline-none"
            >
              <option value="semua">Semua Status</option>
              <option value="aktif">Aktif</option>
              <option value="nonaktif">Tidak Aktif</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={!hasActiveFilter}
              onClick={handleResetFilters}
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] disabled:opacity-50 disabled:cursor-not-allowed text-xs sm:text-sm font-semibold text-neutral-700 transition-colors cursor-pointer"
            >
              Hapus Filter
            </button>
          </div>
        </div>
      </section>

      {/* Daftar Pengguna: Tabel Desktop + Kartu Mobile */}
      <section
        aria-label="Daftar Pengguna Terdaftar"
        className="rounded-2xl bg-white border border-neutral-200 overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-neutral-200 flex items-center justify-between gap-3">
          <h3 className="font-display text-base font-bold text-neutral-900">
            Daftar Akun Pengguna
          </h3>
          <span className="text-xs font-medium text-neutral-500 tabular-nums">
            Menampilkan {filteredUsers.length} dari {storeUsers.length} akun
          </span>
        </div>

        {filteredUsers.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <div className="w-12 h-12 rounded-xl bg-[#F5F7F6] border border-neutral-200 flex items-center justify-center mx-auto text-neutral-400">
              <UserPlus className="w-6 h-6" />
            </div>
            <p className="font-display text-base font-bold text-neutral-900">
              Belum ada data pengguna
            </p>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">
              {hasActiveFilter
                ? 'Tidak ditemukan akun yang cocok dengan pencarian atau penyaring aktif.'
                : 'Silakan tambahkan pengguna baru untuk memberikan akses ke toko Anda.'}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="min-h-[42px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs sm:text-sm font-semibold text-neutral-700 cursor-pointer"
                >
                  Hapus Pencarian &amp; Filter
                </button>
              )}
              {canAdd && !hasActiveFilter && (
                <button
                  type="button"
                  onClick={handleOpenAdd}
                  className="min-h-[42px] px-4 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-xs sm:text-sm font-semibold cursor-pointer"
                >
                  Tambah Pengguna
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            {/* Tabel Desktop & Tablet */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#F5F7F6] border-b border-neutral-200 text-xs font-semibold text-neutral-600">
                    <th className="py-3.5 px-4 w-12 text-center">No</th>
                    <th className="py-3.5 px-4">Nama Lengkap</th>
                    <th className="py-3.5 px-4">Email</th>
                    <th className="py-3.5 px-4">Nomor HP</th>
                    <th className="py-3.5 px-4">Jabatan</th>
                    <th className="py-3.5 px-4">Tanggal Bergabung</th>
                    <th className="py-3.5 px-4">Status Akun</th>
                    <th className="py-3.5 px-4 text-right">Tindakan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200 text-sm">
                  {filteredUsers.map((item, idx) => {
                    const isSelf = item.id === user.uid;
                    const canEdit = canActorEditUser(user, item);
                    const canToggle = canActorToggleStatus(user, item);
                    const canDelete = canActorDeleteUser(user, item);

                    return (
                      <tr
                        key={item.id}
                        className="hover:bg-[#F5F7F6]/60 transition-colors"
                      >
                        <td className="py-3.5 px-4 text-center font-mono text-xs text-neutral-500 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-neutral-900">
                              {item.fullName}
                            </span>
                            {isSelf && (
                              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#C89B3C]/20 text-[#8A6518]">
                                Anda
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-neutral-700">
                          {item.email}
                        </td>
                        <td className="py-3.5 px-4 font-mono text-xs text-neutral-700 tabular-nums">
                          {item.phone}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${getRoleBadgeStyle(
                              item.role
                            )}`}
                          >
                            {item.role}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 text-xs text-neutral-600 whitespace-nowrap tabular-nums">
                          {formatJoinedDate(item.joinedAt)}
                        </td>
                        <td className="py-3.5 px-4">
                          <span
                            className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold whitespace-nowrap ${
                              item.status === 'aktif'
                                ? 'bg-[#ECFDF5] text-[#134E3A] border border-[#134E3A]/20'
                                : 'bg-red-50 text-red-700 border border-red-200'
                            }`}
                          >
                            {item.status === 'aktif' ? 'Aktif' : 'Tidak Aktif'}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center justify-end gap-1.5">
                            {canEdit ? (
                              <button
                                type="button"
                                onClick={() => handleOpenEdit(item)}
                                title="Edit pengguna"
                                className="min-h-[34px] px-2.5 py-1.5 rounded-lg border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-medium text-neutral-800 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 text-[#134E3A]" />
                                <span>Edit</span>
                              </button>
                            ) : null}

                            {canToggle ? (
                              <button
                                type="button"
                                onClick={() => handleToggleStatus(item)}
                                title={
                                  item.status === 'aktif'
                                    ? 'Nonaktifkan akun'
                                    : 'Aktifkan akun'
                                }
                                className={`min-h-[34px] px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1 cursor-pointer ${
                                  item.status === 'aktif'
                                    ? 'border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800'
                                    : 'border-[#134E3A]/30 bg-[#ECFDF5] hover:bg-[#134E3A]/15 text-[#134E3A]'
                                }`}
                              >
                                <Power className="w-3.5 h-3.5" />
                                <span>
                                  {item.status === 'aktif'
                                    ? 'Nonaktifkan'
                                    : 'Aktifkan'}
                                </span>
                              </button>
                            ) : null}

                            {canDelete ? (
                              <button
                                type="button"
                                onClick={() => setDeletingUser(item)}
                                title="Hapus pengguna"
                                className="min-h-[34px] px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-xs font-medium text-red-700 inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Hapus</span>
                              </button>
                            ) : null}

                            {!canEdit && !canToggle && !canDelete && (
                              <span className="text-xs text-neutral-400 inline-flex items-center gap-1">
                                <Lock className="w-3 h-3" />
                                <span>Terlindungi</span>
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Kartu Responsif Mobile */}
            <div className="md:hidden divide-y divide-neutral-200">
              {filteredUsers.map((item, idx) => {
                const isSelf = item.id === user.uid;
                const canEdit = canActorEditUser(user, item);
                const canToggle = canActorToggleStatus(user, item);
                const canDelete = canActorDeleteUser(user, item);

                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-mono text-xs text-neutral-400 tabular-nums">
                            #{idx + 1}
                          </span>
                          <p className="font-display font-bold text-neutral-900 text-base">
                            {item.fullName}
                          </p>
                          {isSelf && (
                            <span className="text-[11px] font-semibold px-2 py-0.5 rounded-md bg-[#C89B3C]/20 text-[#8A6518]">
                              Anda
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-neutral-600 mt-0.5 break-all">
                          {item.email}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold shrink-0 ${
                          item.status === 'aktif'
                            ? 'bg-[#ECFDF5] text-[#134E3A] border border-[#134E3A]/20'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {item.status === 'aktif' ? 'Aktif' : 'Tidak Aktif'}
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-[#F5F7F6] rounded-xl p-3">
                      <div>
                        <p className="text-neutral-500">Jabatan</p>
                        <p className="font-semibold text-neutral-900 mt-0.5">
                          {item.role}
                        </p>
                      </div>
                      <div>
                        <p className="text-neutral-500">Nomor HP</p>
                        <p className="font-mono font-medium text-neutral-900 mt-0.5 tabular-nums">
                          {item.phone}
                        </p>
                      </div>
                      <div className="col-span-2">
                        <p className="text-neutral-500">
                          Bergabung: {formatJoinedDate(item.joinedAt)}
                        </p>
                      </div>
                    </div>

                    {(canEdit || canToggle || canDelete) ? (
                      <div className="flex flex-wrap gap-2">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(item)}
                            className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-xs font-semibold text-neutral-800 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5 text-[#134E3A]" />
                            <span>Edit</span>
                          </button>
                        )}
                        {canToggle && (
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(item)}
                            className={`flex-1 min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                              item.status === 'aktif'
                                ? 'border-amber-300 bg-amber-50 text-amber-800'
                                : 'border-[#134E3A]/30 bg-[#ECFDF5] text-[#134E3A]'
                            }`}
                          >
                            <Power className="w-3.5 h-3.5" />
                            <span>
                              {item.status === 'aktif' ? 'Nonaktifkan' : 'Aktifkan'}
                            </span>
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => setDeletingUser(item)}
                            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-red-200 bg-red-50 text-xs font-semibold text-red-700 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>Hapus</span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <p className="text-xs text-neutral-400 inline-flex items-center gap-1">
                        <Lock className="w-3.5 h-3.5" />
                        <span>Akun terlindungi sesuai pembagian jabatan</span>
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Pembagian Hak Akses Jabatan */}
      <section
        aria-label="Pembagian Jabatan dan Hak Akses"
        className="rounded-2xl bg-white border border-neutral-200 p-5 sm:p-6 space-y-4"
      >
        <div>
          <h3 className="font-display text-lg font-bold text-neutral-900">
            Pembagian Hak Akses Jabatan
          </h3>
          <p className="text-xs sm:text-sm text-neutral-600 mt-0.5">
            Setiap akun terhubung ke satu toko dan dibatasi haknya sesuai peran masing-masing.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {ALL_USER_ROLES.map((roleKey) => {
            const spec = ROLE_PERMISSION_SPECS[roleKey];
            const isCurrentRole = user.role === roleKey;
            return (
              <div
                key={roleKey}
                className={`rounded-xl border p-4 space-y-2.5 ${
                  isCurrentRole
                    ? 'border-[#134E3A]/40 bg-[#ECFDF5]/40'
                    : 'border-neutral-200 bg-[#F5F7F6]/60'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold ${getRoleBadgeStyle(
                      roleKey
                    )}`}
                  >
                    {spec.role}
                  </span>
                  {isCurrentRole && (
                    <span className="text-[11px] font-semibold text-[#134E3A]">
                      Peran Anda
                    </span>
                  )}
                </div>
                <p className="text-xs text-neutral-700 leading-relaxed">
                  {spec.shortDesc}
                </p>
                <ul className="space-y-1.5 pt-1">
                  {spec.permissions.map((perm, pIdx) => (
                    <li
                      key={pIdx}
                      className="text-xs text-neutral-600 flex items-start gap-2 leading-snug"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#134E3A] shrink-0 mt-0.5" />
                      <span>{perm}</span>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </section>

      <UserFormModal
        isOpen={isFormOpen}
        actor={user}
        editingUser={editingUser}
        errorMessage={modalError}
        onClose={() => {
          setIsFormOpen(false);
          setEditingUser(null);
          setModalError(null);
        }}
        onSubmit={handleSubmitForm}
      />

      <DeleteUserModal
        user={deletingUser}
        onCancel={() => setDeletingUser(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
