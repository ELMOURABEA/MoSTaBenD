import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import {
  Pill, Upload, MessageSquare, BookOpen, PackageCheck,
  FileSpreadsheet, Radio, ChevronRight, ChevronLeft, Mic, FileCheck
} from 'lucide-react';
import { Product, CartItem } from './types/pharmacy';
import { ChannelType } from './types/chat';
import { catalogProducts, pharmacyCategories } from './data/pharmacyData';
import { apiService } from './services/apiService';
import { ThemeProvider } from './context/ThemeContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LicenseProvider, useLicense } from './context/LicenseContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroBanner } from './components/HeroBanner';
import { ProductCard } from './components/ProductCard';
import { ProductDetailModal } from './components/ProductDetailModal';
import { PrescriptionUploadModal } from './components/PrescriptionUploadModal';
import { InsuranceModal } from './components/InsuranceModal';
import { CartDrawer } from './components/CartDrawer';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { BranchesModal } from './components/BranchesModal';
import { MostaChatPlugin } from './components/MostaChatPlugin';
import { MobileBottomNav } from './components/MobileBottomNav';
import { FloatingChatIcons } from './components/FloatingChatIcons';
import { CampaignAdsGallery } from './components/CampaignAdsGallery';
import { DrugDictionaryModal } from './components/DrugDictionaryModal';
import { MedicalEncyclopediaModal } from './components/MedicalEncyclopediaModal';
import { LegalPoliciesModal } from './components/LegalPoliciesModal';
import { BrandDirectorySection } from './components/BrandDirectorySection';
import { Footer } from './components/Footer';
import { BenDa12Modal } from './components/BenDa12Modal';
import { LiveVoiceModal } from './components/LiveVoiceModal';

// Staff-only tooling (spreadsheet parsing, catalog upload) stays out of the storefront bundle.
const MostaOpsPortal = lazy(() =>
  import('./components/MostaOpsPortal').then((m) => ({ default: m.MostaOpsPortal }))
);
const CatalogUploadModal = lazy(() =>
  import('./components/CatalogUploadModal').then((m) => ({ default: m.CatalogUploadModal }))
);

