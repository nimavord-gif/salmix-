import { useEffect, useMemo, useState } from 'react';
import {
  Bot,
  Camera,
  CheckCircle2,
  Code2,
  Copy,
  FileText,
  Film,
  Gamepad2,
  Headphones,
  History,
  MessageCircle,
  Minus,
  Music,
  Plus,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { PRODUCTS, STORE_CONFIG, type Product } from './config/storeConfig';
import {
  type CartItem,
  type CustomerInfo,
  type SavedOrder,
  buildEitaaOrderMessage,
  formatPrice,
  formatProductPrice,
  generateOrderCode,
  getEitaaChatUrl,
} from './utils/orderUtils';

type Tab = 'shop' | 'cart' | 'orders';

const CART_STORAGE_KEY = 'salmix_cart_v1';
const CUSTOMER_STORAGE_KEY = 'salmix_customer_v1';
const ORDERS_STORAGE_KEY = 'salmix_orders_v1';

const SERVICE_GRADIENTS: Record<string, string> = {
  'notebook-podcast': 'linear-gradient(135deg, rgba(6, 182, 212, 0.35), rgba(37, 99, 235, 0.3))',
  'studio-photo-ai': 'linear-gradient(135deg, rgba(139, 92, 246, 0.38), rgba(192, 38, 211, 0.28))',
  'short-video-reels': 'linear-gradient(135deg, rgba(244, 63, 94, 0.36), rgba(249, 115, 22, 0.26))',
  'custom-ai-song': 'linear-gradient(135deg, rgba(245, 158, 11, 0.36), rgba(234, 88, 12, 0.28))',
  'text-research-study': 'linear-gradient(135deg, rgba(16, 185, 129, 0.35), rgba(20, 184, 166, 0.28))',
  'smart-assistant-bot': 'linear-gradient(135deg, rgba(59, 130, 246, 0.38), rgba(99, 102, 241, 0.3))',
  'game-modding': 'linear-gradient(135deg, rgba(168, 85, 247, 0.38), rgba(236, 72, 153, 0.3))',
  'app-web-dev': 'linear-gradient(135deg, rgba(34, 211, 238, 0.38), rgba(16, 185, 129, 0.3))',
};

function ServiceVectorIcon({ id, size = 26 }: { id: string; size?: number }) {
  switch (id) {
    case 'notebook-podcast':
      return <Headphones size={size} />;
    case 'studio-photo-ai':
      return <Camera size={size} />;
    case 'short-video-reels':
      return <Film size={size} />;
    case 'custom-ai-song':
      return <Music size={size} />;
    case 'text-research-study':
      return <FileText size={size} />;
    case 'smart-assistant-bot':
      return <Bot size={size} />;
    case 'game-modding':
      return <Gamepad2 size={size} />;
    case 'app-web-dev':
      return <Code2 size={size} />;
    default:
      return <Sparkles size={size} />;
  }
}

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('shop');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('همه');
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  const [customer, setCustomer] = useState<CustomerInfo>(() => {
    try {
      const raw = localStorage.getItem(CUSTOMER_STORAGE_KEY);
      return raw
        ? JSON.parse(raw)
        : { fullName: '', phone: '', address: '', notes: '' };
    } catch {
      return { fullName: '', phone: '', address: '', notes: '' };
    }
  });

  const [orders, setOrders] = useState<SavedOrder[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem(CUSTOMER_STORAGE_KEY, JSON.stringify(customer));
  }, [customer]);

  useEffect(() => {
    localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
  }, [orders]);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return PRODUCTS.filter((p) => {
      const matchCat =
        selectedCategory === 'همه' || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortDesc.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q);
      return matchCat && matchQuery;
    });
  }, [searchQuery, selectedCategory]);

  const totalItems = useMemo(
    () => cart.reduce((sum, item) => sum + item.quantity, 0),
    [cart]
  );

  const totalAmount = useMemo(
    () =>
      cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
    [cart]
  );

  const hasCustomPrice = useMemo(
    () => cart.some((item) => Boolean(item.product.priceLabel)),
    [cart]
  );

  const totalLabel = useMemo(() => {
    if (!hasCustomPrice) return formatPrice(totalAmount);
    if (totalAmount > 0) return `${formatPrice(totalAmount)} + هزینه پروژه‌ای`;
    return 'توافقی (بر اساس پیچیدگی پروژه)';
  }, [hasCustomPrice, totalAmount]);

  const getQty = (productId: string) =>
    cart.find((item) => item.product.id === productId)?.quantity ?? 0;

  const addToCart = (product: Product) => {
    if (!product.inStock) return;
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
    showToast(`«${product.name}» اضافه شد`);
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: i.quantity + delta }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const copyTextSafe = async (text: string): Promise<boolean> => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        return true;
      } catch {
        return false;
      }
    }
  };

  const handleCopyText = async (text: string) => {
    const ok = await copyTextSafe(text);
    showToast(ok ? 'متن سفارش کپی شد' : 'امکان کپی خودکار نبود');
  };

  const handleSubmitEitaa = async (copyOnly = false) => {
    if (cart.length === 0) return;

    if (!customer.fullName.trim() || !customer.phone.trim()) {
      showToast('لطفاً نام و شماره تماس را وارد کنید');
      return;
    }

    const orderCode = generateOrderCode();
    const messageText = buildEitaaOrderMessage(orderCode, cart, customer);

    const newOrder: SavedOrder = {
      id: orderCode,
      createdAt: new Date().toLocaleDateString('fa-IR', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      items: cart.map((c) => ({
        name: c.product.name,
        quantity: c.quantity,
        price: c.product.price,
        priceLabel: c.product.priceLabel,
      })),
      total: totalAmount,
      hasCustomPrice,
      customer: { ...customer },
      messageText,
    };

    setOrders((prev) => [newOrder, ...prev]);
    await copyTextSafe(messageText);

    if (copyOnly) {
      setCart([]);
      setActiveTab('orders');
      showToast(`سفارش ${orderCode} ذخیره و کپی شد`);
      return;
    }

    showToast('متن سفارش کپی شد! در چت ایتا Paste و ارسال کنید');
    const url = getEitaaChatUrl();
    window.open(url, '_blank', 'noopener,noreferrer');
    setCart([]);
    setActiveTab('orders');
  };

  const handleResendEitaa = async (text: string) => {
    await copyTextSafe(text);
    showToast('متن سفارش کپی شد! در چت ایتا Paste و ارسال کنید');
    window.open(getEitaaChatUrl(), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="app-shell">
      {toast && <div className="toast">{toast}</div>}

      {/* Top Sticky Header */}
      <header className="app-header">
        <div className="brand-row">
          <div className="brand-info">
            <div className="brand-logo">
              <img
                src="/salmix-logo.jpg"
                alt="SALMIX Logo"
                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
              />
            </div>
            <div>
              <h1 className="brand-title">{STORE_CONFIG.storeName}</h1>
              <p className="brand-sub">{STORE_CONFIG.storeTagline}</p>
            </div>
          </div>
          <span className="live-pill">
            <span className="live-dot" />
            سفارش در ایتا
          </span>
        </div>

        {activeTab === 'shop' && (
          <div className="search-box">
            <Search size={17} className="search-icon" />
            <input
              type="search"
              className="search-input"
              placeholder="جستجوی خدمات سالمیکس..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
        )}
      </header>

      {/* SHOP TAB */}
      {activeTab === 'shop' && (
        <>
          <div className="hero-wrap">
            <section className="hero-card">
              <div className="hero-logo">
                <img
                  src="/salmix-logo.jpg"
                  alt="SALMIX"
                  style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                />
              </div>
              <div>
                <h2 className="hero-title">استودیو هوش مصنوعی سالمیکس</h2>
                <p className="hero-desc">
                  تولید محتوای صوتی و تصویری، طراحی اپ و وب، مود بازی و دستیار هوشمند — سریع و مستقیم در ایتا.
                </p>
                <div className="hero-badges">
                  <span className="hero-badge">⚡ تحویل سریع</span>
                  <span className="hero-badge">🛡️ بدون نیاز به سرور</span>
                </div>
              </div>
            </section>
          </div>

          <div className="categories-bar">
            {STORE_CONFIG.categories.map((cat) => (
              <button
                key={cat}
                type="button"
                className={`cat-chip ${selectedCategory === cat ? 'active' : ''}`}
                onClick={() => setSelectedCategory(cat)}
              >
                {cat}
              </button>
            ))}
          </div>

          <main className="content-area">
            {filteredProducts.length === 0 ? (
              <div className="empty-state">
                <p>خدمتی با این مشخصات پیدا نشد.</p>
              </div>
            ) : (
              <div className="products-grid">
                {filteredProducts.map((product) => {
                  const qty = getQty(product.id);
                  return (
                    <article
                      key={product.id}
                      className={`product-card ${qty > 0 ? 'in-cart' : ''}`}
                      onClick={() => setSelectedProduct(product)}
                    >
                      <div>
                        <div
                          className="product-visual"
                          style={{ background: SERVICE_GRADIENTS[product.id] }}
                        >
                          <div className="visual-icon-ring">
                            <ServiceVectorIcon id={product.id} size={26} />
                          </div>
                          {product.badge && (
                            <span className="product-badge">{product.badge}</span>
                          )}
                        </div>
                        <div style={{ marginTop: 10 }}>
                          <h2 className="product-name">{product.name}</h2>
                          <div className="product-cat">{product.category}</div>
                        </div>
                      </div>

                      <div>
                        <div className="price-row" style={{ marginBottom: 8 }}>
                          {product.oldPrice && (
                            <span className="old-price">
                              {formatPrice(product.oldPrice)}
                            </span>
                          )}
                          <span
                            className="current-price"
                            style={
                              product.priceLabel
                                ? { fontSize: '0.73rem', lineHeight: 1.5 }
                                : undefined
                            }
                          >
                            {formatProductPrice(product)}
                          </span>
                        </div>

                        {!product.inStock ? (
                          <button
                            type="button"
                            className="add-btn disabled"
                            disabled
                            onClick={(e) => e.stopPropagation()}
                          >
                            ناموجود
                          </button>
                        ) : qty === 0 ? (
                          <button
                            type="button"
                            className="add-btn"
                            onClick={(e) => {
                              e.stopPropagation();
                              addToCart(product);
                            }}
                          >
                            <Plus size={15} />
                            انتخاب خدمت
                          </button>
                        ) : (
                          <div
                            className="qty-inline"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <button
                              type="button"
                              className="qty-btn"
                              onClick={() => updateQty(product.id, 1)}
                              aria-label="افزایش تعداد"
                            >
                              <Plus size={15} />
                            </button>
                            <span className="qty-val">
                              {qty.toLocaleString('fa-IR')}
                            </span>
                            <button
                              type="button"
                              className="qty-btn"
                              onClick={() => updateQty(product.id, -1)}
                              aria-label="کاهش تعداد"
                            >
                              {qty === 1 ? <Trash2 size={14} /> : <Minus size={15} />}
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </main>
        </>
      )}

      {/* CART & CHECKOUT TAB */}
      {activeTab === 'cart' && (
        <main className="content-area">
          <h2 className="section-title">سبد سفارش و ارسال به ایتا</h2>

          {cart.length === 0 ? (
            <div className="empty-state">
              <ShoppingBag size={42} style={{ opacity: 0.4, marginBottom: 8 }} />
              <p>سبد سفارش شما هنوز خالی است.</p>
              <button
                type="button"
                className="add-btn"
                style={{ maxWidth: 200, margin: '12px auto 0' }}
                onClick={() => setActiveTab('shop')}
              >
                مشاهده خدمات سالمیکس
              </button>
            </div>
          ) : (
            <>
              <div className="stepper-box">
                <div className="step-pill">
                  <div className="step-num">۱</div>
                  <div>تکمیل فرم</div>
                </div>
                <div className="step-pill">
                  <div className="step-num">۲</div>
                  <div>کپی خودکار متن</div>
                </div>
                <div className="step-pill">
                  <div className="step-num">۳</div>
                  <div>ارسال در ایتا</div>
                </div>
              </div>

              <div className="cart-list">
                {cart.map(({ product, quantity }) => (
                  <div key={product.id} className="cart-item">
                    <div className="cart-item-left">
                      <div
                        className="cart-emoji"
                        style={{ background: SERVICE_GRADIENTS[product.id] }}
                      >
                        <ServiceVectorIcon id={product.id} size={22} />
                      </div>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: '0.84rem' }}>
                          {product.name}
                        </div>
                        <div
                          style={{
                            color: 'var(--cyan)',
                            fontSize: '0.76rem',
                            marginTop: 3,
                            fontWeight: 700,
                          }}
                        >
                          {product.priceLabel
                            ? product.priceLabel
                            : formatPrice(product.price * quantity)}
                        </div>
                      </div>
                    </div>

                    <div className="qty-inline" style={{ minWidth: 96 }}>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => updateQty(product.id, 1)}
                      >
                        <Plus size={14} />
                      </button>
                      <span className="qty-val">
                        {quantity.toLocaleString('fa-IR')}
                      </span>
                      <button
                        type="button"
                        className="qty-btn"
                        onClick={() => updateQty(product.id, -1)}
                      >
                        {quantity === 1 ? <Trash2 size={13} /> : <Minus size={14} />}
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              <div className="form-card">
                <div>
                  <label className="field-label">نام و نام خانوادگی *</label>
                  <input
                    className="field-input"
                    placeholder="مثلاً: علی محمدی"
                    value={customer.fullName}
                    onChange={(e) =>
                      setCustomer({ ...customer, fullName: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">شماره تماس *</label>
                  <input
                    className="field-input"
                    type="tel"
                    dir="ltr"
                    style={{ textAlign: 'right' }}
                    placeholder="09123456789"
                    value={customer.phone}
                    onChange={(e) =>
                      setCustomer({ ...customer, phone: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">راه‌ارتباطی دریافت فایل (ایتا / تلگرام / ایمیل)</label>
                  <input
                    className="field-input"
                    placeholder="مثلاً: همین چت ایتا یا @username"
                    value={customer.address}
                    onChange={(e) =>
                      setCustomer({ ...customer, address: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">توضیحات و جزئیات سفارش (اختیاری)</label>
                  <textarea
                    className="field-textarea"
                    rows={2}
                    placeholder="مثلاً: اسم فرد برای آهنگ تولد، اسم بازی برای مود، یا توضیح پروژه اپ و وب..."
                    value={customer.notes}
                    onChange={(e) =>
                      setCustomer({ ...customer, notes: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="summary-box">
                <div className="summary-row">
                  <span>تعداد خدمات:</span>
                  <strong>{totalItems.toLocaleString('fa-IR')} مورد</strong>
                </div>
                <div className="summary-row" style={{ marginTop: 8 }}>
                  <span>جمع کل:</span>
                  <strong style={{ color: 'var(--cyan)', fontSize: '0.94rem' }}>
                    {totalLabel}
                  </strong>
                </div>

                <button
                  type="button"
                  className="whatsapp-btn"
                  onClick={() => handleSubmitEitaa(false)}
                >
                  <MessageCircle size={20} />
                  کپی متن و باز کردن چت ایتا
                </button>

                <button
                  type="button"
                  className="secondary-btn"
                  onClick={() => handleSubmitEitaa(true)}
                >
                  <Copy size={16} />
                  فقط ذخیره و کپی متن سفارش
                </button>
              </div>
            </>
          )}
        </main>
      )}

      {/* ORDERS HISTORY TAB */}
      {activeTab === 'orders' && (
        <main className="content-area">
          <h2 className="section-title">سفارش‌های ثبت‌شده در گوشی</h2>

          {orders.length === 0 ? (
            <div className="empty-state">
              <History size={42} style={{ opacity: 0.4, marginBottom: 8 }} />
              <p>هنوز سفارشی ثبت نکرده‌اید.</p>
            </div>
          ) : (
            <div className="cart-list">
              {orders.map((order) => (
                <div key={order.id} className="form-card">
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    <span
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        fontWeight: 800,
                        color: 'var(--cyan)',
                      }}
                    >
                      <CheckCircle2 size={16} />
                      کد {order.id}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {order.createdAt}
                    </span>
                  </div>

                  <div style={{ fontSize: '0.82rem', color: '#cbd5e1' }}>
                    {order.items.map((item, idx) => (
                      <div key={idx}>
                        • {item.name} ({item.quantity.toLocaleString('fa-IR')} عدد)
                      </div>
                    ))}
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderTop: '1px solid var(--border)',
                      paddingTop: 10,
                      gap: 8,
                    }}
                  >
                    <strong style={{ fontSize: '0.84rem' }}>
                      {order.hasCustomPrice
                        ? order.total > 0
                          ? `${formatPrice(order.total)} + توافقی`
                          : 'توافقی'
                        : formatPrice(order.total)}
                    </strong>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="cat-chip"
                        onClick={() => handleCopyText(order.messageText)}
                      >
                        کپی متن
                      </button>
                      <button
                        type="button"
                        className="cat-chip active"
                        onClick={() => handleResendEitaa(order.messageText)}
                      >
                        باز کردن ایتا
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      )}

      {/* PRODUCT DETAIL MODAL */}
      {selectedProduct && (
        <div
          className="modal-backdrop"
          onClick={() => setSelectedProduct(null)}
        >
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <span className="cat-chip active">{selectedProduct.category}</span>
              <button
                type="button"
                className="qty-btn"
                onClick={() => setSelectedProduct(null)}
                aria-label="بستن"
              >
                <X size={18} />
              </button>
            </div>

            <div className="product-visual" style={{ height: 130 }}>
              <div className="visual-icon-ring" style={{ width: 70, height: 70 }}>
                <ServiceVectorIcon id={selectedProduct.id} size={34} />
              </div>
              {selectedProduct.badge && (
                <span className="product-badge">{selectedProduct.badge}</span>
              )}
            </div>

            <h2 style={{ margin: '14px 0 6px', fontSize: '1.12rem' }}>
              {selectedProduct.name}
            </h2>
            <p
              style={{
                margin: 0,
                fontSize: '0.84rem',
                color: 'var(--text-muted)',
                lineHeight: 1.7,
              }}
            >
              {selectedProduct.shortDesc}
            </p>

            <h3 style={{ margin: '16px 0 6px', fontSize: '0.9rem' }}>
              ویژگی‌ها و جزئیات:
            </h3>
            <ul className="spec-list">
              {selectedProduct.specs.map((spec, i) => (
                <li key={i}>{spec}</li>
              ))}
            </ul>

            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
                borderTop: '1px solid var(--border)',
                paddingTop: 14,
              }}
            >
              <div>
                {selectedProduct.oldPrice && (
                  <div className="old-price">
                    {formatPrice(selectedProduct.oldPrice)}
                  </div>
                )}
                <div
                  className="current-price"
                  style={{
                    fontSize: selectedProduct.priceLabel ? '0.84rem' : '1.02rem',
                  }}
                >
                  {formatProductPrice(selectedProduct)}
                </div>
              </div>

              <button
                type="button"
                className={`add-btn ${!selectedProduct.inStock ? 'disabled' : ''}`}
                style={{ maxWidth: 185, padding: '12px 16px' }}
                disabled={!selectedProduct.inStock}
                onClick={() => {
                  addToCart(selectedProduct);
                  setSelectedProduct(null);
                }}
              >
                {selectedProduct.inStock ? (
                  <>
                    <Plus size={16} />
                    انتخاب خدمت
                  </>
                ) : (
                  'ناموجود'
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* FLOATING GLASS BOTTOM NAVIGATION */}
      <nav className="bottom-nav">
        <button
          type="button"
          className={`nav-item ${activeTab === 'shop' ? 'active' : ''}`}
          onClick={() => setActiveTab('shop')}
        >
          <Store size={20} />
          <span>خدمات</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'cart' ? 'active' : ''}`}
          onClick={() => setActiveTab('cart')}
        >
          <ShoppingBag size={20} />
          {totalItems > 0 && (
            <span className="nav-badge">{totalItems.toLocaleString('fa-IR')}</span>
          )}
          <span>سبد سفارش</span>
        </button>

        <button
          type="button"
          className={`nav-item ${activeTab === 'orders' ? 'active' : ''}`}
          onClick={() => setActiveTab('orders')}
        >
          <History size={20} />
          <span>سفارش‌ها</span>
        </button>
      </nav>
    </div>
  );
}

export default App;
