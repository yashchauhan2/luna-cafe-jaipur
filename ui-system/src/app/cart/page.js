"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import BottomNav from "@/components/BottomNav";
import Button from "@/components/Button";
import Navbar from "@/components/Navbar";
import { useToast } from "@/components/ToastProvider";
import { API_ENDPOINTS, resolveImageUrl } from "@/lib/api";
import Image from "next/image";

export default function CartPage() {
  const [cart, setCart] = useState({});
  const [menuItems, setMenuItems] = useState([]);
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
  const [nameError, setNameError] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [upiUtr, setUpiUtr] = useState("");
  const [upiId, setUpiId] = useState("9511365436@okbizaxis");
  const [supportPhone, setSupportPhone] = useState("7891203120");
  const [isProcessing, setIsProcessing] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [gstRate, setGstRate] = useState(0);
  const router = useRouter();
  const showToast = useToast();

  useEffect(() => {
    setIsMounted(true);
    const savedCart = JSON.parse(localStorage.getItem('cart') || '{}');
    const savedTable = localStorage.getItem('tableNumber') || '';
    const savedName = localStorage.getItem('customerName') || '';
    const savedPhone = localStorage.getItem('customerPhone') || '';

    setTableNumber(savedTable === 'Unknown' ? '' : savedTable);
    setCustomerName(savedName);
    setCustomerPhone(savedPhone);

    const fetchMenu = async () => {
      try {
        const response = await fetch(API_ENDPOINTS.MENU);
        if (response.ok) {
          const data = await response.json();
          const formattedItems = data.map(item => {
            const effectivePrice = (item.is_flash_sale && Number.isFinite(item.flash_sale_price))
              ? item.flash_sale_price
              : item.price;
            return {
              id: item.id,
              title: item.name,
              subtitle: item.category,
              price: `₹${effectivePrice.toFixed(2)}`,
              rawPrice: effectivePrice,
              image: resolveImageUrl(item.image_url)
            };
          });
          setMenuItems(formattedItems);
          fetch(API_ENDPOINTS.CONFIG)
            .then(r => r.json())
            .then(c => {
              setGstRate(Number(c.gst_rate) || 0);
              if (c.upi_id) setUpiId(c.upi_id);
              if (c.owner_support_phone) setSupportPhone(c.owner_support_phone);
            })
            .catch(() => {});
        }
      } catch (error) {
        console.error("Failed to fetch menu for cart:", error);
      }
    };
    fetchMenu();
    setCart(savedCart);
  }, []);

  const handleNameChange = (val) => {
    setCustomerName(val);
    if (val.trim()) setNameError(false);
    localStorage.setItem('customerName', val);
  };

  const handlePhoneChange = (val) => {
    setCustomerPhone(val);
    localStorage.setItem('customerPhone', val);
  };

  const updateQuantity = (id, delta) => {
    setCart(prev => {
      const newQty = (prev[id] || 0) + delta;
      const newCart = { ...prev };
      if (newQty <= 0) {
        delete newCart[id];
      } else {
        newCart[id] = newQty;
      }
      localStorage.setItem('cart', JSON.stringify(newCart));
      return newCart;
    });
  };

  const getCartItems = () => {
    return Object.entries(cart).map(([id, quantity]) => {
      const item = menuItems.find(i => i.id.toString() === id.toString());
      return item ? { ...item, quantity } : null;
    }).filter(Boolean);
  };

  const cartItems = getCartItems();
  const subtotal = cartItems.reduce((sum, item) => sum + (item.rawPrice * item.quantity), 0);
  const taxes = Math.round(subtotal * gstRate * 100) / 100;
  const total = Math.round((subtotal + taxes) * 100) / 100;
  const totalItemsCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const createPaidOrder = async (cleanUtr) => {
    const finalTable = tableNumber.trim();
    if (!finalTable) {
      throw new Error("Select a table or Takeaway before placing an order");
    }

    const payload = {
      table_number: finalTable,
      customer_name: customerName.trim(),
      customer_phone: customerPhone.trim() || '',
      payment_method: 'Online',
      upi_utr: cleanUtr,
      items: cartItems.map(i => ({
        menu_item_id: i.id,
        quantity: i.quantity
      }))
    };

    const res = await fetch(API_ENDPOINTS.ORDERS, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to submit order');
    }
    return await res.json();
  };

  const navigateToTracking = (orderId, cleanUtr) => {
    localStorage.removeItem('cart');
    const prepTime = Math.floor(Math.random() * 10) + 10;
    const currentOrder = {
      id: orderId,
      status: 'Pending',
      payment_status: 'Paid',
      payment_method: 'Online',
      upi_utr: cleanUtr,
      table_number: tableNumber,
      customer_name: customerName.trim(),
      items: cartItems,
      total: total.toFixed(2),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      prepTime
    };
    localStorage.setItem('currentOrder', JSON.stringify(currentOrder));
    const history = JSON.parse(localStorage.getItem('orderHistory') || '[]');
    if (!history.includes(orderId)) {
      history.unshift(orderId);
      localStorage.setItem('orderHistory', JSON.stringify(history));
    }
    showToast({ type: 'success', message: 'Payment confirmed & order sent to Luna Cafe kitchen' });
    router.push(`/order?id=${orderId}`);
  };

  const handleOpenPaymentStep = () => {
    if (isProcessing) return;
    if (!tableNumber.trim()) {
      showToast({ type: 'error', message: 'Choose your table or Takeaway before ordering' });
      return;
    }
    const cleanName = customerName.trim();
    if (!cleanName || cleanName.toLowerCase() === 'guest') {
      setNameError(true);
      showToast({ type: 'error', message: 'Please enter your name so staff can call you when ready' });
      const el = document.getElementById('customer-name-input');
      if (el) el.focus();
      return;
    }
    setIsQrModalOpen(true);
  };

  const handleConfirmQrPayment = async (e) => {
    e.preventDefault();
    if (isProcessing) return;
    const cleanUtr = upiUtr.trim();
    if (!/^[a-zA-Z0-9_-]{4,40}$/.test(cleanUtr)) {
      showToast({ type: 'error', message: 'Enter your UPI Transaction ID / Ref No. (min 4 characters) after paying' });
      return;
    }

    setIsProcessing(true);
    try {
      const orderData = await createPaidOrder(cleanUtr);
      const orderId = orderData.order_id;
      setIsQrModalOpen(false);
      navigateToTracking(orderId, cleanUtr);
    } catch (err) {
      console.error('Order submit error:', err);
      showToast({
        type: 'error',
        message: err.message || 'Could not submit order'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  if (!isMounted) return <div className="min-h-screen bg-background" />;

  return (
    <div className="min-h-screen bg-background pb-28">
      <Navbar />

      <main className="container-premium pt-6 sm:pt-8 max-w-3xl">
        <header className="mb-6">
          <p className="text-xs font-medium text-primary mb-1">Luna Cafe · Jaipur</p>
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-3xl font-medium text-text-main">Your order</h1>
            <span className="bg-secondary border border-border px-2.5 py-1 rounded-md text-xs font-medium text-text-muted tabular-nums">
              {totalItemsCount} {totalItemsCount === 1 ? 'item' : 'items'}
            </span>
          </div>
        </header>

        {/* Dining Location & Details */}
        <section className="mb-6 bg-surface p-4 sm:p-5 rounded-2xl border border-border shadow-soft">
          <div className="flex items-center justify-between mb-4 pb-3 border-b border-border">
            <span className="text-xs font-medium text-text-muted flex items-center gap-2">
              <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 text-primary" fill="none" stroke="currentColor" strokeWidth={1.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 21s-6-5.373-6-10a6 6 0 1112 0c0 4.627-6 10-6 10z" />
                <circle cx="12" cy="11" r="2" />
              </svg>
              Dining location and details
            </span>
            <button
              type="button"
              onClick={() => router.push('/map')}
              className="text-xs font-medium text-primary hover:underline"
            >
              Change table
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">
                Order type / Table <span className="text-primary">*</span>
              </label>
              <input
                type="text"
                placeholder="Choose on map"
                value={tableNumber === 'Takeaway' ? 'Takeaway (Outside)' : tableNumber ? `Table ${tableNumber}` : ''}
                readOnly
                aria-readonly="true"
                className={`w-full bg-secondary border rounded-lg h-10 px-3 text-sm font-medium text-text-main tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/20 ${!tableNumber.trim() ? 'border-primary' : 'border-border'}`}
              />
            </div>

            <div>
              <label htmlFor="customer-name-input" className="block text-xs font-medium text-text-muted mb-1.5">
                Your name <span className="text-primary">*</span>
              </label>
              <input
                id="customer-name-input"
                type="text"
                required
                placeholder="Enter your name (required)"
                value={customerName}
                onChange={(e) => handleNameChange(e.target.value)}
                className={`w-full bg-secondary border rounded-lg h-10 px-3 text-sm text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 ${nameError ? 'border-red-500 ring-2 ring-red-500/20' : 'border-border'}`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">
                Phone (optional)
              </label>
              <input
                type="tel"
                placeholder="Mobile number"
                value={customerPhone}
                onChange={(e) => handlePhoneChange(e.target.value)}
                className="w-full bg-secondary border border-border rounded-lg h-10 px-3 text-sm tabular-nums text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
              />
            </div>
          </div>
        </section>

        {/* Cart Items */}
        <section className="mb-6">
          {cartItems.length === 0 ? (
            <div className="text-center py-14 bg-surface rounded-2xl border border-border px-4">
              <div className="w-10 h-10 mx-auto mb-3 rounded-lg bg-secondary border border-border text-text-muted flex items-center justify-center">
                <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <h2 className="text-lg font-medium text-text-main mb-1">Your bag is empty</h2>
              <p className="text-text-muted text-sm mb-6">Add dishes from the Luna Cafe menu to start your order</p>
              <Button onClick={() => router.push(tableNumber ? `/menu?table=${encodeURIComponent(tableNumber)}` : '/map')} className="w-fit mx-auto px-6 h-10">
                Browse menu
              </Button>
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {cartItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-surface p-4 rounded-2xl border border-border flex items-center gap-4 shadow-soft"
                >
                  <div className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-secondary shrink-0 border border-border">
                    {item.image ? (
                      <Image src={item.image} alt={item.title} fill className="object-cover" sizes="80px" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-text-muted">Luna</div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start gap-3 mb-2">
                      <div className="min-w-0">
                        <h3 className="text-base font-medium text-text-main truncate pr-1">{item.title}</h3>
                        <p className="text-xs text-text-muted mt-0.5">{item.subtitle}</p>
                      </div>
                      <span className="text-sm sm:text-base font-semibold text-primary tabular-nums shrink-0">{item.price}</span>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2 bg-secondary p-1 rounded-lg border border-border">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-7 h-7 rounded-md bg-surface flex items-center justify-center text-text-main font-medium text-sm hover:bg-primary hover:text-white transition-colors"
                          aria-label="Decrease quantity"
                        >
                          -
                        </button>
                        <span className="text-sm font-medium text-text-main w-6 text-center tabular-nums">{item.quantity}</span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-7 h-7 rounded-md bg-surface flex items-center justify-center text-text-main font-medium text-sm hover:bg-primary hover:text-white transition-colors"
                          aria-label="Increase quantity"
                        >
                          +
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => updateQuantity(item.id, -item.quantity)}
                        className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline py-1 px-2"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Payment Method */}
        {cartItems.length > 0 && (
          <section className="mb-6">
            <h2 className="text-base font-medium text-text-main mb-3">Payment method</h2>
            <div className="p-4 rounded-xl border border-primary bg-primary/10 text-text-main">
              <div className="flex items-center justify-between gap-2 mb-1">
                <div className="flex items-center gap-2">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 text-primary" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <rect x="3" y="3" width="7" height="7" rx="1"/>
                    <rect x="14" y="3" width="7" height="7" rx="1"/>
                    <rect x="3" y="14" width="7" height="7" rx="1"/>
                    <path d="M14 14h3v3h-3zm4 4h3v3h-3zm-4 3h1"/>
                  </svg>
                  <span className="font-medium text-sm text-text-main">Pay via Luna Cafe UPI QR (GPay / PhonePe / Paytm)</span>
                </div>
                <span className="text-[11px] font-medium text-primary px-2 py-0.5 rounded bg-primary/10 border border-primary/20">
                  Online Only
                </span>
              </div>
              <p className="text-xs text-text-muted">
                Scan the cafe&apos;s official UPI QR on the next step. Your order goes to the kitchen as soon as you confirm payment.
              </p>
            </div>
          </section>
        )}

        {/* Order Summary */}
        {cartItems.length > 0 && (
          <section className="bg-surface border border-border p-5 sm:p-6 rounded-2xl shadow-soft">
            <div className="flex flex-wrap justify-between items-center gap-4 pb-4 mb-5 border-b border-border">
              <div className="flex items-center gap-6">
                <div>
                  <span className="block text-xs text-text-muted">Items ({totalItemsCount})</span>
                  <span className="text-sm font-medium text-text-main tabular-nums">₹{subtotal.toFixed(2)}</span>
                </div>
                <div className="w-px h-7 bg-border" />
                <div>
                  <span className="block text-xs text-text-muted">GST ({Math.round(gstRate * 100)}%)</span>
                  <span className="text-sm font-medium text-text-main tabular-nums">₹{taxes.toFixed(2)}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="block text-xs font-medium text-primary">Total payable</span>
                <span className="text-2xl sm:text-3xl font-semibold text-text-main tabular-nums">₹{total.toFixed(2)}</span>
              </div>
            </div>

            <Button
              onClick={handleOpenPaymentStep}
              disabled={isProcessing || cartItems.length === 0}
              variant="primary"
              className="h-12 text-sm sm:text-base font-medium tabular-nums"
            >
              {`Proceed to Pay via UPI QR · ₹${total.toFixed(2)}`}
            </Button>

            <p className="mt-4 text-center text-xs text-text-muted tabular-nums">
              {tableNumber === 'Takeaway' ? 'Takeaway (Outside)' : tableNumber ? `Table ${tableNumber}` : '—'} · Luna Cafe Jaipur
            </p>
          </section>
        )}
      </main>

      {/* Official UPI QR Payment Modal */}
      {isQrModalOpen && (
        <div className="fixed inset-0 z-[120] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="qr-pay-title"
            className="w-full max-w-md bg-surface border border-border rounded-2xl p-5 sm:p-6 shadow-xl my-6"
          >
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <p className="text-xs font-medium text-primary">Step 2 of 2 · Pay before kitchen prep</p>
                <h2 id="qr-pay-title" className="text-xl font-medium text-text-main mt-0.5">
                  Scan &amp; pay ₹{total.toFixed(2)}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => !isProcessing && setIsQrModalOpen(false)}
                aria-label="Close payment modal"
                className="p-1.5 rounded-lg bg-secondary border border-border text-text-muted hover:text-text-main"
              >
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div className="bg-secondary/60 border border-border rounded-xl p-3 mb-4 flex items-center justify-between text-xs">
              <span className="text-text-muted">
                {customerName.trim()} · {tableNumber === 'Takeaway' ? 'Takeaway (Outside)' : `Table ${tableNumber}`}
              </span>
              <span className="font-semibold text-primary text-sm tabular-nums">₹{total.toFixed(2)}</span>
            </div>

            <div className="bg-white rounded-xl p-3 border border-border flex flex-col items-center mb-4">
              <img
                src="/luna-upi-qr.jpg"
                alt="Luna Cafe Official Google Pay UPI QR Code"
                className="w-56 h-auto max-h-72 object-contain rounded-lg"
              />
              <div className="mt-2.5 flex items-center gap-2 text-xs text-neutral-700">
                <span className="font-mono font-medium">{upiId}</span>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(upiId);
                    showToast({ type: 'success', message: 'UPI ID copied' });
                  }}
                  className="px-2 py-0.5 rounded bg-neutral-100 hover:bg-neutral-200 border border-neutral-300 text-[11px] font-medium text-neutral-800"
                >
                  Copy
                </button>
              </div>
            </div>

            <a
              href={`upi://pay?pa=${encodeURIComponent(upiId)}&pn=${encodeURIComponent('Luna Cafe')}&am=${total.toFixed(2)}&cu=INR&tn=${encodeURIComponent(`Luna Cafe ${tableNumber === 'Takeaway' ? 'Takeaway' : `Table ${tableNumber}`} - ${customerName.trim()}`)}`}
              className="w-full h-10 mb-4 rounded-lg bg-secondary hover:bg-secondary/80 border border-border text-xs font-medium text-text-main flex items-center justify-center gap-2 transition-colors"
            >
              <span>Open PhonePe / GPay / Paytm app</span>
            </a>

            <form onSubmit={handleConfirmQrPayment} className="space-y-3">
              <div>
                <label htmlFor="upi-utr-input" className="block text-xs font-medium text-text-muted mb-1">
                  UPI Ref / Transaction ID (UTR) <span className="text-primary">*</span>
                </label>
                <input
                  id="upi-utr-input"
                  type="text"
                  required
                  minLength={4}
                  maxLength={40}
                  placeholder="Enter last 4+ digits or 12-digit UTR"
                  value={upiUtr}
                  onChange={(e) => setUpiUtr(e.target.value)}
                  className="w-full bg-secondary border border-border rounded-lg h-10 px-3 text-sm tabular-nums text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
                />
                <p className="text-[11px] text-text-muted mt-1">
                  Order is sent to the kitchen only after you pay and enter your UPI Ref ID.
                </p>
              </div>

              <Button
                type="submit"
                disabled={isProcessing}
                variant="primary"
                className="h-11 text-sm font-medium"
              >
                {isProcessing ? 'Sending to kitchen...' : 'I have paid · Send order to kitchen'}
              </Button>
            </form>

            <div className="mt-4 pt-3 border-t border-border text-center">
              <a
                href={`tel:+91${supportPhone.replace(/\D/g, '').slice(-10) || '7891203120'}`}
                className="text-xs text-text-muted hover:text-primary transition-colors"
              >
                Payment issue? Call Owner (+91 {supportPhone.replace(/\D/g, '').slice(-10) || '7891203120'})
              </a>
            </div>
          </div>
        </div>
      )}
      <BottomNav cartCount={totalItemsCount} />
    </div>
  );
}
