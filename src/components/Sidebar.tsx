import React from 'react';
import { LogOut } from 'lucide-react';
import { NAV_GROUP_LABELS, NAVIGATION_ITEMS } from '../config/appConfig';
import { AuthUser } from '../types/auth';
import { NavGroupId, NavItemId } from '../types/navigation';
import { BrandLogo } from './BrandLogo';
import { NavIcon } from './NavIcon';

interface SidebarProps {
  activeNav: NavItemId;
  onSelectNav: (id: NavItemId) => void;
  user: AuthUser;
  onLogout: () => void;
}

const GROUP_ORDER: NavGroupId[] = ['utama', 'inventaris', 'operasional', 'sistem'];

export function Sidebar({ activeNav, onSelectNav, user, onLogout }: SidebarProps) {
  return (
    <aside
      aria-label="Navigasi Utama"
      className="hidden md:flex md:w-60 lg:w-64 shrink-0 bg-[#134E3A] text-white flex-col h-screen sticky top-0 border-r border-[#0E3B2C]"
    >
      {/* Logo Area */}
      <div className="px-5 py-5 border-b border-white/10">
        <BrandLogo variant="inverted" size="sm" />
      </div>

      {/* Daftar Menu Utama (10 Menu) */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {GROUP_ORDER.map((groupId) => {
          const items = NAVIGATION_ITEMS.filter((item) => item.group === groupId);
          return (
            <div key={groupId}>
              <p className="px-3 mb-1.5 text-[11px] font-medium text-white/55 tracking-wide">
                {NAV_GROUP_LABELS[groupId]}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const isActive = activeNav === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => onSelectNav(item.id)}
                        aria-current={isActive ? 'page' : undefined}
                        className={`w-full min-h-[42px] px-3 py-2 rounded-xl flex items-center gap-3 text-sm transition-colors cursor-pointer whitespace-nowrap ${
                          isActive
                            ? 'bg-white text-[#134E3A] font-semibold shadow-xs'
                            : 'text-white/85 hover:bg-white/10 hover:text-white font-normal'
                        }`}
                      >
                        <NavIcon
                          id={item.id}
                          className={`w-[18px] h-[18px] shrink-0 ${
                            isActive ? 'text-[#C89B3C]' : 'text-white/75'
                          }`}
                        />
                        <span className="truncate">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Info Pengguna & Tombol Keluar */}
      <div className="p-3 border-t border-white/10">
        <div className="px-3 py-2.5 rounded-xl bg-white/8 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            {user.avatarDataUrl ? (
              <img
                src={user.avatarDataUrl}
                alt={user.displayName}
                className="w-8 h-8 rounded-full object-cover border border-white/25 shrink-0"
              />
            ) : null}
            <div className="min-w-0">
              <p className="text-sm font-medium text-white truncate">
                {user.displayName}
              </p>
              <p className="text-xs text-white/65 truncate">{user.role}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onLogout}
            title="Keluar dari akun"
            aria-label="Keluar dari akun"
            className="min-w-[38px] min-h-[38px] flex items-center justify-center rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer shrink-0"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </div>
    </aside>
  );
}
