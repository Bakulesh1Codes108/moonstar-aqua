import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';

const StoreContext = createContext(null);

const CART_KEY = 'lotus_aquascapers_cart_v1';
const ORDERS_KEY = 'lotus_aquascapers_my_orders_v1';
const WISHLIST_KEY = 'moonstar_aqua_wishlist_v1';
const THEME_KEY = 'moonstar_theme_v1';
export const ACCOUNT_TOKEN_KEY = 'moonstar_reviewer_token_v1';

export function StoreProvider({ children }) {
  const [settings, setSettings] = useState({});
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [activePromotions, setActivePromotions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState(null);

  // Shared Verified Customer Profile state (Email / Phone OTP / Telegram / Google / Facebook)
  const [accountToken, setAccountToken] = useState(() => {
    try {
      return localStorage.getItem(ACCOUNT_TOKEN_KEY) || '';
    } catch {
      return '';
    }
  });
  const [account, setAccount] = useState(null);
  const [profileAuthModal, setProfileAuthModal] = useState({ open: false, onVerified: null });
  const [blogPrompt, setBlogPrompt] = useState({ open: false, href: '', internalPath: '/blog', onProceed: null });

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
    if (!accountToken) {
      setAccount(null);
      return;
    }
    fetch('/api/auth/me', { headers: { 'x-account-token': accountToken } })
      .then((r) => r.json())
      .then((d) => {
        if (d?.authenticated && d.account) {
          setAccount(d.account);
        } else {
          try {
            localStorage.removeItem(ACCOUNT_TOKEN_KEY);
          } catch {
            // ignore storage errors
          }
          setAccountToken('');
          setAccount(null);
        }
      })
      .catch(() => {});
  }, [accountToken]);

  const saveVerifiedAccount = useCallback((token, accountData) => {
    try {
      localStorage.setItem(ACCOUNT_TOKEN_KEY, token);
    } catch {
      // ignore storage errors
    }
    setAccountToken(token);
    setAccount(accountData);
  }, []);

  const signOutAccount = useCallback(() => {
    try {
      localStorage.removeItem(ACCOUNT_TOKEN_KEY);
    } catch {
      // ignore storage errors
    }
    setAccountToken('');
    setAccount(null);
    showToast('Signed out of profile');
  }, [showToast]);

  const openProfileAuth = useCallback((onVerified = null) => {
    setProfileAuthModal({ open: true, onVerified: typeof onVerified === 'function' ? onVerified : null });
  }, []);

  const closeProfileAuth = useCallback(() => {
    setProfileAuthModal({ open: false, onVerified: null });
  }, []);

  const requestBlogVisit = useCallback(
    ({ href = '', internalPath = '/blog', onNavigate = null } = {}) => {
      const proceed = (acctOverride = account) => {
        if (href) {
          let target = href;
          if (acctOverride?.name) {
            try {
              const u = new URL(href);
              u.searchParams.set('member', acctOverride.name);
              if (acctOverride.auth_provider) u.searchParams.set('verified_via', acctOverride.auth_provider);
              target = u.toString();
            } catch {
              target = href;
            }
          }
          window.open(target, '_blank', 'noopener,noreferrer');
        } else if (typeof onNavigate === 'function') {
          onNavigate(internalPath || '/blog');
        }
      };

      if (account) {
        showToast(`Signed in as ${account.name} — opening Aquascaping Blog...`);
        proceed(account);
        return;
      }

      setBlogPrompt({
        open: true,
        href,
        internalPath: internalPath || '/blog',
        onProceed: proceed,
      });
    },
    [account, showToast]
  );

  const closeBlogPrompt = useCallback(() => {
    setBlogPrompt({ open: false, href: '', internalPath: '/blog', onProceed: null });
  }, []);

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
        accountToken,
        account,
        saveVerifiedAccount,
        signOutAccount,
        profileAuthModal,
        openProfileAuth,
        closeProfileAuth,
        blogPrompt,
        requestBlogVisit,
        closeBlogPrompt,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  return useContext(StoreContext);
}
