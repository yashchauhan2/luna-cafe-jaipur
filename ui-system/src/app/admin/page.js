"use client";

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/components/ToastProvider";
import { useSocket } from "@/components/SocketProvider";
import { API_ENDPOINTS, adminFetch, getAdminToken, setAdminToken, clearAdminToken, resolveImageUrl } from "@/lib/api";
import dynamic from "next/dynamic";
import Image from "next/image";
import Button from "@/components/Button";
import cafeConfig from "@/config/cafe.json";

const AdminAnalytics = dynamic(() => import("@/components/AdminAnalytics"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-[460px] bg-surface border border-border rounded-2xl flex items-center justify-center text-sm text-text-muted">
      Loading analytics
    </div>
  )
});

const Icons = {
  Menu: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" /></svg>,
  X: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>,
  Orders: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" /></svg>,
  Inventory: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zm10 0a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" /></svg>,
  Analytics: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" /></svg>,
  QR: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" /></svg>,
  Search: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>,
  Logout: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>,
  ChevronLeft: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>,
  ChevronRight: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>,
  Print: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4H7v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>,
  Bell: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6 6 0 00-9.33-4.985M9 17v1a3 3 0 006 0v-1m-6 0h6" /></svg>,
  User: () => <svg className="w-3.5 h-3.5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" /></svg>,
  Cup: () => <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path d="M5 8h11v5.5A4.5 4.5 0 0 1 11.5 18h-2A4.5 4.5 0 0 1 5 13.5V8Z" strokeLinecap="round" strokeLinejoin="round"/><path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 21h7M7 5h7" strokeLinecap="round"/></svg>
};

