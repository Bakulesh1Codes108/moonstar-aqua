import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const StoreContext = createContext(null);

const CART_KEY = 'lotus_aquascapers_cart_v1';
const ORDERS_KEY = 'lotus_aquascapers_my_orders_v1';
const WISHLIST_KEY = 'moonstar_aqua_wishlist_v1';
const THEME_KEY = 'moonstar_theme_v1';

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activePromotions, setActivePromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem(WISHLIST_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [cart, setCart] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [myOrderCodes, setMyOrderCodes] = useState(() => {
    try {
      const saved = localStorage.getItem(ORDERS_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
    setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2600 ? null : prev));
    }, 2800);
  }, []);

  const refreshStore = useCallback(async () => {
    try {
      const res = await fetch('/api/store');
      const data = await res.json();
      setSettings(data.settings || {});
      setCategories(data.categories || []);
      setProducts(data.products || []);
      setActivePromotions(data.activePromotions || []);
    } catch (err) {
      console.error('Failed to load store data', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStore();
  }, [refreshStore]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(ORDERS_KEY, JSON.stringify(myOrderCodes));
  }, [myOrderCodes]);

  useEffect(() => {
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore storage errors
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleWishlist = useCallback(
    (product) => {
      if (!product?.id) return;
      setWishlist((prev) => {
        const exists = prev.includes(product.id);
        const next = exists ? prev.filter((id) => id !== product.id) : [product.id, ...prev];
        showToast(
          exists ? `Removed "${product.name}" from Saved Plants` : `Saved "${product.name}" to Wishlist ❤️`
        );
        return next;
      });
    },
    [showToast]
  );

  const addToCart = useCallback(
    (product, qty = 1) => {
      if (product.is_frozen) {
        showToast('This item is temporarily paused / frozen', 'error');
        return;
      }
      if (!product.in_stock) {
        showToast('This item is currently out of stock', 'error');
        return;
      }
      const unitPrice = Number(product.effective_price ?? product.price);
      const originalMrp = product.mrp
        ? Number(product.mrp)
        : unitPrice < Number(product.price)
        ? Number(product.price)
        : null;
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.productId === product.id);
        if (idx >= 0) {
          const next = [...prev];
          next[idx] = { ...next[idx], qty: next[idx].qty + qty, price: unitPrice, mrp: originalMrp };
          return next;
        }
        return [
          ...prev,
          {
            productId: product.id,
            name: product.name,
            price: unitPrice,
            mrp: originalMrp,
            image: (product.images && product.images[0]) || '',
            qty,
          },
        ];
      });
      showToast(`Added "${product.name}" to cart`);
    },
    [showToast]
  );

  const updateCartQty = useCallback((productId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.productId === productId ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeFromCart = useCallback((productId) => {
    setCart((prev) => prev.filter((i) => i.productId !== productId));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
  }, []);

  const replaceCartFromOrder = useCallback(
    (items) => {
      const next = (items || []).map((i) => ({
        productId: i.productId,
        name: i.name,
        price: Number(i.price),
        mrp: i.mrp ? Number(i.mrp) : null,
        image: i.image || '',
        qty: Number(i.qty || 1),
      }));
      setCart(next);
      showToast('Order items added back to cart');
    },
    [showToast]
  );

  const rememberOrderCode = useCallback((code) => {
    setMyOrderCodes((prev) => {
      const next = [code, ...prev.filter((c) => c !== code)].slice(0, 20);
      return next;
    });
  }, []);

  const cartCount = cart.reduce((acc, i) => acc + i.qty, 0);
  const itemTotal = cart.reduce((acc, i) => acc + Number(i.price) * i.qty, 0);
  const deliveryBase = Number(settings.delivery_charge || 190);
  const freeAbove = Number(settings.free_delivery_above || 0);
  const deliveryCharge = cart.length === 0 ? 0 : freeAbove > 0 && itemTotal >= freeAbove ? 0 : deliveryBase;
  const grandTotal = itemTotal + deliveryCharge;

  return (
    <StoreContext.Provider
      value={{
        settings,
        categories,
        products,
        activePromotions,
        loading,
        refreshStore,
        cart,
        cartCount,
        itemTotal,
        deliveryCharge,
        grandTotal,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        replaceCartFromOrder,
        myOrderCodes,
        rememberOrderCode,
        wishlist,
        toggleWishlist,
        theme,
        toggleTheme,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
