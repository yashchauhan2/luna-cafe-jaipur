"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ThemeToggle from './ThemeToggle';

export default function Navbar() {
  const [tableNumber, setTableNumber] = useState(null);

  useEffect(() => {
    const syncTable = () => setTableNumber(localStorage.getItem('tableNumber'));
    syncTable();
    window.addEventListener('storage', syncTable);
    return () => window.removeEventListener('storage', syncTable);
  }, []);

  return (
    <header className="sticky top-0 z-40 w-full bg-surface/95 backdrop-blur-md border-b border-border">
      <div className="container-premium h-14 flex items-center justify-between gap-4">
        <Link
          href={tableNumber ? `/menu?table=${encodeURIComponent(tableNumber)}` : "/map"}
          className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          <div className="w-8 h-8 rounded-lg bg-secondary border border-border text-primary flex items-center justify-center shrink-0">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M5 8h11v5.5A4.5 4.5 0 0 1 11.5 18h-2A4.5 4.5 0 0 1 5 13.5V8Z" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 21h7M7 5h7" strokeLinecap="round" />
            </svg>
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-base font-semibold text-text-main truncate">Luna Cafe</span>
            <span className="hidden sm:inline text-xs text-text-muted">Jaipur</span>
            {tableNumber && (
              <span className="text-xs font-medium text-primary tabular-nums px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20">
                Table {tableNumber}
              </span>
            )}
          </div>
        </Link>

        <div className="flex items-center gap-2">
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
