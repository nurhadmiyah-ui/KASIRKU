import React from 'react';

interface BrandLogoProps {
  variant?: 'default' | 'inverted';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export function BrandLogo({
  variant = 'default',
  size = 'md',
  showTagline = false,
}: BrandLogoProps) {
  const iconDimensions =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-12 h-12' : 'w-10 h-10';
  const textSize =
    size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  const isInverted = variant === 'inverted';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      {/* Simbol sederhana perpaduan keranjang belanja dan tombol kalkulator */}
      <div
        className={`${iconDimensions} rounded-xl flex items-center justify-center shrink-0 ${
          isInverted
            ? 'bg-white/10 border border-white/20'
            : 'bg-[#134E3A] shadow-xs'
        }`}
        aria-hidden="true"
      >
        <svg
          viewBox="0 0 36 36"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-[68%] h-[68%]"
        >
          {/* Pegangan keranjang belanja */}
          <path
            d="M12 12V9.5C12 7.567 13.567 6 15.5 6H20.5C22.433 6 24 7.567 24 9.5V12"
            stroke="#C89B3C"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
          {/* Badan keranjang / layar kalkulator */}
          <rect
            x="6.5"
            y="12"
            width="23"
            height="17.5"
            rx="4"
            fill="#FFFFFF"
            fillOpacity={isInverted ? 0.96 : 1}
          />
          {/* Baris layar kalkulator emas */}
          <rect x="10" y="15.2" width="16" height="3.2" rx="1.2" fill="#C89B3C" />
          {/* Titik-titik tombol kalkulator */}
          <circle cx="12" cy="22" r="1.4" fill="#134E3A" />
          <circle cx="18" cy="22" r="1.4" fill="#134E3A" />
          <circle cx="24" cy="22" r="1.4" fill="#134E3A" />
          <circle cx="12" cy="26" r="1.4" fill="#134E3A" />
          <circle cx="18" cy="26" r="1.4" fill="#134E3A" />
          <rect x="22.6" y="24.6" width="2.8" height="2.8" rx="0.9" fill="#C89B3C" />
        </svg>
      </div>

      <div className="min-w-0">
        <span
          className={`font-display font-extrabold tracking-tight block leading-none whitespace-nowrap ${textSize} ${
            isInverted ? 'text-white' : 'text-[#134E3A]'
          }`}
        >
          KASIR<span className="text-[#C89B3C]">KU</span>
        </span>
        {showTagline && (
          <span
            className={`block text-xs mt-1 whitespace-nowrap ${
              isInverted ? 'text-white/75' : 'text-neutral-500'
            }`}
          >
            Aplikasi Kasir Digital
          </span>
        )}
      </div>
    </div>
  );
}