function StorefrontContent() {
  const { license } = useLicense();
  const { isStaff } = useAuth();

  const [showTeamPortal, setShowTeamPortal] = useState<boolean>(false);
  const [mobileTab, setMobileTab] = useState<'home' | 'catalog' | 'prescription' | 'chat' | 'cart'>('home');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Server-backed Catalog State (supports 22,258+ Mosta_Pharm products cleanly with pagination)
  const [products, setProducts] = useState<Product[]>(catalogProducts);
  const [filteredTotal, setFilteredTotal] = useState<number>(catalogProducts.length);
  const [catalogTotal, setCatalogTotal] = useState<number>(catalogProducts.length);
  const [catalogSource, setCatalogSource] = useState<string>('Mosta_Pharm_Full_Products_Catalog.json');
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loadingCatalog, setLoadingCatalog] = useState<boolean>(false);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('bendary_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modals state
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isPrescriptionOpen, setIsPrescriptionOpen] = useState(false);
  const [isInsuranceOpen, setIsInsuranceOpen] = useState(false);
  const [isOrderTrackerOpen, setIsOrderTrackerOpen] = useState(false);
  const [isBranchesOpen, setIsBranchesOpen] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatChannel, setChatChannel] = useState<ChannelType>('web');
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isCatalogUploadOpen, setIsCatalogUploadOpen] = useState(false);
  const [isBenDa12Open, setIsBenDa12Open] = useState(false);
  const [isLiveVoiceOpen, setIsLiveVoiceOpen] = useState(false);

  const [isDrugDictionaryOpen, setIsDrugDictionaryOpen] = useState(false);
  const [isMedicalEncyclopediaOpen, setIsMedicalEncyclopediaOpen] = useState(false);
  const [isLegalPoliciesOpen, setIsLegalPoliciesOpen] = useState(false);
  const [legalPoliciesTab, setLegalPoliciesTab] = useState<'eda_agreement' | 'privacy' | 'terms' | 'refund' | 'about'>('eda_agreement');

  const [trackingOrderId, setTrackingOrderId] = useState<string>('BND-1024');
  const [chatPrefill, setChatPrefill] = useState<string>('');

  useEffect(() => {
    localStorage.setItem('bendary_cart', JSON.stringify(cart));
  }, [cart]);

  const loadProducts = useCallback(async (q: string, cat: string, targetPage: number) => {
    setLoadingCatalog(true);
    const res = await apiService.fetchProducts({
      q,
      category: cat,
      page: targetPage,
      limit: 40
    });
    setProducts(res.products);
    setFilteredTotal(res.total);
    setCatalogTotal(res.catalogTotal);
    setCatalogSource(res.source);
    setTotalPages(res.totalPages);
    setLoadingCatalog(false);
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadProducts(searchTerm, selectedCategory, page);
    }, 180);
    return () => clearTimeout(t);
  }, [searchTerm, selectedCategory, page, loadProducts]);

  const handleCategoryChange = (catId: string) => {
    setSelectedCategory(catId);
    setPage(1);
  };

  const handleSearchChange = (term: string) => {
    setSearchTerm(term);
    setPage(1);
  };

  // Cart actions
  const handleAddToCart = (product: Product, quantity: number = 1) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id);
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + quantity } : item
        );
      }
      return [...prev, { product, quantity }];
    });
  };

  const handleUpdateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveFromCart(productId);
      return;
    }
    setCart((prev) =>
      prev.map((item) => (item.product.id === productId ? { ...item, quantity } : item))
    );
  };

  const handleRemoveFromCart = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const handleClearCart = () => setCart([]);

  const handleConsultPharmacist = (product: Product) => {
    setChatPrefill(
      `السلام عليكم دكتور، أود الاستفسار عن دواء: ${product.nameAr} (${product.nameEn})، ما هي الجرعة الصحيحة وهل يوجد له موانع استعمال؟`
    );
    setChatChannel('web');
    setIsChatOpen(true);
  };

  const handleOpenLegal = (tab?: 'eda_agreement' | 'privacy' | 'terms' | 'refund' | 'about') => {
    if (tab) setLegalPoliciesTab(tab);
    setIsLegalPoliciesOpen(true);
  };

  const cartItemsCount = cart.reduce((acc, it) => acc + it.quantity, 0);

  if (showTeamPortal) {
    return (
      <Suspense fallback={null}>
        <MostaOpsPortal
          onBackToStore={() => setShowTeamPortal(false)}
          onCatalogUpdated={() => loadProducts(searchTerm, selectedCategory, 1)}
        />
      </Suspense>
    );
  }

  return (
    <div
      className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-800 dark:text-slate-100 transition-colors duration-200"
      dir="rtl"
    >
      <Header
        searchTerm={searchTerm}
        setSearchTerm={handleSearchChange}
        cartCount={cartItemsCount}
        catalogTotal={catalogTotal}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
        onOpenInsurance={() => setIsInsuranceOpen(true)}
        onOpenOrderTracker={() => setIsOrderTrackerOpen(true)}
        onOpenBranches={() => setIsBranchesOpen(true)}
        onOpenChat={() => {
          setChatPrefill('');
          setChatChannel('web');
          setIsChatOpen(true);
        }}
        onOpenBenDa12={() => setIsBenDa12Open(true)}
        onOpenCatalogUpload={() => setIsCatalogUploadOpen(true)}
        onOpenTeamPortal={() => setShowTeamPortal(true)}
        onOpenDrugDictionary={() => setIsDrugDictionaryOpen(true)}
        onOpenMedicalEncyclopedia={() => setIsMedicalEncyclopediaOpen(true)}
        onOpenLegalPolicies={handleOpenLegal}
        products={products}
        onSelectProduct={(p) => setSelectedProduct(p)}
      />

      {/* Categories Navigation Bar */}
      <nav className="bg-slate-900 text-slate-200 border-t border-slate-800 shadow-sm sticky top-[69px] z-20 overflow-x-auto">
        <div className="max-w-7xl mx-auto px-4 flex items-center gap-2 py-2 text-xs font-bold whitespace-nowrap">
          {pharmacyCategories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => handleCategoryChange(cat.id)}
              className={`px-3 py-1.5 rounded-xl transition flex items-center gap-1.5 ${
                selectedCategory === cat.id
                  ? 'bg-bendary-600 text-white shadow-sm'
                  : 'text-slate-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              <span>{cat.nameAr}</span>
              {cat.id === 'offers' && (
                <span className="bg-red-500 text-white text-[9px] px-1.5 rounded-full">خصومات</span>
              )}
            </button>
          ))}
        </div>
      </nav>

      <main className="flex-1 pb-24 md:pb-12">
        <HeroBanner
          onOpenPrescription={() => setIsPrescriptionOpen(true)}
          onOpenChat={() => {
            setChatPrefill('السلام عليكم دكتور، أود استشارة صيدلانية عن الأدوية المناسبة لحالتي.');
            setChatChannel('web');
            setIsChatOpen(true);
          }}
          onQuickOrderSent={(msg) => {
            setChatPrefill(msg);
            setChatChannel('web');
            setIsChatOpen(true);
          }}
          onSelectCampaignOffer={(ad) => {
            setChatPrefill(
              `السلام عليكم دكتور، أود طلب باقة العرض: ${ad.title} (${ad.badge}) ماركة: ${ad.brand} من صيدليات البنداري - الخط الساخن 01200400094.`
            );
            setChatChannel('web');
            setIsChatOpen(true);
          }}
        />

        {/* Quick Service Cards: Customer UI has 4 cards; Staff/Super Admin also sees Catalog Upload */}
        <section className="max-w-7xl mx-auto px-4 -mt-6 relative z-10">
          <div className={`grid grid-cols-2 ${isStaff ? 'lg:grid-cols-5' : 'lg:grid-cols-4'} gap-3 sm:gap-4`}>
            {/* Card 1: Orders Tracking */}
            <div
              onClick={() => setIsOrderTrackerOpen(true)}
              className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 cursor-pointer transition hover:-translate-y-1 group"
            >
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
                <PackageCheck className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm text-slate-900 dark:text-white leading-tight">تتبع الطلبات المباشر</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                تابع حالة طلبك برقم الطلب أو الهاتف لحظة بلحظة
              </p>
            </div>

            {/* Card 2: Catalog Upload (Staff / Super Admin ONLY) */}
            {isStaff && (
              <div
                onClick={() => setIsCatalogUploadOpen(true)}
                className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800 hover:border-bendary-500 cursor-pointer transition hover:-translate-y-1 group"
              >
                <div className="w-10 h-10 bg-bendary-50 dark:bg-bendary-950/60 text-bendary-600 dark:text-bendary-400 rounded-xl flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <h3 className="font-black text-sm text-slate-900 dark:text-white leading-tight">رفع كتالوج المنتجات</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 tabular-nums">
                  {catalogTotal.toLocaleString()} صنف متاح • رفع JSON / Excel
                </p>
              </div>
            )}

            {/* Card 3: BenDa ChaT & BenDa 12 Project */}
            <div
              onClick={() => setIsBenDa12Open(true)}
              className="bg-amber-400 text-slate-950 p-4 rounded-2xl shadow-lg border border-amber-300 hover:border-amber-500 cursor-pointer transition hover:-translate-y-1 group"
            >
              <div className="w-10 h-10 bg-slate-950 text-amber-400 rounded-xl flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
                <Radio className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm leading-tight">BenDa ChaT (BenDa 12)</h3>
              <p className="text-[11px] font-bold text-slate-900 mt-1">
                12 قناة تواصل ذكية + محطة BenDa V6 QR
              </p>
            </div>

            {/* Card 4: Prescription Upload */}
            <div
              onClick={() => setIsPrescriptionOpen(true)}
              className="bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800 hover:border-bendary-500 cursor-pointer transition hover:-translate-y-1 group"
            >
              <div className="w-10 h-10 bg-red-50 dark:bg-red-950/60 text-bendary-600 dark:text-bendary-400 rounded-xl flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
                <Upload className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm text-slate-900 dark:text-white leading-tight">طلب بروشتة فورية</h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                ارفع صورة الروشتة وسنقوم بتحضيرها فوراً
              </p>
            </div>

            {/* Card 5: Live Voice AI & Pharmacist Consultation */}
            <div
              onClick={() => setIsLiveVoiceOpen(true)}
              className={`bg-white dark:bg-slate-900 p-4 rounded-2xl shadow-lg border border-slate-200/80 dark:border-slate-800 hover:border-emerald-500 cursor-pointer transition hover:-translate-y-1 group ${
                isStaff ? 'col-span-2 lg:col-span-1' : ''
              }`}
            >
              <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center mb-2.5 group-hover:scale-110 transition">
                <Mic className="w-5 h-5" />
              </div>
              <h3 className="font-black text-sm text-slate-900 dark:text-white leading-tight">
                المكالمة الصوتية الذكية AI
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                تحدث بالصوت مباشرة مع صيدلي BenDa Voice AI
              </p>
            </div>
          </div>
        </section>

        {/* Medical Reference Bar (License Upload Banner is visible ONLY to Staff / Super Admin) */}
        <section className="max-w-7xl mx-auto px-4 mt-5">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-3.5 sm:px-5 flex flex-wrap items-center justify-between gap-3 shadow-xs">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center shrink-0">
                <FileCheck className="w-5 h-5" />
              </div>
              <div className="text-xs">
                {isStaff ? (
                  license ? (
                    <>
                      <span className="font-black text-slate-900 dark:text-white">
                        الترخيص المعتمد الحالي: رقم {license.licenseNumber} — {license.holderName}
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        {license.authorityName} • {license.governorate}
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="font-black text-slate-900 dark:text-white">
                        إدارة الفريق: بانتظار رفع ترخيص الصيدلية الجديد
                      </span>
                      <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                        اضغط لرفع صورة أو ملف PDF للترخيص الجديد وتوثيقه فوراً في المتجر
                      </span>
                    </>
                  )
                ) : license ? (
                  <>
                    <span className="font-black text-slate-900 dark:text-white">
                      ترخيص صيدلية معتمد رقم {license.licenseNumber} — {license.holderName}
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      {license.authorityName} • بنك الأدوية والموسوعة الطبية متاحان مجاناً
                    </span>
                  </>
                ) : (
                  <>
                    <span className="font-black text-slate-900 dark:text-white">
                      الموسوعة الطبية وبنك الأدوية المصري المعتمد
                    </span>
                    <span className="block text-[11px] text-slate-500 dark:text-slate-400">
                      ابحث عن المواد الفعالة والبدائل الدوائية وحاسبة جرعات الأطفال مجاناً
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2">
              {isStaff && (
                <button
                  type="button"
                  onClick={() => handleOpenLegal('eda_agreement')}
                  className="bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs px-4 py-2 rounded-xl transition whitespace-nowrap"
                >
                  {license ? 'تحديث ترخيص الصيدلية' : 'رفع الترخيص الجديد الآن'}
                </button>
              )}
              <button
                type="button"
                onClick={() => setIsDrugDictionaryOpen(true)}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1 whitespace-nowrap"
              >
                <Pill className="w-3.5 h-3.5 text-bendary-600" />
                <span>بنك الأدوية</span>
              </button>
              <button
                type="button"
                onClick={() => setIsMedicalEncyclopediaOpen(true)}
                className="bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-xs px-3 py-2 rounded-xl flex items-center gap-1 whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
                <span>الموسوعة الطبية</span>
              </button>
            </div>
          </div>
        </section>

        {/* Campaign Advertisements Gallery */}
        <section className="max-w-7xl mx-auto px-4 mt-8">
          <CampaignAdsGallery
            onSelectOffer={(ad) => {
              setChatPrefill(`السلام عليكم دكتور، أود طلب العرض: ${ad.title} (${ad.badge}) ماركة: ${ad.brand} من صيدليات البنداري.`);
              setIsChatOpen(true);
            }}
            onOpenChat={() => {
              setChatPrefill('السلام عليكم دكتور، أود الاستفسار عن عروض وحملات صيدليات البنداري الحالية.');
              setIsChatOpen(true);
            }}
          />
        </section>

        <BrandDirectorySection
          onSelectBrand={(brandName) => {
            handleSearchChange(brandName);
            handleCategoryChange('all');
          }}
          onOpenAdOffer={(adTitle) => {
            setChatPrefill(`السلام عليكم دكتور، أود طلب العرض الإعلاني: ${adTitle} من صيدليات البنداري.`);
            setIsChatOpen(true);
          }}
        />

        {/* Product Catalog Grid (Paginated 22,258+ Searchable Catalog) */}
        <section className="max-w-7xl mx-auto px-4 pt-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-6">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white">
                  {selectedCategory === 'all'
                    ? 'كتالوج الأدوية والمستلزمات الكامل'
                    : pharmacyCategories.find((c) => c.id === selectedCategory)?.nameAr}
                </h3>
                <span className="text-xs bg-bendary-100 dark:bg-bendary-950 text-bendary-800 dark:text-bendary-300 px-2.5 py-0.5 rounded-full font-bold border border-bendary-200 dark:border-bendary-800 tabular-nums">
                  {filteredTotal.toLocaleString()} صنف
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {isStaff
                  ? `المصدر: ${catalogSource} • إجمالي قاعدة المنتجات: ${catalogTotal.toLocaleString()} صنف`
                  : `كتالوج صيدليات البنداري الشامل • إجمالي المنتجات المتاحة: ${catalogTotal.toLocaleString()} صنف`}
              </p>
            </div>

            <div className="flex items-center gap-2 text-xs">
              {isStaff && (
                <button
                  type="button"
                  onClick={() => setIsCatalogUploadOpen(true)}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-3.5 py-2 rounded-xl flex items-center gap-1.5 shadow transition whitespace-nowrap"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>رفع كتالوج جديد</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleCategoryChange('offers')}
                className="bg-red-50 dark:bg-red-950/60 hover:bg-red-100 text-red-700 dark:text-red-300 px-3 py-2 rounded-xl border border-red-200 dark:border-red-900 font-bold whitespace-nowrap"
              >
                العروض الخاصة
              </button>
            </div>
          </div>

          {loadingCatalog ? (
            <div className="py-16 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
              جاري تحميل المنتجات من الكتالوج...
            </div>
          ) : products.length === 0 ? (
            <div className="py-16 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 space-y-3">
              <div className="text-4xl">🔍</div>
              <h4 className="text-base font-bold text-slate-800 dark:text-slate-100">
                لم يتم العثور على أدوية مطابقة للبحث
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm mx-auto">
                يمكنك كتابة اسم الدواء في محادثة BenDa ChaT وسيقوم الصيدلي بفحص توفره في الفروع فوراً!
              </p>
              <button
                type="button"
                onClick={() => {
                  setChatPrefill(`هل يتوفر لديكم دواء: ${searchTerm}؟`);
                  setIsChatOpen(true);
                }}
                className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2 rounded-xl transition"
              >
                اسأل صيدلي BenDa ChaT عن "{searchTerm}"
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    onAddToCart={(p, qty) => handleAddToCart(p, qty || 1)}
                    onOpenDetails={(p) => setSelectedProduct(p)}
                    onConsultPharmacist={handleConsultPharmacist}
                  />
                ))}
              </div>

              {/* Clean Pagination Controls */}
              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-3 text-xs">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-4 py-2 rounded-xl font-bold disabled:opacity-40 flex items-center gap-1 hover:border-bendary-500 transition"
                  >
                    <ChevronRight className="w-4 h-4" />
                    <span>الصفحة السابقة</span>
                  </button>
                  <span className="font-mono font-bold text-slate-700 dark:text-slate-300 tabular-nums">
                    صفحة {page} من {totalPages.toLocaleString()}
                  </span>
                  <button
                    type="button"
                    disabled={page >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 px-4 py-2 rounded-xl font-bold disabled:opacity-40 flex items-center gap-1 hover:border-bendary-500 transition"
                  >
                    <span>الصفحة التالية</span>
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        {/* Prescription Assurance Banner */}
        <section className="max-w-7xl mx-auto px-4 mt-12">
          <div className="bg-gradient-to-r from-slate-900 via-bendary-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-xl border border-slate-800">
            <div className="space-y-2 text-center md:text-right max-w-xl">
              <span className="bg-bendary-600 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                خدمة الصرف الدوائي المعتمدة • BenDa ChaT
              </span>
              <h3 className="text-xl sm:text-2xl font-black">
                هل لديك روشتة طبية أو علاج شهري للأمراض المزمنة؟
              </h3>
              <p className="text-xs text-slate-300 leading-relaxed font-light">
                فريق الصيادلة الإكلينيكيين بصيدليات البنداري يقوم بمراجعة الجرعات وتوفير الأدوية عبر فروعنا الـ 11 مع تتبع مباشر للطلب.
              </p>
            </div>

            <div className="flex flex-wrap gap-2.5 justify-center">
              <button
                type="button"
                onClick={() => setIsPrescriptionOpen(true)}
                className="bg-white text-bendary-900 font-extrabold px-5 py-3 rounded-xl shadow hover:bg-slate-100 transition flex items-center gap-2 text-xs"
              >
                <Upload className="w-4 h-4 text-bendary-600" />
                <span>رفع الروشتة الآن</span>
              </button>

              <button
                type="button"
                onClick={() => setIsInsuranceOpen(true)}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold px-5 py-3 rounded-xl border border-slate-700 transition text-xs"
              >
                <span>صرف عبر التأمين الطبي</span>
              </button>

              <button
                type="button"
                onClick={() => setIsOrderTrackerOpen(true)}
                className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-5 py-3 rounded-xl transition text-xs flex items-center gap-1.5"
              >
                <PackageCheck className="w-4 h-4" />
                <span>تتبع طلبي</span>
              </button>
            </div>
          </div>
        </section>
      </main>

      <FloatingChatIcons
        onOpenChat={() => {
          setChatPrefill('');
          setIsChatOpen(true);
        }}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
      />

      <Footer
        onOpenDrugDictionary={() => setIsDrugDictionaryOpen(true)}
        onOpenMedicalEncyclopedia={() => setIsMedicalEncyclopediaOpen(true)}
        onOpenLegalPolicies={handleOpenLegal}
        onOpenChat={() => {
          setChatPrefill('');
          setIsChatOpen(true);
        }}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
        onOpenBranches={() => setIsBranchesOpen(true)}
        onOpenBenDa12={() => setIsBenDa12Open(true)}
        onOpenOrderTracker={() => setIsOrderTrackerOpen(true)}
        onOpenCatalogUpload={isStaff ? () => setIsCatalogUploadOpen(true) : undefined}
        onSelectCategory={handleCategoryChange}
        onSelectBrand={(brand) => {
          handleSearchChange(brand);
          handleCategoryChange('all');
        }}
      />

      <MobileBottomNav
        activeTab={mobileTab}
        setActiveTab={(tab) => {
          setMobileTab(tab);
          if (tab === 'catalog') handleCategoryChange('all');
          if (tab === 'prescription') setIsPrescriptionOpen(true);
          if (tab === 'chat') setIsChatOpen(true);
          if (tab === 'cart') setIsCartOpen(true);
        }}
        cartCount={cartItemsCount}
        unreadChatCount={1}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
        onOpenCart={() => setIsCartOpen(true)}
        onOpenChat={() => {
          setChatPrefill('');
          setIsChatOpen(true);
        }}
        onOpenDrugDictionary={() => setIsDrugDictionaryOpen(true)}
      />

      {/* ALL MODALS */}
      <ProductDetailModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={(p, qty) => handleAddToCart(p, qty)}
        onConsultPharmacist={handleConsultPharmacist}
      />

      <PrescriptionUploadModal
        isOpen={isPrescriptionOpen}
        onClose={() => setIsPrescriptionOpen(false)}
        onPrescriptionSubmitted={(rxId) => setTrackingOrderId(rxId)}
        onOpenChatWithPrescription={(_rxId, details) => {
          setChatPrefill(details);
          setIsChatOpen(true);
        }}
      />

      <InsuranceModal
        isOpen={isInsuranceOpen}
        onClose={() => setIsInsuranceOpen(false)}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        cart={cart}
        onUpdateQuantity={handleUpdateQuantity}
        onRemoveItem={handleRemoveFromCart}
        onClearCart={handleClearCart}
        onOrderSuccess={(order) => {
          setTrackingOrderId(order.id);
          setIsOrderTrackerOpen(true);
        }}
      />

      <OrderTrackerModal
        isOpen={isOrderTrackerOpen}
        onClose={() => setIsOrderTrackerOpen(false)}
        initialOrderId={trackingOrderId}
        onOpenChatWithOrder={(ordId) => {
          setChatPrefill(`السلام عليكم دكتور، أود الاستفسار عن حالة طلبي الدوائي رقم ${ordId}.`);
          setIsChatOpen(true);
        }}
      />

      <BranchesModal
        isOpen={isBranchesOpen}
        onClose={() => setIsBranchesOpen(false)}
        onOpenChatWithBranch={(branchName) => {
          setChatPrefill(`مرحباً صيدلية البنداري - ${branchName}، هل يتوفر لديكم استلام أدوية من الفرع؟`);
          setIsChatOpen(true);
        }}
      />

      <DrugDictionaryModal
        isOpen={isDrugDictionaryOpen}
        onClose={() => setIsDrugDictionaryOpen(false)}
        onAddToCart={(p) => handleAddToCart(p, 1)}
        onConsultPharmacist={(drugName) => {
          setChatPrefill(`السلام عليكم دكتور، أود الاستفسار عن تفاصيل وموانع استعمال دواء: ${drugName}`);
          setIsChatOpen(true);
        }}
      />

      <MedicalEncyclopediaModal
        isOpen={isMedicalEncyclopediaOpen}
        onClose={() => setIsMedicalEncyclopediaOpen(false)}
        onConsultPharmacist={(topic) => {
          setChatPrefill(`السلام عليكم دكتور، ${topic}`);
          setIsChatOpen(true);
        }}
      />

      <LegalPoliciesModal
        isOpen={isLegalPoliciesOpen}
        onClose={() => setIsLegalPoliciesOpen(false)}
        initialTab={legalPoliciesTab}
      />

      {isStaff && (
        <Suspense fallback={null}>
          <CatalogUploadModal
            isOpen={isCatalogUploadOpen}
            onClose={() => setIsCatalogUploadOpen(false)}
            currentTotal={catalogTotal}
            currentSource={catalogSource}
            onCatalogUpdated={() => loadProducts(searchTerm, selectedCategory, 1)}
          />
        </Suspense>
      )}

      <BenDa12Modal
        isOpen={isBenDa12Open}
        onClose={() => setIsBenDa12Open(false)}
        onOpenChat={(ch, prefill) => {
          if (ch) setChatChannel(ch);
          if (prefill) setChatPrefill(prefill);
          setIsChatOpen(true);
        }}
        onOpenLiveVoice={() => setIsLiveVoiceOpen(true)}
        onOpenPrescription={() => setIsPrescriptionOpen(true)}
        onOpenInsurance={() => setIsInsuranceOpen(true)}
      />

      <LiveVoiceModal
        isOpen={isLiveVoiceOpen}
        onClose={() => setIsLiveVoiceOpen(false)}
      />

      <MostaChatPlugin
        isOpen={isChatOpen}
        onClose={() => setIsChatOpen(false)}
        onAddToCart={(p, qty) => handleAddToCart(p, qty || 1)}
        prefilledQuery={chatPrefill}
        patientName="المريض"
        initialChannel={chatChannel}
        onOpenLiveVoice={() => setIsLiveVoiceOpen(true)}
        onOpenBenDa12={() => setIsBenDa12Open(true)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <LicenseProvider>
          <ThemeProvider>
            <StorefrontContent />
          </ThemeProvider>
        </LicenseProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
