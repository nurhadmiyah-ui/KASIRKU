import { AuthUser, UserRole } from '../types/auth';
import {
  AccountStatus,
  ALL_USER_ROLES,
  ROLE_PERMISSION_SPECS,
  RoleFilterOption,
  StatusFilterOption,
  StoreUserAccount,
  UserFormInput,
  UserSummaryMetrics,
} from '../types/user';

export const USERS_STORAGE_KEY = 'kasirku_users_v1';
export const DEFAULT_STORE_ID = 'toko_utama';
export const DEFAULT_STORE_NAME = 'Toko Utama KASIRKU';
export const USERS_UPDATED_EVENT = 'kasirku:users-updated';

const LEGACY_PASSWORD_SALT = 'kasirku_salt_v1_';
const HASH_ITERATIONS = 5000;
const VERIFICATION_CODE_TTL_MS = 15 * 60 * 1000;
const CODE_RESEND_COOLDOWN_MS = 30 * 1000;
const MAX_CODE_ATTEMPTS = 5;

function hasWindow(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

function rightRotate(value: number, amount: number): number {
  return (value >>> amount) | (value << (32 - amount));
}

function sha256Hex(ascii: string): string {
  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';

  const words: number[] = [];
  const asciiBitLength = ascii.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
      primeCounter++;
    }
  }

  let input = ascii + '\x80';
  while ((input.length % 64) - 56) input += '\x00';

  for (let i = 0; i < input.length; i++) {
    const j = input.charCodeAt(i);
    if (j >> 8) {
      return sha256Hex(unescape(encodeURIComponent(ascii)));
    }
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);
      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function generateRandomHex(bytesLength: number): string {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const arr = new Uint8Array(bytesLength);
    globalThis.crypto.getRandomValues(arr);
    return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  let out = '';
  for (let i = 0; i < bytesLength; i++) {
    out += Math.floor(Math.random() * 256)
      .toString(16)
      .padStart(2, '0');
  }
  return out;
}

function generateSixDigitCode(): string {
  if (
    typeof globalThis !== 'undefined' &&
    globalThis.crypto &&
    typeof globalThis.crypto.getRandomValues === 'function'
  ) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return String(100000 + (arr[0] % 900000));
  }
  return String(Math.floor(100000 + Math.random() * 900000));
}

function stretchHash(secret: string, salt: string, iterations: number): string {
  let digest = sha256Hex(`${salt}:${secret}`);
  for (let i = 1; i < iterations; i++) {
    digest = sha256Hex(`${digest}:${salt}`);
  }
  return digest;
}

export function hashPassword(plainPassword: string): string {
  const salt = generateRandomHex(16);
  const digest = stretchHash(plainPassword, salt, HASH_ITERATIONS);
  return `v2$${HASH_ITERATIONS}$${salt}$${digest}`;
}

export function isLegacyPasswordHash(storedHash: string): boolean {
  return Boolean(storedHash) && !storedHash.startsWith('v2$');
}

export function verifyPasswordHash(
  plainPassword: string,
  expectedHash: string
): boolean {
  if (!plainPassword || !expectedHash) return false;

  if (expectedHash.startsWith('v2$')) {
    const parts = expectedHash.split('$');
    if (parts.length !== 4) return false;
    const iterations = Number(parts[1]);
    const salt = parts[2];
    const targetDigest = parts[3];
    if (!Number.isFinite(iterations) || iterations < 1 || !salt || !targetDigest) {
      return false;
    }
    const candidateDigest = stretchHash(plainPassword, salt, iterations);
    return constantTimeEqual(candidateDigest, targetDigest);
  }

  // Dukungan kompatibilitas mundur bagi akun lama (tidak pernah dihapus)
  const legacyCandidate = sha256Hex(`${LEGACY_PASSWORD_SALT}${plainPassword}`);
  return constantTimeEqual(legacyCandidate, expectedHash);
}

function hashVerificationCode(code: string): string {
  const salt = generateRandomHex(8);
  const digest = sha256Hex(`otp:${salt}:${code.trim()}`);
  return `otp$${salt}$${digest}`;
}

function verifyHashedCode(code: string, expectedHash: string | undefined): boolean {
  if (!code || !expectedHash) return false;
  const parts = expectedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'otp') return false;
  const salt = parts[1];
  const targetDigest = parts[2];
  const candidate = sha256Hex(`otp:${salt}:${code.trim()}`);
  return constantTimeEqual(candidate, targetDigest);
}

