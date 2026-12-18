import React from 'react';
import {
  BarChart3,
  BookOpen,
  Boxes,
  Calculator,
  LayoutDashboard,
  Package,
  Receipt,
  Settings,
  Tags,
  Users,
  Wallet,
} from 'lucide-react';
import { NavItemId } from '../types/navigation';

interface NavIconProps {
  id: NavItemId;
  className?: string;
}

export function NavIcon({ id, className = 'w-5 h-5' }: NavIconProps) {
  switch (id) {
    case 'dashboard':
      return <LayoutDashboard className={className} />;
    case 'kasir':
      return <Calculator className={className} />;
    case 'produk':
      return <Package className={className} />;
    case 'kategori':
      return <Tags className={className} />;
    case 'stok-barang':
      return <Boxes className={className} />;
    case 'transaksi':
      return <Receipt className={className} />;
    case 'laporan':
      return <BarChart3 className={className} />;
    case 'keuangan':
      return <Wallet className={className} />;
    case 'pengguna':
      return <Users className={className} />;
    case 'pengaturan':
      return <Settings className={className} />;
    case 'panduan':
      return <BookOpen className={className} />;
  }
}
