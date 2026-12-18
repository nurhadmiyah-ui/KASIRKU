import {
  AuthErrorCode,
  AuthProviderAdapter,
  AuthServiceError,
  AuthUser,
  PasswordResetRequestResult,
  RegisterOwnerInput,
  RegisterOwnerResult,
  VerificationCodeResendResult,
} from '../types/auth';
import {
  buildDefaultStoreSettings,
  loadStoreSettings,
  saveStoreSettings,
} from './settingsService';
import {
  confirmPasswordResetWithCode,
  findUserByEmail,
  findUserById,
  issueEmailVerificationCode,
  issuePasswordResetCode,
  normalizeAuthUser,
  registerOwnerAccount,
  toAuthUser,
  upgradePasswordHashIfLegacy,
  verifyEmailWithCode,
  verifyPasswordHash,
} from './userService';

const SESSION_STORAGE_KEY = 'kasirku_auth_session_v1';
const TAB_ALIVE_SESSION_KEY = 'kasirku_tab_alive_v1';

export function mapAuthErrorToIndonesian(code: AuthErrorCode | string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'Format email tidak valid. Periksa kembali penulisannya.';
    case 'auth/missing-password':
      return 'Kata sandi wajib diisi.';
    case 'auth/weak-password':
      return 'Kata sandi minimal harus 6 karakter.';
    case 'auth/email-already-in-use':
      return 'Email tersebut sudah terdaftar. Silakan masuk atau gunakan email lain.';
    case 'auth/user-disabled':
      return 'Akun Anda sedang dinonaktifkan. Silakan hubungi Pemilik Toko untuk mengaktifkannya kembali.';
    case 'auth/email-not-verified':
      return 'Email Anda belum diverifikasi. Masukkan kode verifikasi 6 digit untuk melanjutkan.';
    case 'auth/invalid-verification-code':
      return 'Kode tidak sesuai. Periksa kembali angka yang dimasukkan.';
    case 'auth/code-expired':
      return 'Kode telah kedaluwarsa. Minta kode baru untuk melanjutkan.';
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Email atau kata sandi salah. Silakan periksa kembali dan coba lagi.';
    case 'auth/too-many-requests':
      return 'Terlalu banyak percobaan. Tunggu beberapa saat sebelum mencoba lagi.';
    case 'auth/network-request-failed':
      return 'Koneksi internet bermasalah. Periksa jaringan Anda lalu coba lagi.';
    default:
      return 'Terjadi kendala saat memproses akun. Silakan coba kembali.';
  }
}

