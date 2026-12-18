import React, { useEffect, useState } from 'react';
import { AlertCircle, Eye, EyeOff, ShieldCheck, Store, X } from 'lucide-react';
import { AuthUser, UserRole } from '../types/auth';
import { AccountStatus, StoreUserAccount, UserFormInput } from '../types/user';
import { getAssignableRolesForActor } from '../services/userService';

interface UserFormModalProps {
  isOpen: boolean;
  actor: AuthUser;
  editingUser: StoreUserAccount | null;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (input: UserFormInput) => void;
}

export function UserFormModal({
  isOpen,
  actor,
  editingUser,
  errorMessage,
  onClose,
  onSubmit,
}: UserFormModalProps) {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<UserRole>('Kasir');
  const [status, setStatus] = useState<AccountStatus>('aktif');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const assignableRoles = getAssignableRolesForActor(actor);
  const isEditingSelfOwner =
    Boolean(editingUser) &&
    editingUser?.id === actor.uid &&
    editingUser?.role === 'Pemilik Toko';

  useEffect(() => {
    if (!isOpen) return;

    if (editingUser) {
      setFullName(editingUser.fullName);
      setEmail(editingUser.email);
      setPhone(editingUser.phone === '-' ? '' : editingUser.phone);
      setRole(editingUser.role);
      setStatus(editingUser.status);
    } else {
      setFullName('');
      setEmail('');
      setPhone('');
      // Default jabatan staf selalu Kasir agar Pemilik Toko tidak otomatis diberikan
      setRole(assignableRoles.includes('Kasir') ? 'Kasir' : assignableRoles[0] ?? 'Kasir');
      setStatus('aktif');
    }

    setPassword('');
    setConfirmPassword('');
    setShowPassword(false);
    setLocalError(null);
  }, [isOpen, editingUser]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const displayedError = localError || errorMessage;

  const roleChoices: UserRole[] = editingUser
    ? Array.from(new Set<UserRole>([editingUser.role, ...assignableRoles]))
    : assignableRoles;

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLocalError(null);

    if (!fullName.trim()) {
      setLocalError('Nama lengkap wajib diisi.');
      return;
    }
    if (!email.trim()) {
      setLocalError('Alamat email wajib diisi.');
      return;
    }
    if (!phone.trim()) {
      setLocalError('Nomor HP wajib diisi.');
      return;
    }
    if (!editingUser && password.length < 6) {
      setLocalError('Kata sandi wajib diisi minimal 6 karakter.');
      return;
    }
    if (password && password !== confirmPassword) {
      setLocalError('Konfirmasi kata sandi tidak sesuai.');
      return;
    }

    onSubmit({
      fullName,
      email,
      phone,
      role,
      status,
      password: password || undefined,
      confirmPassword: confirmPassword || undefined,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="user-form-modal-title"
    >
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[1px]"
        onClick={onClose}
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-lg max-h-[92vh] overflow-y-auto bg-white rounded-2xl border border-neutral-200 shadow-xl">
        <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-neutral-200 flex items-center justify-between gap-4">
          <div>
            <h2
              id="user-form-modal-title"
              className="font-display text-lg font-bold text-neutral-900"
            >
              {editingUser ? 'Ubah Data Pengguna' : 'Tambah Pengguna Baru'}
            </h2>
            <p className="text-xs text-neutral-500 mt-0.5">
              {editingUser
                ? 'Perbarui informasi akun, jabatan, atau status akses.'
                : 'Akun baru langsung bisa dipakai untuk masuk ke KASIRKU.'}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir pengguna"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-xl text-neutral-500 hover:text-neutral-800 hover:bg-[#F5F7F6] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-4">
          {/* Info Toko Terhubung */}
          <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 px-4 py-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#134E3A]/10 text-[#134E3A] flex items-center justify-center shrink-0">
              <Store className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-neutral-500">
                Terhubung ke Toko
              </p>
              <p className="text-sm font-semibold text-neutral-900 truncate">
                {actor.storeName}
              </p>
            </div>
          </div>

          {displayedError && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs sm:text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <span>{displayedError}</span>
            </div>
          )}

          <div>
            <label
              htmlFor="user-full-name"
              className="block text-sm font-medium text-neutral-800 mb-1.5"
            >
              Nama Lengkap
            </label>
            <input
              id="user-full-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Contoh: Rina Kartika"
              className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="user-email"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Email
              </label>
              <input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rina@toko.id"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
              />
            </div>

            <div>
              <label
                htmlFor="user-phone"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Nomor HP
              </label>
              <input
                id="user-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="081234567890"
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm font-mono tabular-nums text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="user-role"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Jabatan
              </label>
              <select
                id="user-role"
                value={role}
                disabled={isEditingSelfOwner}
                onChange={(e) => setRole(e.target.value as UserRole)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 disabled:bg-[#F5F7F6] disabled:text-neutral-600 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
              >
                {roleChoices.map((roleOpt) => (
                  <option key={roleOpt} value={roleOpt}>
                    {roleOpt}
                  </option>
                ))}
              </select>
              {isEditingSelfOwner && (
                <p className="text-[11px] text-neutral-500 mt-1">
                  Jabatan akun Pemilik Toko aktif tidak dapat diturunkan sendiri.
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="user-status"
                className="block text-sm font-medium text-neutral-800 mb-1.5"
              >
                Status Akun
              </label>
              <select
                id="user-status"
                value={status}
                disabled={isEditingSelfOwner}
                onChange={(e) => setStatus(e.target.value as AccountStatus)}
                className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 disabled:bg-[#F5F7F6] disabled:text-neutral-600 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
              >
                <option value="aktif">Aktif</option>
                <option value="nonaktif">Tidak Aktif</option>
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-neutral-200 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-neutral-700 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#134E3A]" />
                <span>
                  {editingUser
                    ? 'Atur Ulang Kata Sandi (Opsional)'
                    : 'Kata Sandi Login Akun'}
                </span>
              </p>

              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="text-xs font-medium text-[#134E3A] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                {showPassword ? (
                  <>
                    <EyeOff className="w-3.5 h-3.5" />
                    <span>Sembunyikan</span>
                  </>
                ) : (
                  <>
                    <Eye className="w-3.5 h-3.5" />
                    <span>Tampilkan</span>
                  </>
                )}
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="user-password"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  {editingUser ? 'Kata Sandi Baru' : 'Kata Sandi'}
                </label>
                <input
                  id="user-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={
                    editingUser ? 'Kosongkan jika tetap' : 'Minimal 6 karakter'
                  }
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>

              <div>
                <label
                  htmlFor="user-confirm-password"
                  className="block text-xs font-medium text-neutral-700 mb-1"
                >
                  Konfirmasi Kata Sandi
                </label>
                <input
                  id="user-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Ulangi kata sandi"
                  className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-neutral-300 text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>
            </div>
          </div>

          <div className="pt-3 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-neutral-300 bg-white hover:bg-[#F5F7F6] text-sm font-medium text-neutral-700 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              {editingUser ? 'Simpan Perubahan' : 'Simpan Pengguna'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
