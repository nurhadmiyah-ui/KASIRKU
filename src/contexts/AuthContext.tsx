import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authService, mapAuthErrorToIndonesian } from '../services/authService';
import {
  AuthErrorCode,
  AuthServiceError,
  AuthUser,
  PasswordResetRequestResult,
  RegisterOwnerInput,
  RegisterOwnerResult,
  VerificationCodeResendResult,
} from '../types/auth';

interface AuthContextValue {
  user: AuthUser | null;
  isInitializing: boolean;
  isSubmitting: boolean;
  authError: string | null;
  authErrorCode: AuthErrorCode | null;
  signIn: (email: string, password: string) => Promise<boolean>;
  registerOwner: (input: RegisterOwnerInput) => Promise<RegisterOwnerResult | null>;
  verifyEmail: (email: string, code: string) => Promise<boolean>;
  resendVerification: (email: string) => Promise<VerificationCodeResendResult | null>;
  requestPasswordReset: (email: string) => Promise<PasswordResetRequestResult | null>;
  confirmPasswordReset: (
    email: string,
    code: string,
    newPassword: string,
    confirmPassword: string
  ) => Promise<boolean>;
  signOut: () => Promise<void>;
  refreshSessionUser: (updatedUser: AuthUser) => void;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function extractAuthError(error: unknown): {
  code: AuthErrorCode;
  message: string;
} {
  if (error instanceof AuthServiceError) {
    return { code: error.code, message: error.message };
  }
  const codeLike =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : 'auth/unknown';
  return {
    code: 'auth/unknown',
    message: mapAuthErrorToIndonesian(codeLike),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<AuthErrorCode | null>(null);

  useEffect(() => {
    const unsubscribe = authService.onAuthStateChanged((currentUser) => {
      setUser(currentUser);
      setIsInitializing(false);
    });
    return unsubscribe;
  }, []);

  const clearError = useCallback(() => {
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  const signIn = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        await authService.signInWithEmailAndPassword(email, password);
        return true;
      } catch (error) {
        const parsed = extractAuthError(error);
        setAuthError(parsed.message);
        setAuthErrorCode(parsed.code);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const registerOwner = useCallback(
    async (input: RegisterOwnerInput): Promise<RegisterOwnerResult | null> => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        if (!authService.registerOwner) {
          throw new AuthServiceError(
            'auth/unknown',
            'Layanan pendaftaran belum tersedia.'
          );
        }
        return await authService.registerOwner(input);
      } catch (error) {
        const parsed = extractAuthError(error);
        setAuthError(parsed.message);
        setAuthErrorCode(parsed.code);
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const verifyEmail = useCallback(
    async (email: string, code: string): Promise<boolean> => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        if (!authService.verifyEmailCode) {
          throw new AuthServiceError(
            'auth/unknown',
            'Layanan verifikasi email belum tersedia.'
          );
        }
        await authService.verifyEmailCode(email, code);
        return true;
      } catch (error) {
        const parsed = extractAuthError(error);
        setAuthError(parsed.message);
        setAuthErrorCode(parsed.code);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const resendVerification = useCallback(
    async (email: string): Promise<VerificationCodeResendResult | null> => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        if (!authService.resendEmailVerification) {
          throw new AuthServiceError(
            'auth/unknown',
            'Layanan kirim ulang kode belum tersedia.'
          );
        }
        return await authService.resendEmailVerification(email);
      } catch (error) {
        const parsed = extractAuthError(error);
        setAuthError(parsed.message);
        setAuthErrorCode(parsed.code);
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const requestPasswordReset = useCallback(
    async (email: string): Promise<PasswordResetRequestResult | null> => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        if (!authService.requestPasswordReset) {
          throw new AuthServiceError(
            'auth/unknown',
            'Layanan lupa kata sandi belum tersedia.'
          );
        }
        return await authService.requestPasswordReset(email);
      } catch (error) {
        const parsed = extractAuthError(error);
        setAuthError(parsed.message);
        setAuthErrorCode(parsed.code);
        return null;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const confirmPasswordReset = useCallback(
    async (
      email: string,
      code: string,
      newPassword: string,
      confirmPassword: string
    ): Promise<boolean> => {
      setIsSubmitting(true);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        if (!authService.confirmPasswordReset) {
          throw new AuthServiceError(
            'auth/unknown',
            'Layanan atur ulang sandi belum tersedia.'
          );
        }
        await authService.confirmPasswordReset(
          email,
          code,
          newPassword,
          confirmPassword
        );
        return true;
      } catch (error) {
        const parsed = extractAuthError(error);
        setAuthError(parsed.message);
        setAuthErrorCode(parsed.code);
        return false;
      } finally {
        setIsSubmitting(false);
      }
    },
    []
  );

  const signOut = useCallback(async (): Promise<void> => {
    await authService.signOut();
    setAuthError(null);
    setAuthErrorCode(null);
  }, []);

  const refreshSessionUser = useCallback((updatedUser: AuthUser) => {
    authService.refreshCurrentSession?.(updatedUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isInitializing,
        isSubmitting,
        authError,
        authErrorCode,
        signIn,
        registerOwner,
        verifyEmail,
        resendVerification,
        requestPasswordReset,
        confirmPasswordReset,
        signOut,
        refreshSessionUser,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth harus digunakan di dalam AuthProvider.');
  }
  return context;
}
