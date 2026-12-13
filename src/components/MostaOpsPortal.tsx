import React, { useState, useEffect } from 'react';
import {
  Inbox, Activity, Radio, CreditCard, FileSpreadsheet,
  Settings, Lock, Unlock, Check, X, Send, Sparkles,
  ArrowLeft, RefreshCw, UserCheck, ShieldCheck,
  PhoneCall, ExternalLink, MessageSquare, PackageCheck,
  FileUp, FileDown, KeyRound, LogOut, Users, Search, FileCheck, Crown, Trash2, LogIn
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { apiService } from '../services/apiService';
import { BenDaState, ChannelType } from '../types/chat';
import { Order, Product } from '../types/pharmacy';
import { isApprovedTeamEmail, isSuperAdminEmail, SUPER_ADMIN_EMAILS } from '../data/pharmacyData';
import { BendaryLogo } from './BendaryLogo';
import { useLicense } from '../context/LicenseContext';
import { useAuth } from '../context/AuthContext';
import { updateOrderStatusInFirestore } from '../lib/firebase';

interface MostaOpsPortalProps {
  onBackToStore: () => void;
  onCatalogUpdated?: () => void;
}

const ORDER_STATUS_LABELS: Record<Order['status'], string> = {
  received: 'تم استلام الطلب',
  pharmacy_review: 'مراجعة الصيدلي',
  preparing: 'قيد التجهيز',
  out_for_delivery: 'مع المندوب',
  delivered: 'تم التسليم'
};

export const MostaOpsPortal: React.FC<MostaOpsPortalProps> = ({
  onBackToStore,
  onCatalogUpdated
}) => {
  const { license, saveLicense, clearLicense } = useLicense();
  const { user, isStaff, isSuperAdmin, signIn, signOut, signingIn } = useAuth();

  const [authEmail, setAuthEmail] = useState<string>(() => {
    try {
      return localStorage.getItem('bendary_team_auth_email') || '';
    } catch {
      return '';
    }
  });
  const [loginInputEmail, setLoginInputEmail] = useState('mostafaelmourabea@gmail.com');
  const [loginPin, setLoginPin] = useState('bendary2026');
  const [loginError, setLoginError] = useState('');

  const effectiveEmail = authEmail || (isStaff && user?.email ? user.email : '');
  const activeSuperAdmin = isSuperAdmin || isSuperAdminEmail(effectiveEmail);

  const [activeTab, setActiveTab] = useState<
    'overview' | 'orders' | 'products' | 'inbox' | 'team_accounts' | 'channels' | 'payments' | 'settings'
  >('overview');

  const [teamEmailSearch, setTeamEmailSearch] = useState('');
  const [testEmailInput, setTestEmailInput] = useState('');
  const [testEmailResult, setTestEmailResult] = useState<boolean | null>(null);
  const [state, setState] = useState<BenDaState | null>(null);
  const [selectedConvId, setSelectedConvId] = useState<string>('c1');
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(false);

  // Orders Management State
  const [ordersList, setOrdersList] = useState<Order[]>([]);
  const [orderSearch, setOrderSearch] = useState('');
  const [orderUpdatingId, setOrderUpdatingId] = useState<string | null>(null);

  // Products & Catalog State (server-backed 22,258+)
  const [productsList, setProductsList] = useState<Product[]>([]);
  const [catalogTotal, setCatalogTotal] = useState<number>(0);
  const [catalogSource, setCatalogSource] = useState<string>('Mosta_Pharm_Full_Products_Catalog.json');
  const [importStatus, setImportStatus] = useState<string>('');
  const [searchProduct, setSearchProduct] = useState<string>('');
  const [catalogPage, setCatalogPage] = useState(1);
  const [catalogTotalPages, setCatalogTotalPages] = useState(1);

  // Settings License Quick Upload
  const [licNumber, setLicNumber] = useState('');
  const [licHolder, setLicHolder] = useState('');
  const [licPreview, setLicPreview] = useState('');
  const [licFileName, setLicFileName] = useState('');
  const [licNotice, setLicNotice] = useState('');

  useEffect(() => {
    loadAll();
  }, []);

  useEffect(() => {
    loadCatalogPage(catalogPage, searchProduct);
  }, [catalogPage, searchProduct]);

  const loadAll = async () => {
    setLoading(true);
    const [st, ords] = await Promise.all([apiService.getState(), apiService.getOrders()]);
    setState(st);
    setOrdersList(ords);
    await loadCatalogPage(1, '');
    setLoading(false);
  };

  const loadCatalogPage = async (page: number, q: string) => {
    const res = await apiService.fetchProducts({ q, category: 'all', page, limit: 40 });
    setProductsList(res.products);
    setCatalogTotal(res.catalogTotal);
    setCatalogTotalPages(res.totalPages);
    setCatalogSource(res.source);
  };

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    const cleanEmail = loginInputEmail.trim().toLowerCase();

    if (!isApprovedTeamEmail(cleanEmail)) {
      setLoginError(
        'عذراً، هذا البريد غير مصرح له! البريد المعتمد هو Super Admin (mostafaelmourabea@gmail.com) أو فريق العمل (@bendaryph.com).'
      );
      return;
    }

    setAuthEmail(cleanEmail);
    localStorage.setItem('bendary_team_auth_email', cleanEmail);
  };

  const handleLogout = async () => {
    setAuthEmail('');
    localStorage.removeItem('bendary_team_auth_email');
    if (user) {
      await signOut();
    }
  };

  // Export current page or top products to Excel
  const handleExportExcel = () => {
    const rows = productsList.map((p) => ({
      'كود المنتج (SKU)': p.sku,
      'اسم المنتج (Ar)': p.nameAr,
      'اسم المنتج (En)': p.nameEn,
      'الفئة / القسم': p.category,
      'السعر (ج.م)': p.price,
      'الباركود (Barcode)': p.barcode || '',
      'الوحدة': p.unit || p.dosageForm,
      'المادة الفعالة': p.activeIngredient
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'المنتجات');
    XLSX.writeFile(workbook, 'El-Bendary_BenDa_Catalog_Export.xlsx');
  };

  // Import JSON (Mosta_Pharm_Full_Products_Catalog), CSV, or XLSX directly to backend
  const handleImportCatalogFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportStatus(`جاري قراءة ورفع ${file.name}...`);
    try {
      let rows: Record<string, unknown>[] = [];
      if (file.name.toLowerCase().endsWith('.json')) {
        const parsed = JSON.parse(await file.text());
        rows = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.products) ? parsed.products : [];
      } else {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[wb.SheetNames[0]]);
      }

      if (!rows.length) {
        setImportStatus('الملف فارغ أو لا يحتوي على صفوف صالحة.');
        return;
      }

      let totalNow = catalogTotal;
      for (let i = 0; i < rows.length; i += 5000) {
        const chunk = rows.slice(i, i + 5000);
        const res = await apiService.uploadCatalogProducts(chunk, 'merge', file.name);
        totalNow = res.catalogTotal;
      }

      await loadCatalogPage(1, searchProduct);
      onCatalogUpdated?.();
      setImportStatus(
        `تم استيراد ${rows.length.toLocaleString()} منتج من ${file.name} بنجاح! إجمالي الكتالوج الآن: ${totalNow.toLocaleString()} صنف.`
      );
    } catch (err: unknown) {
      setImportStatus(`خطأ في استيراد الملف: ${err instanceof Error ? err.message : 'صيغة غير صالحة'}`);
    }
  };

  const handleLoadFullMostaPharm = async () => {
    setImportStatus('جاري تحميل كتالوج Mosta Pharm الكامل (22,258+ صنف)...');
    try {
      const res = await apiService.loadFullMostaPharmCatalog();
      await loadCatalogPage(1, '');
      onCatalogUpdated?.();
      setImportStatus(`تم تفعيل كتالوج Mosta Pharm الكامل: ${res.catalogTotal.toLocaleString()} صنف.`);
    } catch (err: unknown) {
      setImportStatus(`تعذر تحميل الكتالوج الكامل: ${err instanceof Error ? err.message : ''}`);
    }
  };

  const handleOrderStatusChange = async (orderId: string, status: Order['status']) => {
    setOrderUpdatingId(orderId);
    const updated = await apiService.updateOrderStatus(orderId, status);
    await updateOrderStatusInFirestore(orderId, status);
    if (updated) {
      setOrdersList((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
    }
    setOrderUpdatingId(null);
  };

  const handleClaim = async (convId: string) => {
    const updated = await apiService.claimConversation(
      convId,
      effectiveEmail || 'فريق صيدليات البنداري (BenDa Admin)'
    );
    if (updated) loadAll();
  };

  const handleSendReply = async () => {
    if (!replyText.trim() || !selectedConvId) return;
    await apiService.sendChatMessage(
      selectedConvId,
      replyText,
      `صيدلي البنداري (${effectiveEmail || 'BenDa ChaT'})`,
      'text'
    );
    setReplyText('');
    const st = await apiService.getState();
    setState(st);
  };

  const handleToggleChannel = async (id: string) => {
    await apiService.toggleChannel(id);
    const st = await apiService.getState();
    setState(st);
  };

  const handlePaymentAction = async (id: string, action: 'approve' | 'reject') => {
    await apiService.updatePaymentStatus(id, action);
    const st = await apiService.getState();
    setState(st);
  };

  const handleQuickLicenseSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!licNumber.trim() || !licHolder.trim() || !licPreview) return;
    await saveLicense({
      licenseNumber: licNumber.trim(),
      holderName: licHolder.trim(),
      authorityName: 'هيئة الدواء المصرية (EDA)',
      governorate: 'جمهورية مصر العربية',
      imageDataUrl: licPreview,
      fileName: licFileName || 'pharmacy-license',
      uploadedAt: new Date().toISOString()
    });
    setLicNotice('تم اعتماد وحفظ ترخيص الصيدلية الجديد في المنصة.');
    setTimeout(() => setLicNotice(''), 4000);
  };

  const selectedConv = state?.conversations.find((c) => c.id === selectedConvId) || state?.conversations[0];

  const filteredOrders = ordersList.filter((o) => {
    if (!orderSearch.trim()) return true;
    const q = orderSearch.toLowerCase();
    return (
      o.id.toLowerCase().includes(q) ||
      o.customerName.toLowerCase().includes(q) ||
      o.customerPhone.toLowerCase().includes(q)
    );
  });

  // Login Gate
  if (!effectiveEmail) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-center items-center p-4 font-sans" dir="rtl">
        <div className="bg-slate-900 border border-slate-800 p-6 sm:p-8 rounded-3xl max-w-lg w-full shadow-2xl space-y-5 text-right">
          <div className="flex flex-col items-center text-center space-y-2">
            <BendaryLogo size="lg" />
            <h2 className="text-xl font-black text-white mt-3">بوابة الفريق &amp; Super Admin — BenDa ChaT</h2>
            <p className="text-xs text-slate-400">
              النظام الإداري الموحد لإدارة الكتالوج والترخيص والطلبات في صيدليات البنداري
            </p>
          </div>

          <button
            type="button"
            onClick={signIn}
            disabled={signingIn}
            className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3.5 rounded-xl shadow-lg transition text-xs flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>{signingIn ? 'جاري التحقق عبر Google...' : 'تسجيل الدخول المباشر بحساب Google (Super Admin / الفريق)'}</span>
          </button>

          <div className="bg-emerald-950/60 border border-emerald-500/40 p-3.5 rounded-2xl space-y-1.5">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs">
              <Crown className="w-4 h-4 shrink-0" />
              <span>حساب Super Admin المعتمد (صلاحيات كاملة):</span>
            </div>
            <p className="text-[11px] font-mono text-emerald-300 font-bold">
              mostafaelmourabea@gmail.com
            </p>
            <p className="text-[11px] text-slate-300 leading-relaxed font-mono">
              وفريق الصيادلة: <span className="text-emerald-300 font-bold">admin@bendaryph.com</span> وحتى{' '}
              <span className="text-emerald-300 font-bold">admin200@bendaryph.com</span>
            </p>
          </div>

          {loginError && (
            <div className="bg-red-500/20 border border-red-500/40 p-3 rounded-xl text-xs text-red-200">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                البريد الإلكتروني (Super Admin أو @bendaryph.com):
              </label>
              <input
                type="email"
                placeholder="mostafaelmourabea@gmail.com أو admin@bendaryph.com"
                value={loginInputEmail}
                onChange={(e) => setLoginInputEmail(e.target.value)}
                required
                className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-300 mb-1">
                رمز التحقق الداخلي:
              </label>
              <input
                type="password"
                value={loginPin}
                onChange={(e) => setLoginPin(e.target.value)}
                required
                className="w-full p-3 rounded-xl bg-slate-800 border border-slate-700 text-xs font-mono text-white"
              />
            </div>

            <button
              type="submit"
              className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-3.5 rounded-xl shadow-lg transition text-xs flex items-center justify-center gap-2"
            >
              <KeyRound className="w-4 h-4" />
              <span>دخول إلى لوحة الإدارة</span>
            </button>
          </form>

          <button
            type="button"
            onClick={onBackToStore}
            className="w-full text-center text-xs text-slate-400 hover:text-white pt-2 flex items-center justify-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5 rotate-180" />
            <span>العودة إلى متجر صيدليات البنداري الرئيسي</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col font-sans" dir="rtl">
      {/* Top Navbar */}
      <header className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex flex-wrap justify-between items-center gap-3">
        <div className="flex items-center gap-3">
          <BendaryLogo size="sm" showText={false} />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black text-white">بوابة الفريق — BenDa ChaT &amp; BenDa 12</h1>
              {activeSuperAdmin ? (
                <span className="bg-amber-400 text-slate-950 text-[10px] font-black px-2.5 py-0.5 rounded-full flex items-center gap-1">
                  <Crown className="w-3 h-3" />
                  <span>Super Admin (كافة الصلاحيات)</span>
                </span>
              ) : (
                <span className="bg-emerald-500/20 text-emerald-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                  فريق الصيادلة
                </span>
              )}
            </div>
            <p className="text-[11px] text-slate-400 font-mono">
              المستخدم: <span className="text-emerald-400 font-bold">{effectiveEmail}</span> • الخط الساخن: 01200400094
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={loadAll}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            title="تحديث البيانات"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="p-2 rounded-xl bg-slate-800 hover:bg-red-950 hover:text-red-400 text-slate-400 transition"
            title="تسجيل الخروج"
          >
            <LogOut className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={onBackToStore}
            className="bg-bendary-700 hover:bg-bendary-600 text-white text-xs font-bold px-4 py-2 rounded-xl transition flex items-center gap-1.5 shadow"
          >
            <ArrowLeft className="w-4 h-4 rotate-180" />
            <span>متجر وتطبيق المرضى</span>
          </button>
        </div>
      </header>

      {/* Main Operations Layout */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Sidebar */}
        <aside className="w-full md:w-64 bg-slate-950/70 border-b md:border-b-0 md:border-l border-slate-800 p-3 space-y-1 shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'overview' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>نظرة عامة والتشغيل</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('orders')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'orders' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <PackageCheck className="w-4 h-4 text-amber-400" />
              <span>إدارة وتحديث الطلبات</span>
            </div>
            <span className="bg-amber-500/20 text-amber-300 text-[10px] px-2 py-0.5 rounded-full font-mono">
              {ordersList.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('products')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'products' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span>الكتالوج (Mosta Pharm)</span>
            </div>
            <span className="bg-emerald-900/60 text-emerald-300 text-[10px] px-2 py-0.5 rounded-full font-mono">
              {catalogTotal.toLocaleString()}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'inbox' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Inbox className="w-4 h-4" />
              <span>محادثات BenDa ChaT</span>
            </div>
            {state && (
              <span className="bg-slate-800 text-slate-300 text-[10px] px-2 py-0.5 rounded-full">
                {state.conversations.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('channels')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'channels' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Radio className="w-4 h-4 text-sky-400" />
              <span>قنوات BenDa 12</span>
            </div>
            <span className="bg-sky-500/20 text-sky-300 text-[10px] px-2 py-0.5 rounded-full font-mono">
              {state?.channels.length || 12}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('team_accounts')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'team_accounts' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Users className="w-4 h-4 text-emerald-400" />
              <span>فريق العمل (200 بريد)</span>
            </div>
            <span className="bg-emerald-950 text-emerald-300 border border-emerald-500/40 text-[10px] px-2 py-0.5 rounded-full font-bold">
              200
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('payments')}
            className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'payments' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <CreditCard className="w-4 h-4" />
              <span>المدفوعات والإيصالات</span>
            </div>
            <span className="bg-amber-500/20 text-amber-300 text-[10px] px-1.5 py-0.5 rounded">
              {state?.payments.filter((p) => p.status === 'pending_verification').length || 0}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold transition text-right ${
              activeTab === 'settings' ? 'bg-bendary-700 text-white' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
            }`}
          >
            <Settings className="w-4 h-4" />
            <span>الترخيص والإعدادات</span>
          </button>
        </aside>

        {/* Main Content */}
        <main className="flex-1 p-4 md:p-6 overflow-y-auto">
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-6 max-w-6xl">
              <div>
                <h2 className="text-xl font-black text-white">لوحة تحكم BenDa ChaT &amp; BenDa 12</h2>
                <p className="text-xs text-slate-400">صيدليات البنداري • رعاية من القلب - 46 سنة</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-slate-800/60 border border-slate-700/80 p-4 rounded-2xl">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs text-slate-400 font-bold">المنتجات بالكتالوج</span>
                    <span className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400">
                      <FileSpreadsheet className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-black text-white tabular-nums">{catalogTotal.toLocaleString()}</div>
                  <span className="text-[10px] text-emerald-400 mt-1 block truncate">{catalogSource}</span>
                </div>

                <div className="bg-slate-800/60 border border-slate-700/80 p-4 rounded-2xl">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs text-slate-400 font-bold">الطلبات النشطة</span>
                    <span className="p-2 rounded-xl bg-amber-500/10 text-amber-400">
                      <PackageCheck className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-black text-white tabular-nums">{ordersList.length}</div>
                  <span className="text-[10px] text-slate-400 mt-1 block">متابعة حية مع العملاء</span>
                </div>

                <div className="bg-slate-800/60 border border-slate-700/80 p-4 rounded-2xl">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs text-slate-400 font-bold">قنوات BenDa 12</span>
                    <span className="p-2 rounded-xl bg-sky-500/10 text-sky-400">
                      <Radio className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-3xl font-black text-white tabular-nums">{state?.channels.length || 12} قناة</div>
                  <span className="text-[10px] text-sky-300 mt-1 block">واتساب • شات • صوت ذكي • QR</span>
                </div>

                <div className="bg-slate-800/60 border border-slate-700/80 p-4 rounded-2xl">
                  <div className="flex justify-between items-start mb-2">
                    <span className="text-xs text-slate-400 font-bold">ترخيص الصيدلية</span>
                    <span className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                      <FileCheck className="w-4 h-4" />
                    </span>
                  </div>
                  <div className="text-lg font-black text-white truncate">
                    {license ? `#${license.licenseNumber}` : 'بانتظار الرفع'}
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block truncate">
                    {license ? license.holderName : 'يمكن رفع الترخيص الجديد من الإعدادات'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* ORDERS TRACKING TAB */}
          {activeTab === 'orders' && (
            <div className="space-y-5 max-w-6xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="text-xl font-black text-white">إدارة ومتابعة الطلبات المباشرة</h2>
                  <p className="text-xs text-slate-400">
                    تحديث حالة كل طلب لينعكس فوراً في نافذة تتبع الطلبات لدى العميل
                  </p>
                </div>

                <input
                  type="text"
                  placeholder="ابحث برقم الطلب أو اسم العميل أو الهاتف..."
                  value={orderSearch}
                  onChange={(e) => setOrderSearch(e.target.value)}
                  className="w-full sm:w-80 p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                />
              </div>

              <div className="space-y-3">
                {filteredOrders.map((ord) => (
                  <div
                    key={ord.id}
                    className="p-4 bg-slate-800/70 border border-slate-700 rounded-2xl space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700 pb-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-black text-amber-300 text-sm">{ord.id}</span>
                          <span className="text-sm font-bold text-white">{ord.customerName}</span>
                          <span className="text-xs font-mono text-slate-400">{ord.customerPhone}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">
                          {ord.branchName} • {ord.address} ({ord.governorate})
                        </div>
                      </div>

                      <div className="text-left tabular-nums">
                        <div className="text-base font-black text-emerald-400">{ord.total.toFixed(2)} ج.م</div>
                        <div className="text-[10px] text-slate-400">
                          {new Date(ord.createdAt).toLocaleString('ar-EG')}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-slate-300">
                        {ord.items.map((it) => `${it.product.nameAr} (×${it.quantity})`).join(' • ')}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          ['received', 'pharmacy_review', 'preparing', 'out_for_delivery', 'delivered'] as Order['status'][]
                        ).map((st) => (
                          <button
                            key={st}
                            type="button"
                            disabled={orderUpdatingId === ord.id}
                            onClick={() => handleOrderStatusChange(ord.id, st)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition ${
                              ord.status === st
                                ? 'bg-emerald-600 text-white shadow'
                                : 'bg-slate-900 text-slate-300 hover:bg-slate-700 border border-slate-700'
                            }`}
                          >
                            {ORDER_STATUS_LABELS[st]}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PRODUCTS & CATALOG TAB */}
          {activeTab === 'products' && (
            <div className="space-y-5 max-w-6xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="text-xl font-black text-white flex items-center gap-2">
                    <FileSpreadsheet className="w-6 h-6 text-emerald-400" />
                    <span>إدارة الكتالوج ({catalogTotal.toLocaleString()} منتج)</span>
                  </h2>
                  <p className="text-xs text-slate-400">
                    رفع ملفات Mosta_Pharm_Full_Products_Catalog (.json / .csv / .xlsx) وتحديث الأسعار
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleLoadFullMostaPharm}
                    className="bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-black px-3.5 py-2.5 rounded-xl transition flex items-center gap-1.5 shadow"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>تفعيل كتالوج Mosta Pharm (22,258)</span>
                  </button>

                  <label className="bg-bendary-700 hover:bg-bendary-600 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-2 cursor-pointer shadow">
                    <FileUp className="w-4 h-4" />
                    <span>رفع JSON / CSV / Excel</span>
                    <input
                      type="file"
                      accept=".json,.xlsx,.xls,.csv"
                      onChange={handleImportCatalogFile}
                      className="hidden"
                    />
                  </label>

                  <button
                    type="button"
                    onClick={handleExportExcel}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-2 shadow"
                  >
                    <FileDown className="w-4 h-4" />
                    <span>تصدير Excel</span>
                  </button>
                </div>
              </div>

              {importStatus && (
                <div className="p-3 bg-emerald-950/80 border border-emerald-500/50 rounded-2xl text-xs text-emerald-200 flex items-center justify-between">
                  <span>{importStatus}</span>
                  <button type="button" onClick={() => setImportStatus('')} className="text-slate-400 hover:text-white">
                    ✕
                  </button>
                </div>
              )}

              <div className="flex flex-wrap justify-between items-center gap-3">
                <input
                  type="text"
                  placeholder="ابحث باسم الدواء أو SKU أو الباركود..."
                  value={searchProduct}
                  onChange={(e) => {
                    setSearchProduct(e.target.value);
                    setCatalogPage(1);
                  }}
                  className="w-full sm:w-96 p-2.5 rounded-xl bg-slate-800 border border-slate-700 text-xs text-white"
                />
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <button
                    type="button"
                    disabled={catalogPage <= 1}
                    onClick={() => setCatalogPage((p) => Math.max(1, p - 1))}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 disabled:opacity-40 text-white"
                  >
                    السابق
                  </button>
                  <span className="font-mono tabular-nums">
                    صفحة {catalogPage} من {catalogTotalPages}
                  </span>
                  <button
                    type="button"
                    disabled={catalogPage >= catalogTotalPages}
                    onClick={() => setCatalogPage((p) => Math.min(catalogTotalPages, p + 1))}
                    className="px-3 py-1.5 rounded-lg bg-slate-800 disabled:opacity-40 text-white"
                  >
                    التالي
                  </button>
                </div>
              </div>

              <div className="bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden shadow">
                <div className="overflow-x-auto">
                  <table className="w-full text-right text-xs">
                    <thead className="bg-slate-900 text-slate-400 font-bold border-b border-slate-800 text-[11px]">
                      <tr>
                        <th className="p-3">SKU</th>
                        <th className="p-3">اسم الدواء</th>
                        <th className="p-3">التصنيف</th>
                        <th className="p-3">الوحدة</th>
                        <th className="p-3">السعر (ج.م)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60 font-medium">
                      {productsList.map((prod) => (
                        <tr key={prod.id} className="hover:bg-slate-900/60 transition">
                          <td className="p-3 font-mono text-emerald-400 text-[11px]">{prod.sku}</td>
                          <td className="p-3">
                            <div className="font-bold text-white">{prod.nameAr}</div>
                            <div className="text-[10px] text-slate-400 font-sans">{prod.nameEn}</div>
                          </td>
                          <td className="p-3">
                            <span className="bg-slate-800 text-slate-300 px-2 py-0.5 rounded text-[10px]">
                              {prod.category}
                            </span>
                          </td>
                          <td className="p-3 text-slate-300 text-[11px]">{prod.unit || prod.dosageForm}</td>
                          <td className="p-3 font-black text-amber-300 tabular-nums">{prod.price.toFixed(2)} ج.م</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* INBOX */}
          {activeTab === 'inbox' && (
            <div className="h-[720px] bg-slate-950 border border-slate-800 rounded-3xl overflow-hidden flex flex-col md:flex-row">
              <div className="w-full md:w-80 border-b md:border-b-0 md:border-l border-slate-800 flex flex-col">
                <div className="p-3 border-b border-slate-800 text-xs font-bold text-slate-300 flex justify-between items-center">
                  <span>محادثات BenDa ChaT ({state?.conversations.length})</span>
                  <span className="text-[10px] text-emerald-400">مباشر</span>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-slate-800/60">
                  {state?.conversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSelectedConvId(conv.id)}
                      className={`w-full p-3.5 text-right transition flex flex-col gap-1 ${
                        selectedConvId === conv.id ? 'bg-slate-800/90 border-r-4 border-bendary-500' : 'hover:bg-slate-900'
                      }`}
                    >
                      <div className="flex justify-between items-center">
                        <span className="font-bold text-xs text-white truncate">{conv.customer}</span>
                        <span className="text-[9px] bg-slate-800 text-slate-300 px-1.5 py-0.5 rounded font-mono uppercase">
                          {conv.channel}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{conv.lastMessageSnippet}</p>
                      <div className="flex justify-between items-center text-[10px] pt-1">
                        <span className={conv.assignee ? 'text-emerald-400' : 'text-amber-400'}>
                          {conv.assignee ? `المسؤول: ${conv.assignee.split(' ')[0]}` : 'غير معين'}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 flex flex-col bg-slate-900">
                {selectedConv ? (
                  <>
                    <div className="p-3.5 border-b border-slate-800 flex justify-between items-center bg-slate-950">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-black text-sm text-white">{selectedConv.customer}</h3>
                          <span className="text-[10px] bg-emerald-900/60 text-emerald-300 px-2 py-0.5 rounded-full font-mono">
                            {selectedConv.customerPhone || 'عميل'}
                          </span>
                        </div>
                        <span className="text-[10px] text-slate-400">
                          القناة: {selectedConv.channel} • الحالة: {selectedConv.status}
                        </span>
                      </div>

                      {selectedConv.lockedBy ? (
                        <span className="text-xs bg-amber-500/20 text-amber-300 px-2.5 py-1 rounded-xl flex items-center gap-1">
                          <Lock className="w-3.5 h-3.5" />
                          <span>مملوكة لـ {selectedConv.assignee}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleClaim(selectedConv.id)}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition flex items-center gap-1"
                        >
                          <Unlock className="w-3.5 h-3.5" />
                          <span>استلام المحادثة</span>
                        </button>
                      )}
                    </div>

                    <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-900/70">
                      {selectedConv.messages.map((m) => (
                        <div
                          key={m.id}
                          className={`flex flex-col ${m.direction === 'outbound' ? 'items-end' : 'items-start'}`}
                        >
                          <div className="text-[10px] text-slate-400 mb-1 px-1">
                            <span>{m.sender}</span> •{' '}
                            <span>{new Date(m.at).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}</span>
                          </div>
                          <div
                            className={`max-w-[80%] p-3 rounded-2xl text-xs leading-relaxed ${
                              m.direction === 'outbound'
                                ? 'bg-bendary-700 text-white rounded-tr-none'
                                : 'bg-slate-800 text-slate-100 rounded-tl-none border border-slate-700'
                            }`}
                          >
                            {m.text}
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
                      <input
                        type="text"
                        placeholder="اكتب رد الصيدلي عبر BenDa ChaT..."
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleSendReply()}
                        className="flex-1 p-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={handleSendReply}
                        className="bg-bendary-600 hover:bg-bendary-700 text-white font-bold px-4 rounded-xl text-xs flex items-center gap-1.5 transition"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>إرسال</span>
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="flex-1 flex items-center justify-center text-slate-500 text-xs">
                    اختر محادثة لعرض التفاصيل
                  </div>
                )}
              </div>
            </div>
          )}

          {/* BENDA 12 CHANNELS TAB */}
          {activeTab === 'channels' && (
            <div className="space-y-4 max-w-5xl">
              <div>
                <h2 className="text-xl font-black text-white">إدارة قنوات BenDa ChaT &amp; BenDa 12 (12 قناة)</h2>
                <p className="text-xs text-slate-400">
                  تفعيل أو تعطيل أي من قنوات BenDa 12 ومراقبة مسارات Edge Functions المتصلة
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {state?.channels.map((ch) => (
                  <div
                    key={ch.id}
                    className="p-4 bg-slate-800/70 border border-slate-700 rounded-2xl flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] bg-amber-400 text-slate-950 font-black px-1.5 py-0.5 rounded">
                          #{ch.channelNumber || 1}
                        </span>
                        <h4 className="font-bold text-sm text-white truncate">{ch.name}</h4>
                      </div>
                      <span className="text-[11px] text-slate-400 block mt-1 truncate">{ch.descriptionAr}</span>
                      <span className="text-[10px] text-emerald-400 font-mono mt-0.5 block truncate">
                        {ch.edgeFunction || ch.accountHandle}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleToggleChannel(ch.id)}
                      className={`w-12 h-6 rounded-full transition-colors relative shrink-0 ${
                        ch.enabled ? 'bg-emerald-600' : 'bg-slate-700'
                      }`}
                      aria-label={`تبديل ${ch.name}`}
                    >
                      <span
                        className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                          ch.enabled ? 'right-1' : 'right-7'
                        }`}
                      />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="space-y-4 max-w-5xl">
              <div>
                <h2 className="text-xl font-black text-white">إدارة إيصالات الدفع والتحويلات</h2>
                <p className="text-xs text-slate-400">تحويلات فودافون كاش، إنستاباي، والتحقق البنكي</p>
              </div>

              <div className="space-y-3">
                {state?.payments.map((p) => (
                  <div
                    key={p.id}
                    className="p-4 bg-slate-800/70 border border-slate-700 rounded-2xl flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs text-emerald-400 font-bold">{p.id}</span>
                        <span className="text-sm font-bold text-white">{p.company}</span>
                      </div>
                      <div className="text-xs text-slate-400 mt-1">
                        الطريقة: <strong className="text-slate-200">{p.method}</strong> • المرجع:{' '}
                        <span className="font-mono text-slate-300">{p.reference}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-bold ${
                          p.status === 'approved'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : p.status === 'rejected'
                            ? 'bg-red-500/20 text-red-300'
                            : 'bg-amber-500/20 text-amber-300'
                        }`}
                      >
                        {p.status === 'approved' ? 'معتمد' : p.status === 'rejected' ? 'مرفوض' : 'بانتظار التحقق'}
                      </span>

                      {p.status === 'pending_verification' && (
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => handlePaymentAction(p.id, 'approve')}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition"
                          >
                            اعتماد الإيصال
                          </button>
                          <button
                            type="button"
                            onClick={() => handlePaymentAction(p.id, 'reject')}
                            className="bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-3 py-1.5 rounded-xl transition"
                          >
                            رفض
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TEAM ACCOUNTS */}
          {activeTab === 'team_accounts' && (
            <div className="space-y-6 max-w-5xl">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
                <div>
                  <h2 className="text-xl font-black text-white">سجل الـ 200 بريد إلكتروني لفريق العمل</h2>
                  <p className="text-xs text-slate-400 mt-1">
                    مربوطة بمنظومة BenDa ChaT &amp; BenDa 12: من admin@bendaryph.com وحتى admin200@bendaryph.com
                  </p>
                </div>
                <div className="bg-slate-800 p-2.5 rounded-2xl border border-slate-700 text-xs font-mono text-emerald-400 flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>200 / 200 حساب مصرح به</span>
                </div>
              </div>

              {/* Super Admin Authority Banner */}
              <div className="bg-amber-400/10 border border-amber-400/40 p-4 rounded-2xl space-y-2">
                <div className="flex items-center gap-2 text-amber-300 font-black text-sm">
                  <Crown className="w-4 h-4" />
                  <span>حسابات Super Admin (صلاحيات كاملة للتعديل والإدارة والكتالوج والترخيص)</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {SUPER_ADMIN_EMAILS.map((sa) => (
                    <span
                      key={sa}
                      className="bg-slate-900 border border-amber-400/40 text-amber-300 font-mono text-xs font-bold px-3 py-1.5 rounded-xl"
                    >
                      {sa}
                    </span>
                  ))}
                </div>
              </div>

              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-3">
                <h3 className="font-bold text-sm text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>فحص صلاحية البريد الإلكتروني:</span>
                </h3>
                <div className="flex gap-2">
                  <input
                    type="email"
                    placeholder="admin75@bendaryph.com"
                    value={testEmailInput}
                    onChange={(e) => {
                      setTestEmailInput(e.target.value);
                      setTestEmailResult(null);
                    }}
                    className="flex-1 p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => testEmailInput.trim() && setTestEmailResult(isApprovedTeamEmail(testEmailInput))}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold px-4 rounded-xl text-xs transition"
                  >
                    فحص الصلاحية
                  </button>
                </div>

                {testEmailResult !== null && (
                  <div
                    className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${
                      testEmailResult
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                        : 'bg-red-500/20 text-red-300 border border-red-500/40'
                    }`}
                  >
                    {testEmailResult ? <Check className="w-4 h-4" /> : <X className="w-4 h-4" />}
                    <span>
                      {testEmailResult
                        ? `البريد (${testEmailInput}) معتمد ضمن فريق صيدليات البنداري.`
                        : `البريد (${testEmailInput}) خارج النطاق المصرح به.`}
                    </span>
                  </div>
                )}
              </div>

              <div className="bg-slate-800/60 p-4 rounded-2xl border border-slate-700 space-y-3">
                <div className="flex justify-between items-center gap-2">
                  <h3 className="font-bold text-sm text-white">قائمة الحسابات الموزعة على الفروع الـ 11</h3>
                  <div className="relative w-60">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="بحث بالرقم أو البريد..."
                      value={teamEmailSearch}
                      onChange={(e) => setTeamEmailSearch(e.target.value)}
                      className="w-full pl-3 pr-8 py-1.5 rounded-xl bg-slate-900 border border-slate-700 text-xs text-white"
                    />
                  </div>
                </div>

                <div className="max-h-96 overflow-y-auto space-y-1.5 pr-1">
                  {Array.from({ length: 200 }, (_, i) => {
                    const num = i + 1;
                    const email = `admin${num}@bendaryph.com`;
                    if (teamEmailSearch && !email.includes(teamEmailSearch)) return null;
                    return (
                      <div
                        key={email}
                        className="p-2.5 bg-slate-900/80 border border-slate-800 rounded-xl flex items-center justify-between text-xs"
                      >
                        <span className="font-mono text-slate-200 font-bold">{email}</span>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthEmail(email);
                            localStorage.setItem('bendary_team_auth_email', email);
                          }}
                          className="text-[10px] bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg"
                        >
                          تبديل
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* SETTINGS & NEW LICENSE UPLOAD */}
          {activeTab === 'settings' && (
            <div className="space-y-5 max-w-3xl">
              <div>
                <h2 className="text-xl font-black text-white">إعدادات المنظومة وترخيص الصيدلية الجديد</h2>
                <p className="text-xs text-slate-400">توثيق ترخيص الصيدلية الجديد وإدارة BenDa ChaT &amp; BenDa 12</p>
              </div>

              <form
                onSubmit={handleQuickLicenseSave}
                className="p-5 bg-slate-800/60 border border-slate-700 rounded-3xl space-y-4 text-xs"
              >
                <div className="flex items-center justify-between">
                  <h3 className="font-black text-sm text-amber-300">رفع ترخيص الصيدلية الجديد</h3>
                  {license && (
                    <span className="text-emerald-400 font-mono font-bold">الحالي: #{license.licenseNumber}</span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    placeholder="رقم الترخيص الجديد..."
                    value={licNumber}
                    onChange={(e) => setLicNumber(e.target.value)}
                    className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white font-mono"
                  />
                  <input
                    type="text"
                    required
                    placeholder="اسم الصيدلي / المالك..."
                    value={licHolder}
                    onChange={(e) => setLicHolder(e.target.value)}
                    className="p-2.5 rounded-xl bg-slate-900 border border-slate-700 text-white"
                  />
                </div>

                <label className="block border-2 border-dashed border-slate-700 hover:border-emerald-500 rounded-2xl p-4 text-center cursor-pointer bg-slate-900/60">
                  <span className="font-bold text-slate-300">
                    {licFileName ? `الملف: ${licFileName}` : 'اختر صورة أو PDF لترخيص الصيدلية الجديد'}
                  </span>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      setLicFileName(f.name);
                      const r = new FileReader();
                      r.onload = () => typeof r.result === 'string' && setLicPreview(r.result);
                      r.readAsDataURL(f);
                    }}
                    className="hidden"
                  />
                </label>

                {licNotice && <div className="text-emerald-400 font-bold">{licNotice}</div>}

                <div className="flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={!licNumber.trim() || !licHolder.trim() || !licPreview}
                    className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-700 text-white font-black px-5 py-2.5 rounded-xl transition"
                  >
                    حفظ الترخيص الجديد
                  </button>
                  {license && (
                    <button
                      type="button"
                      onClick={clearLicense}
                      className="bg-red-500/20 hover:bg-red-500/30 text-red-300 border border-red-500/40 font-bold px-4 py-2.5 rounded-xl transition flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>إزالة الترخيص الحالي</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}
        </main>
      </div>

      <footer className="bg-slate-950 border-t border-slate-800 p-3 text-center text-[10px] text-slate-400">
        <div className="font-bold text-slate-300">
          صيدليات البنداري • رعاية من القلب - 46 سنة • BenDa ChaT &amp; BenDa 12
        </div>
        <div className="text-slate-500 mt-0.5">الخط الساخن: 01200400094 • 11 فرع معتمد</div>
      </footer>
    </div>
  );
};
