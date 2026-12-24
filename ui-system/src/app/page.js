"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import Button from "@/components/Button";
import cafeConfig from "@/config/cafe.json";

export default function LandingPage() {
  const router = useRouter();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const tableParam = params.get("table");
      if (tableParam) {
        localStorage.setItem("tableNumber", tableParam);
        router.replace(`/menu?table=${encodeURIComponent(tableParam)}`);
      }
    }
  }, [router]);

  return (
    <main className="min-h-screen bg-background px-6 py-8 flex items-center justify-center">
      <motion.section
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
        className="w-full max-w-md"
      >
        <div className="mb-6 flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-text-main">{cafeConfig.name}</p>
            <p className="mt-0.5 text-xs text-text-muted">{cafeConfig.city}</p>
          </div>
          <div className="h-9 w-9 rounded-lg border border-border bg-surface text-primary flex items-center justify-center">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M5 8h11v5.5A4.5 4.5 0 0 1 11.5 18h-2A4.5 4.5 0 0 1 5 13.5V8Z" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 21h7M7 5h7" strokeLinecap="round"/>
            </svg>
          </div>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 shadow-soft">
          <p className="mb-3 text-xs font-medium text-primary">Table service</p>
          <h1 className="text-4xl leading-[1.08] font-medium text-text-main sm:text-[44px]">
            Order at your table
          </h1>
          <p className="mt-4 max-w-sm text-sm leading-6 text-text-muted">
            Scan the QR code on your table or choose an available seat to browse the menu.
          </p>

          <div className="mt-8 space-y-3">
            <Button
              onClick={() => router.push('/map')}
              variant="primary"
              className="h-12"
            >
              Choose an available table
            </Button>
            <Button
              onClick={() => {
                localStorage.setItem("tableNumber", "Takeaway");
                router.push('/menu?table=Takeaway');
              }}
              variant="secondary"
              className="h-11"
            >
              Order Takeaway (Outside Cafe)
            </Button>
            <Button
              onClick={() => router.push('/admin')}
              variant="secondary"
              className="h-11"
            >
              Open Admin POS
            </Button>
          </div>
        </div>

        <div className="mt-5 flex items-center gap-2.5 px-1 text-xs text-text-muted">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.5}>
            <rect x="3" y="3" width="7" height="7" rx="1"/>
            <rect x="14" y="3" width="7" height="7" rx="1"/>
            <rect x="3" y="14" width="7" height="7" rx="1"/>
            <path d="M14 14h3v3h-3zm4 4h3v3h-3zm-4 3h1"/>
          </svg>
          <p>Point your phone camera at the table QR code to open your menu directly</p>
        </div>
      </motion.section>
    </main>
  );
}
