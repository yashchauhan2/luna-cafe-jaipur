"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Button from "@/components/Button";
import dynamic from "next/dynamic";
import { useToast } from "@/components/ToastProvider";
import { API_ENDPOINTS, fetchApi } from "@/lib/api";
import cafeConfig from "@/config/cafe.json";

const CanteenMap = dynamic(() => import("@/components/CanteenMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full aspect-[450/350] max-w-[520px] bg-secondary/40 rounded-2xl border border-border flex items-center justify-center text-sm text-text-muted">
      Loading floor plan
    </div>
  )
});

function MapContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showToast = useToast();
  const [selectedTable, setSelectedTable] = useState(null);
  const [dynamicStatuses, setDynamicStatuses] = useState([]);
  const [statusesReady, setStatusesReady] = useState(false);

  useEffect(() => {
    const fetchStatuses = async () => {
      try {
        const data = await fetchApi(API_ENDPOINTS.TABLES);
        setDynamicStatuses(data);
        setStatusesReady(true);
      } catch (err) {
        console.error(`Failed to fetch table statuses from ${API_ENDPOINTS.TABLES}:`, err);
        setStatusesReady(false);
      }
    };

    fetchStatuses();
    const interval = setInterval(fetchStatuses, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const urlTable = searchParams.get('table');
    if (urlTable) {
      setSelectedTable(urlTable);
    } else {
      setSelectedTable(null);
    }
  }, [searchParams]);

  const handleTableSelect = (id) => {
    if (!statusesReady || dynamicStatuses.find((table) => table.id === id)?.status !== 'available') {
      return;
    }
    setSelectedTable(id);
    localStorage.setItem('tableNumber', id);
    showToast({ type: 'success', message: `Table ${id} selected` });
  };

  const handleConfirm = () => {
    if (!selectedTable || !statusesReady || dynamicStatuses.find((table) => table.id === selectedTable)?.status !== 'available') {
      showToast({ type: 'error', message: 'Please select an available table first' });
      return;
    }
    router.push(`/menu?table=${encodeURIComponent(selectedTable)}`);
  };

  return (
    <main className="container-premium max-w-3xl pt-6 sm:pt-8 pb-10 flex flex-col items-center">
      <div className="text-center mb-6">
        <p className="text-xs font-medium text-primary">{cafeConfig.fullName}</p>
        <h1 className="text-2xl sm:text-3xl font-medium text-text-main mt-1 mb-1.5">
          Select your table
        </h1>
        <p className="text-text-muted text-sm max-w-sm mx-auto">
          Choose an open table below, or scan the QR sticker on your table
        </p>
        {!statusesReady && (
          <p role="status" className="mt-2 text-xs font-medium text-primary">
            Checking table availability
          </p>
        )}
      </div>

      {/* Floor Map */}
      <div className="w-full flex justify-center mb-6">
        <CanteenMap
          selectedTableId={selectedTable}
          onTableSelect={handleTableSelect}
          dynamicStatuses={dynamicStatuses}
        />
      </div>

      {/* Quick Mobile Table Selector */}
      <div className="w-full max-w-md mb-6">
        <p className="text-xs font-medium text-text-muted mb-2 text-center">Quick select</p>
        <div className="grid grid-cols-5 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'].map(tNum => {
            const isSelected = selectedTable === tNum;
            const statusObj = dynamicStatuses.find(d => d.id === tNum);
            const isAvailable = statusesReady && statusObj?.status === 'available';
            const isOccupied = statusObj?.status === 'occupied';

            return (
              <button
                key={tNum}
                type="button"
                disabled={!isAvailable}
                onClick={() => handleTableSelect(tNum)}
                className={`h-11 rounded-lg font-medium text-xs tabular-nums transition-colors duration-150 active:scale-[0.98] flex flex-col items-center justify-center border ${
                  isSelected
                    ? 'bg-primary text-white border-primary'
                    : !isAvailable
                    ? 'bg-secondary/40 text-text-muted/50 border-border cursor-not-allowed'
                    : 'bg-surface hover:bg-secondary text-text-main border-border'
                }`}
              >
                <span>T{tNum}</span>
                <span className="text-[10px] opacity-80 leading-none mt-0.5">
                  {isOccupied ? 'Taken' : isSelected ? 'Chosen' : isAvailable ? 'Free' : '—'}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Confirmation Card */}
      <form
        onSubmit={(e) => { e.preventDefault(); handleConfirm(); }}
        className="w-full max-w-sm bg-surface rounded-2xl p-5 border border-border shadow-soft flex flex-col items-center"
      >
        <div className="flex items-center justify-around w-full mb-5">
          <div className="text-center">
            <p className="text-xs text-text-muted mb-1">Selected table</p>
            <p className="text-2xl font-semibold text-primary tabular-nums">
              {selectedTable ? `Table ${selectedTable}` : '—'}
            </p>
          </div>
          <div className="h-8 w-px bg-border" />
          <div className="text-center">
            <p className="text-xs text-text-muted mb-1">Status</p>
            <p className="text-sm font-medium text-text-main">
              {selectedTable ? 'Ready to order' : 'Select a table'}
            </p>
          </div>
        </div>

        <Button
          type="submit"
          className="h-11 text-sm font-medium"
          disabled={!selectedTable || !statusesReady}
        >
          {!statusesReady ? 'Checking availability' : selectedTable ? 'Open menu' : 'Select a free table above'}
        </Button>

        <button
          type="button"
          onClick={() => {
            localStorage.setItem('tableNumber', 'Takeaway');
            showToast({ type: 'success', message: 'Takeaway / Outside mode selected' });
            router.push('/menu?table=Takeaway');
          }}
          className="mt-3 w-full h-10 rounded-lg border border-border bg-secondary hover:bg-secondary/80 text-xs font-medium text-text-main transition-colors cursor-pointer"
        >
          Ordering from outside cafe? Order Takeaway
        </button>
      </form>
    </main>
  );
}

export default function MapPage() {
  return (
    <div className="min-h-screen bg-background pb-28">
      <Navbar />
      <Suspense fallback={<div className="flex items-center justify-center pt-20 text-sm text-text-muted">Loading</div>}>
        <MapContent />
      </Suspense>
      <BottomNav />
    </div>
  );
}
