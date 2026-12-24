"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Button from "@/components/Button";
import { useSocket } from "@/components/SocketProvider";
import { API_ENDPOINTS } from "@/lib/api";
import cafeConfig from "@/config/cafe.json";

export default function HistoryPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const socket = useSocket();

  useEffect(() => {
    fetchHistory();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const handleUpdate = (data) => {
      setOrders(prev => prev.map(o => o.id === data.id ? {
        ...o,
        order_status: data.order_status || o.order_status,
        payment_status: data.payment_status || o.payment_status
      } : o));
    };
    socket.on('order_updated', handleUpdate);
    return () => socket.off('order_updated', handleUpdate);
  }, [socket]);

  const fetchHistory = async () => {
    try {
      const historyIds = JSON.parse(localStorage.getItem('orderHistory') || '[]');
      if (historyIds.length === 0) {
        setOrders([]);
        setLoading(false);
        return;
      }

      const res = await fetch(`${API_ENDPOINTS.ORDERS}/batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: historyIds })
      });

      if (res.ok) {
        const data = await res.json();
        setOrders(data);
      }
    } catch (err) {
      console.error("Failed to fetch history:", err);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Preparing': return 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'Ready': return 'text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20';
      case 'Cancelled': return 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20';
      default: return 'text-text-muted bg-secondary border-border';
    }
  };

  const handleReorder = (order) => {
    const newCart = {};
    order.items.forEach(item => {
      newCart[item.menu_item_id] = item.quantity;
    });
    localStorage.setItem('cart', JSON.stringify(newCart));
    router.push('/cart');
  };

  const getProgressWidth = (status) => {
    switch (status) {
      case 'Pending': return 'w-1/4 bg-amber-500';
      case 'Preparing': return 'w-2/4 bg-blue-500';
      case 'Ready': return 'w-3/4 bg-green-500';
      case 'Completed': return 'w-full bg-text-muted';
      case 'Cancelled': return 'w-full bg-red-500/60';
      default: return 'w-0';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background pb-28">
        <Navbar />
        <div className="max-w-3xl mx-auto px-4 pt-8 flex flex-col gap-4">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-40 bg-surface rounded-2xl border border-border" />
          ))}
        </div>
        <BottomNav />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-28">
      <Navbar />

      <div className="container-premium max-w-3xl pt-6 sm:pt-8 pb-6">
        <p className="text-xs font-medium text-primary mb-1">{cafeConfig.fullName}</p>
        <h1 className="text-3xl font-medium text-text-main">Order history</h1>
        <p className="text-sm text-text-muted mt-1">Track past and active orders from this device</p>
      </div>

      <main className="container-premium max-w-3xl">
        {orders.length === 0 ? (
          <div className="text-center py-16 bg-surface rounded-2xl border border-border p-6">
            <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-secondary border border-border text-text-muted flex items-center justify-center">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
              </svg>
            </div>
            <h2 className="text-lg font-medium text-text-main mb-1">No orders yet</h2>
            <p className="text-sm text-text-muted mb-6">Your recent orders will appear here</p>
            <Button onClick={() => router.push('/map')} className="w-fit mx-auto h-10 px-6">
              Browse menu
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {orders.map((order) => (
              <div
                key={order.id}
                className="bg-surface rounded-2xl border border-border p-5 shadow-soft hover:border-text-muted/30 transition-colors cursor-pointer relative overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                onClick={() => router.push(`/order?id=${order.id}`)}
                tabIndex={0}
                onKeyDown={(e) => { if (e.key === 'Enter') router.push(`/order?id=${order.id}`); }}
              >
                <div className="absolute top-0 left-0 w-full h-1 bg-secondary">
                  <div className={`h-full transition-[width] duration-300 ${getProgressWidth(order.order_status)}`} />
                </div>

                <div className="flex justify-between items-start mb-4 gap-3">
                  <div>
                    <p className="text-xs text-text-muted tabular-nums mb-1">
                      #{order.id.slice(-6)} · {order.table_number === 'Takeaway' ? 'Takeaway · Outside' : `Table ${order.table_number}`}
                    </p>
                    <h2 className="text-base font-medium text-text-main tabular-nums">
                      {new Date(order.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                      <span className="text-xs font-normal text-text-muted ml-2">
                        {new Date(order.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </h2>
                  </div>

                  <div className="flex flex-col gap-1.5 items-end">
                    <span className={`px-2.5 py-0.5 rounded-md text-xs font-medium border ${getStatusColor(order.order_status)}`}>
                      {order.order_status}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-medium border ${order.payment_status === 'Paid' ? 'bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/20' : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'}`}>
                      {order.payment_status === 'Paid' ? 'Paid' : 'Pending'}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 mb-4 border-l-2 border-border pl-3">
                  {order.items.slice(0, 3).map((item, i) => (
                    <div key={i} className="flex justify-between items-center text-sm gap-3">
                      <span className="text-text-main truncate">
                        <span className="text-text-muted mr-1.5 tabular-nums">{item.quantity}x</span>
                        {item.name}
                      </span>
                      <span className="text-text-muted tabular-nums shrink-0">₹{(item.price * item.quantity).toFixed(2)}</span>
                    </div>
                  ))}
                  {order.items.length > 3 && (
                    <p className="text-xs text-text-muted mt-0.5">
                      +{order.items.length - 3} more items
                    </p>
                  )}
                </div>

                <div className="flex justify-between items-center pt-3 border-t border-border">
                  <div>
                    <span className="block text-xs text-text-muted">Total</span>
                    <span className="text-lg font-semibold text-primary tabular-nums">₹{order.total_price.toFixed(2)}</span>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); handleReorder(order); }}
                      className="bg-secondary hover:bg-text-main hover:text-background text-text-main px-3.5 py-2 rounded-lg text-xs font-medium transition-colors border border-border"
                    >
                      Reorder
                    </button>
                    <div className="w-8 h-8 rounded-lg bg-secondary flex items-center justify-center text-text-muted border border-border">
                      <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                      </svg>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <BottomNav />
    </div>
  );
}
