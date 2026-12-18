/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { BaseModulePage } from './components/BaseModulePage';
import { HeaderBar } from './components/HeaderBar';
import { LoginPage } from './components/LoginPage';
import { MobileNav } from './components/MobileNav';
import { Sidebar } from './components/Sidebar';
import { NAVIGATION_ITEMS } from './config/appConfig';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import {
  applyDisplayPreferencesToDocument,
  loadStoreSettings,
  SETTINGS_UPDATED_EVENT,
} from './services/settingsService';
import { NavItemId } from './types/navigation';

function getInitialNavFromHash(): NavItemId {
  try {
    const hash = window.location.hash.replace('#', '') as NavItemId;
    if (NAVIGATION_ITEMS.some((item) => item.id === hash)) {
      return hash;
    }
  } catch {
    // Abaikan jika hash tidak dapat diakses
  }
  return 'dashboard';
}

function KasirkuShell() {
  const { user, isInitializing, signOut } = useAuth();
  const [activeNav, setActiveNav] = useState<NavItemId>(getInitialNavFromHash);

  useEffect(() => {
    const handleHashChange = () => {
      setActiveNav(getInitialNavFromHash());
    };
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  useEffect(() => {
    if (!user) {
      applyDisplayPreferencesToDocument({ theme: 'terang', uiScale: 'normal' });
      return;
    }

    const syncPreferences = () => {
      const settings = loadStoreSettings(user.storeId, user.storeName);
      applyDisplayPreferencesToDocument(settings.display);
    };

    syncPreferences();
    window.addEventListener(SETTINGS_UPDATED_EVENT, syncPreferences);
    return () => window.removeEventListener(SETTINGS_UPDATED_EVENT, syncPreferences);
  }, [user]);

  useEffect(() => {
    if (!user) return;

    let timerId: number | undefined;
    const setupInactivityTimer = () => {
      if (timerId) window.clearTimeout(timerId);
      const settings = loadStoreSettings(user.storeId, user.storeName);
      const minutes = settings.security.autoLogoutMinutes;
      if (!minutes || minutes <= 0) return;

      timerId = window.setTimeout(() => {
        void signOut();
      }, minutes * 60 * 1000);
    };

    setupInactivityTimer();
    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((evt) => window.addEventListener(evt, setupInactivityTimer));
    window.addEventListener(SETTINGS_UPDATED_EVENT, setupInactivityTimer);

    return () => {
      if (timerId) window.clearTimeout(timerId);
      events.forEach((evt) =>
        window.removeEventListener(evt, setupInactivityTimer)
      );
      window.removeEventListener(SETTINGS_UPDATED_EVENT, setupInactivityTimer);
    };
  }, [user, signOut]);

  const handleSelectNav = (id: NavItemId) => {
    setActiveNav(id);
    try {
      window.history.replaceState(null, '', `#${id}`);
    } catch {
      // Abaikan jika history API dibatasi
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOut();
    setActiveNav('dashboard');
    try {
      window.history.replaceState(null, '', '#');
    } catch {
      // Abaikan jika history API dibatasi
    }
  };

  if (isInitializing) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center p-6">
        <p className="text-sm text-neutral-600">Memuat KASIRKU...</p>
      </div>
    );
  }

  if (!user) {
    return <LoginPage />;
  }

  return (
    <div className="min-h-screen bg-[#F5F7F6] flex flex-col md:flex-row">
      {/* Navigasi Kiri untuk Tablet & Komputer */}
      <Sidebar
        activeNav={activeNav}
        onSelectNav={handleSelectNav}
        user={user}
        onLogout={handleLogout}
      />

      {/* Area Konten Utama */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header Desktop & Tablet */}
        <HeaderBar activeNav={activeNav} user={user} onLogout={handleLogout} />

        {/* Navigasi Mobile (Top Bar, Bottom Bar, dan Drawer) */}
        <MobileNav
          activeNav={activeNav}
          onSelectNav={handleSelectNav}
          user={user}
          onLogout={handleLogout}
        />

        {/* Konten Halaman Dasar */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-10">
          <BaseModulePage
            activeNav={activeNav}
            user={user}
            onSelectNav={handleSelectNav}
          />
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <KasirkuShell />
    </AuthProvider>
  );
}