export default function AdminDashboard() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [password, setPassword] = useState("");
  const [activeTab, setActiveTab] = useState("Orders");

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  const [orders, setOrders] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [kitchenStatus, setKitchenStatus] = useState("Normal");
  const [loadingOrders, setLoadingOrders] = useState(true);
  const [loadingMenu, setLoadingMenu] = useState(true);
  const tableCount = cafeConfig.tableCount || 10;
  const [qrBaseUrl, setQrBaseUrl] = useState(process.env.NEXT_PUBLIC_SITE_URL || "");

  const [filter, setFilter] = useState("All");
  const [orderSearch, setOrderSearch] = useState("");
  const [orderPage, setOrderPage] = useState(1);
  const [inventorySearch, setInventorySearch] = useState("");
  const [inventoryCategory, setInventoryCategory] = useState("All");
  const [inventoryPage, setInventoryPage] = useState(1);

  const playKitchenChime = () => {
    if (typeof window === 'undefined') return;
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(587.33, now);
      gain1.gain.setValueAtTime(0.35, now);
      gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(now);
      osc1.stop(now + 0.35);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(880, now + 0.12);
      gain2.gain.setValueAtTime(0.45, now + 0.12);
      gain2.gain.exponentialRampToValueAtTime(0.001, now + 0.65);
      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(now + 0.12);
      osc2.stop(now + 0.65);
    } catch (e) {
      console.warn("Chime failed", e);
    }
  };

  const [isMenuModalOpen, setIsMenuModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [newMenuItem, setNewMenuItem] = useState({ name: "", price: "", category: "Burgers", image: null });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [deleteConfirm, setDeleteConfirm] = useState(null);

  const showToast = useToast();
  const socket = useSocket();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const savedToken = getAdminToken();
      if (savedToken) {
        setIsLoggedIn(true);
      }
    }
  }, []);

  const getTableMenuUrl = (tableNumber) => {
    try {
      const base = qrBaseUrl.trim() || (typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
      const target = new URL(base);
      if (target.protocol !== 'http:' && target.protocol !== 'https:') return '';
      target.pathname = '/menu';
      target.search = '';
      target.searchParams.set('table', String(tableNumber));
      return target.toString();
    } catch {
      return '';
    }
  };

  const formatAdminOrder = (o) => ({
    id: o.id,
    table_number: o.table_number,
    customer_name: o.customer_name || 'Guest',
    customer_phone: o.customer_phone || '',
    payment_method: o.payment_method || 'Online',
    payment_status: o.payment_status || 'Pending',
    upi_utr: o.upi_utr || '',
    total: `₹${o.total_price.toFixed(2)}`,
    rawTotal: o.total_price,
    status: o.order_status,
    items: o.items,
    created_at: o.created_at,
    time: new Date(o.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  });

  const fetchOrders = async () => {
    try {
      const res = await adminFetch(API_ENDPOINTS.ORDERS);
      if (res.status === 401) { handleLogout(); return; }
      if (res.ok) {
        const data = await res.json();
        setOrders(data.map(formatAdminOrder));
      }
    } catch (err) { console.error(err); } finally { setLoadingOrders(false); }
  };

  const fetchMenu = async () => {
    try {
      const res = await fetch(API_ENDPOINTS.MENU);
      if (res.ok) setMenuItems(await res.json());
    } catch (err) { console.error(err); } finally { setLoadingMenu(false); }
  };

  const fetchStatus = async () => {
    try {
      const res = await fetch(API_ENDPOINTS.STATUS);
      if (res.ok) {
        const data = await res.json();
        setKitchenStatus(data.kitchen_status);
      }
    } catch (err) { console.error(err); }
  };

  useEffect(() => {
    if (isLoggedIn) {
      fetchOrders();
      fetchMenu();
      fetchStatus();
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (!socket || !isLoggedIn) return;
    socket.on('new_order', () => {
      if (soundEnabled) playKitchenChime();
      showToast({ type: 'info', message: 'New order received' });
      fetchOrders();
    });
    const handleOrderUpdated = (payload) => {
      const updatedOrder = payload?.order;
      const targetId = updatedOrder?.id || payload?.id;
      if (!targetId) {
        fetchOrders();
        return;
      }
      setOrders((prev) => prev.map((existing) => {
        if (existing.id !== targetId) return existing;
        return {
          ...existing,
          status: updatedOrder?.order_status || payload?.order_status || existing.status,
          payment_status: updatedOrder?.payment_status || payload?.payment_status || existing.payment_status
        };
      }));
    };
    socket.on('order_updated', handleOrderUpdated);
    socket.on('payment_verified', fetchOrders);
    socket.on('kitchen_status_updated', (data) => setKitchenStatus(data.kitchen_status));
    return () => {
      socket.off('new_order');
      socket.off('order_updated', handleOrderUpdated);
      socket.off('payment_verified');
      socket.off('kitchen_status_updated');
    };
  }, [socket, isLoggedIn, soundEnabled]);

  const handleUpdateStatus = async (id, status) => {
    try {
      const res = await adminFetch(`${API_ENDPOINTS.ORDERS}/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ order_status: status }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        const updated = data?.order;
        setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: updated?.order_status || status } : o)));
        showToast({ type: 'success', message: `Order marked ${status}` });
      }
    } catch (err) { console.error(err); }
  };

  const handleUpdatePayment = async (id, payment_status) => {
    try {
      const res = await adminFetch(`${API_ENDPOINTS.ORDERS}/${id}/status`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ payment_status }),
      });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        const updated = data?.order;
        setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, payment_status: updated?.payment_status || payment_status } : o)));
        showToast({ type: 'success', message: `Payment marked ${payment_status}` });
      }
    } catch (err) { console.error(err); }
  };

  const handleUpdateKitchenStatus = async (status) => {
    try {
      const res = await adminFetch(API_ENDPOINTS.STATUS, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (res.ok) setKitchenStatus(status);
    } catch (err) { console.error(err); }
  };

  const toggleStock = async (item) => {
    const nextInStock = item.in_stock ? 0 : 1;
    try {
      const res = await adminFetch(`${API_ENDPOINTS.MENU}/${item.id}/stock`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ in_stock: nextInStock }),
      });
      if (res.ok) {
        setMenuItems((prev) => prev.map((m) => (m.id === item.id ? { ...m, in_stock: nextInStock } : m)));
      }
    } catch (err) { console.error(err); }
  };

  const handleAddMenuItem = async (e) => {
    e.preventDefault();
    if (!newMenuItem.name.trim() || !newMenuItem.price) {
      showToast({ type: 'error', message: 'Fill all required fields' });
      return;
    }
    setIsSubmitting(true);
    try {
      const formData = new FormData();
      formData.append("name", newMenuItem.name);
      formData.append("price", parseFloat(newMenuItem.price));
      formData.append("category", newMenuItem.category);
      if (newMenuItem.image) formData.append("image", newMenuItem.image);
      const res = await adminFetch(API_ENDPOINTS.MENU, { method: "POST", body: formData });
      if (res.ok) {
        setIsMenuModalOpen(false);
        setNewMenuItem({ name: "", price: "", category: "Burgers", image: null });
        fetchMenu();
        showToast({ type: 'success', message: 'Menu item added' });
      } else showToast({ type: 'error', message: 'Failed to add menu item' });
    } catch (err) { showToast({ type: 'error', message: 'Error adding menu item' }); }
    finally { setIsSubmitting(false); }
  };

  const handleEditMenuItem = async (e) => {
    e.preventDefault();
    if (!editingItem.name.trim() || !editingItem.price) {
      showToast({ type: 'error', message: 'Fill all required fields' });
      return;
    }
    setIsSubmitting(true);
    try {
      const res = await adminFetch(`${API_ENDPOINTS.MENU}/${editingItem.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: editingItem.name, price: parseFloat(editingItem.price), category: editingItem.category }),
      });
      if (res.ok) { setEditingItem(null); fetchMenu(); showToast({ type: 'success', message: 'Item updated' }); }
      else showToast({ type: 'error', message: 'Failed to update item' });
    } catch (err) { showToast({ type: 'error', message: 'Error updating item' }); }
    finally { setIsSubmitting(false); }
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!password.trim()) {
      showToast({ type: 'error', message: 'Passcode is required' });
      return;
    }
    setIsLoggingIn(true);
    try {
      const res = await fetch(`${API_ENDPOINTS.AUTH}/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.token) {
        setAdminToken(data.token);
        setIsLoggedIn(true);
        showToast({ type: 'success', message: `${cafeConfig.name} POS unlocked` });
      } else {
        showToast({ type: 'error', message: data.error || 'Invalid passcode' });
      }
    } catch (err) {
      showToast({ type: 'error', message: 'Cannot reach the cafe server' });
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = () => {
    fetch(`${API_ENDPOINTS.AUTH}/logout`, { method: "POST", headers: { Authorization: `Bearer ${getAdminToken() || ""}` } }).catch(() => {});
    setIsLoggedIn(false);
    clearAdminToken();
  };

  const handleRemoveMenuItem = async (id) => {
    try {
      const res = await adminFetch(`${API_ENDPOINTS.MENU}/${id}`, { method: "DELETE" });
      if (res.ok) {
        setMenuItems((prev) => prev.filter((i) => i.id !== id));
        showToast({ type: 'success', message: 'Item removed' });
      } else showToast({ type: 'error', message: 'Failed to remove item' });
    } catch (err) { showToast({ type: 'error', message: 'Error removing item' }); }
    finally { setDeleteConfirm(null); }
  };

  const handlePrintKOT = (order) => {
    const printWindow = window.open('', '_blank', 'width=380,height=520');
    if (!printWindow) return;
    const itemsHtml = order.items.map(item => `
      <div style="display:flex; justify-content:space-between; margin:4px 0; font-size:14px;">
        <span><b>${item.quantity}x</b> ${item.name}</span>
        <span>₹${(item.price * item.quantity).toFixed(2)}</span>
      </div>
    `).join('');

    const locText = order.table_number === 'Takeaway' ? 'Takeaway (Outside)' : `Table ${order.table_number}`;

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>KOT - ${locText}</title>
          <style>
            @media print { @page { margin: 0; } body { margin: 10px; } }
            body { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; font-size: 13px; line-height: 1.4; color: #000; width: 72mm; }
            .center { text-align: center; }
            .dashed { border-bottom: 1px dashed #000; padding: 6px 0; margin: 6px 0; }
            .table-badge { font-size: 20px; font-weight: 700; margin: 6px 0; }
          </style>
        </head>
        <body>
          <div class="center">
            <div style="font-size:16px; font-weight:700;">${cafeConfig.name.toUpperCase()} · ${cafeConfig.city.toUpperCase()}</div>
            <div style="font-size:11px;">Kitchen Order Ticket</div>
            <div class="table-badge">${locText}</div>
            <div style="font-size:11px;">#${order.id.slice(-6)} · ${order.time}</div>
            ${order.customer_name && order.customer_name !== 'Guest' ? `<div style="font-size:12px; margin-top:3px;">Guest: ${order.customer_name} ${order.customer_phone ? `(${order.customer_phone})` : ''}</div>` : ''}
          </div>
          <div class="dashed">${itemsHtml}</div>
          <div style="display:flex; justify-content:space-between; font-weight:bold; font-size:15px; margin: 6px 0;">
            <span>Total</span>
            <span>${order.total}</span>
          </div>
          <div class="dashed center" style="font-size:11px;">
            Payment: <b>${order.payment_method} (${order.payment_status || 'Pending'})</b>
            ${order.upi_utr ? `<div style="margin-top:2px;">UPI Ref: <b>${order.upi_utr}</b></div>` : ''}
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const handlePrintCommonQR = () => {
    const targetUrl = getTableMenuUrl('Takeaway');
    if (!targetUrl) {
      showToast({ type: 'error', message: 'Enter a valid website URL for the QR code' });
      return;
    }
    const printWindow = window.open('', '_blank', 'width=520,height=640');
    if (!printWindow) {
      showToast({ type: 'error', message: 'Allow pop-ups to print QR code' });
      return;
    }
    const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=280x280&data=${encodeURIComponent(targetUrl)}`;
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${cafeConfig.name} ${cafeConfig.city} - Common Takeaway QR</title>
          <style>
            @media print { body { margin: 20px; } }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; justify-content: center; padding: 30px; }
            .card { border: 2px solid #1f1b16; border-radius: 16px; padding: 28px; text-align: center; width: 300px; }
          </style>
        </head>
        <body>
          <div class="card">
            <div style="font-size: 22px; font-weight: 700;">${cafeConfig.name}</div>
            <div style="font-size: 13px; color: #5e554a; margin-bottom: 14px;">${cafeConfig.city} · Order Ahead &amp; Takeaway</div>
            <img src="${qrApiUrl}" width="220" height="220" style="display:block; margin: 0 auto 14px;" />
            <div style="background: #c94f2b; color: #fff; font-size: 15px; font-weight: 600; padding: 6px 16px; border-radius: 8px; display: inline-block;">
              Scan to Order Anywhere
            </div>
            <p style="font-size: 12px; color: #5e554a; margin-top: 12px;">Pay online via UPI QR and pick up fresh at the counter</p>
          </div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 350);
  };

  const handlePrintAllQRs = () => {
    const firstTableUrl = getTableMenuUrl(1);
    if (!firstTableUrl) {
      showToast({ type: 'error', message: 'Enter a valid website URL for the table QR codes' });
      return;
    }
    const printWindow = window.open('', '_blank', 'width=800,height=900');
    if (!printWindow) {
      showToast({ type: 'error', message: 'Allow pop-ups to print table QR codes' });
      return;
    }

    const slots = ['Takeaway', ...Array.from({ length: tableCount }, (_, i) => i + 1)];
    const qrCardsHtml = slots.map(slot => {
      const targetUrl = getTableMenuUrl(slot);
      const qrApiUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(targetUrl)}`;
      const isCommon = slot === 'Takeaway';
      return `
        <div style="border: 1.5px solid ${isCommon ? '#c94f2b' : '#1f1b16'}; border-radius: 12px; padding: 16px; text-align: center; width: 200px; page-break-inside: avoid; display: flex; flex-direction: column; align-items: center; justify-content: space-between; box-sizing: border-box; margin: 8px;">
          <div style="font-size: 15px; font-weight: 700;">${cafeConfig.name}</div>
          <div style="font-size: 11px; color: #5e554a;">${cafeConfig.city}</div>
          <div style="margin: 10px 0;">
            <img src="${qrApiUrl}" width="150" height="150" style="display: block; margin: 0 auto;" />
          </div>
          <div style="background: ${isCommon ? '#c94f2b' : '#1f1b16'}; color: #fff; font-size: 14px; font-weight: 600; padding: 4px 14px; border-radius: 6px; display: inline-block;">
            ${isCommon ? 'Outside / Takeaway' : `Table ${slot}`}
          </div>
          <div style="font-size: 10px; margin-top: 6px; color: #5e554a;">${isCommon ? 'Common QR · Order from anywhere' : 'Scan camera to order'}</div>
        </div>
      `;
    }).join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>${cafeConfig.name} ${cafeConfig.city} - Table QR Codes</title>
          <style>
            @media print { body { margin: 15px; } }
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; margin: 20px; }
            .grid { display: flex; flex-wrap: wrap; gap: 16px; justify-content: flex-start; }
          </style>
        </head>
        <body>
          <h2 style="margin-bottom: 4px;">${cafeConfig.name}, ${cafeConfig.city} — Table QR Codes</h2>
          <p style="font-size: 12px; color: #666; margin-bottom: 20px;">Cut along the borders and place on each table.</p>
          <div class="grid">${qrCardsHtml}</div>
        </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 400);
  };

  const filteredOrders = orders
    .filter((o) => filter === "All" || o.status === filter)
    .filter((o) => o.id.toString().includes(orderSearch) || o.table_number.toString().includes(orderSearch) || (o.customer_name && o.customer_name.toLowerCase().includes(orderSearch.toLowerCase())));

  const ORDERS_PER_PAGE = 8;
  const paginatedOrders = filteredOrders.slice((orderPage - 1) * ORDERS_PER_PAGE, orderPage * ORDERS_PER_PAGE);
  const totalOrderPages = Math.ceil(filteredOrders.length / ORDERS_PER_PAGE);

  const filteredInventory = menuItems
    .filter(i => inventoryCategory === "All" || i.category === inventoryCategory)
    .filter(i => i.name.toLowerCase().includes(inventorySearch.toLowerCase()));
  const ITEMS_PER_PAGE = 12;
  const paginatedInventory = filteredInventory.slice((inventoryPage - 1) * ITEMS_PER_PAGE, inventoryPage * ITEMS_PER_PAGE);
  const totalInventoryPages = Math.ceil(filteredInventory.length / ITEMS_PER_PAGE);

  useEffect(() => setOrderPage(1), [filter, orderSearch]);
  useEffect(() => setInventoryPage(1), [inventorySearch, inventoryCategory]);

  const pendingCount = orders.filter((o) => o.status === "Pending").length;
  const preparingCount = orders.filter((o) => o.status === "Preparing").length;
  const readyCount = orders.filter((o) => o.status === "Ready").length;
  const completedCount = orders.filter((o) => o.status === "Completed").length;
  const cancelledCount = orders.filter((o) => o.status === "Cancelled").length;
  const activeSalesOrders = orders.filter((o) => o.status !== "Cancelled");
  const totalRevenue = activeSalesOrders.reduce((sum, o) => sum + (Number.isFinite(o.rawTotal) ? o.rawTotal : parseFloat(o.total.replace("₹", ""))), 0);

  const itemFrequency = {};
  activeSalesOrders.forEach((o) => o.items.forEach((i) => { itemFrequency[i.name] = (itemFrequency[i.name] || 0) + i.quantity; }));
  const topItems = Object.entries(itemFrequency).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const hourlyRevenue = Array.from({ length: 24 }, (_, i) => ({
    hour: `${i}:00`,
    orders: 0,
    revenue: 0
  }));
  activeSalesOrders.forEach(o => {
    const hour = new Date(o.created_at || Date.now()).getHours();
    hourlyRevenue[hour].orders += 1;
    hourlyRevenue[hour].revenue += Number.isFinite(o.rawTotal) ? o.rawTotal : parseFloat(o.total.replace("₹", ""));
  });
  const peakHoursData = hourlyRevenue.filter(h => h.orders > 0);

  const categoryTotals = {};
  menuItems.forEach(item => {
    categoryTotals[item.category] = (categoryTotals[item.category] || 0) + 1;
  });
  const categoryData = Object.entries(categoryTotals).map(([name, value]) => ({ name, value }));

  const getStatusColor = (status) => {
    switch (status) {
      case 'Pending': return 'text-amber-600 dark:text-amber-400 bg-amber-500/10 border-amber-500/20';
      case 'Preparing': return 'text-blue-600 dark:text-blue-400 bg-blue-500/10 border-blue-500/20';
      case 'Ready': return 'text-green-600 dark:text-green-400 bg-green-500/10 border-green-500/20';
      case 'Completed': return 'text-text-muted bg-secondary border-border';
      case 'Cancelled': return 'text-red-600 dark:text-red-400 bg-red-500/10 border-red-500/20';
      default: return 'text-text-muted bg-secondary border-border';
    }
  };

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="bg-surface p-8 rounded-2xl border border-border shadow-soft w-full max-w-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <p className="text-xs font-medium text-primary">{cafeConfig.fullName}</p>
              <h1 className="text-2xl font-medium text-text-main mt-1">Staff POS</h1>
            </div>
            <div className="w-10 h-10 bg-secondary border border-border text-primary rounded-lg flex items-center justify-center shrink-0">
              <Icons.Cup />
            </div>
          </div>
          <p className="text-text-muted text-sm mb-6">Enter the kitchen terminal passcode to manage live orders and menu items.</p>
          <form onSubmit={handleLogin} className="space-y-3">
            <input
              type="password"
              placeholder="Passcode"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={isLoggingIn}
              className="w-full bg-secondary border border-border rounded-lg px-4 h-11 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm tabular-nums disabled:opacity-50"
              aria-label="Staff passcode"
            />
            <Button type="submit" disabled={isLoggingIn} className="h-11">
              {isLoggingIn ? 'Signing in...' : 'Unlock terminal'}
            </Button>
          </form>
        </div>
      </div>
    );
  }

  const NavItem = ({ id, icon: Icon }) => {
    const isRail = isSidebarCollapsed && !isMobileSidebarOpen;
    return (
      <button
        type="button"
        onClick={() => { setActiveTab(id); setIsMobileSidebarOpen(false); }}
        className={`w-full flex ${isRail ? 'flex-col items-center justify-center py-2.5 px-1' : 'items-center gap-3 px-3 h-9'} rounded-lg text-sm font-medium transition-colors duration-150 ${
          activeTab === id
            ? 'bg-primary text-white'
            : 'text-text-muted hover:bg-secondary hover:text-text-main'
        }`}
        title={id}
      >
        <Icon />
        <span className={isRail ? 'text-[10px] mt-1' : 'truncate'}>{id}</span>
      </button>
    );
  };

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row relative">
      {/* Mobile Sidebar Backdrop */}
      <AnimatePresence>
        {isMobileSidebarOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/50 z-40 md:hidden"
          />
        )}
      </AnimatePresence>

      {/* Sidebar */}
      <aside className={`fixed md:sticky top-0 left-0 z-50 h-screen bg-surface border-r border-border flex flex-col justify-between transition-[width,transform] duration-200 ease-[cubic-bezier(0.22,1,0.36,1)] ${
        isMobileSidebarOpen ? 'translate-x-0 w-60' : '-translate-x-full md:translate-x-0'
      } ${isSidebarCollapsed ? 'md:w-20' : 'md:w-60'}`}>
        <div className="p-4 flex flex-col gap-6">
          <div className={`flex items-center ${isSidebarCollapsed ? 'justify-center' : 'justify-between'}`}>
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-secondary border border-border text-primary flex items-center justify-center shrink-0">
                <Icons.Cup />
              </div>
              {(!isSidebarCollapsed || isMobileSidebarOpen) && (
                <div className="min-w-0">
                  <h2 className="text-sm font-semibold text-text-main leading-tight">{cafeConfig.name}</h2>
                  <p className="text-xs text-text-muted">{cafeConfig.city} POS</p>
                </div>
              )}
            </div>
            <button type="button" onClick={() => setIsMobileSidebarOpen(false)} className="md:hidden p-1.5 text-text-muted hover:text-text-main" aria-label="Close navigation">
              <Icons.X />
            </button>
          </div>

          <nav className="space-y-1">
            <NavItem id="Orders" icon={Icons.Orders} />
            <NavItem id="Inventory" icon={Icons.Inventory} />
            <NavItem id="Sales" icon={Icons.Analytics} />
            <NavItem id="Table QRs" icon={Icons.QR} />
          </nav>
        </div>

        <div className="p-4 border-t border-border">
          <button
            type="button"
            onClick={handleLogout}
            className={`w-full flex ${isSidebarCollapsed && !isMobileSidebarOpen ? 'flex-col items-center justify-center py-2' : 'items-center gap-3 px-3 h-9'} rounded-lg text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors`}
          >
            <Icons.Logout />
            <span className={isSidebarCollapsed && !isMobileSidebarOpen ? 'text-[10px] mt-1' : ''}>Lock POS</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-surface/95 backdrop-blur-md border-b border-border px-4 md:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button type="button" onClick={() => setIsMobileSidebarOpen(true)} className="md:hidden p-2 rounded-lg bg-secondary border border-border text-text-main shrink-0" aria-label="Open menu">
              <Icons.Menu />
            </button>
            <button type="button" onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)} className="hidden md:flex p-2 rounded-lg bg-secondary border border-border text-text-muted hover:text-text-main shrink-0" title="Toggle sidebar" aria-label="Toggle sidebar">
              <Icons.Menu />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-text-muted whitespace-nowrap">
                <span className="text-primary font-medium">{cafeConfig.name}</span>
                <span>·</span>
                <span>POS terminal</span>
              </div>
              <h1 className="text-lg font-medium text-text-main leading-tight truncate">{activeTab}</h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setSoundEnabled(!soundEnabled);
                if (!soundEnabled) playKitchenChime();
              }}
              className={`h-9 px-3 rounded-lg border text-xs font-medium flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                soundEnabled
                  ? 'bg-secondary border-border text-text-main'
                  : 'bg-surface border-border text-text-muted'
              }`}
              title="Toggle kitchen order bell"
            >
              <Icons.Bell />
              <span>{soundEnabled ? 'Chime on' : 'Chime off'}</span>
            </button>

            <div className="h-9 px-3 rounded-lg bg-secondary border border-border hidden sm:flex items-center gap-2 text-xs font-medium text-text-muted whitespace-nowrap shrink-0">
              <span className="w-2 h-2 rounded-full bg-green-500 shrink-0" />
              <span>Live sync</span>
            </div>

            <button
              type="button"
              onClick={() => handleUpdateKitchenStatus(kitchenStatus === "Normal" ? "Busy" : "Normal")}
              className={`h-9 px-3 rounded-lg text-xs font-medium border flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors ${
                kitchenStatus === "Normal"
                  ? "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25 hover:bg-green-500/15"
                  : "bg-red-600 text-white border-red-600"
              }`}
            >
              <span className={`w-2 h-2 rounded-full shrink-0 ${kitchenStatus === "Normal" ? "bg-green-500" : "bg-white"}`} />
              <span>{kitchenStatus === "Normal" ? "Kitchen: Normal" : "Kitchen: Busy"}</span>
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="p-4 md:p-6 flex-1">
          <div className="max-w-7xl mx-auto">
            {/* ORDERS TAB */}
            {activeTab === "Orders" && (
              <div className="space-y-5">
                {/* Summary Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
                  <div className="bg-surface border border-border p-4 rounded-2xl shadow-soft">
                    <span className="text-xs text-text-muted">Pending</span>
                    <p className="text-2xl font-semibold text-amber-600 dark:text-amber-400 mt-1 tabular-nums">{pendingCount}</p>
                  </div>
                  <div className="bg-surface border border-border p-4 rounded-2xl shadow-soft">
                    <span className="text-xs text-text-muted">Preparing</span>
                    <p className="text-2xl font-semibold text-blue-600 dark:text-blue-400 mt-1 tabular-nums">{preparingCount}</p>
                  </div>
                  <div className="bg-surface border border-border p-4 rounded-2xl shadow-soft">
                    <span className="text-xs text-text-muted">Ready for pickup</span>
                    <p className="text-2xl font-semibold text-green-600 dark:text-green-400 mt-1 tabular-nums">{readyCount}</p>
                  </div>
                  <div className="bg-surface border border-border p-4 rounded-2xl shadow-soft">
                    <span className="text-xs text-text-muted">Total sales</span>
                    <p className="text-2xl font-semibold text-text-main mt-1 tabular-nums">₹{totalRevenue.toFixed(2)}</p>
                  </div>
                </div>

                {/* Filter & Search Bar */}
                <div className="flex flex-col lg:flex-row justify-between gap-3 items-stretch lg:items-center bg-surface p-3 rounded-2xl border border-border shadow-soft">
                  <div className="flex flex-wrap gap-1.5 flex-1 min-w-0">
                    {[
                      { id: "All", count: orders.length },
                      { id: "Pending", count: pendingCount },
                      { id: "Preparing", count: preparingCount },
                      { id: "Ready", count: readyCount },
                      { id: "Completed", count: completedCount },
                      { id: "Cancelled", count: cancelledCount }
                    ].map((tab) => (
                      <button
                        type="button"
                        key={tab.id}
                        onClick={() => setFilter(tab.id)}
                        className={`h-8 px-3 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors flex items-center gap-1.5 shrink-0 ${
                          filter === tab.id ? 'bg-primary text-white border-primary' : 'bg-surface hover:bg-secondary text-text-muted border-border'
                        }`}
                      >
                        <span>{tab.id}</span>
                        <span className={`text-[11px] px-1.5 py-0.5 rounded tabular-nums ${
                          filter === tab.id ? 'bg-white/20 text-white' : 'bg-secondary text-text-muted'
                        }`}>
                          {tab.count}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="relative w-full lg:w-auto lg:min-w-[240px] lg:max-w-[260px] shrink-0">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-text-muted"><Icons.Search /></div>
                    <input
                      type="text"
                      placeholder="Search orders"
                      value={orderSearch}
                      onChange={(e) => setOrderSearch(e.target.value)}
                      className="w-full bg-secondary border border-border rounded-lg h-9 pl-9 pr-3 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>

                {/* Orders Grid */}
                {loadingOrders ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-56 bg-surface rounded-2xl border border-border" />)}
                  </div>
                ) : paginatedOrders.length === 0 ? (
                  <div className="bg-surface border border-border rounded-2xl py-16 flex flex-col items-center justify-center text-center p-6">
                    <div className="w-10 h-10 rounded-lg bg-secondary border border-border text-text-muted flex items-center justify-center mb-3">
                      <Icons.Orders />
                    </div>
                    <h3 className="text-base font-medium text-text-main mb-1">No matching orders</h3>
                    <p className="text-text-muted text-sm max-w-sm">No incoming orders match the selected filter or search term</p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 items-start">
                      {paginatedOrders.map((order) => (
                        <div key={order.id} className="bg-surface border border-border rounded-2xl p-4 sm:p-5 shadow-soft flex flex-col justify-between gap-4">
                          <div>
                            <div className="flex justify-between items-start gap-2 mb-3">
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 text-xs text-text-muted tabular-nums whitespace-nowrap mb-1">
                                  <span>#{order.id.slice(-5)}</span>
                                  <span>·</span>
                                  <span>{order.time}</span>
                                </div>
                                <h4 className="text-xl font-medium text-text-main tabular-nums">
                                  {order.table_number === 'Takeaway' ? (
                                    <span className="text-primary">Takeaway · Outside</span>
                                  ) : (
                                    <>Table <span className="text-primary">{order.table_number}</span></>
                                  )}
                                </h4>
                                {order.customer_name && order.customer_name !== 'Guest' && (
                                  <p className="text-xs text-text-muted mt-1 flex items-center gap-1.5 min-w-0">
                                    <Icons.User />
                                    <span className="truncate">
                                      {order.customer_name}{order.customer_phone ? ` · ${order.customer_phone}` : ''}
                                    </span>
                                  </p>
                                )}
                              </div>
                              <span className={`px-2.5 py-0.5 rounded-md text-xs font-medium border shrink-0 whitespace-nowrap ${getStatusColor(order.status)}`}>
                                {order.status}
                              </span>
                            </div>

                            {/* Items List */}
                            <div className="space-y-2 mb-3 bg-secondary/60 rounded-xl p-3 border border-border max-h-44 overflow-y-auto">
                              {order.items.map((item, i) => (
                                <div key={i} className="flex justify-between items-center gap-3 text-sm">
                                  <span className="text-text-main flex items-center gap-2 min-w-0 flex-1">
                                    <span className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-medium text-xs tabular-nums shrink-0">{item.quantity}x</span>
                                    <span className="truncate">{item.name}</span>
                                  </span>
                                  <span className="text-text-muted text-xs tabular-nums shrink-0">₹{(item.price * item.quantity).toFixed(2)}</span>
                                </div>
                              ))}
                            </div>

                            <div className="flex justify-between items-center text-xs px-0.5 gap-2">
                              <div className="min-w-0">
                                <span className="text-text-muted mr-1.5">Payment:</span>
                                <span className={`font-medium ${order.payment_status === 'Paid' ? 'text-green-600 dark:text-green-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                  {order.payment_method} ({order.payment_status || 'Pending'})
                                </span>
                                {order.upi_utr && (
                                  <p className="text-[11px] font-mono text-text-muted mt-0.5 truncate">
                                    UPI Ref: <span className="text-text-main font-medium">{order.upi_utr}</span>
                                  </p>
                                )}
                              </div>
                              <span className="text-base font-semibold text-text-main tabular-nums shrink-0">{order.total}</span>
                            </div>
                          </div>

                          {/* Actions Bar */}
                          <div className="pt-3 border-t border-border flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handlePrintKOT(order)}
                              className="h-9 px-3 rounded-lg bg-secondary hover:bg-secondary/80 text-text-main border border-border text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors"
                              title="Print Thermal Slip (KOT)"
                            >
                              <Icons.Print />
                              <span>KOT</span>
                            </button>

                            {order.payment_method === 'Cash' && order.payment_status === 'Pending' && (
                              <button
                                type="button"
                                onClick={() => handleUpdatePayment(order.id, 'Paid')}
                                className="h-9 px-3 rounded-lg bg-green-500/10 text-green-600 dark:text-green-400 border border-green-500/25 hover:bg-green-500/15 text-xs font-medium shrink-0 transition-colors"
                                title="Mark cash collected"
                              >
                                Mark paid
                              </button>
                            )}

                            {(order.status === "Pending" || order.status === "Preparing") && (
                              <button
                                type="button"
                                onClick={() => handleUpdateStatus(order.id, "Cancelled")}
                                className="h-9 px-3 rounded-lg bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 hover:bg-red-500/15 text-xs font-medium shrink-0 transition-colors"
                                title="Cancel this order"
                              >
                                Cancel
                              </button>
                            )}
                            {order.status === "Pending" && (
                              <Button onClick={() => handleUpdateStatus(order.id, "Preparing")} className="flex-1 min-w-[110px] h-9 py-0 text-xs font-medium !bg-amber-600 hover:!bg-amber-700 !text-white">
                                Start prep
                              </Button>
                            )}
                            {order.status === "Preparing" && (
                              <Button onClick={() => handleUpdateStatus(order.id, "Ready")} className="flex-1 min-w-[110px] h-9 py-0 text-xs font-medium !bg-green-600 hover:!bg-green-700 !text-white">
                                Mark ready
                              </Button>
                            )}
                            {order.status === "Ready" && (
                              <Button onClick={() => handleUpdateStatus(order.id, "Completed")} className="flex-1 min-w-[110px] h-9 py-0 text-xs font-medium !bg-text-main !text-background hover:opacity-90">
                                Complete
                              </Button>
                            )}
                            {order.status === "Completed" && (
                              <div className="flex-1 text-center py-2 text-xs font-medium text-text-muted bg-secondary rounded-lg">
                                Done
                              </div>
                            )}
                            {order.status === "Cancelled" && (
                              <div className="flex-1 text-center py-2 text-xs font-medium text-red-600 dark:text-red-400 bg-red-500/10 rounded-lg">
                                Cancelled
                              </div>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>

                    {totalOrderPages > 1 && (
                      <div className="flex justify-center items-center gap-4 mt-6">
                        <button type="button" onClick={() => setOrderPage(p => Math.max(1, p - 1))} disabled={orderPage === 1} className="p-2 rounded-lg bg-surface border border-border disabled:opacity-40 hover:bg-secondary transition-colors" aria-label="Previous Page"><Icons.ChevronLeft /></button>
                        <span className="text-xs text-text-muted tabular-nums">Page <span className="text-text-main font-medium">{orderPage}</span> of {totalOrderPages}</span>
                        <button type="button" onClick={() => setOrderPage(p => Math.min(totalOrderPages, p + 1))} disabled={orderPage === totalOrderPages} className="p-2 rounded-lg bg-surface border border-border disabled:opacity-40 hover:bg-secondary transition-colors" aria-label="Next Page"><Icons.ChevronRight /></button>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* INVENTORY TAB */}
            {activeTab === "Inventory" && (
              <div className="space-y-4">
                <div className="flex flex-col md:flex-row justify-between gap-3 items-stretch md:items-center bg-surface p-4 rounded-2xl border border-border shadow-soft">
                  <div className="relative w-full md:w-72">
                    <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-text-muted"><Icons.Search /></div>
                    <input
                      type="text"
                      placeholder="Search menu items"
                      value={inventorySearch}
                      onChange={(e) => setInventorySearch(e.target.value)}
                      className="w-full bg-secondary border border-border rounded-lg h-10 pl-9 pr-3 text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <Button onClick={() => setIsMenuModalOpen(true)} className="w-full md:w-auto h-10 px-5 text-xs font-medium">
                    Add new item
                  </Button>
                </div>

                <div className="flex flex-wrap gap-1.5 py-1">
                  {['All', ...Array.from(new Set(menuItems.map(i => i.category).filter(Boolean)))].map(cat => (
                    <button
                      type="button"
                      key={cat}
                      onClick={() => setInventoryCategory(cat)}
                      className={`h-8 px-3 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                        inventoryCategory === cat
                          ? 'bg-primary text-white border-primary'
                          : 'bg-surface hover:bg-secondary text-text-muted border-border'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>

                <div className="bg-surface rounded-2xl border border-border overflow-hidden shadow-soft">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left whitespace-nowrap">
                      <thead>
                        <tr className="bg-secondary/50 border-b border-border">
                          <th className="px-5 py-3 text-xs font-medium text-text-muted">Dish</th>
                          <th className="px-5 py-3 text-xs font-medium text-text-muted">Availability</th>
                          <th className="px-5 py-3 text-xs font-medium text-text-muted">Price</th>
                          <th className="px-5 py-3 text-xs font-medium text-text-muted text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-border">
                        {loadingMenu ? (
                          [1, 2, 3, 4, 5].map(i => (
                            <tr key={i}><td colSpan="4" className="p-4"><div className="h-10 bg-secondary rounded-lg w-full" /></td></tr>
                          ))
                        ) : paginatedInventory.length === 0 ? (
                          <tr><td colSpan="4" className="p-12 text-center text-text-muted text-sm">No inventory items match the selected filter</td></tr>
                        ) : (
                          paginatedInventory.map((item) => (
                            <tr key={item.id} className="hover:bg-secondary/30 transition-colors">
                              <td className="px-5 py-3">
                                <div className="flex items-center gap-3">
                                  <div className="w-11 h-11 rounded-lg overflow-hidden bg-secondary relative border border-border shrink-0">
                                    {item.image_url ? <Image src={resolveImageUrl(item.image_url)} alt={item.name} fill className="object-cover" sizes="44px" /> : <div className="w-full h-full flex items-center justify-center text-[10px] text-text-muted">None</div>}
                                  </div>
                                  <div>
                                    <p className="font-medium text-text-main text-sm">{item.name}</p>
                                    <p className="text-xs text-text-muted mt-0.5">{item.category}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="px-5 py-3">
                                <button
                                  type="button"
                                  onClick={() => toggleStock(item)}
                                  className={`h-8 px-3 rounded-lg text-xs font-medium border transition-colors flex items-center gap-2 ${
                                    item.in_stock
                                      ? "bg-green-500/10 text-green-600 dark:text-green-400 border-green-500/25 hover:bg-green-500/15"
                                      : "bg-red-500/10 text-red-600 dark:text-red-400 border-red-500/25 hover:bg-red-500/15"
                                  }`}
                                >
                                  <span className={`w-1.5 h-1.5 rounded-full ${item.in_stock ? "bg-green-500" : "bg-red-500"}`} />
                                  <span>{item.in_stock ? "In stock" : "Out of stock"}</span>
                                </button>
                              </td>
                              <td className="px-5 py-3 font-medium text-sm tabular-nums">₹{item.price.toFixed(2)}</td>
                              <td className="px-5 py-3">
                                <div className="flex items-center justify-end gap-2">
                                  <button type="button" onClick={() => setEditingItem(item)} className="p-2 rounded-lg bg-secondary hover:bg-text-main hover:text-background text-text-muted transition-colors border border-border" title="Edit item">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                                  </button>
                                  <button type="button" onClick={() => setDeleteConfirm(item)} className="p-2 rounded-lg bg-secondary hover:bg-red-500/10 text-text-muted hover:text-red-600 dark:hover:text-red-400 transition-colors border border-border" title="Delete item">
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )}
                      </tbody>
                    </table>
                  </div>
                  {totalInventoryPages > 1 && (
                    <div className="flex justify-between items-center px-5 py-3 border-t border-border bg-secondary/20">
                      <span className="text-xs text-text-muted tabular-nums">Showing {paginatedInventory.length} of {filteredInventory.length} items</span>
                      <div className="flex gap-2">
                        <button type="button" onClick={() => setInventoryPage(p => Math.max(1, p - 1))} disabled={inventoryPage === 1} className="p-1.5 rounded-lg bg-surface border border-border disabled:opacity-40 hover:bg-secondary"><Icons.ChevronLeft /></button>
                        <button type="button" onClick={() => setInventoryPage(p => Math.min(totalInventoryPages, p + 1))} disabled={inventoryPage === totalInventoryPages} className="p-1.5 rounded-lg bg-surface border border-border disabled:opacity-40 hover:bg-secondary"><Icons.ChevronRight /></button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* SALES TAB */}
            {activeTab === "Sales" && (
              <div className="pb-10">
                <AdminAnalytics totalRevenue={totalRevenue} orders={activeSalesOrders} menuItems={menuItems} pendingCount={pendingCount} peakHoursData={peakHoursData} topItems={topItems} categoryData={categoryData} />
              </div>
            )}

            {/* TABLE QRs TAB */}
            {activeTab === "Table QRs" && (
              <div className="space-y-6">
                <div className="bg-surface p-5 sm:p-6 rounded-2xl border border-border shadow-soft flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
                  <div>
                    <h3 className="text-lg font-medium text-text-main">Table QR code stickers</h3>
                    <p className="text-text-muted text-sm mt-1">
                      Print stickers for Tables 1–10. Enter your public URL or cafe Wi-Fi IP so phones can connect.
                    </p>
                  </div>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3 w-full lg:w-auto">
                    <label className="flex items-center gap-2 bg-secondary px-3 py-1.5 rounded-lg border border-border w-full sm:w-auto min-w-0">
                      <span className="text-xs font-medium text-text-muted shrink-0">Website URL</span>
                      <input
                        type="url"
                        value={qrBaseUrl}
                        onChange={(e) => setQrBaseUrl(e.target.value)}
                        placeholder="Defaults to current origin"
                        aria-label="Website URL embedded in table QR codes"
                        className="flex-1 sm:w-52 bg-surface px-2.5 text-xs rounded-md border border-border h-8 min-w-0"
                      />
                    </label>
                    <Button
                      onClick={handlePrintAllQRs}
                      className="h-10 px-4 text-xs font-medium shrink-0 w-full sm:!w-auto"
                    >
                      <Icons.Print />
                      <span>Print all stickers</span>
                    </Button>
                  </div>
                </div>

                {/* Common Outside / Takeaway QR */}
                {(() => {
                  const commonUrl = getTableMenuUrl('Takeaway');
                  const commonQrImg = commonUrl
                    ? `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(commonUrl)}`
                    : '';
                  return (
                    <div className="bg-surface p-5 sm:p-6 rounded-2xl border border-primary/40 shadow-soft flex flex-col sm:flex-row items-center gap-5">
                      <div className="w-32 h-32 bg-white p-2 rounded-xl border border-border shrink-0 flex items-center justify-center">
                        {commonQrImg ? (
                          <img src={commonQrImg} alt="Common Outside Takeaway QR Code" className="w-full h-full object-contain" />
                        ) : (
                          <span className="text-xs text-red-600 text-center">Invalid URL</span>
                        )}
                      </div>
                      <div className="flex-1 min-w-0 text-center sm:text-left">
                        <span className="inline-block px-2.5 py-0.5 rounded-md bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-2">
                          Common QR · Outside Cafe / Takeaway
                        </span>
                        <h4 className="text-base font-medium text-text-main">
                          Order from anywhere without occupying a table
                        </h4>
                        <p className="text-xs text-text-muted mt-1 leading-relaxed">
                          Stick this poster outside the cafe, at the counter, or share online. Anyone scanning it opens the menu, pays via your UPI QR, and sends a Takeaway order straight to the kitchen.
                        </p>
                        {commonUrl && (
                          <p className="text-[11px] font-mono text-text-muted mt-2 break-all">{commonUrl}</p>
                        )}
                        <div className="mt-3 flex flex-wrap justify-center sm:justify-start gap-2">
                          <Button onClick={handlePrintCommonQR} className="h-9 px-4 text-xs font-medium !w-auto">
                            <Icons.Print />
                            <span>Print Common QR</span>
                          </Button>
                          {commonUrl && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard?.writeText(commonUrl);
                                showToast({ type: 'success', message: 'Takeaway link copied' });
                              }}
                              className="h-9 px-3.5 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-medium text-text-main transition-colors"
                            >
                              Copy link
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                  {Array.from({ length: tableCount }, (_, i) => i + 1).map((num) => {
                    const targetUrl = getTableMenuUrl(num);
                    const qrUrl = targetUrl
                      ? `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(targetUrl)}`
                      : '';
                    return (
                      <div key={num} className="bg-surface p-4 rounded-2xl border border-border shadow-soft flex flex-col items-center text-center">
                        <span className="text-xs font-medium text-primary mb-1">{cafeConfig.name}</span>
                        <div className="w-28 h-28 bg-white p-2 rounded-lg border border-border my-2 flex items-center justify-center">
                          {qrUrl ? (
                            <img src={qrUrl} alt={`QR code for Table ${num}`} className="w-full h-full object-contain" />
                          ) : (
                            <span className="text-[11px] text-red-600">Enter a valid website URL</span>
                          )}
                        </div>
                        <span className="px-3 py-1 rounded-md bg-text-main text-background font-medium text-xs tabular-nums my-1">
                          Table {num}
                        </span>
                        <span className="text-xs text-text-muted mt-0.5">
                          Scan to order
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Add / Edit Menu Item Modal */}
      <AnimatePresence>
        {(isMenuModalOpen || editingItem) && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[100] flex items-center justify-center p-4 overflow-y-auto">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className="bg-surface border border-border p-6 rounded-2xl shadow-lg w-full max-w-lg relative my-8"
            >
              <button type="button" onClick={() => { setIsMenuModalOpen(false); setEditingItem(null); }} className="absolute top-4 right-4 p-2 bg-secondary border border-border rounded-lg text-text-muted hover:text-text-main transition-colors"><Icons.X /></button>
              <div className="mb-5">
                <h2 className="text-xl font-medium text-text-main">{isMenuModalOpen ? "Add new item" : "Edit item"}</h2>
                <p className="text-text-muted text-sm mt-1">Configure dish details for the {cafeConfig.name} menu</p>
              </div>
              <form onSubmit={isMenuModalOpen ? handleAddMenuItem : handleEditMenuItem} className="flex flex-col gap-4">
                <div>
                  <label className="text-xs font-medium text-text-muted mb-1.5 block" htmlFor="food-name">Item name</label>
                  <input id="food-name" required type="text" placeholder="Luna Special Burger" value={isMenuModalOpen ? newMenuItem.name : editingItem.name} onChange={(e) => isMenuModalOpen ? setNewMenuItem({ ...newMenuItem, name: e.target.value }) : setEditingItem({ ...editingItem, name: e.target.value })} className="w-full bg-secondary border border-border rounded-lg px-3.5 h-10 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1.5 block" htmlFor="food-price">Price (₹)</label>
                    <input id="food-price" required type="number" step="0.01" placeholder="0.00" value={isMenuModalOpen ? newMenuItem.price : editingItem.price} onChange={(e) => isMenuModalOpen ? setNewMenuItem({ ...newMenuItem, price: e.target.value }) : setEditingItem({ ...editingItem, price: e.target.value })} className="w-full bg-secondary border border-border rounded-lg px-3.5 h-10 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm tabular-nums" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1.5 block" htmlFor="food-category">Category</label>
                    <select id="food-category" value={isMenuModalOpen ? newMenuItem.category : editingItem.category} onChange={(e) => isMenuModalOpen ? setNewMenuItem({ ...newMenuItem, category: e.target.value }) : setEditingItem({ ...editingItem, category: e.target.value })} className="w-full bg-secondary border border-border rounded-lg px-3.5 h-10 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 text-sm">
                      {cafeConfig.categories.map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                </div>
                {isMenuModalOpen && (
                  <div>
                    <label className="text-xs font-medium text-text-muted mb-1.5 block">Dish photo</label>
                    <input type="file" accept="image/*" onChange={(e) => setNewMenuItem({ ...newMenuItem, image: e.target.files[0] })} className="w-full bg-secondary border border-dashed border-border rounded-lg px-4 py-3 text-xs text-center text-text-muted cursor-pointer hover:border-primary transition-colors file:hidden" />
                  </div>
                )}
                <Button type="submit" disabled={isSubmitting} className="mt-2 h-11">{isSubmitting ? "Saving..." : "Save item"}</Button>
              </form>
            </motion.div>
          </div>
        )}

        {deleteConfirm && (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[110] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 12 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="bg-surface border border-border p-6 rounded-2xl shadow-lg w-full max-w-sm text-center"
            >
              <h3 className="text-lg font-medium text-text-main mb-2">Delete item</h3>
              <p className="text-text-muted text-sm mb-6 leading-relaxed">Are you sure you want to delete <span className="font-medium text-text-main">{deleteConfirm.name}</span>? This cannot be undone.</p>
              <div className="flex gap-3">
                <Button variant="secondary" onClick={() => setDeleteConfirm(null)} className="flex-1 h-10 text-xs">Cancel</Button>
                <Button onClick={() => handleRemoveMenuItem(deleteConfirm.id)} className="flex-1 h-10 !bg-red-600 hover:!bg-red-700 text-white text-xs">Delete</Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
