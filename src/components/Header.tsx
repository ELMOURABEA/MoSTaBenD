import React, { useState } from 'react';
import {
  PhoneCall, Search, Upload, ShoppingCart,
  ShieldCheck, MapPin, PackageCheck, MessageSquare,
  Menu, X, Heart, Users, Moon, Sun, Pill, BookOpen,
  FileCheck, FileSpreadsheet, Radio, LogIn, LogOut, Crown
} from 'lucide-react';
import { Product } from '../types/pharmacy';
import { BendaryLogo } from './BendaryLogo';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/AuthContext';
import { useLicense } from '../context/LicenseContext';

interface HeaderProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  cartCount: number;
  catalogTotal: number;
  onOpenCart: () => void;
  onOpenPrescription: () => void;
  onOpenInsurance: () => void;
  onOpenOrderTracker: () => void;
  onOpenBranches: () => void;
  onOpenChat: () => void;
  onOpenBenDa12: () => void;
  onOpenCatalogUpload: () => void;
  onOpenTeamPortal: () => void;
  onOpenDrugDictionary: () => void;
  onOpenMedicalEncyclopedia: () => void;
  onOpenLegalPolicies: (tab?: 'eda_agreement' | 'privacy' | 'terms' | 'refund' | 'about') => void;
  products: Product[];
  onSelectProduct: (product: Product) => void;
}