export function upgradePasswordHashIfLegacy(
  userId: string,
  plainPassword: string
): StoreUserAccount | null {
  const allUsers = loadAllUsers();
  const target = allUsers.find((u) => u.id === userId);
  if (!target || !isLegacyPasswordHash(target.passwordHash)) {
    return target ?? null;
  }
  const upgraded: StoreUserAccount = {
    ...target,
    passwordHash: hashPassword(plainPassword),
    updatedAt: new Date().toISOString(),
  };
  saveAllUsers(allUsers.map((u) => (u.id === target.id ? upgraded : u)));
  return upgraded;
}

export function normalizeUserRole(rawRole: string | undefined): UserRole {
  if (rawRole === 'Pemilik Usaha' || rawRole === 'Pemilik Toko' || rawRole === 'Owner') {
    return 'Pemilik Toko';
  }
  if (rawRole === 'Admin') return 'Admin';
  if (rawRole === 'Karyawan' || rawRole === 'Pegawai') return 'Karyawan';
  return 'Kasir';
}

export function normalizeAuthUser(user: AuthUser): AuthUser {
  return {
    ...user,
    role: normalizeUserRole(user.role),
    storeId: user.storeId || DEFAULT_STORE_ID,
    storeName: user.storeName || DEFAULT_STORE_NAME,
    emailVerified: user.emailVerified ?? true,
  };
}

function normalizeRecord(raw: unknown): StoreUserAccount | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<StoreUserAccount> & { role?: string };
  if (!r.id || !r.email || !r.fullName) return null;

  return {
    id: String(r.id),
    storeId: r.storeId ? String(r.storeId) : DEFAULT_STORE_ID,
    storeName: r.storeName ? String(r.storeName) : DEFAULT_STORE_NAME,
    fullName: String(r.fullName),
    email: String(r.email).trim().toLowerCase(),
    phone: r.phone ? String(r.phone) : '-',
    avatarDataUrl: typeof r.avatarDataUrl === 'string' ? r.avatarDataUrl : '',
    role: normalizeUserRole(r.role),
    status: r.status === 'nonaktif' ? 'nonaktif' : 'aktif',
    joinedAt: r.joinedAt ? String(r.joinedAt) : new Date().toISOString(),
    updatedAt: r.updatedAt ? String(r.updatedAt) : new Date().toISOString(),
    passwordHash: r.passwordHash ? String(r.passwordHash) : '',
    // Akun lama tanpa kolom emailVerified tetap aktif agar pengguna terdahulu tidak terkunci
    emailVerified: typeof r.emailVerified === 'boolean' ? r.emailVerified : true,
    verificationCodeHash: r.verificationCodeHash
      ? String(r.verificationCodeHash)
      : undefined,
    verificationExpiresAt: r.verificationExpiresAt
      ? String(r.verificationExpiresAt)
      : undefined,
    verificationSentAt: r.verificationSentAt
      ? String(r.verificationSentAt)
      : undefined,
    verificationAttempts:
      typeof r.verificationAttempts === 'number' ? r.verificationAttempts : 0,
    resetCodeHash: r.resetCodeHash ? String(r.resetCodeHash) : undefined,
    resetExpiresAt: r.resetExpiresAt ? String(r.resetExpiresAt) : undefined,
    resetSentAt: r.resetSentAt ? String(r.resetSentAt) : undefined,
    resetAttempts: typeof r.resetAttempts === 'number' ? r.resetAttempts : 0,
  };
}

export function loadAllUsers(): StoreUserAccount[] {
  if (!hasWindow()) {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) {
      return [];
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }

    return parsed
      .map(normalizeRecord)
      .filter((item): item is StoreUserAccount => item !== null);
  } catch {
    return [];
  }
}

export function hasRegisteredUsers(): boolean {
  return loadAllUsers().length > 0;
}

export function saveAllUsers(users: StoreUserAccount[]): void {
  if (!hasWindow()) return;
  try {
    window.localStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
    window.dispatchEvent(new CustomEvent(USERS_UPDATED_EVENT));
  } catch {
    // Abaikan jika penyimpanan lokal dibatasi
  }
}

export function loadUsersForStore(storeId: string): StoreUserAccount[] {
  return loadAllUsers()
    .filter((user) => user.storeId === storeId)
    .sort((a, b) => new Date(a.joinedAt).getTime() - new Date(b.joinedAt).getTime());
}

export function findUserByEmail(email: string): StoreUserAccount | null {
  const normalized = email.trim().toLowerCase();
  if (!normalized) return null;
  return loadAllUsers().find((u) => u.email.toLowerCase() === normalized) ?? null;
}

export function findUserById(userId: string): StoreUserAccount | null {
  return loadAllUsers().find((u) => u.id === userId) ?? null;
}