function isValidEmailFormat(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

class RegisteredUserAuthAdapter implements AuthProviderAdapter {
  private listeners: Set<(user: AuthUser | null) => void> = new Set();

  private readStoredSession(): AuthUser | null {
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as AuthUser;
      if (
        !parsed ||
        typeof parsed.email !== 'string' ||
        typeof parsed.uid !== 'string'
      ) {
        return null;
      }

      const normalized = normalizeAuthUser(parsed);
      const settings = loadStoreSettings(normalized.storeId, normalized.storeName);

      const hasTabSession = window.sessionStorage?.getItem(TAB_ALIVE_SESSION_KEY);
      if (!settings.security.keepLoggedIn && !hasTabSession) {
        this.writeStoredSession(null);
        return null;
      }

      window.sessionStorage?.setItem(TAB_ALIVE_SESSION_KEY, '1');

      const latestRecord = findUserById(normalized.uid);
      if (!latestRecord) {
        // Akun sudah dihapus dari penyimpanan lokal; akhiri sesi
        this.writeStoredSession(null);
        return null;
      }

      if (latestRecord.status !== 'aktif' || latestRecord.emailVerified === false) {
        this.writeStoredSession(null);
        return null;
      }

      return toAuthUser(latestRecord);
    } catch {
      return null;
    }
  }

  private writeStoredSession(user: AuthUser | null): void {
    try {
      if (user) {
        window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
        window.sessionStorage?.setItem(TAB_ALIVE_SESSION_KEY, '1');
      } else {
        window.localStorage.removeItem(SESSION_STORAGE_KEY);
        window.sessionStorage?.removeItem(TAB_ALIVE_SESSION_KEY);
      }
    } catch {
      // Abaikan jika penyimpanan lokal dibatasi
    }
  }

  private notifyListeners(user: AuthUser | null): void {
    this.listeners.forEach((listener) => listener(user));
  }

  async signInWithEmailAndPassword(
    email: string,
    password: string
  ): Promise<AuthUser> {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail || !isValidEmailFormat(normalizedEmail)) {
      const code: AuthErrorCode = 'auth/invalid-email';
      throw new AuthServiceError(code, mapAuthErrorToIndonesian(code));
    }

    if (!password) {
      const code: AuthErrorCode = 'auth/missing-password';
      throw new AuthServiceError(code, mapAuthErrorToIndonesian(code));
    }

    await new Promise((resolve) => setTimeout(resolve, 140));

    const matched = findUserByEmail(normalizedEmail);

    if (!matched || !verifyPasswordHash(password, matched.passwordHash)) {
      const code: AuthErrorCode = 'auth/invalid-credential';
      throw new AuthServiceError(code, mapAuthErrorToIndonesian(code));
    }

    if (matched.status !== 'aktif') {
      const code: AuthErrorCode = 'auth/user-disabled';
      throw new AuthServiceError(code, mapAuthErrorToIndonesian(code));
    }

    // Tingkatkan hash kata sandi lama ke format v2 bersalt acak tanpa menghapus akun
    const updatedRecord =
      upgradePasswordHashIfLegacy(matched.id, password) ?? matched;

    if (updatedRecord.emailVerified === false) {
      throw new AuthServiceError(
        'auth/email-not-verified',
        mapAuthErrorToIndonesian('auth/email-not-verified')
      );
    }

    const sessionUser = toAuthUser(updatedRecord);
    this.writeStoredSession(sessionUser);
    this.notifyListeners(sessionUser);
    return sessionUser;
  }

  async registerOwner(input: RegisterOwnerInput): Promise<RegisterOwnerResult> {
    await new Promise((resolve) => setTimeout(resolve, 160));

    const result = registerOwnerAccount(input);
    if (!result.ok || !result.account) {
      const code: AuthErrorCode = result.errorCode ?? 'auth/unknown';
      throw new AuthServiceError(
        code,
        result.error ?? mapAuthErrorToIndonesian(code)
      );
    }

    // Inisialisasi profil pengaturan toko terpisah khusus untuk Owner baru
    const defaults = buildDefaultStoreSettings(
      result.account.storeId,
      result.account.storeName
    );
    saveStoreSettings({
      ...defaults,
      storeProfile: {
        ...defaults.storeProfile,
        storeName: result.account.storeName,
        storeEmail: result.account.email,
        storePhone: result.account.phone === '-' ? '' : result.account.phone,
        storeAddress: '',
      },
      receipt: {
        ...defaults.receipt,
        receiptStoreName: result.account.storeName,
      },
    });

    return {
      user: toAuthUser(result.account),
      verificationCodeForPreview: result.verificationCode,
      verificationExpiresAt: result.verificationExpiresAt,
    };
  }

  async verifyEmailCode(email: string, code: string): Promise<AuthUser> {
    await new Promise((resolve) => setTimeout(resolve, 120));

    const result = verifyEmailWithCode(email, code);
    if (!result.ok || !result.account) {
      const errCode: AuthErrorCode = result.errorCode ?? 'auth/unknown';
      throw new AuthServiceError(
        errCode,
        result.error ?? mapAuthErrorToIndonesian(errCode)
      );
    }

    const sessionUser = toAuthUser(result.account);
    this.writeStoredSession(sessionUser);
    this.notifyListeners(sessionUser);
    return sessionUser;
  }

  async resendEmailVerification(
    email: string
  ): Promise<VerificationCodeResendResult> {
    await new Promise((resolve) => setTimeout(resolve, 120));

    const result = issueEmailVerificationCode(email);
    if (!result.ok) {
      const errCode: AuthErrorCode = result.errorCode ?? 'auth/unknown';
      throw new AuthServiceError(
        errCode,
        result.error ?? mapAuthErrorToIndonesian(errCode)
      );
    }

    return {
      sent: true,
      message: 'Kode verifikasi baru telah dibuat.',
      verificationCodeForPreview: result.code,
      expiresAt: result.expiresAt,
    };
  }

  async requestPasswordReset(email: string): Promise<PasswordResetRequestResult> {
    await new Promise((resolve) => setTimeout(resolve, 140));

    const result = issuePasswordResetCode(email);
    if (!result.ok) {
      const errCode: AuthErrorCode = result.errorCode ?? 'auth/unknown';
      throw new AuthServiceError(
        errCode,
        result.error ?? mapAuthErrorToIndonesian(errCode)
      );
    }

    return {
      sent: true,
      message: 'Kode atur ulang kata sandi telah dibuat dan berlaku 15 menit.',
      resetCodeForPreview: result.code,
      expiresAt: result.expiresAt,
    };
  }

  async confirmPasswordReset(
    email: string,
    code: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, 140));

    const result = confirmPasswordResetWithCode({
      email,
      code,
      newPassword,
      confirmPassword,
    });
    if (!result.ok) {
      const errCode: AuthErrorCode = result.errorCode ?? 'auth/unknown';
      throw new AuthServiceError(
        errCode,
        result.error ?? mapAuthErrorToIndonesian(errCode)
      );
    }
  }

  async signOut(): Promise<void> {
    this.writeStoredSession(null);
    this.notifyListeners(null);
  }

  refreshCurrentSession(updatedUser: AuthUser): void {
    const normalized = normalizeAuthUser(updatedUser);
    this.writeStoredSession(normalized);
    this.notifyListeners(normalized);
  }

  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void {
    this.listeners.add(callback);
    const initialUser = this.readStoredSession();
    callback(initialUser);

    return () => {
      this.listeners.delete(callback);
    };
  }
}

export const authService: AuthProviderAdapter = new RegisteredUserAuthAdapter();