export const Header: React.FC<HeaderProps> = ({
  searchTerm,
  setSearchTerm,
  cartCount,
  catalogTotal,
  onOpenCart,
  onOpenPrescription,
  onOpenInsurance,
  onOpenOrderTracker,
  onOpenBranches,
  onOpenChat,
  onOpenBenDa12,
  onOpenCatalogUpload,
  onOpenTeamPortal,
  onOpenDrugDictionary,
  onOpenMedicalEncyclopedia,
  onOpenLegalPolicies,
  products,
  onSelectProduct
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showSearchDropdown, setShowSearchDropdown] = useState(false);
  const { theme, toggleTheme } = useTheme();
  const { user, isStaff, isSuperAdmin, signingIn, signIn, signOut } = useAuth();
  const { license } = useLicense();

  const matchedProducts =
    searchTerm.trim().length > 1
      ? products
          .filter(
            (p) =>
              p.nameAr.toLowerCase().includes(searchTerm.toLowerCase()) ||
              p.nameEn.toLowerCase().includes(searchTerm.toLowerCase()) ||
              p.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
              p.activeIngredient.toLowerCase().includes(searchTerm.toLowerCase())
          )
          .slice(0, 6)
      : [];

  return (
    <>
      {/* Top Banner: رعاية من القلب - 46 سنة & الخط الساخن 01200400094 */}
      <div className="bg-gradient-to-r from-bendary-950 via-bendary-900 to-red-950 text-white py-1.5 px-3 sm:px-4 shadow-md border-b border-red-700/60 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex justify-between items-center gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="flex items-center gap-1.5 bg-red-700/90 text-white px-2.5 sm:px-3.5 py-1 rounded-full font-black text-[11px] sm:text-xs shadow border border-red-400/40 shrink-0 whitespace-nowrap">
              <Heart className="w-3.5 h-3.5 fill-white text-white" />
              <span>رعاية من القلب - 46 سنة</span>
            </span>

            {isStaff ? (
              <button
                type="button"
                onClick={() => onOpenLegalPolicies('eda_agreement')}
                className="hidden lg:inline text-amber-300 hover:text-amber-200 text-xs font-bold truncate transition"
              >
                {license
                  ? `ترخيص رقم ${license.licenseNumber} • إدارة الترخيص (للفريق)`
                  : 'إدارة الفريق • اضغط لرفع ترخيص الصيدلية الجديد'}
              </button>
            ) : (
              <span className="hidden lg:inline text-slate-200 text-xs font-semibold truncate">
                {license
                  ? `صيدليات البنداري • ترخيص رقم ${license.licenseNumber} • خدمة 24 ساعة`
                  : 'صيدليات البنداري • خدمة صيدلانية 24 ساعة • 11 فرع معتمد'}
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <a
              href="tel:01200400094"
              className="flex items-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-bendary-950 px-2.5 sm:px-3.5 py-1 rounded-full font-black transition shadow whitespace-nowrap"
              title="اتصل بالخط الساخن المباشر 01200400094"
            >
              <PhoneCall className="w-3.5 h-3.5 shrink-0" />
              <span className="text-[10px] sm:text-xs font-bold hidden sm:inline">الخط الساخن:</span>
              <span className="font-mono text-xs sm:text-sm font-black tracking-wider tabular-nums">01200400094</span>
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              className="p-1.5 bg-slate-800/80 hover:bg-slate-700 rounded-full text-slate-200 transition"
              title="تغيير الوضع الليلي / النهاري"
              aria-label="تبديل المظهر"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-indigo-300" />}
            </button>

            <div className="hidden md:flex items-center gap-2.5 text-xs text-slate-200 whitespace-nowrap">
              <button
                type="button"
                onClick={onOpenBranches}
                className="flex items-center gap-1 hover:text-amber-300 transition text-[11px] font-bold"
              >
                <MapPin className="w-3.5 h-3.5 text-red-400" />
                <span>11 فرع</span>
              </button>

              <span className="text-slate-500">|</span>

              <button
                type="button"
                onClick={onOpenOrderTracker}
                className="flex items-center gap-1 hover:text-amber-300 transition text-[11px] font-bold"
              >
                <PackageCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>تتبع الطلب</span>
              </button>

              <span className="text-slate-500">|</span>

              {isStaff && (
                <>
                  <button
                    type="button"
                    onClick={onOpenTeamPortal}
                    className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-black transition ${
                      isSuperAdmin
                        ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                        : 'bg-emerald-600 text-white hover:bg-emerald-500'
                    }`}
                  >
                    {isSuperAdmin ? <Crown className="w-3 h-3" /> : <Users className="w-3 h-3" />}
                    <span>{isSuperAdmin ? 'Super Admin' : 'لوحة الفريق'}</span>
                  </button>
                  <span className="text-slate-500">|</span>
                </>
              )}

              {!isStaff && (
                <button
                  type="button"
                  onClick={onOpenTeamPortal}
                  className="text-slate-400 hover:text-slate-200 transition text-[10px] font-semibold flex items-center gap-1"
                  title="دخول فريق الصيادلة والإدارة"
                >
                  <Users className="w-3 h-3" />
                  <span>بوابة الفريق</span>
                </button>
              )}

              {user ? (
                <button
                  type="button"
                  onClick={signOut}
                  className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg text-[11px] font-bold transition"
                  title={`مسجل الدخول: ${user.email || user.displayName}`}
                >
                  <LogOut className="w-3 h-3 text-amber-300" />
                  <span className="max-w-[90px] truncate">{user.displayName || 'حسابي'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={signIn}
                  disabled={signingIn}
                  className="flex items-center gap-1 bg-white/10 hover:bg-white/20 px-2.5 py-1 rounded-lg text-[11px] font-bold transition"
                >
                  <LogIn className="w-3 h-3 text-emerald-300" />
                  <span>{signingIn ? 'جاري الدخول...' : 'دخول Google'}</span>
                </button>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-[41px] z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 py-2.5 flex items-center justify-between gap-3">
          <div
            className="cursor-pointer transition hover:opacity-95 shrink-0"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <BendaryLogo size="sm" className="sm:hidden" />
            <BendaryLogo size="md" className="hidden sm:flex" />
          </div>

          <div className="flex-1 max-w-xl mx-2 hidden md:block relative">
            <div className="relative flex items-center">
              <input
                type="text"
                placeholder={`ابحث في ${catalogTotal.toLocaleString()} دواء ومنتج بالاسم أو الباركود أو المادة الفعالة...`}
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setShowSearchDropdown(true);
                }}
                onFocus={() => setShowSearchDropdown(true)}
                className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-full py-2.5 pr-11 pl-20 text-xs sm:text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:border-bendary-600 dark:focus:border-bendary-500 transition-all shadow-inner"
              />
              <Search className="w-5 h-5 text-slate-400 absolute right-3.5 top-2.5" />

              <button
                type="button"
                onClick={() => setShowSearchDropdown(!showSearchDropdown)}
                className="absolute left-2 top-1.5 bg-bendary-600 hover:bg-bendary-700 text-white font-bold text-xs px-3 py-1.5 rounded-full transition shadow"
              >
                ابحث
              </button>
            </div>

            {showSearchDropdown && matchedProducts.length > 0 && (
              <div className="absolute top-full mt-1.5 right-0 left-0 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden z-50">
                <div className="p-2 bg-slate-50 dark:bg-slate-800 border-b border-slate-100 dark:border-slate-700 text-xs font-bold text-slate-500 dark:text-slate-400 flex justify-between items-center">
                  <span>منتجات متطابقة من الكتالوج:</span>
                  <button
                    type="button"
                    onClick={() => setShowSearchDropdown(false)}
                    className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    إغلاق ✕
                  </button>
                </div>
                {matchedProducts.map((prod) => (
                  <div
                    key={prod.id}
                    onClick={() => {
                      onSelectProduct(prod);
                      setShowSearchDropdown(false);
                    }}
                    className="p-3 hover:bg-bendary-50/60 dark:hover:bg-slate-800/80 cursor-pointer flex items-center justify-between border-b border-slate-100 dark:border-slate-800 last:border-0 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-2xl shrink-0">{prod.imageEmoji}</span>
                      <div className="min-w-0">
                        <div className="text-sm font-bold text-slate-800 dark:text-slate-100 truncate">{prod.nameAr}</div>
                        <div className="text-[11px] text-slate-400 font-sans truncate">
                          {prod.nameEn} • {prod.sku}
                        </div>
                      </div>
                    </div>
                    <div className="text-left shrink-0">
                      <div className="text-sm font-extrabold text-bendary-700 dark:text-bendary-400 tabular-nums">
                        {prod.price.toFixed(2)} ج.م
                      </div>
                      <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium">{prod.category}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenBenDa12}
              className="hidden lg:flex items-center gap-1.5 text-xs font-black text-slate-950 bg-amber-400 hover:bg-amber-300 px-3 py-2 rounded-xl shadow-sm transition whitespace-nowrap"
              title="منظومة BenDa ChaT & BenDa 12 (12 قناة تواصل)"
            >
              <Radio className="w-4 h-4" />
              <span>BenDa 12</span>
            </button>

            {/* Staff / Super Admin only: Catalog Upload */}
            {isStaff && (
              <button
                type="button"
                onClick={onOpenCatalogUpload}
                className="hidden xl:flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200 hover:text-emerald-600 bg-slate-100 dark:bg-slate-800 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 transition whitespace-nowrap"
                title="رفع وتحديث كتالوج المنتجات (للفريق)"
              >
                <FileSpreadsheet className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>رفع الكتالوج</span>
              </button>
            )}

            <button
              type="button"
              onClick={onOpenPrescription}
              className="hidden md:flex items-center gap-1.5 text-xs font-bold text-white bg-bendary-600 hover:bg-bendary-700 px-3.5 py-2 rounded-xl shadow-sm transition whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>ارفع الروشتة</span>
            </button>

            <button
              type="button"
              onClick={onOpenChat}
              className="hidden md:flex items-center gap-1.5 text-xs font-bold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 px-3 py-2 rounded-xl border border-emerald-200 dark:border-emerald-800 shadow-sm transition whitespace-nowrap"
            >
              <MessageSquare className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
              <span>BenDa ChaT</span>
            </button>

            <button
              type="button"
              onClick={onOpenCart}
              className="relative p-2.5 bg-slate-100 dark:bg-slate-800 rounded-full hover:bg-bendary-50 text-slate-700 dark:text-slate-200 hover:text-bendary-600 transition"
              aria-label="سلة المشتريات"
            >
              <ShoppingCart className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-bendary-600 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white dark:border-slate-900 shadow tabular-nums">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 bg-slate-100 dark:bg-slate-800 rounded-xl hover:bg-slate-200 text-slate-700 dark:text-slate-200 transition md:hidden"
              aria-label="القائمة"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Quick Action Strip (Catalog Upload & License Upload hidden from customer UI — Staff / Super Admin only!) */}
        <div className="bg-amber-50/70 dark:bg-slate-900 border-t border-b border-amber-200/50 dark:border-slate-800 py-2 px-4 overflow-x-auto">
          <div className="max-w-7xl mx-auto flex items-center gap-2 text-xs whitespace-nowrap">
            <span className="text-slate-500 dark:text-slate-400 text-[11px] font-bold">خدمات سريعة:</span>

            <button
              type="button"
              onClick={onOpenOrderTracker}
              className="bg-white dark:bg-slate-800 text-emerald-700 dark:text-emerald-400 px-3 py-1 rounded-lg border border-emerald-200 dark:border-slate-700 font-bold hover:bg-emerald-50 flex items-center gap-1"
            >
              <PackageCheck className="w-3.5 h-3.5" />
              <span>تتبع الطلبات المباشر</span>
            </button>

            <button
              type="button"
              onClick={onOpenBenDa12}
              className="bg-white dark:bg-slate-800 text-bendary-700 dark:text-bendary-400 px-3 py-1 rounded-lg border border-bendary-200 dark:border-slate-700 font-bold hover:bg-bendary-50 flex items-center gap-1"
            >
              <Radio className="w-3.5 h-3.5" />
              <span>مشروع BenDa ChaT (BenDa 12)</span>
            </button>

            <button
              type="button"
              onClick={onOpenPrescription}
              className="bg-white dark:bg-slate-800 text-red-700 dark:text-red-400 px-3 py-1 rounded-lg border border-red-200 dark:border-slate-700 font-bold hover:bg-red-50 flex items-center gap-1"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>طلب روشتة فورية</span>
            </button>

            <button
              type="button"
              onClick={onOpenDrugDictionary}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold hover:bg-slate-100 flex items-center gap-1"
            >
              <Pill className="w-3.5 h-3.5 text-bendary-600" />
              <span>بنك الأدوية</span>
            </button>

            <button
              type="button"
              onClick={onOpenMedicalEncyclopedia}
              className="bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 font-bold hover:bg-slate-100 flex items-center gap-1"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-600" />
              <span>الموسوعة الطبية</span>
            </button>

            {/* Staff / Super Admin ONLY buttons */}
            {isStaff && (
              <>
                <button
                  type="button"
                  onClick={onOpenCatalogUpload}
                  className="bg-emerald-600 text-white px-3 py-1 rounded-lg font-bold hover:bg-emerald-700 flex items-center gap-1"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>رفع كتالوج المنتجات ({catalogTotal.toLocaleString()})</span>
                </button>

                <button
                  type="button"
                  onClick={() => onOpenLegalPolicies('eda_agreement')}
                  className="bg-amber-400 text-slate-950 px-3 py-1 rounded-lg font-black hover:bg-amber-300 flex items-center gap-1"
                >
                  <FileCheck className="w-3.5 h-3.5" />
                  <span>{license ? `ترخيص #${license.licenseNumber}` : 'رفع ترخيص الصيدلية'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Mobile Search Input */}
        <div className="px-4 py-2 md:hidden bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
          <div className="relative flex items-center">
            <input
              type="text"
              placeholder="ابحث عن دواء أو باركود أو مادة فعالة..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-full py-2 pr-9 pl-14 text-xs dark:text-slate-100 focus:outline-none focus:border-bendary-600"
            />
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <button
              type="button"
              onClick={() => setSearchTerm(searchTerm)}
              className="absolute left-1.5 top-1 bg-bendary-600 text-white font-bold text-[10px] px-2.5 py-1 rounded-full"
            >
              ابحث
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 text-white px-4 py-3 space-y-2 text-sm border-t border-slate-800">
            <a
              href="tel:01200400094"
              className="w-full flex items-center justify-between py-2.5 px-3 bg-amber-400 text-bendary-950 rounded-xl font-black text-xs"
            >
              <span className="flex items-center gap-1.5">
                <PhoneCall className="w-4 h-4" />
                <span>الخط الساخن المباشر</span>
              </span>
              <span className="font-mono text-sm">01200400094</span>
            </a>

            <button
              type="button"
              onClick={() => {
                onOpenOrderTracker();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-emerald-300 text-xs font-bold"
            >
              <PackageCheck className="w-4 h-4" /> تتبع الطلبات
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenBenDa12();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-amber-300 text-xs font-bold"
            >
              <Radio className="w-4 h-4" /> مشروع BenDa ChaT (BenDa 12)
            </button>

            {/* Staff / Super Admin ONLY */}
            {isStaff && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onOpenCatalogUpload();
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-emerald-400 text-xs font-bold"
                >
                  <FileSpreadsheet className="w-4 h-4" /> رفع كتالوج المنتجات (للفريق)
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onOpenLegalPolicies('eda_agreement');
                    setMobileMenuOpen(false);
                  }}
                  className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-amber-400 text-xs font-bold"
                >
                  <FileCheck className="w-4 h-4" /> {license ? `ترخيص #${license.licenseNumber}` : 'رفع ترخيص الصيدلية الجديد'}
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => {
                onOpenPrescription();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-xs"
            >
              <Upload className="w-4 h-4 text-bendary-400" /> اطلب بروشتة فورية
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenInsurance();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-xs"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> تعاقدات التأمين الطبي
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenBranches();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-xs"
            >
              <MapPin className="w-4 h-4 text-red-400" /> فروع صيدليات البنداري الـ 11
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenChat();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-emerald-300 font-bold text-xs"
            >
              <MessageSquare className="w-4 h-4" /> محادثة BenDa ChaT المباشرة
            </button>

            <button
              type="button"
              onClick={() => {
                user ? signOut() : signIn();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 border-b border-slate-800 text-right text-slate-200 text-xs"
            >
              <LogIn className="w-4 h-4 text-amber-300" /> {user ? `خروج (${user.displayName || user.email})` : 'تسجيل الدخول بحساب Google'}
            </button>

            <button
              type="button"
              onClick={() => {
                onOpenTeamPortal();
                setMobileMenuOpen(false);
              }}
              className="w-full flex items-center gap-2 py-2 text-right text-slate-400 hover:text-white text-xs"
            >
              <Users className="w-4 h-4 text-emerald-400" />{' '}
              {isSuperAdmin ? 'لوحة Super Admin (صلاحيات كاملة)' : 'بوابة الفريق (دخول الموظفين)'}
            </button>
          </div>
        )}
      </header>
    </>
  );
};
