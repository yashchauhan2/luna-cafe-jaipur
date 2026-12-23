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
  const [paymentMethod, setPaymentMethod] = useState("Online");
  const [tableNumber, setTableNumber] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerPhone, setCustomerPhone] = useState("");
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
          fetch(API_ENDPOINTS.CONFIG).then(r => r.json()).then(c => setGstRate(Number(c.gst_rate) || 0)).catch(() => {});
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

  const createInternalOrder = async () => {
    const finalTable = tableNumber.trim();
    if (!finalTable) {
      throw new Error("Select a table before placing an order");
    }

    const payload = {
      table_number: finalTable,
      customer_name: customerName.trim() || 'Guest',
      customer_phone: customerPhone.trim() || '',
      payment_method: paymentMethod,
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
      throw new Error(err.error || 'Failed to create order');
    }
    return await res.json();
  };

  const navigateToTracking = (orderId) => {
    localStorage.removeItem('cart');
    const prepTime = Math.floor(Math.random() * 10) + 10;
    const currentOrder = {
      id: orderId,
      status: 'Pending',
      payment_status: paymentMethod === 'Online' ? 'Paid' : 'Pending',
      payment_method: paymentMethod,
      table_number: tableNumber,
      customer_name: customerName || 'Guest',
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
    showToast({ type: 'success', message: 'Order sent to Luna Cafe kitchen' });
    router.push(`/order?id=${orderId}`);
  };

  const openRazorpayCheckout = async (orderId) => {
    const rpRes = await fetch(`${API_ENDPOINTS.PAYMENT}/create-order`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order_id: orderId })
    });
    if (!rpRes.ok) {
      const err = await rpRes.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to create payment order');
    }
    const { razorpay_order_id, amount, currency, key_id, is_beta } = await rpRes.json();

    if (is_beta) {
      showToast({ type: 'info', message: 'Processing test payment' });
      await new Promise(resolve => setTimeout(resolve, 1000));

      const verifyRes = await fetch(`${API_ENDPOINTS.PAYMENT}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id,
          razorpay_payment_id: `pay_mock_${Date.now()}`,
          razorpay_signature: 'mock_signature',
          order_id: orderId
        })
      });

      if (!verifyRes.ok) throw new Error('Mock payment verification failed');
      return { success: true };
    }

    return new Promise((resolve, reject) => {
      const options = {
        key: key_id,
        amount,
        currency,
        name: 'Luna Cafe Jaipur',
        description: `Order #${orderId} - Table ${tableNumber}`,
        order_id: razorpay_order_id,
        prefill: {
          name: customerName,
          contact: customerPhone
        },
        handler: async function (response) {
          try {
            const verifyRes = await fetch(`${API_ENDPOINTS.PAYMENT}/verify`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                order_id: orderId
              })
            });
            if (!verifyRes.ok) {
              const err = await verifyRes.json().catch(() => ({}));
              throw new Error(err.error || 'Payment verification failed');
            }
            resolve(response);
          } catch (err) {
            reject(err);
          }
        },
        modal: { ondismiss: () => reject(new Error('Payment cancelled by user')) },
        theme: { color: '#c94f2b' },
        notes: { internal_order_id: orderId, table: tableNumber }
      };
      if (typeof window.Razorpay === 'undefined') {
        reject(new Error('Razorpay SDK not loaded'));
        return;
      }
      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', (response) => reject(new Error(response.error?.description || 'Payment failed')));
      rzp.open();
    });
  };

  const handlePlaceOrder = async () => {
    if (isProcessing) return;
    if (!tableNumber.trim()) {
      showToast({ type: 'error', message: 'Choose your table before ordering' });
      return;
    }

    setIsProcessing(true);
    try {
      const orderData = await createInternalOrder();
      const orderId = orderData.order_id;
      if (paymentMethod === 'Online') {
        await openRazorpayCheckout(orderId);
      }
      navigateToTracking(orderId);
    } catch (err) {
      console.error('Order/Payment error:', err);
      showToast({
        type: err.message === 'Payment cancelled by user' ? 'info' : 'error',
        message: err.message || 'Could not place order'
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
                Table number <span className="text-primary">*</span>
              </label>
              <input
                type="text"
                placeholder="Choose on map"
                value={tableNumber}
                readOnly
                aria-readonly="true"
                className={`w-full bg-secondary border rounded-lg h-10 px-3 text-sm font-medium text-text-main tabular-nums focus:outline-none focus:ring-2 focus:ring-primary/20 ${!tableNumber.trim() ? 'border-primary' : 'border-border'}`}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-text-muted mb-1.5">
                Name (optional)
              </label>
              <input
                type="text"
                placeholder="Your name"
                value={customerName}
                onChange={(e) => handleNameChange(e.target.value)}
                className="w-full bg-secondary border border-border rounded-lg h-10 px-3 text-sm text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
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
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('Online')}
                className={`p-4 rounded-xl border text-left transition-colors duration-150 ${
                  paymentMethod === 'Online'
                    ? 'border-primary bg-primary/10 text-text-main'
                    : 'border-border bg-surface text-text-muted hover:text-text-main'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 text-primary" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <rect x="2" y="5" width="20" height="14" rx="2" />
                    <path d="M2 10h20" />
                  </svg>
                  <span className="font-medium text-sm text-text-main">Online (UPI or cards)</span>
                </div>
                <p className="text-xs text-text-muted">GPay, PhonePe, Paytm, cards</p>
              </button>

              <button
                type="button"
                onClick={() => setPaymentMethod('Cash')}
                className={`p-4 rounded-xl border text-left transition-colors duration-150 ${
                  paymentMethod === 'Cash'
                    ? 'border-primary bg-primary/10 text-text-main'
                    : 'border-border bg-surface text-text-muted hover:text-text-main'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4 text-primary" fill="none" stroke="currentColor" strokeWidth={1.5}>
                    <rect x="2" y="6" width="20" height="12" rx="2" />
                    <circle cx="12" cy="12" r="2.5" />
                  </svg>
                  <span className="font-medium text-sm text-text-main">Pay at counter</span>
                </div>
                <p className="text-xs text-text-muted">Cash or UPI at the cashier</p>
              </button>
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
              onClick={handlePlaceOrder}
              disabled={isProcessing || cartItems.length === 0}
              variant="primary"
              className="h-12 text-sm sm:text-base font-medium tabular-nums"
            >
              {isProcessing ? 'Submitting order...' : `Send order to kitchen · ₹${total.toFixed(2)}`}
            </Button>

            <p className="mt-4 text-center text-xs text-text-muted tabular-nums">
              Table {tableNumber || '—'} · Luna Cafe Jaipur
            </p>
          </section>
        )}
      </main>
      <BottomNav cartCount={totalItemsCount} />
    </div>
  );
}
