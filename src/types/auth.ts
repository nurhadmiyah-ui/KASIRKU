export type UserRole = 'Pemilik Toko' | 'Admin' | 'Kasir' | 'Karyawan';

export interface AuthUser {
  uid: string;
  email: string;
  displayName: string;
  phone?: string;
  avatarDataUrl?: string;
  role: UserRole;
  storeId: string;
  storeName: string;
  emailVerified?: boolean;
}

export interface RegisterOwnerInput {
  fullName: string;
  email: string;
  phone: string;
  storeName: string;
  password: string;
  confirmPassword: string;
}

export interface RegisterOwnerResult {
  user: AuthUser;
  verificationCodeForPreview?: string;
  verificationExpiresAt?: string;
}

export interface PasswordResetRequestResult {
  sent: boolean;
  message: string;
  resetCodeForPreview?: string;
  expiresAt?: string;
}

export interface VerificationCodeResendResult {
  sent: boolean;
  message: string;
  verificationCodeForPreview?: string;
  expiresAt?: string;
}

export type AuthErrorCode =
  | 'auth/invalid-email'
  | 'auth/missing-password'
  | 'auth/weak-password'
  | 'auth/email-already-in-use'
  | 'auth/invalid-credential'
  | 'auth/user-not-found'
  | 'auth/wrong-password'
  | 'auth/user-disabled'
  | 'auth/email-not-verified'
  | 'auth/invalid-verification-code'
  | 'auth/code-expired'
  | 'auth/too-many-requests'
  | 'auth/network-request-failed'
  | 'auth/unknown';

export class AuthServiceError extends Error {
  public readonly code: AuthErrorCode;

  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.name = 'AuthServiceError';
    this.code = code;
  }
}

export interface AuthProviderAdapter {
  signInWithEmailAndPassword(email: string, password: string): Promise<AuthUser>;
  registerOwner?(input: RegisterOwnerInput): Promise<RegisterOwnerResult>;
  verifyEmailCode?(email: string, code: string): Promise<AuthUser>;
  resendEmailVerification?(email: string): Promise<VerificationCodeResendResult>;
  requestPasswordReset?(email: string): Promise<PasswordResetRequestResult>;
  confirmPasswordReset?(
    email: string,
    code: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<void>;
  signOut(): Promise<void>;
  onAuthStateChanged(callback: (user: AuthUser | null) => void): () => void;
  refreshCurrentSession?(updatedUser: AuthUser): void;
}