export function toAuthUser(account: StoreUserAccount): AuthUser {
  return {
    uid: account.id,
    email: account.email,
    displayName: account.fullName,
    phone: account.phone,
    avatarDataUrl: account.avatarDataUrl || '',
    role: account.role,
    storeId: account.storeId,
    storeName: account.storeName,
    emailVerified: account.emailVerified ?? true,
  };
}

export function summarizeUsers(users: StoreUserAccount[]): UserSummaryMetrics {
  const roleCounts: Record<UserRole, number> = {
    'Pemilik Toko': 0,
    Admin: 0,
    Kasir: 0,
    Karyawan: 0,
  };

  let activeUsers = 0;
  let inactiveUsers = 0;

  for (const user of users) {
    if (user.status === 'aktif') {
      activeUsers++;
    } else {
      inactiveUsers++;
    }
    if (ALL_USER_ROLES.includes(user.role)) {
      roleCounts[user.role]++;
    }
  }

  return {
    totalUsers: users.length,
    activeUsers,
    inactiveUsers,
    roleCounts,
  };
}

export function filterUsers(
  users: StoreUserAccount[],
  searchQuery: string,
  roleFilter: RoleFilterOption,
  statusFilter: StatusFilterOption
): StoreUserAccount[] {
  const q = searchQuery.trim().toLowerCase();

  return users.filter((user) => {
    if (roleFilter !== 'semua' && user.role !== roleFilter) {
      return false;
    }
    if (statusFilter !== 'semua' && user.status !== statusFilter) {
      return false;
    }
    if (q) {
      const matchesName = user.fullName.toLowerCase().includes(q);
      const matchesEmail = user.email.toLowerCase().includes(q);
      const matchesPhone = user.phone.toLowerCase().includes(q);
      if (!matchesName && !matchesEmail && !matchesPhone) {
        return false;
      }
    }
    return true;
  });
}

export function canActorAddUsers(actor: AuthUser): boolean {
  const spec = ROLE_PERMISSION_SPECS[normalizeUserRole(actor.role)];
  return spec.canAddUsers;
}

export function canActorEditUser(
  actor: AuthUser,
  target: StoreUserAccount
): boolean {
  if (actor.storeId !== target.storeId) return false;
  const actorRole = normalizeUserRole(actor.role);

  if (actorRole === 'Pemilik Toko') return true;
  if (actorRole === 'Admin') {
    // Admin tidak boleh mengubah akun Pemilik Toko
    return target.role !== 'Pemilik Toko';
  }
  return false;
}

export function canActorToggleStatus(
  actor: AuthUser,
  target: StoreUserAccount
): boolean {
  if (actor.uid === target.id) return false;
  return canActorEditUser(actor, target);
}

export function canActorDeleteUser(
  actor: AuthUser,
  target: StoreUserAccount
): boolean {
  if (actor.storeId !== target.storeId) return false;
  if (actor.uid === target.id) return false;

  const actorRole = normalizeUserRole(actor.role);
  // Admin, Kasir, dan Karyawan tidak boleh menghapus akun Pemilik Toko
  if (target.role === 'Pemilik Toko' && actorRole !== 'Pemilik Toko') {
    return false;
  }

  if (actorRole === 'Pemilik Toko') return true;
  if (actorRole === 'Admin') {
    return target.role === 'Kasir' || target.role === 'Karyawan';
  }
  return false;
}

export function getAssignableRolesForActor(actor: AuthUser): UserRole[] {
  const actorRole = normalizeUserRole(actor.role);
  return ROLE_PERMISSION_SPECS[actorRole].assignableRoles;
}

export interface UserMutationResult {
  ok: boolean;
  error?: string;
  users?: StoreUserAccount[];
  affectedUser?: StoreUserAccount;
}

function validateUserFields(
  input: UserFormInput,
  allUsers: StoreUserAccount[],
  editingUserId?: string
): string | null {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = input.phone.trim();

  if (fullName.length < 2) {
    return 'Nama lengkap wajib diisi minimal 2 karakter.';
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return 'Format email tidak valid. Periksa kembali penulisan email.';
  }

  const emailDuplicate = allUsers.find(
    (u) => u.email.toLowerCase() === email && u.id !== editingUserId
  );
  if (emailDuplicate) {
    return 'Email tersebut sudah terdaftar pada akun lain.';
  }

  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length < 8 || digitsOnly.length > 16) {
    return 'Nomor HP wajib diisi 8–16 digit angka yang valid.';
  }

  if (!editingUserId) {
    if (!input.password || input.password.length < 6) {
      return 'Kata sandi wajib diisi minimal 6 karakter agar akun dapat login.';
    }
    if (input.password !== input.confirmPassword) {
      return 'Konfirmasi kata sandi tidak cocok.';
    }
  } else if (input.password && input.password.length > 0) {
    if (input.password.length < 6) {
      return 'Kata sandi baru minimal harus 6 karakter.';
    }
    if (input.password !== input.confirmPassword) {
      return 'Konfirmasi kata sandi baru tidak cocok.';
    }
  }

  return null;
}

