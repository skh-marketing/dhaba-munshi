import { useState } from 'react';
import { UtensilsCrossed } from 'lucide-react';
import { MenuItem } from '../types';

interface DishVisualProps {
  item: MenuItem;
}

export function DishVisual({ item }: DishVisualProps) {
  const [imgError, setImgError] = useState(false);

  if (item.imageUrl && !imgError) {
    return (
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-orange-50">
        <img
          src={item.imageUrl}
          alt={item.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  if (item.svgType === 'beef_biryani') {
    return (
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-gradient-to-br from-orange-50 via-amber-50 to-orange-100 flex items-center justify-center p-4">
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" aria-label={item.name}>
          {/* Traditional handi plate */}
          <ellipse cx="120" cy="144" rx="86" ry="18" fill="#cbd5e1" opacity="0.45" />
          <path d="M40 105 C40 142, 200 142, 200 105 Z" fill="#b45309" />
          <ellipse cx="120" cy="105" rx="80" ry="26" fill="#fef3c7" stroke="#d97706" strokeWidth="4" />
          {/* Saffron basmati rice mound */}
          <ellipse cx="120" cy="100" rx="68" ry="22" fill="#fde68a" />
          <path d="M62 98 Q120 62 178 98" fill="#fbbf24" opacity="0.7" />
          {/* Rice grains */}
          <g stroke="#f59e0b" strokeWidth="2.5" strokeLinecap="round">
            <line x1="88" y1="88" x2="96" y2="92" />
            <line x1="112" y1="80" x2="121" y2="83" />
            <line x1="142" y1="86" x2="150" y2="90" />
            <line x1="100" y1="102" x2="110" y2="104" />
            <line x1="130" y1="100" x2="140" y2="103" />
          </g>
          {/* Beef boti pieces */}
          <ellipse cx="102" cy="92" rx="14" ry="9" fill="#7c2d12" />
          <ellipse cx="136" cy="94" rx="15" ry="9" fill="#9a3412" />
          <ellipse cx="120" cy="83" rx="13" ry="8" fill="#78350f" />
          {/* Mint leaves */}
          <path d="M116 74 Q124 60 132 72 Q124 78 116 74 Z" fill="#16a34a" />
          <path d="M106 76 Q112 64 118 75 Z" fill="#22c55e" />
          {/* Steam wisps */}
          <path d="M95 55 Q88 42 96 30" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          <path d="M122 50 Q116 36 124 24" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          <path d="M148 56 Q142 44 150 32" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        </svg>
      </div>
    );
  }

  if (item.svgType === 'elaichi_chai') {
    return (
      <div className="relative w-full aspect-[4/3] overflow-hidden bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 flex items-center justify-center p-4">
        <svg viewBox="0 0 240 180" className="w-full h-full max-w-[200px]" aria-label={item.name}>
          {/* Saucer */}
          <ellipse cx="115" cy="146" rx="68" ry="13" fill="#e2e8f0" stroke="#cbd5e1" strokeWidth="2" />
          <ellipse cx="115" cy="144" rx="46" ry="8" fill="#ffffff" />
          {/* Cup handle */}
          <path d="M154 90 C176 90, 176 124, 150 124" fill="none" stroke="#ffffff" strokeWidth="10" strokeLinecap="round" />
          <path d="M154 90 C176 90, 176 124, 150 124" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          {/* Cup body */}
          <path d="M74 82 L156 82 L144 138 C142 144, 88 144, 86 138 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2.5" />
          {/* Tea surface */}
          <ellipse cx="115" cy="84" rx="40" ry="10" fill="#b45309" />
          <ellipse cx="115" cy="84" rx="34" ry="7" fill="#d97706" />
          {/* Green elaichi pods */}
          <ellipse cx="106" cy="84" rx="5" ry="3" fill="#65a30d" transform="rotate(-15 106 84)" />
          <ellipse cx="126" cy="85" rx="5" ry="3" fill="#84cc16" transform="rotate(20 126 85)" />
          <ellipse cx="164" cy="148" rx="9" ry="5" fill="#65a30d" />
          <ellipse cx="180" cy="151" rx="8" ry="4.5" fill="#4d7c0f" transform="rotate(-20 180 151)" />
          {/* Steam */}
          <path d="M98 66 Q92 50 100 36" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" opacity="0.55" />
          <path d="M118 62 Q112 45 120 30" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" opacity="0.65" />
          <path d="M136 66 Q130 52 138 38" fill="none" stroke="#ea580c" strokeWidth="2.5" strokeLinecap="round" opacity="0.5" />
        </svg>
      </div>
    );
  }

  return (
    <div className="relative w-full aspect-[4/3] bg-gradient-to-br from-orange-50 to-slate-100 flex flex-col items-center justify-center p-4 text-orange-600">
      <UtensilsCrossed className="w-10 h-10 mb-2 opacity-80" />
      <span className="text-sm font-semibold text-slate-700 text-center">{item.name}</span>
    </div>
  );
}
