"use client";

import { memo, useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

function BottomNav({ cartCount = 0 }) {
  const pathname = usePathname();
  const normalizedPath = pathname ? pathname.replace(/\/$/, '') || '/' : '/';
  const [tableNumber, setTableNumber] = useState('');

  useEffect(() => {
    const syncTable = () => setTableNumber(localStorage.getItem('tableNumber') || '');
    syncTable();
    window.addEventListener('storage', syncTable);
    return () => window.removeEventListener('storage', syncTable);
  }, []);

  const navItems = [
    {
      label: 'Menu',
      match: '/menu',
      href: tableNumber ? `/menu?table=${encodeURIComponent(tableNumber)}` : '/map',
      icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6'
    },
    {
      label: 'Tables',
      match: '/map',
      href: '/map',
      icon: 'M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z'
    },
    {
      label: 'Cart',
      match: '/cart',
      href: '/cart',
      icon: 'M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z',
      badge: cartCount
    },
    {
      label: 'History',
      match: '/history',
      href: '/history',
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4'
    },
  ];

  return (
    <nav aria-label="Primary navigation" className="fixed bottom-3 inset-x-0 mx-auto w-full max-w-md z-50 px-4 pointer-events-none">
      <div className="bg-surface/95 backdrop-blur-md border border-border rounded-xl px-2 py-1.5 flex items-center justify-around shadow-md pointer-events-auto">
        {navItems.map((item) => {
          const isActive = normalizedPath === item.match;
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`flex flex-col items-center justify-center gap-1 min-w-[64px] py-1.5 px-3 rounded-lg transition-colors duration-150 active:scale-[0.98] ${
                isActive
                  ? 'text-primary bg-primary/10'
                  : 'text-text-muted hover:text-text-main'
              }`}
            >
              <div className="relative flex items-center justify-center">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d={item.icon} />
                </svg>
                {item.badge > 0 && (
                  <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 bg-primary text-white text-[10px] font-medium tabular-nums rounded-full flex items-center justify-center">
                    {item.badge > 9 ? '9+' : item.badge}
                  </span>
                )}
              </div>
              <span className="text-xs font-medium leading-none">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export default memo(BottomNav);
