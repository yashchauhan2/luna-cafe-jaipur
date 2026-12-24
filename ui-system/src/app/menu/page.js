"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import Navbar from "@/components/Navbar";
import BottomNav from "@/components/BottomNav";
import Card from "@/components/Card";
import Button from "@/components/Button";
import { useToast } from "@/components/ToastProvider";
import { useSocket } from "@/components/SocketProvider";
import { API_ENDPOINTS, fetchApi, resolveImageUrl } from "@/lib/api";
import cafeConfig from "@/config/cafe.json";

export default function MenuPage() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [cart, setCart] = useState({});
  const [table, setTable] = useState('');
  const [tableGate, setTableGate] = useState('checking');
  const [activeCategory, setActiveCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedItem, setSelectedItem] = useState(null);
  const [kitchenStatus, setKitchenStatus] = useState('Normal');
  const router = useRouter();
  const showToast = useToast();
  const socket = useSocket();

  const categories = ['All', ...Array.from(new Set(items.map(i => i.category).filter(Boolean)))];

  const fetchMenu = async () => {
    try {
      const data = await fetchApi(API_ENDPOINTS.MENU);
      const formattedItems = data.map(item => ({
        id: item.id,
        title: item.name,
        subtitle: item.category,
        price: `₹${item.price.toFixed(2)}`,
        rawPrice: item.price,
        rating: item.rating || 4.5,
        time: item.prepTime || '10-15 min',
        category: item.category,
        image: resolveImageUrl(item.image_url),
        inStock: item.in_stock === 1,
        isFlashSale: item.is_flash_sale,
        salePrice: item.flash_sale_price ? `₹${item.flash_sale_price.toFixed(2)}` : null,
        rawSalePrice: item.flash_sale_price,
        dietary: item.tags || []
      }));
      setItems(formattedItems);
    } catch (error) {
      console.error("Error fetching menu:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatus = async () => {
    try {
      const data = await fetchApi(API_ENDPOINTS.STATUS);
      setKitchenStatus(data.kitchen_status);
    } catch (err) {
      console.error("Error fetching kitchen status:", err);
    }
  };

  useEffect(() => {
    let cancelled = false;

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const rawTable = params.get("table")?.trim() || '';
      const isTakeaway = /^(takeaway|outside)$/i.test(rawTable);
      const urlTable = isTakeaway ? 'Takeaway' : rawTable;
      if (!urlTable || (!isTakeaway && !/^(?:[1-9]|10)$/.test(urlTable))) {
        router.replace('/map');
      } else if (isTakeaway) {
        localStorage.setItem('tableNumber', 'Takeaway');
        setTable('Takeaway');
        setTableGate('available');
        showToast({ type: "success", message: 'Takeaway / Outside ordering active' });
      } else {
        fetchApi(API_ENDPOINTS.TABLES).then((statuses) => {
          if (cancelled) return;
          const status = statuses.find((candidate) => candidate.id === urlTable)?.status;
          if (!status) {
            setTableGate('invalid');
          } else {
            localStorage.setItem('tableNumber', urlTable);
            setTable(urlTable);
            setTableGate('available');
            showToast({ type: "success", message: `Table ${urlTable} connected` });
          }
        }).catch((error) => {
          if (cancelled) return;
          console.error('Failed to verify table availability:', error);
          setTableGate('error');
        });
      }
    }
    const savedCart = JSON.parse(localStorage.getItem('cart') || '{}');
    setCart(savedCart);
    fetchMenu();
    fetchStatus();
    return () => {
      cancelled = true;
    };
  }, [router, showToast]);

  useEffect(() => {
    if (!socket) return;

    const handleMenuUpdate = () => fetchMenu();
    const handleStatusUpdate = (data) => {
      if (data.kitchen_status) setKitchenStatus(data.kitchen_status);
    };

    socket.on('menu_updated', handleMenuUpdate);
    socket.on('menu_item_added', handleMenuUpdate);
    socket.on('menu_item_removed', handleMenuUpdate);
    socket.on('kitchen_status_updated', handleStatusUpdate);

    return () => {
      socket.off('menu_updated', handleMenuUpdate);
      socket.off('menu_item_added', handleMenuUpdate);
      socket.off('menu_item_removed', handleMenuUpdate);
      socket.off('kitchen_status_updated', handleStatusUpdate);
    };
  }, [socket]);

  const addToCart = useCallback((item) => {
    setCart(prev => {
      const newCart = { ...prev, [item.id]: (prev[item.id] || 0) + 1 };
      localStorage.setItem('cart', JSON.stringify(newCart));
      return newCart;
    });
    localStorage.setItem('menuItems', JSON.stringify(items));
    showToast({ type: 'success', message: `${item.title} added to bag` });
  }, [items, showToast]);

  const filteredItems = items
    .filter(item => activeCategory === 'All' || item.category === activeCategory)
    .filter(item => item.title.toLowerCase().includes(searchQuery.toLowerCase()));

  const cartItemsCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = Object.entries(cart).reduce((sum, [id, qty]) => {
    const item = items.find(i => i.id.toString() === id.toString());
    if (!item) return sum;
    const price = item.isFlashSale ? item.rawSalePrice : item.rawPrice;
    return sum + (price * qty);
  }, 0);

  if (tableGate !== 'available') {
    const gateMessage = {
      checking: 'Checking table availability',
      missing: 'Choose a table before opening the menu',
      invalid: 'This table QR code is not valid',
      occupied: 'This table is occupied. Please choose another available table',
      error: 'Could not verify table availability. Check your connection and try again'
    }[tableGate];

    return (
      <main className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 shadow-soft">
          <div className="w-10 h-10 mx-auto rounded-lg bg-secondary border border-border text-primary flex items-center justify-center">
            <svg aria-hidden="true" viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth={1.5}>
              <path d="M5 8h11v5.5A4.5 4.5 0 0 1 11.5 18h-2A4.5 4.5 0 0 1 5 13.5V8Z" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M16 10h1.5a2.5 2.5 0 0 1 0 5H16M8 21h7M7 5h7" strokeLinecap="round"/>
            </svg>
          </div>
          <h1 className="mt-4 text-2xl font-medium text-text-main">{cafeConfig.name}</h1>
          <p role="status" className="mt-2 text-sm text-text-muted">{gateMessage}</p>
          <Button onClick={() => router.replace('/map')} className="mt-6">
            Choose an available table
          </Button>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen pb-36 bg-background relative">
      <Navbar />

      <main className="container-premium pt-6 sm:pt-8">
        {kitchenStatus === 'Busy' && (
          <div className="mb-4 rounded-xl border border-primary/25 bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary flex items-center justify-center gap-2">
            <span className="w-2 h-2 rounded-full bg-primary" />
            <span>Kitchen busy — prep times may take a few extra minutes</span>
          </div>
        )}

        {/* Hero Banner */}
        <section className="mb-6">
          <div className="relative h-36 sm:h-44 rounded-2xl overflow-hidden bg-[#1f1b16] border border-border">
            <Image
              src={cafeConfig.heroImage}
              alt={`${cafeConfig.name} ${cafeConfig.city} table dishes`}
              fill
              priority
              className="object-cover opacity-55"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
            <div className="absolute inset-0 p-5 sm:p-6 flex flex-col justify-end">
              <div className="flex items-center gap-2 mb-2">
                <span className="bg-black/60 border border-white/15 px-2.5 py-0.5 rounded-md text-xs font-medium text-white">
                  {cafeConfig.fullName}
                </span>
                {table && (
                  <span className="bg-primary text-white px-2.5 py-0.5 rounded-md text-xs font-medium tabular-nums">
                    {table === 'Takeaway' ? 'Takeaway · Outside' : `Table ${table}`}
                  </span>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-medium text-white leading-tight">
                Freshly made to order
              </h1>
              <p className="text-white/80 text-xs sm:text-sm max-w-md mt-1">
                {table === 'Takeaway'
                  ? 'Order ahead from anywhere and pick up fresh at the counter'
                  : 'Order from your table for direct kitchen service'}
              </p>
            </div>
          </div>
        </section>

        {/* Search & Category Controls */}
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-3">
            <div>
              <p className="text-xs font-medium text-primary mb-1">
                {table === 'Takeaway' ? 'Menu · Takeaway / Outside' : table ? `Menu · Table ${table}` : 'Menu'}
              </p>
              <h2 className="text-2xl sm:text-3xl font-medium text-text-main">Explore dishes</h2>
            </div>

            <div className="w-full sm:w-72 relative">
              <div className="absolute inset-y-0 left-3 flex items-center pointer-events-none text-text-muted">
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
              </div>
              <form onSubmit={(e) => e.preventDefault()} className="w-full">
                <input
                  type="text"
                  aria-label="Search menu items"
                  placeholder="Search menu"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-surface border border-border rounded-lg h-10 pl-9 pr-3 text-sm text-text-main placeholder:text-text-muted focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition-colors"
                />
              </form>
            </div>
          </div>

          <div className="relative">
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide pr-8">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setActiveCategory(cat)}
                  className={`px-3.5 py-2 rounded-lg font-medium text-xs sm:text-sm whitespace-nowrap transition-colors duration-150 border shrink-0 ${
                    activeCategory === cat
                      ? 'bg-text-main text-background border-text-main'
                      : 'bg-surface text-text-muted border-border hover:text-text-main'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <div className="pointer-events-none absolute right-0 top-0 bottom-1 w-8 bg-gradient-to-l from-background to-transparent" />
          </div>
        </div>

        {/* Dish Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5">
          {loading ? (
            [1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-surface rounded-2xl border border-border overflow-hidden">
                <div className="w-full h-44 bg-secondary" />
                <div className="p-4 space-y-3">
                  <div className="w-2/3 h-4 bg-secondary rounded" />
                  <div className="w-1/2 h-3 bg-secondary rounded" />
                </div>
              </div>
            ))
          ) : (
            filteredItems.map((item) => (
              <div key={item.id} className="relative">
                {!item.inStock && (
                  <div className="absolute inset-0 z-10 bg-surface/80 backdrop-blur-[2px] rounded-2xl flex items-center justify-center border border-border">
                    <span className="text-xs font-medium text-background bg-text-main px-4 py-2 rounded-lg">
                      Out of stock
                    </span>
                  </div>
                )}
                <div
                  onClick={() => setSelectedItem(item)}
                  tabIndex={0}
                  onKeyDown={(e) => { if (e.key === 'Enter') setSelectedItem(item); }}
                  className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl h-full"
                >
                  <Card
                    {...item}
                    price={item.isFlashSale ? item.salePrice : item.price}
                    oldPrice={item.isFlashSale ? item.price : null}
                    onAdd={item.inStock ? () => addToCart(item) : null}
                    quantity={cart[item.id] || 0}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </main>

      {/* Floating Review Order Bar */}
      <AnimatePresence>
        {cartItemsCount > 0 && (
          <motion.div
            initial={{ y: 24, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 24, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className="fixed bottom-20 inset-x-4 z-40 max-w-md mx-auto"
          >
            <button
              type="button"
              onClick={() => router.push('/cart')}
              className="w-full bg-text-main text-background p-3 rounded-xl shadow-lg flex items-center justify-between cursor-pointer active:scale-[0.98] transition-transform duration-150"
            >
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-background/15 rounded-lg flex items-center justify-center font-medium text-sm tabular-nums">
                  {cartItemsCount}
                </div>
                <div className="text-left">
                  <p className="text-xs opacity-75 leading-none mb-1">
                    {table ? `Table ${table}` : 'Current bag'}
                  </p>
                  <p className="text-base font-semibold tabular-nums leading-none">₹{cartTotal.toFixed(2)}</p>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-background/15 px-3.5 py-2 rounded-lg text-xs font-medium">
                <span>Review order</span>
                <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.75}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14 5l7 7m0 0l-7 7m7-7H3" />
                </svg>
              </div>
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <BottomNav cartCount={cartItemsCount} />

      {/* Dish Detail Modal */}
      <AnimatePresence>
        {selectedItem && (
          <div className="fixed inset-0 z-[100] flex items-end justify-center sm:items-center p-0 sm:p-6" onClick={() => setSelectedItem(null)}>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-xs"
            />
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 20, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-lg bg-surface rounded-t-2xl sm:rounded-2xl border border-border shadow-lg overflow-hidden z-10 max-h-[90vh] flex flex-col"
            >
              <div className="w-10 h-1 bg-border rounded-full mx-auto my-3 sm:hidden shrink-0" />

              <div className="w-full h-48 sm:h-60 bg-secondary relative shrink-0">
                {selectedItem.image ? (
                  <Image src={selectedItem.image} alt={selectedItem.title} fill sizes="(max-width: 640px) 100vw, 32rem" className="object-cover" />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-text-muted text-xs">Luna Cafe</div>
                )}

                <button
                  type="button"
                  onClick={() => setSelectedItem(null)}
                  className="absolute top-3 right-3 w-8 h-8 bg-surface/95 border border-border rounded-lg flex items-center justify-center text-text-main hover:bg-secondary transition-colors"
                  aria-label="Close details"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-5 sm:p-6 overflow-y-auto">
                <div className="flex justify-between items-start gap-4 mb-4">
                  <div className="min-w-0">
                    <h2 className="text-xl sm:text-2xl font-medium text-text-main leading-snug">{selectedItem.title}</h2>
                    <p className="text-xs text-text-muted mt-1">{selectedItem.subtitle}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-xl sm:text-2xl font-semibold text-primary tabular-nums">
                      {selectedItem.isFlashSale ? selectedItem.salePrice : selectedItem.price}
                    </span>
                    {selectedItem.isFlashSale && (
                      <p className="text-xs text-text-muted line-through tabular-nums mt-0.5">{selectedItem.price}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-medium text-text-muted mb-6 bg-secondary px-3 py-2 rounded-lg w-fit border border-border tabular-nums">
                  <span className="flex items-center gap-1.5">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3.5 h-3.5 text-primary" fill="none" stroke="currentColor" strokeWidth={1.5}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
                    </svg>
                    {selectedItem.rating || '4.5'}
                  </span>
                  <span className="w-1 h-1 bg-border rounded-full" />
                  <span className="flex items-center gap-1.5">
                    <svg aria-hidden="true" viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={1.5}>
                      <circle cx="12" cy="12" r="9" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 2" />
                    </svg>
                    {selectedItem.time || '12 mins'}
                  </span>
                </div>

                <Button
                  onClick={() => { if (selectedItem.inStock) { addToCart(selectedItem); setSelectedItem(null); } }}
                  disabled={!selectedItem.inStock}
                  variant="primary"
                  className="h-11 tabular-nums"
                >
                  {selectedItem.inStock ? `Add to order · ${selectedItem.isFlashSale ? selectedItem.salePrice : selectedItem.price}` : 'Currently unavailable'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
