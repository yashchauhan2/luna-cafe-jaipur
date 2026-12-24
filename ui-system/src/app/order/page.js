"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Button from "@/components/Button";
import Navbar from "@/components/Navbar";
import { motion, AnimatePresence } from "framer-motion";
import { useSocket } from "@/components/SocketProvider";
import { API_ENDPOINTS } from "@/lib/api";
import cafeConfig from "@/config/cafe.json";

export default function OrderTrackingPage() {
  const [order, setOrder] = useState(null);
  const [showSuccess, setShowSuccess] = useState(true);
  const router = useRouter();
  const socket = useSocket();

  useEffect(() => {
    const timer = setTimeout(() => setShowSuccess(false), 1800);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const savedOrder = JSON.parse(localStorage.getItem('currentOrder'));
    const urlParams = new URLSearchParams(window.location.search);
    const orderId = urlParams.get('id');

    const fetchOrder = async (id) => {
      try {
        const res = await fetch(`${API_ENDPOINTS.ORDERS}/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: [id] })
        });
        if (res.ok) {
          const data = await res.json();
          if (data.length > 0) {
            const o = data[0];
            const formatted = {
              id: o.id,
              status: o.order_status,
              table_number: o.table_number,
              customer_name: o.customer_name || 'Guest',
              payment_status: o.payment_status,
              payment_method: o.payment_method,
              upi_utr: o.upi_utr || '',
              items: o.items.map(i => ({ title: i.name, quantity: i.quantity, price: `₹${i.price.toFixed(2)}` })),
              total: o.total_price.toFixed(2),
              time: new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              prepTime: 12
            };
            setOrder(formatted);
            localStorage.setItem('currentOrder', JSON.stringify(formatted));
          }
        }
      } catch (err) {
        console.error("Failed to fetch order:", err);
      }
    };

    if (orderId) {
      fetchOrder(orderId);
    } else if (savedOrder) {
      setOrder(savedOrder);
    } else {
      router.push('/menu');
    }
  }, [router]);

  useEffect(() => {
    if (!socket || !order?.id) return;
    const handleOrderUpdate = (data) => {
      const latestOrder = data.order || data;
      if ((latestOrder.id || data.id) === order.id) {
        setOrder(prev => {
          const updated = {
            ...prev,
            status: latestOrder.order_status || data.order_status || prev.status,
            payment_status: latestOrder.payment_status || data.payment_status || prev.payment_status
          };
          localStorage.setItem('currentOrder', JSON.stringify(updated));
          return updated;
        });
      }
    };
    socket.on('order_updated', handleOrderUpdate);
    return () => socket.off('order_updated', handleOrderUpdate);
  }, [socket, order?.id]);

  useEffect(() => {
    if (!order?.id) return;
    let active = true;

    const refreshStatus = async () => {
      try {
        const res = await fetch(`${API_ENDPOINTS.ORDERS}/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids: [order.id] })
        });
        if (!res.ok) throw new Error(`Order refresh failed: ${res.status}`);

        const [latestOrder] = await res.json();
        if (!active || !latestOrder) return;

        setOrder((current) => {
          if (!current || current.id !== latestOrder.id) return current;
          const updated = {
            ...current,
            status: latestOrder.order_status,
            payment_status: latestOrder.payment_status
          };
          localStorage.setItem('currentOrder', JSON.stringify(updated));
          return updated;
        });
      } catch (error) {
        console.error('Failed to refresh order status:', error);
      }
    };

    refreshStatus();
    const interval = setInterval(refreshStatus, 5000);
    window.addEventListener('focus', refreshStatus);

    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('focus', refreshStatus);
    };
  }, [order?.id]);

  if (!order) return <div className="min-h-screen bg-background" />;

  const steps = [
    {
      id: 'Pending',
      label: 'Ticket received',
      desc: `Sent to ${cafeConfig.name} kitchen`,
      icon: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2'
    },
    {
      id: 'Preparing',
      label: 'Cooking and plating',
      desc: 'Kitchen is preparing your order',
      icon: 'M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z'
    },
    {
      id: 'Ready',
      label: 'Ready for pickup',
      desc: 'Collect warm from the counter',
      icon: 'M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 00-9.33-4.985M9 17v1a3 3 0 006 0v-1m-6 0h6'
    },
    {
      id: 'Completed',
      label: 'Order completed',
      desc: `Served. Thank you for visiting ${cafeConfig.name}`,
      icon: 'M5 13l4 4L19 7'
    }
  ];

  const currentStepIndex = steps.findIndex(s => s.id === order.status);
  const effectiveIndex = currentStepIndex === -1 ? 0 : currentStepIndex;

  return (
    <div className="min-h-screen bg-background pb-32 relative">
      <Navbar />

      {/* Brief Confirmation Overlay */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-[100] bg-background/95 backdrop-blur-sm flex flex-col items-center justify-center text-center p-6"
          >
            <div className="w-14 h-14 bg-green-600 rounded-xl flex items-center justify-center text-white mb-5">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="w-7 h-7" fill="none" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <p className="text-xs font-medium text-primary mb-1">{cafeConfig.fullName}</p>
            <h1 className="text-3xl font-medium text-text-main mb-2">Order sent</h1>
            <p className="text-text-muted text-sm tabular-nums">
              Preparing order for {order.table_number === 'Takeaway' ? 'Takeaway (Outside)' : `Table ${order.table_number || '—'}`}
            </p>
          </motion.div>
        )}
      </AnimatePresence>

      <main className="container-premium max-w-5xl pt-6 sm:pt-8 flex flex-col gap-6">
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-4 border-b border-border">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="text-xs font-medium text-primary">Live kitchen</span>
              {order.table_number && (
                <span className="px-2 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-xs font-medium tabular-nums">
                  {order.table_number === 'Takeaway' ? 'Takeaway · Outside' : `Table ${order.table_number}`}
                </span>
              )}
            </div>
            <h1 className="text-3xl font-medium text-text-main">Order tracking</h1>
          </div>
          <div className="flex items-center gap-3 flex-wrap text-xs text-text-muted tabular-nums">
            <span className="bg-secondary border border-border text-text-main px-2.5 py-1 rounded-md font-medium">
              #{order.id.slice(-6)}
            </span>
            <span>Placed at {order.time}</span>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Progress Column */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {order.status === 'Cancelled' ? (
              <div className="bg-red-600/10 border border-red-500/30 p-6 rounded-2xl">
                <h2 className="text-xl font-medium text-red-600 dark:text-red-400 mb-1">
                  Order cancelled
                </h2>
                <p className="text-text-main text-sm">
                  This order was cancelled by {cafeConfig.name} staff. Speak with the counter if you need help.
                </p>
              </div>
            ) : order.status === 'Ready' || order.status === 'Completed' ? (
              <div className="bg-green-600/10 border border-green-600/30 p-6 rounded-2xl">
                <h2 className="text-xl font-medium text-green-700 dark:text-green-400 mb-1">
                  {order.status === 'Completed' ? 'Order completed' : 'Your order is ready'}
                </h2>
                <p className="text-text-main text-sm">
                  {order.status === 'Completed' ? `Thank you for dining with ${cafeConfig.name}` : 'Collect your order from the counter'}
                </p>
              </div>
            ) : (
              <div className="bg-surface p-5 rounded-2xl flex items-center justify-between border border-border shadow-soft">
                <div>
                  <p className="text-text-muted text-xs mb-1">Estimated wait</p>
                  <p className="text-2xl font-semibold text-text-main tabular-nums">
                    10–15 <span className="text-sm font-normal text-text-muted">mins</span>
                  </p>
                </div>
                <div className="w-10 h-10 bg-secondary border border-border rounded-lg flex items-center justify-center text-primary">
                  <svg aria-hidden="true" className="w-[18px] h-[18px]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <circle cx="12" cy="12" r="9" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
                  </svg>
                </div>
              </div>
            )}

            {/* Stepper */}
            <div className="bg-surface rounded-2xl p-5 sm:p-6 border border-border shadow-soft">
              <div className="flex flex-col gap-5">
                {steps.map((step, index) => {
                  const isCompleted = index <= effectiveIndex && order.status !== 'Cancelled';
                  const isCurrent = index === effectiveIndex && order.status !== 'Cancelled';
                  return (
                    <div key={step.id} className="flex items-center gap-4">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center border shrink-0 transition-colors duration-150 ${
                          isCurrent
                            ? 'bg-primary/10 border-primary text-primary'
                            : isCompleted
                            ? 'bg-text-main border-text-main text-background'
                            : 'bg-secondary border-border text-text-muted'
                        }`}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" className="w-[18px] h-[18px]" fill="none" stroke="currentColor" strokeWidth={1.5}>
                          <path strokeLinecap="round" strokeLinejoin="round" d={step.icon} />
                        </svg>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className={`text-sm sm:text-base font-medium ${isCurrent ? 'text-primary' : 'text-text-main'}`}>
                            {step.label}
                          </h3>
                          {isCurrent && (
                            <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                          )}
                        </div>
                        <p className="text-xs text-text-muted mt-0.5">{step.desc}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Receipt Column */}
          <div className="lg:col-span-5">
            <div className="bg-surface rounded-2xl p-5 border border-border shadow-soft">
              <div className="pb-3 mb-3 border-b border-border flex justify-between items-center text-xs text-text-muted">
                <span className="font-medium">Order receipt</span>
                <span className="tabular-nums">
                  {order.table_number === 'Takeaway' ? 'Takeaway · Outside' : `Table ${order.table_number || '—'}`}
                </span>
              </div>

              <div className="space-y-2.5 mb-4 max-h-56 overflow-y-auto">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex justify-between items-center gap-3 text-sm">
                    <span className="text-text-main truncate">
                      <span className="font-medium text-primary mr-1.5 tabular-nums">{item.quantity}x</span>
                      {item.title}
                    </span>
                    <span className="font-medium text-text-muted tabular-nums shrink-0">{item.price}</span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-border space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">Payment method</span>
                  <span className="font-medium text-text-main">{order.payment_method}</span>
                </div>
                {order.upi_utr && (
                  <div className="flex justify-between items-center">
                    <span className="text-text-muted">UPI Ref / UTR</span>
                    <span className="font-mono font-medium text-text-main tabular-nums">{order.upi_utr}</span>
                  </div>
                )}
                <div className="flex justify-between items-center">
                  <span className="text-text-muted">Payment status</span>
                  <span className={`font-medium ${order.payment_status === 'Paid' ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    {order.payment_status}
                  </span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-border text-base">
                  <span className="font-medium text-text-main">Total</span>
                  <span className="font-semibold text-primary tabular-nums">₹{order.total}</span>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-border space-y-2.5">
                <Button
                  onClick={() => router.push(order.table_number ? `/menu?table=${encodeURIComponent(order.table_number)}` : '/map')}
                  variant="secondary"
                  className="h-10 text-xs font-medium"
                >
                  Order more items
                </Button>
                <div className="flex items-center justify-between gap-2 pt-1 text-xs text-text-muted">
                  <span>Need help? Owner support</span>
                  <div className="flex items-center gap-2">
                    <a href={`tel:+91${cafeConfig.supportPhone}`} className="text-primary font-medium hover:underline">Call</a>
                    <span>·</span>
                    <a href={`https://wa.me/91${cafeConfig.supportPhone}`} target="_blank" rel="noopener noreferrer" className="text-primary font-medium hover:underline">WhatsApp</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
      <BottomNav />
    </div>
  );
}
