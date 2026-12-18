import React, { useState } from 'react';
import { LogOut, Menu, X } from 'lucide-react';
import { NAV_GROUP_LABELS, NAVIGATION_ITEMS } from '../config/appConfig';
import { AuthUser } from '../types/auth';
import { NavGroupId, NavItemId } from '../types/navigation';
import { BrandLogo } from './BrandLogo';
import { NavIcon } from './NavIcon';

interface MobileNavProps {
  activeNav: NavItemId;
  onSelectNav: (id: NavItemId) => void;
  user: AuthUser;
  onLogout: () => void;
}

const BOTTOM_QUICK_ITEMS: NavItemId[] = ['dashboard', 'kasir', 'produk', 'transaksi'];
const GROUP_ORDER: NavGroupId[] = ['utama', 'inventaris', 'operasional', 'sistem'];

export function MobileNav({
  activeNav,
  onSelectNav,
  user,
  onLogout,
}: MobileNavProps) {
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  const currentItem =
    NAVIGATION_ITEMS.find((item) => item.id === activeNav) ?? NAVIGATION_ITEMS[0];

  const handleNavigate = (id: NavItemId) => {
    onSelectNav(id);
    setIsDrawerOpen(false);
  };

  return (
    <>
      {/* Top Bar Mobile (52px) */}
      <header className="md:hidden sticky top-0 z-30 h-[52px] bg-white/95 backdrop-blur-md border-b border-neutral-200 px-3 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-label="Buka menu navigasi"
          className="min-w-[44px] min-h-[44px] -ml-1 flex items-center justify-center rounded-xl text-neutral-700 hover:bg-[#F5F7F6] transition-colors cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <span className="font-display text-base font-bold text-[#134E3A] truncate">
          {currentItem.label}
        </span>

        <button
          type="button"
          onClick={() => handleNavigate('dashboard')}
          aria-label="Kembali ke Dashboard KASIRKU"
          className="min-w-[44px] min-h-[44px] flex items-center justify-end pr-1 cursor-pointer"
        >
          <span className="font-display text-sm font-extrabold tracking-tight text-[#134E3A]">
            KASIR<span className="text-[#C89B3C]">KU</span>
          </span>
        </button>
      </header>

      {/* Bottom Tab Bar Mobile (56px) */}
      <nav
        aria-label="Navigasi Cepat Mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-[56px] bg-white/95 backdrop-blur-md border-t border-neutral-200 grid grid-cols-5 items-center"
      >
        {BOTTOM_QUICK_ITEMS.map((itemId) => {
          const item = NAVIGATION_ITEMS.find((nav) => nav.id === itemId)!;
          const isActive = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavigate(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`h-full flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
                isActive ? 'text-[#134E3A]' : 'text-neutral-500 hover:text-neutral-800'
              }`}
            >
              <NavIcon
                id={item.id}
                className={`w-5 h-5 ${isActive ? 'text-[#134E3A]' : 'text-neutral-500'}`}
              />
              <span
                className={`text-[10px] leading-none truncate max-w-full ${
                  isActive ? 'font-semibold text-[#134E3A]' : 'font-medium'
                }`}
              >
                {item.shortLabel}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => setIsDrawerOpen(true)}
          aria-expanded={isDrawerOpen}
          className={`h-full flex flex-col items-center justify-center gap-0.5 px-1 transition-colors cursor-pointer ${
            !BOTTOM_QUICK_ITEMS.includes(activeNav)
              ? 'text-[#134E3A]'
              : 'text-neutral-500 hover:text-neutral-800'
          }`}
        >
          <Menu className="w-5 h-5" />
          <span className="text-[10px] font-medium leading-none">Menu</span>
        </button>
      </nav>

      {/* Slide-Over Drawer Semua 10 Menu */}
      {isDrawerOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/45 backdrop-blur-[1px]"
            onClick={() => setIsDrawerOpen(false)}
            aria-hidden="true"
          />

          <aside
            aria-label="Menu Lengkap KASIRKU"
            className="relative z-10 w-[285px] max-w-[85vw] bg-[#134E3A] text-white h-full flex flex-col shadow-xl"
          >
            <div className="px-4 py-4 border-b border-white/10 flex items-center justify-between">
              <BrandLogo variant="inverted" size="sm" />
              <button
                type="button"
                onClick={() => setIsDrawerOpen(false)}
                aria-label="Tutup menu"
                className="min-w-[44px] min-h-[44px] -mr-2 flex items-center justify-center rounded-xl text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
              {GROUP_ORDER.map((groupId) => {
                const items = NAVIGATION_ITEMS.filter(
                  (item) => item.group === groupId
                );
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
                              onClick={() => handleNavigate(item.id)}
                              aria-current={isActive ? 'page' : undefined}
                              className={`w-full min-h-[44px] px-3 py-2.5 rounded-xl flex items-center gap-3 text-sm transition-colors cursor-pointer ${
                                isActive
                                  ? 'bg-white text-[#134E3A] font-semibold'
                                  : 'text-white/85 hover:bg-white/10 hover:text-white'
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

            <div className="p-3 border-t border-white/10">
              <div className="px-3 py-2.5 rounded-xl bg-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-medium text-white truncate">
                    {user.displayName}
                  </p>
                  <p className="text-xs text-white/70 truncate">{user.role}</p>
                </div>
                <button
                  type="button"
                  onClick={onLogout}
                  className="px-3 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-xs font-medium text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
