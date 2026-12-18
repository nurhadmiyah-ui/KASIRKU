import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  MonitorSmartphone,
  RefreshCw,
  ShieldCheck,
  Store,
  User,
  Phone,
} from 'lucide-react';
import { APP_IDENTITY } from '../config/appConfig';
import { useAuth } from '../contexts/AuthContext';
import { hasRegisteredUsers } from '../services/userService';
import { BrandLogo } from './BrandLogo';

type AuthView = 'login' | 'register' | 'verify' | 'forgot';

export function LoginPage() {
  const {
    signIn,
    registerOwner,
    verifyEmail,
    resendVerification,
    requestPasswordReset,
    confirmPasswordReset,
    isSubmitting,
    authError,
    authErrorCode,
    clearError,
  } = useAuth();

  const [view, setView] = useState<AuthView>('login');
  const [hasExistingUsers, setHasExistingUsers] = useState(() =>
    hasRegisteredUsers()
  );

  // State Masuk
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);

  // State Daftar Owner
  const [regName, setRegName] = useState('');
  const [regStoreName, setRegStoreName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [showRegPassword, setShowRegPassword] = useState(false);

  // State Verifikasi Email
  const [verifyTargetEmail, setVerifyTargetEmail] = useState('');
  const [verifyCodeInput, setVerifyCodeInput] = useState('');
  const [previewVerifyCode, setPreviewVerifyCode] = useState<string | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);

  // State Lupa Kata Sandi
  const [forgotStep, setForgotStep] = useState<'request' | 'confirm'>('request');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotCodeInput, setForgotCodeInput] = useState('');
  const [previewResetCode, setPreviewResetCode] = useState<string | null>(null);
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [resetConfirmPassword, setResetConfirmPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);

  // Notifikasi sukses lokal
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (authErrorCode === 'auth/email-not-verified' && loginEmail.trim()) {
      setVerifyTargetEmail(loginEmail.trim().toLowerCase());
      setVerifyCodeInput('');
      setView('verify');
    }
  }, [authErrorCode, loginEmail]);

  const switchView = (next: AuthView) => {
    clearError();
    setSuccessNotice(null);
    setHasExistingUsers(hasRegisteredUsers());
    setView(next);
  };

  const handleLoginSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessNotice(null);
    await signIn(loginEmail, loginPassword);
  };

  const handleRegisterSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessNotice(null);

    const res = await registerOwner({
      fullName: regName,
      storeName: regStoreName,
      phone: regPhone,
      email: regEmail,
      password: regPassword,
      confirmPassword: regConfirmPassword,
    });

    if (!res) return;

    setVerifyTargetEmail(res.user.email);
    setPreviewVerifyCode(res.verificationCodeForPreview ?? null);
    setVerifyCodeInput('');
    setResendCooldown(30);
    setHasExistingUsers(true);
    setSuccessNotice(
      'Akun Owner berhasil dibuat. Masukkan kode verifikasi email untuk mengaktifkan akses toko Anda.'
    );
    setView('verify');
  };

  const handleVerifySubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSuccessNotice(null);
    await verifyEmail(verifyTargetEmail, verifyCodeInput);
  };

  const handleResendVerifyCode = async () => {
    if (resendCooldown > 0 || !verifyTargetEmail) return;
    setSuccessNotice(null);
    const res = await resendVerification(verifyTargetEmail);
    if (!res) return;
    setPreviewVerifyCode(res.verificationCodeForPreview ?? null);
    setResendCooldown(30);
    setSuccessNotice('Kode verifikasi baru siap digunakan.');
  };

  const handleForgotRequestSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setSuccessNotice(null);
    const res = await requestPasswordReset(forgotEmail);
    if (!res) return;
    setPreviewResetCode(res.resetCodeForPreview ?? null);
    setForgotCodeInput('');
    setResetNewPassword('');
    setResetConfirmPassword('');
    setForgotStep('confirm');
    setResendCooldown(30);
    setSuccessNotice(
      'Kode atur ulang kata sandi telah dibuat dan berlaku selama 15 menit.'
    );
  };

  const handleForgotConfirmSubmit = async (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    setSuccessNotice(null);
    const ok = await confirmPasswordReset(
      forgotEmail,
      forgotCodeInput,
      resetNewPassword,
      resetConfirmPassword
    );
    if (!ok) return;

    setLoginEmail(forgotEmail.trim().toLowerCase());
    setLoginPassword('');
    setPreviewResetCode(null);
    setForgotStep('request');
    setView('login');
    setSuccessNotice(
      'Kata sandi berhasil diperbarui. Silakan masuk memakai kata sandi baru Anda.'
    );
  };

  const viewTitle: Record<AuthView, string> = {
    login: 'Masuk ke Akun Anda',
    register: 'Daftar Akun Owner Baru',
    verify: 'Verifikasi Email Akun',
    forgot: 'Atur Ulang Kata Sandi',
  };

  const viewSubtitle: Record<AuthView, string> = {
    login:
      'Gunakan email pribadi beserta kata sandi akun Anda untuk mengelola toko di KASIRKU.',
    register:
      'Akun baru otomatis menjadi Owner untuk toko milik Anda sendiri dan dapat menambahkan Admin, Kasir, maupun Pegawai.',
    verify:
      'Konfirmasi kepemilikan alamat email agar akun toko baru dapat langsung digunakan.',
    forgot:
      forgotStep === 'request'
        ? 'Masukkan email terdaftar untuk menerima kode atur ulang kata sandi.'
        : 'Masukkan kode 6 digit lalu buat kata sandi baru minimal 6 karakter.',
  };

  return (
    <div className="min-h-screen bg-[#F5F7F6] lg:bg-white flex flex-col lg:grid lg:grid-cols-12">
      {/* Panel Identitas Kiri (Desktop) */}
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-5 bg-[#134E3A] text-white flex-col justify-between p-12 relative overflow-hidden">
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          aria-hidden="true"
        >
          <div className="absolute -right-24 -top-24 w-80 h-80 rounded-full border border-[#C89B3C]" />
          <div className="absolute -right-12 -top-12 w-56 h-56 rounded-full border border-[#C89B3C]/60" />
          <div className="absolute left-12 bottom-24 w-32 h-px bg-[#C89B3C]" />
        </div>

        <div className="relative z-10">
          <BrandLogo variant="inverted" size="lg" showTagline />
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <p className="text-sm font-medium text-[#E5C16C] tracking-wide">
            {APP_IDENTITY.type}
          </p>
          <h1 className="font-display text-3xl xl:text-4xl font-bold leading-tight text-white [text-wrap:balance]">
            {APP_IDENTITY.tagline}.
          </h1>
          <p className="text-base leading-relaxed text-white/80">
            Setiap Owner memiliki ruang toko terpisah lengkap dengan pengelolaan
            Admin, Kasir, dan Pegawai sesuai tugasnya.
          </p>

          <div className="pt-4 border-t border-white/15 grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="text-white/60 text-xs">Keamanan Sandi</p>
              <p className="font-medium text-white mt-1">
                Hash Acak Terenkripsi
              </p>
            </div>
            <div>
              <p className="text-white/60 text-xs">Mata Uang Utama</p>
              <p className="font-medium text-white mt-1 tabular-nums">
                {APP_IDENTITY.currencyLabel}
              </p>
            </div>
          </div>
        </div>

        <div className="relative z-10 flex items-center gap-2.5 text-xs text-white/70">
          <MonitorSmartphone className="w-4 h-4 text-[#C89B3C] shrink-0" />
          <span>Responsif untuk HP Android, Tablet, dan Komputer</span>
        </div>
      </aside>

      {/* Panel Form Autentikasi */}
      <main className="flex-1 lg:col-span-7 xl:col-span-7 flex items-center justify-center p-4 sm:p-8 lg:p-12">
        <div className="w-full max-w-[460px] bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 lg:p-9 shadow-xs">
          {/* Header Logo & Judul */}
          <div className="mb-6">
            <div className="lg:hidden mb-5">
              <BrandLogo size="md" showTagline />
            </div>

            <div className="hidden lg:block mb-2.5">
              <span className="text-xs font-semibold text-[#134E3A]">
                {APP_IDENTITY.name} · {APP_IDENTITY.type}
              </span>
            </div>

            <h2 className="font-display text-2xl sm:text-[26px] font-bold text-neutral-900 leading-snug [text-wrap:balance]">
              {viewTitle[view]}
            </h2>
            <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
              {viewSubtitle[view]}
            </p>
          </div>

          {/* Info Pertama Kali Tanpa Akun Terdaftar */}
          {view === 'login' && !hasExistingUsers && (
            <div className="mb-5 rounded-xl border border-[#C89B3C]/40 bg-[#FDF9EE] px-4 py-3 text-xs text-[#6B4E12] flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[#C89B3C] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-[#5C430E]">
                  Belum ada akun terdaftar
                </p>
                <p className="mt-0.5 leading-snug">
                  Buat akun Owner pertama memakai email pribadi dan kata sandi
                  pilihan Anda sendiri.
                </p>
              </div>
            </div>
          )}

          {/* Notifikasi Sukses */}
          {successNotice && (
            <div
              role="status"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-[#134E3A]/30 bg-[#ECFDF5] px-4 py-3 text-sm text-[#134E3A]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-snug font-medium">{successNotice}</p>
            </div>
          )}

          {/* Notifikasi Kesalahan */}
          {authError && (
            <div
              role="alert"
              className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-900">Periksa Kembali</p>
                <p className="mt-0.5 leading-snug">{authError}</p>
              </div>
            </div>
          )}

          {/* VIEW 1: MASUK */}
          {view === 'login' && (
            <form onSubmit={handleLoginSubmit} noValidate className="space-y-4">
              <div>
                <label
                  htmlFor="login-email"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Email Pribadi
                </label>
                <div className="relative">
                  <Mail
                    className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    value={loginEmail}
                    onChange={(e) => {
                      if (authError) clearError();
                      setLoginEmail(e.target.value);
                    }}
                    placeholder="nama@email.com"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-neutral-800"
                  >
                    Kata Sandi
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(loginEmail);
                      setForgotStep('request');
                      setPreviewResetCode(null);
                      switchView('forgot');
                    }}
                    className="text-xs font-semibold text-[#134E3A] hover:underline cursor-pointer"
                  >
                    Lupa Kata Sandi?
                  </button>
                </div>
                <div className="relative">
                  <Lock
                    className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    id="login-password"
                    name="password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={loginPassword}
                    onChange={(e) => {
                      if (authError) clearError();
                      setLoginPassword(e.target.value);
                    }}
                    placeholder="Masukkan kata sandi Anda"
                    className="w-full min-h-[46px] pl-10 pr-12 py-2.5 rounded-xl border border-neutral-300 bg-white text-neutral-900 text-sm placeholder:text-neutral-400 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={
                      showLoginPassword
                        ? 'Sembunyikan kata sandi'
                        : 'Tampilkan kata sandi'
                    }
                    className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[42px] min-h-[42px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-[#134E3A] hover:bg-neutral-100 cursor-pointer"
                  >
                    {showLoginPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Memeriksa akun...' : 'Masuk'}
              </button>

              <div className="pt-4 border-t border-neutral-200 text-center text-sm text-neutral-600">
                Belum punya akun toko?{' '}
                <button
                  type="button"
                  onClick={() => switchView('register')}
                  className="font-semibold text-[#134E3A] hover:underline cursor-pointer"
                >
                  Daftar Akun Baru
                </button>
              </div>
            </form>
          )}

          {/* VIEW 2: DAFTAR AKUN OWNER BARU */}
          {view === 'register' && (
            <form
              onSubmit={handleRegisterSubmit}
              noValidate
              className="space-y-3.5"
            >
              <div>
                <label
                  htmlFor="reg-name"
                  className="block text-sm font-medium text-neutral-800 mb-1"
                >
                  Nama Lengkap
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-name"
                    type="text"
                    required
                    value={regName}
                    onChange={(e) => {
                      if (authError) clearError();
                      setRegName(e.target.value);
                    }}
                    placeholder="Nama lengkap Anda"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="reg-store"
                    className="block text-sm font-medium text-neutral-800 mb-1"
                  >
                    Nama Toko
                  </label>
                  <div className="relative">
                    <Store className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-store"
                      type="text"
                      value={regStoreName}
                      onChange={(e) => setRegStoreName(e.target.value)}
                      placeholder="Contoh: Toko Maju"
                      className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-phone"
                    className="block text-sm font-medium text-neutral-800 mb-1"
                  >
                    Nomor HP
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-phone"
                      type="tel"
                      value={regPhone}
                      onChange={(e) => setRegPhone(e.target.value)}
                      placeholder="08123456789"
                      className="w-full min-h-[44px] pl-10 pr-3 py-2 rounded-xl border border-neutral-300 bg-white text-sm font-mono tabular-nums text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label
                  htmlFor="reg-email"
                  className="block text-sm font-medium text-neutral-800 mb-1"
                >
                  Email Pribadi
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="reg-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={regEmail}
                    onChange={(e) => {
                      if (authError) clearError();
                      setRegEmail(e.target.value);
                    }}
                    placeholder="nama@email.com"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="reg-password"
                    className="block text-sm font-medium text-neutral-800 mb-1"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-password"
                      type={showRegPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={regPassword}
                      onChange={(e) => {
                        if (authError) clearError();
                        setRegPassword(e.target.value);
                      }}
                      placeholder="Minimal 6 karakter"
                      className="w-full min-h-[44px] pl-10 pr-10 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPassword((prev) => !prev)}
                      aria-label={
                        showRegPassword
                          ? 'Sembunyikan sandi'
                          : 'Tampilkan sandi'
                      }
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-[#134E3A] cursor-pointer"
                    >
                      {showRegPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reg-confirm-password"
                    className="block text-sm font-medium text-neutral-800 mb-1"
                  >
                    Ulangi Sandi
                  </label>
                  <input
                    id="reg-confirm-password"
                    type={showRegPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={regConfirmPassword}
                    onChange={(e) => {
                      if (authError) clearError();
                      setRegConfirmPassword(e.target.value);
                    }}
                    placeholder="Ketik ulang sandi"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] px-5 py-3 mt-1 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Mendaftarkan akun...' : 'Daftar sebagai Owner'}
              </button>

              <div className="pt-3 border-t border-neutral-200 text-center text-sm text-neutral-600">
                Sudah memiliki akun?{' '}
                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className="font-semibold text-[#134E3A] hover:underline cursor-pointer"
                >
                  Masuk Sekarang
                </button>
              </div>
            </form>
          )}

          {/* VIEW 3: VERIFIKASI EMAIL */}
          {view === 'verify' && (
            <form onSubmit={handleVerifySubmit} noValidate className="space-y-4">
              <div className="rounded-xl bg-[#F5F7F6] border border-neutral-200 p-3.5 text-xs text-neutral-700 space-y-1">
                <p>Alamat email tujuan:</p>
                <p className="font-mono font-bold text-neutral-900 break-all">
                  {verifyTargetEmail}
                </p>
              </div>

              {previewVerifyCode ? (
                <div className="rounded-xl border border-[#C89B3C]/50 bg-[#FDF9EE] p-4 space-y-1.5 text-xs">
                  <p className="font-semibold text-[#6B4E12]">
                    Kode Verifikasi (Mode Lokal)
                  </p>
                  <p className="font-mono text-2xl font-extrabold tracking-[0.25em] text-[#134E3A]">
                    {previewVerifyCode}
                  </p>
                  <p className="text-[#6B4E12]/90 leading-snug">
                    Karena layanan email Firebase tidak aktif, kode dikirim
                    langsung di layar agar verifikasi tetap berjalan.
                  </p>
                </div>
              ) : (
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Tekan tombol Kirim Ulang Kode di bawah apabila kode verifikasi
                  belum tersedia.
                </p>
              )}

              <div>
                <label
                  htmlFor="verify-code"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Kode Verifikasi 6 Digit
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="verify-code"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    required
                    value={verifyCodeInput}
                    onChange={(e) => {
                      if (authError) clearError();
                      setVerifyCodeInput(e.target.value.replace(/\D/g, ''));
                    }}
                    placeholder="Masukkan 6 angka"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-neutral-300 bg-white font-mono text-base tracking-[0.2em] text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || verifyCodeInput.length < 6}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Memverifikasi...' : 'Verifikasi & Masuk'}
              </button>

              <div className="flex items-center justify-between gap-3 pt-2 text-xs">
                <button
                  type="button"
                  onClick={() => switchView('login')}
                  className="inline-flex items-center gap-1.5 font-semibold text-neutral-600 hover:text-neutral-900 cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Kembali ke Masuk</span>
                </button>

                <button
                  type="button"
                  disabled={resendCooldown > 0 || isSubmitting}
                  onClick={() => void handleResendVerifyCode()}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#134E3A] disabled:text-neutral-400 hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>
                    {resendCooldown > 0
                      ? `Kirim ulang (${resendCooldown}d)`
                      : 'Kirim Ulang Kode'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {/* VIEW 4: LUPA KATA SANDI */}
          {view === 'forgot' && forgotStep === 'request' && (
            <form
              onSubmit={handleForgotRequestSubmit}
              noValidate
              className="space-y-4"
            >
              <div>
                <label
                  htmlFor="forgot-email"
                  className="block text-sm font-medium text-neutral-800 mb-1.5"
                >
                  Email Terdaftar
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="forgot-email"
                    type="email"
                    autoComplete="email"
                    required
                    value={forgotEmail}
                    onChange={(e) => {
                      if (authError) clearError();
                      setForgotEmail(e.target.value);
                    }}
                    placeholder="nama@email.com"
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Membuat kode...' : 'Kirim Kode Atur Ulang'}
              </button>

              <button
                type="button"
                onClick={() => switchView('login')}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Halaman Masuk</span>
              </button>
            </form>
          )}

          {view === 'forgot' && forgotStep === 'confirm' && (
            <form
              onSubmit={handleForgotConfirmSubmit}
              noValidate
              className="space-y-4"
            >
              {previewResetCode && (
                <div className="rounded-xl border border-[#C89B3C]/50 bg-[#FDF9EE] p-4 space-y-1.5 text-xs">
                  <p className="font-semibold text-[#6B4E12]">
                    Kode Atur Ulang (Mode Lokal)
                  </p>
                  <p className="font-mono text-2xl font-extrabold tracking-[0.25em] text-[#134E3A]">
                    {previewResetCode}
                  </p>
                  <p className="text-[#6B4E12]/90 leading-snug">
                    Karena layanan email Firebase tidak aktif, kode dikirim
                    langsung di layar agar proses reset tetap berjalan.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="reset-code"
                  className="block text-sm font-medium text-neutral-800 mb-1"
                >
                  Kode Atur Ulang 6 Digit
                </label>
                <input
                  id="reset-code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  required
                  value={forgotCodeInput}
                  onChange={(e) => {
                    if (authError) clearError();
                    setForgotCodeInput(e.target.value.replace(/\D/g, ''));
                  }}
                  placeholder="Masukkan 6 angka"
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-neutral-300 bg-white font-mono text-base tracking-[0.2em] text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="reset-new-password"
                    className="block text-sm font-medium text-neutral-800 mb-1"
                  >
                    Kata Sandi Baru
                  </label>
                  <div className="relative">
                    <input
                      id="reset-new-password"
                      type={showResetPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={resetNewPassword}
                      onChange={(e) => {
                        if (authError) clearError();
                        setResetNewPassword(e.target.value);
                      }}
                      placeholder="Minimal 6 karakter"
                      className="w-full min-h-[44px] pl-3.5 pr-10 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword((prev) => !prev)}
                      aria-label={
                        showResetPassword
                          ? 'Sembunyikan sandi'
                          : 'Tampilkan sandi'
                      }
                      className="absolute right-1 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center rounded-lg text-neutral-500 hover:text-[#134E3A] cursor-pointer"
                    >
                      {showResetPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="reset-confirm-password"
                    className="block text-sm font-medium text-neutral-800 mb-1"
                  >
                    Ulangi Sandi Baru
                  </label>
                  <input
                    id="reset-confirm-password"
                    type={showResetPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    value={resetConfirmPassword}
                    onChange={(e) => {
                      if (authError) clearError();
                      setResetConfirmPassword(e.target.value);
                    }}
                    placeholder="Ketik ulang sandi"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-neutral-300 bg-white text-sm text-neutral-900 focus:outline-none focus:border-[#134E3A] focus:ring-2 focus:ring-[#134E3A]/15"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#134E3A] hover:bg-[#0E3B2C] disabled:opacity-60 text-white font-semibold text-sm transition-colors cursor-pointer"
              >
                {isSubmitting ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
              </button>

              <button
                type="button"
                onClick={() => {
                  setForgotStep('request');
                  setPreviewResetCode(null);
                  switchView('login');
                }}
                className="w-full min-h-[40px] inline-flex items-center justify-center gap-1.5 text-sm font-semibold text-neutral-600 hover:text-neutral-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Halaman Masuk</span>
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
