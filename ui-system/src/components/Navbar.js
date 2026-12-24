"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import ThemeToggle from './ThemeToggle';
import { API_ENDPOINTS } from '@/lib/api';
import cafeConfig from '@/config/cafe.json';

const DEFAULT_SUPPORT_PHONE = cafeConfig.supportPhone;

export default function Navbar() {
  const [tableNumber, setTableNumber] = useState(null);
  const [supportPhone, setSupportPhone] = useState(DEFAULT_SUPPORT_PHONE);
  const [isSupportOpen, setIsSupportOpen] = useState(false);

  useEffect(() => {
    const syncTable = () => setTableNumber(localStorage.getItem('tableNumber'));
    syncTable();
    window.addEventListener('storage', syncTable);
    fetch(API_ENDPOINTS.CONFIG)
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg) => {
        if (cfg?.owner_support_phone) setSupportPhone(cfg.owner_support_phone);
      })
      .catch(() => {});
    return () => window.removeEventListener('storage', syncTable);
  }, []);

  useEffect(() => {
    if (!isSupportOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsSupportOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isSupportOpen]);

  const cleanDigits = supportPhone.replace(/\D/g, '').slice(-10) || DEFAULT_SUPPORT_PHONE;
  const displayPhone = `+91 ${cleanDigits.slice(0, 5)} ${cleanDigits.slice(5)}`;
  const locationLabel = tableNumber === 'Takeaway' ? 'Takeaway' : tableNumber ? `Table ${tableNumber}` : null;

  return (
    <>
      <header className="sticky top-0 z-40 w-full bg-surface/95 backdrop-blur-md border-b border-border">
        <div className="container-premium h-14 flex items-center justify-between gap-3">
          <Link
            href={tableNumber ? `/menu?table=${encodeURIComponent(tableNumber)}` : "/map"}
            className="flex items-center gap-3 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary min-w-0"
          >
            <div className="w-8 h-8 rounded-lg bg-secondary border border-border text-primary flex items-center justify-center shrink-0">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path d="M5 8h11v5.5A4.5 4.5 0 0 1 11.5 18h-2A4.5 4.5 0 0 1 5 13.5V8Z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 21h7M7 5h7" strokeLinecap="round" />
              </svg>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <span className="text-base font-semibold text-text-main truncate">{cafeConfig.name}</span>
              <span className="hidden sm:inline text-xs text-text-muted">{cafeConfig.city}</span>
              {locationLabel && (
                <span className="text-xs font-medium text-primary tabular-nums px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 whitespace-nowrap">
                  {locationLabel}
                </span>
              )}
            </div>
          </Link>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSupportOpen(true)}
              aria-label="Contact cafe owner support"
              className="h-9 px-2.5 sm:px-3 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-medium text-text-main flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3.5 h-3.5 text-primary shrink-0" fill="none" stroke="currentColor" strokeWidth={1.75}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
              </svg>
              <span>Owner Support</span>
            </button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      {isSupportOpen && (
        <div
          className="fixed inset-0 z-[120] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setIsSupportOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="owner-support-title"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm bg-surface border border-border rounded-2xl p-6 shadow-lg"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-medium text-primary">{cafeConfig.fullName}</p>
                <h2 id="owner-support-title" className="text-xl font-medium text-text-main mt-0.5">
                  Owner Support
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsSupportOpen(false)}
                aria-label="Close support dialog"
                className="p-1.5 rounded-lg bg-secondary border border-border text-text-muted hover:text-text-main"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <p className="text-sm text-text-muted leading-relaxed mb-5">
              Need help with an order, payment confirmation, or takeaway pickup? Reach the cafe owner directly.
            </p>

            <div className="bg-secondary/70 border border-border rounded-xl p-3.5 mb-5 flex items-center justify-between">
              <span className="text-xs text-text-muted">Owner phone</span>
              <span className="text-sm font-semibold text-text-main tabular-nums">{displayPhone}</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <a
                href={`tel:+91${cleanDigits}`}
                className="h-11 rounded-lg bg-primary hover:bg-primary/90 text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72 12.84 12.84 0 00.7 2.81 2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45 12.84 12.84 0 002.81.7A2 2 0 0122 16.92z" />
                </svg>
                <span>Call owner</span>
              </a>
              <a
                href={`https://wa.me/91${cleanDigits}?text=${encodeURIComponent(`Hi ${cafeConfig.name}, I need help with my order.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="h-11 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-text-main text-xs font-medium flex items-center justify-center gap-2 transition-colors"
              >
                <span>WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