export function createUserAccount(
  actor: AuthUser,
  input: UserFormInput,
  existingAllUsers?: StoreUserAccount[]
): UserMutationResult {
  if (!canActorAddUsers(actor)) {
    return {
      ok: false,
      error: 'Jabatan Anda tidak memiliki hak akses untuk menambah pengguna.',
    };
  }

  const allowedRoles = getAssignableRolesForActor(actor);
  if (!allowedRoles.includes(input.role)) {
    return {
      ok: false,
      error: `Anda tidak dapat memberikan jabatan ${input.role}.`,
    };
  }

  const allUsers = existingAllUsers ?? loadAllUsers();
  const validationError = validateUserFields(input, allUsers);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const now = new Date().toISOString();
  const newUser: StoreUserAccount = {
    id: `usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    storeId: actor.storeId || DEFAULT_STORE_ID,
    storeName: actor.storeName || DEFAULT_STORE_NAME,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    role: input.role,
    status: input.status === 'nonaktif' ? 'nonaktif' : 'aktif',
    joinedAt: now,
    updatedAt: now,
    passwordHash: hashPassword(input.password!),
    emailVerified: true,
  };

  const nextAll = [...allUsers, newUser];
  if (!existingAllUsers) {
    saveAllUsers(nextAll);
  }

  return {
    ok: true,
    users: nextAll.filter((u) => u.storeId === newUser.storeId),
    affectedUser: newUser,
  };
}

export function updateUserAccount(
  actor: AuthUser,
  targetUserId: string,
  input: UserFormInput,
  existingAllUsers?: StoreUserAccount[]
): UserMutationResult {
  const allUsers = existingAllUsers ?? loadAllUsers();
  const target = allUsers.find((u) => u.id === targetUserId);

  if (!target) {
    return { ok: false, error: 'Akun pengguna tidak ditemukan.' };
  }

  if (target.storeId !== actor.storeId) {
    return {
      ok: false,
      error: 'Akses ditolak. Anda hanya dapat mengatur akun pada toko Anda.',
    };
  }

  if (!canActorEditUser(actor, target)) {
    return {
      ok: false,
      error: 'Anda tidak memiliki hak akses untuk mengubah akun ini.',
    };
  }

  const allowedRoles = getAssignableRolesForActor(actor);
  const nextRole = target.id === actor.uid && actor.role === 'Pemilik Toko'
    ? 'Pemilik Toko'
    : input.role;

  if (!allowedRoles.includes(nextRole) && nextRole !== target.role) {
    return {
      ok: false,
      error: `Anda tidak dapat mengubah jabatan menjadi ${nextRole}.`,
    };
  }

  // Cegah menonaktifkan atau menurunkan satu-satunya Pemilik Toko aktif
  if (target.role === 'Pemilik Toko') {
    const otherActiveOwners = allUsers.filter(
      (u) =>
        u.storeId === target.storeId &&
        u.id !== target.id &&
        u.role === 'Pemilik Toko' &&
        u.status === 'aktif'
    );
    if (
      otherActiveOwners.length === 0 &&
      (nextRole !== 'Pemilik Toko' || input.status !== 'aktif')
    ) {
      return {
        ok: false,
        error:
          'Toko wajib memiliki minimal satu akun Pemilik Toko yang aktif.',
      };
    }
  }

  const validationError = validateUserFields(input, allUsers, target.id);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const updatedUser: StoreUserAccount = {
    ...target,
    fullName: input.fullName.trim(),
    email: input.email.trim().toLowerCase(),
    phone: input.phone.trim(),
    role: nextRole,
    status: input.status,
    updatedAt: new Date().toISOString(),
    passwordHash:
      input.password && input.password.length >= 6
        ? hashPassword(input.password)
        : target.passwordHash,
  };

  const nextAll = allUsers.map((u) => (u.id === target.id ? updatedUser : u));
  if (!existingAllUsers) {
    saveAllUsers(nextAll);
  }

  return {
    ok: true,
    users: nextAll.filter((u) => u.storeId === actor.storeId),
    affectedUser: updatedUser,
  };
}

export function toggleUserAccountStatus(
  actor: AuthUser,
  targetUserId: string,
  existingAllUsers?: StoreUserAccount[]
): UserMutationResult {
  const allUsers = existingAllUsers ?? loadAllUsers();
  const target = allUsers.find((u) => u.id === targetUserId);

  if (!target) {
    return { ok: false, error: 'Akun pengguna tidak ditemukan.' };
  }

  if (target.storeId !== actor.storeId) {
    return {
      ok: false,
      error: 'Akses ditolak. Pengguna bukan bagian dari toko Anda.',
    };
  }

  if (target.id === actor.uid) {
    return {
      ok: false,
      error: 'Anda tidak dapat menonaktifkan akun yang sedang digunakan.',
    };
  }

  if (!canActorToggleStatus(actor, target)) {
    return {
      ok: false,
      error: 'Anda tidak memiliki izin mengubah status akun ini.',
    };
  }

  const nextStatus: AccountStatus =
    target.status === 'aktif' ? 'nonaktif' : 'aktif';

  if (target.role === 'Pemilik Toko' && nextStatus === 'nonaktif') {
    const otherActiveOwners = allUsers.filter(
      (u) =>
        u.storeId === target.storeId &&
        u.id !== target.id &&
        u.role === 'Pemilik Toko' &&
        u.status === 'aktif'
    );
    if (otherActiveOwners.length === 0) {
      return {
        ok: false,
        error:
          'Tidak dapat menonaktifkan satu-satunya akun Pemilik Toko yang aktif.',
      };
    }
  }

  const updated: StoreUserAccount = {
    ...target,
    status: nextStatus,
    updatedAt: new Date().toISOString(),
  };

  const nextAll = allUsers.map((u) => (u.id === target.id ? updated : u));
  if (!existingAllUsers) {
    saveAllUsers(nextAll);
  }

  return {
    ok: true,
    users: nextAll.filter((u) => u.storeId === actor.storeId),
    affectedUser: updated,
  };
}

export function deleteUserAccount(
  actor: AuthUser,
  targetUserId: string,
  existingAllUsers?: StoreUserAccount[]
): UserMutationResult {
  const allUsers = existingAllUsers ?? loadAllUsers();
  const target = allUsers.find((u) => u.id === targetUserId);

  if (!target) {
    return { ok: false, error: 'Akun pengguna tidak ditemukan.' };
  }

  if (target.storeId !== actor.storeId) {
    return {
      ok: false,
      error: 'Akses ditolak. Anda hanya dapat menghapus akun milik toko Anda.',
    };
  }

  if (target.id === actor.uid) {
    return {
      ok: false,
      error: 'Anda tidak dapat menghapus akun yang sedang aktif digunakan.',
    };
  }

  if (target.role === 'Pemilik Toko' && normalizeUserRole(actor.role) !== 'Pemilik Toko') {
    return {
      ok: false,
      error: 'Admin dan kasir tidak diizinkan menghapus akun Pemilik Toko.',
    };
  }

  if (!canActorDeleteUser(actor, target)) {
    return {
      ok: false,
      error: 'Anda tidak memiliki hak akses untuk menghapus akun ini.',
    };
  }

  const nextAll = allUsers.filter((u) => u.id !== target.id);
  if (!existingAllUsers) {
    saveAllUsers(nextAll);
  }

  return {
    ok: true,
    users: nextAll.filter((u) => u.storeId === actor.storeId),
    affectedUser: target,
  };
}

export function formatJoinedDate(isoDate: string): string {
  try {
    return new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function updateOwnProfile(
  actor: AuthUser,
  input: { fullName: string; phone: string; avatarDataUrl?: string }
): UserMutationResult {
  const fullName = input.fullName.trim();
  const phone = input.phone.trim();

  if (fullName.length < 2) {
    return { ok: false, error: 'Nama lengkap wajib diisi minimal 2 karakter.' };
  }

  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length < 8 || digitsOnly.length > 16) {
    return { ok: false, error: 'Nomor HP wajib diisi 8–16 digit angka yang valid.' };
  }

  const allUsers = loadAllUsers();
  const target = allUsers.find((u) => u.id === actor.uid);
  if (!target) {
    return { ok: false, error: 'Data akun Anda tidak ditemukan.' };
  }

  const updated: StoreUserAccount = {
    ...target,
    fullName,
    phone,
    avatarDataUrl:
      input.avatarDataUrl !== undefined
        ? input.avatarDataUrl
        : target.avatarDataUrl ?? '',
    updatedAt: new Date().toISOString(),
  };

  const nextAll = allUsers.map((u) => (u.id === target.id ? updated : u));
  saveAllUsers(nextAll);

  return {
    ok: true,
    users: nextAll.filter((u) => u.storeId === actor.storeId),
    affectedUser: updated,
  };
}

export function changeOwnPassword(
  actor: AuthUser,
  input: {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
  }
): { ok: boolean; error?: string } {
  if (!input.currentPassword) {
    return { ok: false, error: 'Kata sandi saat ini wajib diisi.' };
  }
  if (!input.newPassword || input.newPassword.length < 6) {
    return { ok: false, error: 'Kata sandi baru minimal harus 6 karakter.' };
  }
  if (input.newPassword !== input.confirmPassword) {
    return { ok: false, error: 'Konfirmasi kata sandi baru tidak cocok.' };
  }

  const allUsers = loadAllUsers();
  const target = allUsers.find((u) => u.id === actor.uid);
  if (!target) {
    return { ok: false, error: 'Akun Anda tidak ditemukan.' };
  }

  if (!verifyPasswordHash(input.currentPassword, target.passwordHash)) {
    return { ok: false, error: 'Kata sandi saat ini salah.' };
  }

  const updated: StoreUserAccount = {
    ...target,
    passwordHash: hashPassword(input.newPassword),
    updatedAt: new Date().toISOString(),
  };

  const nextAll = allUsers.map((u) => (u.id === target.id ? updated : u));
  saveAllUsers(nextAll);

  return { ok: true };
}

export function syncStoreNameAcrossStoreUsers(
  storeId: string,
  nextStoreName: string
): void {
  const cleanName = nextStoreName.trim();
  if (!cleanName) return;

  const allUsers = loadAllUsers();
  let changed = false;
  const nextAll = allUsers.map((u) => {
    if (u.storeId === storeId && u.storeName !== cleanName) {
      changed = true;
      return { ...u, storeName: cleanName, updatedAt: new Date().toISOString() };
    }
    return u;
  });

  if (changed) {
    saveAllUsers(nextAll);
  }
}

export interface OwnerRegistrationOutcome {
  ok: boolean;
  error?: string;
  errorCode?:
    | 'auth/invalid-email'
    | 'auth/weak-password'
    | 'auth/email-already-in-use'
    | 'auth/unknown';
  account?: StoreUserAccount;
  verificationCode?: string;
  verificationExpiresAt?: string;
}

export function registerOwnerAccount(input: {
  fullName: string;
  email: string;
  phone?: string;
  storeName?: string;
  password: string;
  confirmPassword: string;
}): OwnerRegistrationOutcome {
  const fullName = input.fullName.trim();
  const email = input.email.trim().toLowerCase();
  const phone = (input.phone || '').trim();
  const storeName = (input.storeName || '').trim() || `Toko ${fullName}`;

  if (fullName.length < 2) {
    return {
      ok: false,
      errorCode: 'auth/unknown',
      error: 'Nama lengkap wajib diisi minimal 2 karakter.',
    };
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      ok: false,
      errorCode: 'auth/invalid-email',
      error: 'Format email tidak valid. Periksa kembali penulisan email.',
    };
  }

  if (phone) {
    const digitsOnly = phone.replace(/\D/g, '');
    if (digitsOnly.length < 8 || digitsOnly.length > 16) {
      return {
        ok: false,
        errorCode: 'auth/unknown',
        error: 'Nomor HP harus berisi 8 sampai 16 digit angka.',
      };
    }
  }

  if (!input.password || input.password.length < 6) {
    return {
      ok: false,
      errorCode: 'auth/weak-password',
      error: 'Kata sandi wajib berisi minimal 6 karakter.',
    };
  }

  if (input.password !== input.confirmPassword) {
    return {
      ok: false,
      errorCode: 'auth/weak-password',
      error: 'Konfirmasi kata sandi tidak cocok.',
    };
  }

  const allUsers = loadAllUsers();
  if (allUsers.some((u) => u.email.toLowerCase() === email)) {
    return {
      ok: false,
      errorCode: 'auth/email-already-in-use',
      error: 'Email tersebut sudah terdaftar. Silakan masuk atau pakai email lain.',
    };
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const expiresIso = new Date(nowMs + VERIFICATION_CODE_TTL_MS).toISOString();
  const verificationCode = generateSixDigitCode();
  const uniqueSuffix = `${nowMs}_${generateRandomHex(3)}`;

  const ownerAccount: StoreUserAccount = {
    id: `usr_${uniqueSuffix}`,
    storeId: `toko_${uniqueSuffix}`,
    storeName,
    fullName,
    email,
    phone: phone || '-',
    role: 'Pemilik Toko',
    status: 'aktif',
    joinedAt: nowIso,
    updatedAt: nowIso,
    passwordHash: hashPassword(input.password),
    emailVerified: false,
    verificationCodeHash: hashVerificationCode(verificationCode),
    verificationExpiresAt: expiresIso,
    verificationSentAt: nowIso,
    verificationAttempts: 0,
  };

  saveAllUsers([...allUsers, ownerAccount]);

  return {
    ok: true,
    account: ownerAccount,
    verificationCode,
    verificationExpiresAt: expiresIso,
  };
}

export interface CodeOperationOutcome {
  ok: boolean;
  error?: string;
  errorCode?:
    | 'auth/invalid-email'
    | 'auth/user-not-found'
    | 'auth/invalid-verification-code'
    | 'auth/code-expired'
    | 'auth/too-many-requests'
    | 'auth/weak-password'
    | 'auth/unknown';
  account?: StoreUserAccount;
  code?: string;
  expiresAt?: string;
}

export function issueEmailVerificationCode(email: string): CodeOperationOutcome {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return {
      ok: false,
      errorCode: 'auth/invalid-email',
      error: 'Format email tidak valid.',
    };
  }

  const allUsers = loadAllUsers();
  const target = allUsers.find((u) => u.email.toLowerCase() === normalized);
  if (!target) {
    return {
      ok: false,
      errorCode: 'auth/user-not-found',
      error: 'Akun dengan email tersebut tidak ditemukan.',
    };
  }

  if (target.emailVerified) {
    return { ok: true, account: target };
  }

  const nowMs = Date.now();
  if (target.verificationSentAt) {
    const elapsed = nowMs - new Date(target.verificationSentAt).getTime();
    if (elapsed < CODE_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((CODE_RESEND_COOLDOWN_MS - elapsed) / 1000);
      return {
        ok: false,
        errorCode: 'auth/too-many-requests',
        error: `Mohon tunggu ${waitSec} detik sebelum meminta kode baru.`,
      };
    }
  }

  const code = generateSixDigitCode();
  const nowIso = new Date(nowMs).toISOString();
  const expiresIso = new Date(nowMs + VERIFICATION_CODE_TTL_MS).toISOString();

  const updated: StoreUserAccount = {
    ...target,
    verificationCodeHash: hashVerificationCode(code),
    verificationExpiresAt: expiresIso,
    verificationSentAt: nowIso,
    verificationAttempts: 0,
    updatedAt: nowIso,
  };

  saveAllUsers(allUsers.map((u) => (u.id === target.id ? updated : u)));

  return {
    ok: true,
    account: updated,
    code,
    expiresAt: expiresIso,
  };
}

export function verifyEmailWithCode(
  email: string,
  code: string
): CodeOperationOutcome {
  const normalized = email.trim().toLowerCase();
  const cleanCode = code.trim();
  if (!normalized || !cleanCode) {
    return {
      ok: false,
      errorCode: 'auth/invalid-verification-code',
      error: 'Masukkan kode verifikasi 6 digit.',
    };
  }

  const allUsers = loadAllUsers();
  const target = allUsers.find((u) => u.email.toLowerCase() === normalized);
  if (!target) {
    return {
      ok: false,
      errorCode: 'auth/user-not-found',
      error: 'Akun tidak ditemukan.',
    };
  }

  if (target.emailVerified) {
    return { ok: true, account: target };
  }

  const attempts = target.verificationAttempts ?? 0;
  if (attempts >= MAX_CODE_ATTEMPTS) {
    return {
      ok: false,
      errorCode: 'auth/too-many-requests',
      error: 'Batas percobaan tercapai. Silakan kirim ulang kode verifikasi baru.',
    };
  }

  if (
    !target.verificationExpiresAt ||
    Date.now() > new Date(target.verificationExpiresAt).getTime()
  ) {
    return {
      ok: false,
      errorCode: 'auth/code-expired',
      error: 'Kode verifikasi telah kedaluwarsa. Minta kode baru untuk melanjutkan.',
    };
  }

  if (!verifyHashedCode(cleanCode, target.verificationCodeHash)) {
    const failedUpdate: StoreUserAccount = {
      ...target,
      verificationAttempts: attempts + 1,
      updatedAt: new Date().toISOString(),
    };
    saveAllUsers(allUsers.map((u) => (u.id === target.id ? failedUpdate : u)));
    return {
      ok: false,
      errorCode: 'auth/invalid-verification-code',
      error: 'Kode verifikasi tidak sesuai. Periksa kembali angka yang dimasukkan.',
    };
  }

  const verified: StoreUserAccount = {
    ...target,
    emailVerified: true,
    verificationCodeHash: undefined,
    verificationExpiresAt: undefined,
    verificationAttempts: 0,
    updatedAt: new Date().toISOString(),
  };

  saveAllUsers(allUsers.map((u) => (u.id === target.id ? verified : u)));
  return { ok: true, account: verified };
}

export function issuePasswordResetCode(email: string): CodeOperationOutcome {
  const normalized = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return {
      ok: false,
      errorCode: 'auth/invalid-email',
      error: 'Format email tidak valid. Periksa kembali penulisan email.',
    };
  }

  const allUsers = loadAllUsers();
  const target = allUsers.find((u) => u.email.toLowerCase() === normalized);
  if (!target) {
    return {
      ok: false,
      errorCode: 'auth/user-not-found',
      error: 'Email tersebut belum terdaftar pada sistem KASIRKU.',
    };
  }

  if (target.status !== 'aktif') {
    return {
      ok: false,
      errorCode: 'auth/unknown',
      error: 'Akun sedang dinonaktifkan. Hubungi Pemilik Toko untuk mengaktifkannya.',
    };
  }

  const nowMs = Date.now();
  if (target.resetSentAt) {
    const elapsed = nowMs - new Date(target.resetSentAt).getTime();
    if (elapsed < CODE_RESEND_COOLDOWN_MS) {
      const waitSec = Math.ceil((CODE_RESEND_COOLDOWN_MS - elapsed) / 1000);
      return {
        ok: false,
        errorCode: 'auth/too-many-requests',
        error: `Mohon tunggu ${waitSec} detik sebelum meminta kode atur ulang baru.`,
      };
    }
  }

  const code = generateSixDigitCode();
  const nowIso = new Date(nowMs).toISOString();
  const expiresIso = new Date(nowMs + VERIFICATION_CODE_TTL_MS).toISOString();

  const updated: StoreUserAccount = {
    ...target,
    resetCodeHash: hashVerificationCode(code),
    resetExpiresAt: expiresIso,
    resetSentAt: nowIso,
    resetAttempts: 0,
    updatedAt: nowIso,
  };

  saveAllUsers(allUsers.map((u) => (u.id === target.id ? updated : u)));

  return {
    ok: true,
    account: updated,
    code,
    expiresAt: expiresIso,
  };
}

export function confirmPasswordResetWithCode(input: {
  email: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}): CodeOperationOutcome {
  const normalized = input.email.trim().toLowerCase();
  const cleanCode = input.code.trim();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    return {
      ok: false,
      errorCode: 'auth/invalid-email',
      error: 'Format email tidak valid.',
    };
  }

  if (!cleanCode) {
    return {
      ok: false,
      errorCode: 'auth/invalid-verification-code',
      error: 'Masukkan kode atur ulang 6 digit.',
    };
  }

  if (!input.newPassword || input.newPassword.length < 6) {
    return {
      ok: false,
      errorCode: 'auth/weak-password',
      error: 'Kata sandi baru wajib minimal 6 karakter.',
    };
  }

  if (input.newPassword !== input.confirmPassword) {
    return {
      ok: false,
      errorCode: 'auth/weak-password',
      error: 'Konfirmasi kata sandi baru tidak cocok.',
    };
  }

  const allUsers = loadAllUsers();
  const target = allUsers.find((u) => u.email.toLowerCase() === normalized);
  if (!target) {
    return {
      ok: false,
      errorCode: 'auth/user-not-found',
      error: 'Akun dengan email tersebut tidak ditemukan.',
    };
  }

  const attempts = target.resetAttempts ?? 0;
  if (attempts >= MAX_CODE_ATTEMPTS) {
    return {
      ok: false,
      errorCode: 'auth/too-many-requests',
      error: 'Terlalu banyak percobaan salah. Silakan minta kode atur ulang baru.',
    };
  }

  if (
    !target.resetExpiresAt ||
    Date.now() > new Date(target.resetExpiresAt).getTime()
  ) {
    return {
      ok: false,
      errorCode: 'auth/code-expired',
      error: 'Kode atur ulang sudah kedaluwarsa. Minta kode baru.',
    };
  }

  if (!verifyHashedCode(cleanCode, target.resetCodeHash)) {
    const failedUpdate: StoreUserAccount = {
      ...target,
      resetAttempts: attempts + 1,
      updatedAt: new Date().toISOString(),
    };
    saveAllUsers(allUsers.map((u) => (u.id === target.id ? failedUpdate : u)));
    return {
      ok: false,
      errorCode: 'auth/invalid-verification-code',
      error: 'Kode atur ulang salah. Periksa kembali angka yang dimasukkan.',
    };
  }

  const resetDone: StoreUserAccount = {
    ...target,
    passwordHash: hashPassword(input.newPassword),
    emailVerified: true,
    resetCodeHash: undefined,
    resetExpiresAt: undefined,
    resetSentAt: undefined,
    resetAttempts: 0,
    updatedAt: new Date().toISOString(),
  };

  saveAllUsers(allUsers.map((u) => (u.id === target.id ? resetDone : u)));
  return { ok: true, account: resetDone };
}
