import React from 'react';
import { LogOut } from 'lucide-react';
import { APP_IDENTITY, NAVIGATION_ITEMS } from '../config/appConfig';
import { AuthUser } from '../types/auth';
import { NavItemId } from '../types/navigation';

interface HeaderBarProps {
  activeNav: NavItemId;
  user: AuthUser;
  onLogout: () => void;
}

export function HeaderBar({ activeNav, user, onLogout }: HeaderBarProps) {
  const currentItem =
    NAVIGATION_ITEMS.find((item) => item.id === activeNav) ?? NAVIGATION_ITEMS[0];

  return (
    <header className="hidden md:flex items-center justify-between gap-8 px-6 lg:px-8 h-16 bg-white border-b border-neutral-200 sticky top-0 z-20">
      {/* Breadcrumb halaman aktif */}
      <div className="flex items-center gap-2 text-sm min-w-0">
        <span className="font-display font-bold text-[#134E3A] whitespace-nowrap shrink-0">
          {APP_IDENTITY.name}
        </span>
        <span className="text-neutral-300" aria-hidden="true">
          /
        </span>
        <h1 className="font-display font-semibold text-neutral-900 truncate">
          {currentItem.label}
        </h1>
      </div>

      {/* Info Mata Uang & Akun */}
      <div className="flex items-center gap-6 shrink-0">
        <span className="text-xs text-neutral-500 whitespace-nowrap shrink-0 hidden lg:inline">
          Mata Uang: <strong className="font-medium text-neutral-800">{APP_IDENTITY.currencyLabel}</strong>
        </span>

        <div className="flex items-center gap-3">
          {user.avatarDataUrl ? (
            <img
              src={user.avatarDataUrl}
              alt={user.displayName}
              className="w-8 h-8 rounded-full object-cover border border-neutral-200 shrink-0 hidden lg:block"
            />
          ) : null}
          <div className="text-right hidden lg:block">
            <p className="text-sm font-medium text-neutral-900 leading-none">
              {user.displayName}
            </p>
            <p className="text-xs text-neutral-500 mt-1 leading-none">
              {user.role}
            </p>
          </div>
          <button
            type="button"
            onClick={onLogout}
            className="min-h-[40px] px-4 py-2 rounded-xl border border-neutral-200 bg-white hover:bg-[#F5F7F6] text-neutral-700 hover:text-[#134E3A] text-xs font-medium inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </header>
  );
}
