import React, { useEffect, useState } from 'react';
import {
  X, ShieldCheck, FileText, Lock, RefreshCcw, Info,
  CheckCircle2, Printer, Award, Upload, Trash2, FileCheck
} from 'lucide-react';
import { useLicense } from '../context/LicenseContext';
import { useAuth } from '../context/AuthContext';

interface LegalPoliciesModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'eda_agreement' | 'privacy' | 'terms' | 'refund' | 'about';
}

export const LegalPoliciesModal: React.FC<LegalPoliciesModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'eda_agreement'
}) => {
  const [activeTab, setActiveTab] = useState<'eda_agreement' | 'privacy' | 'terms' | 'refund' | 'about'>(initialTab);
  const { license, saveLicense, clearLicense } = useLicense();
  const { isStaff } = useAuth();

  useEffect(() => {
    if (isOpen && initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // New License Upload State (Staff / Super Admin only)
  const [licenseNumber, setLicenseNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [authorityName, setAuthorityName] = useState('هيئة الدواء المصرية (EDA)');
  const [governorate, setGovernorate] = useState('الغربية / الجيزة');
  const [previewDataUrl, setPreviewDataUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [licenseSavedToast, setLicenseSavedToast] = useState(false);

  // Interactive Patient Agreement Verification State
  const [patientName, setPatientName] = useState('');
  const [patientPhone, setPatientPhone] = useState('');
  const [agreedToEdaRules, setAgreedToEdaRules] = useState(false);
  const [agreedToDataStorage, setAgreedToDataStorage] = useState(false);
  const [isSigned, setIsSigned] = useState(false);
  const [signedDate, setSignedDate] = useState<string | null>(null);
  const [consentRef] = useState(() => `EDA-CONSENT-BND-${Math.floor(Math.random() * 89999 + 10000)}`);

  if (!isOpen) return null;

  const handleLicenseFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveNewLicense = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isStaff || !licenseNumber.trim() || !holderName.trim() || !previewDataUrl) return;
    await saveLicense({
      licenseNumber: licenseNumber.trim(),
      holderName: holderName.trim(),
      authorityName: authorityName.trim(),
      governorate: governorate.trim(),
      imageDataUrl: previewDataUrl,
      fileName: fileName || 'new-pharmacy-license',
      uploadedAt: new Date().toISOString()
    });
    setLicenseSavedToast(true);
    setTimeout(() => setLicenseSavedToast(false), 3500);
  };

  const handleSignAgreement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!patientName || !patientPhone || !agreedToEdaRules || !agreedToDataStorage) return;
    setSignedDate(new Date().toLocaleString('ar-EG'));
    setIsSigned(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/75 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden border border-slate-200 dark:border-slate-800"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Header */}
        <div className="p-3.5 sm:p-5 bg-gradient-to-r from-slate-950 via-bendary-950 to-slate-950 text-white flex items-center justify-between gap-3 border-b border-red-900/50 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shadow-lg font-black shrink-0">
              <ShieldCheck className="w-5 h-5 sm:w-6 sm:h-6" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <h2 className="text-sm sm:text-lg font-black tracking-wide truncate">
                  {isStaff ? 'المركز القانوني وإدارة ترخيص الصيدلية' : 'المركز القانوني والاعتماد الدوائي'}
                </h2>
                <span className="bg-amber-400/20 text-amber-300 text-[9px] sm:text-[10px] px-2 py-0.5 rounded-full border border-amber-400/30 whitespace-nowrap">
                  {license
                    ? `ترخيص رقم ${license.licenseNumber}`
                    : isStaff
                    ? 'بانتظار رفع الترخيص الجديد'
                    : 'صيدليات البنداري المعتمدة'}
                </span>
              </div>
              <p className="text-[10px] sm:text-xs text-slate-300 truncate">
                {isStaff
                  ? 'رفع وتوثيق ترخيص الصيدلية الجديد، إقرار حماية البيانات، والسياسات المعتمدة'
                  : 'ضوابط هيئة الدواء المصرية، إقرار حماية البيانات، والسياسات المعتمدة'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition shrink-0"
            aria-label="إغلاق"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex bg-slate-100 dark:bg-slate-800 border-b border-slate-200 dark:border-slate-700 overflow-x-auto text-xs font-bold whitespace-nowrap px-3 py-2 gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('eda_agreement')}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'eda_agreement'
                ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Award className="w-4 h-4 text-amber-800 dark:text-amber-400" />
            <span>{isStaff ? 'ترخيص الصيدلية وإقرار الموافقة' : 'هيئة الدواء وإقرار الموافقة'}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('privacy')}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'privacy'
                ? 'bg-bendary-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Lock className="w-4 h-4" />
            <span>سياسة الخصوصية</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('terms')}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'terms'
                ? 'bg-bendary-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>الشروط والأحكام</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('refund')}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'refund'
                ? 'bg-bendary-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <RefreshCcw className="w-4 h-4" />
            <span>سياسة التوصيل والإرجاع</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('about')}
            className={`px-3.5 py-2 rounded-xl transition flex items-center gap-1.5 ${
              activeTab === 'about'
                ? 'bg-bendary-600 text-white shadow-md'
                : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
            }`}
          >
            <Info className="w-4 h-4" />
            <span>عن صيدليات البنداري</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-white dark:bg-slate-900">
          {activeTab === 'eda_agreement' && (
            <div className="space-y-6">
              {/* Show uploaded license (read-only for customers; manageable for staff) */}
              {license ? (
                <div className="bg-emerald-50/70 dark:bg-emerald-950/30 p-4 rounded-3xl border border-emerald-200 dark:border-emerald-800 flex flex-col sm:flex-row items-center gap-4">
                  {license.imageDataUrl.startsWith('data:image') ? (
                    <img
                      src={license.imageDataUrl}
                      alt={`ترخيص الصيدلية ${license.licenseNumber}`}
                      className="w-36 h-28 object-contain bg-white p-2 rounded-2xl border border-slate-200 shrink-0"
                    />
                  ) : (
                    <div className="w-28 h-24 rounded-2xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-emerald-600 shrink-0">
                      <FileCheck className="w-8 h-8" />
                      <span className="text-[10px] font-bold mt-1 truncate max-w-[90px]">{license.fileName}</span>
                    </div>
                  )}
                  <div className="flex-1 space-y-1 text-center sm:text-right">
                    <div className="inline-flex items-center gap-1 bg-emerald-600 text-white px-2.5 py-0.5 rounded-full text-[10px] font-black">
                      ترخيص الصيدلية المعتمد
                    </div>
                    <h3 className="text-base font-black text-slate-900 dark:text-white">
                      ترخيص رقم: {license.licenseNumber} — {license.holderName}
                    </h3>
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {license.authorityName} • {license.governorate}
                    </p>
                  </div>
                  {isStaff && (
                    <button
                      type="button"
                      onClick={clearLicense}
                      className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-bold px-3 py-2 rounded-xl flex items-center gap-1.5 transition shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>إزالة</span>
                    </button>
                  )}
                </div>
              ) : isStaff ? (
                <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 rounded-2xl text-xs text-amber-900 dark:text-amber-200 font-bold">
                  لوحة الفريق: تمت إزالة ترخيص الصيدلية السابق بالكامل. يمكنك الآن رفع صورة أو ملف PDF للترخيص الجديد بالأسفل لاعتماده في المنصة.
                </div>
              ) : null}

              {/* Upload New Pharmacy License Form — Staff / Super Admin ONLY */}
              {isStaff && (
                <form
                  onSubmit={handleSaveNewLicense}
                  className="bg-slate-50 dark:bg-slate-800/60 p-4 sm:p-5 rounded-3xl border border-slate-200 dark:border-slate-700 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <h4 className="font-black text-sm text-slate-900 dark:text-white flex items-center gap-2">
                      <Upload className="w-4 h-4 text-bendary-600" />
                      <span>رفع وتوثيق ترخيص الصيدلية الجديد (للفريق فقط)</span>
                    </h4>
                    {licenseSavedToast && (
                      <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-4 h-4" /> تم حفظ الترخيص الجديد بنجاح
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        رقم الترخيص الجديد: *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="أدخل رقم الترخيص..."
                        value={licenseNumber}
                        onChange={(e) => setLicenseNumber(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        اسم الصيدلي / المالك المرخص له: *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="مثال: صيدليات البنداري"
                        value={holderName}
                        onChange={(e) => setHolderName(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        جهة الإصدار:
                      </label>
                      <input
                        type="text"
                        value={authorityName}
                        onChange={(e) => setAuthorityName(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        المحافظة / النطاق:
                      </label>
                      <input
                        type="text"
                        value={governorate}
                        onChange={(e) => setGovernorate(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs"
                      />
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center gap-3">
                    <label className="flex-1 w-full border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-bendary-500 rounded-2xl p-4 text-center cursor-pointer bg-white dark:bg-slate-900 transition">
                      <div className="text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2">
                        <Upload className="w-4 h-4 text-bendary-600" />
                        <span>{fileName ? `الملف المختار: ${fileName}` : 'اختر صورة الترخيص (JPG, PNG) أو ملف PDF'}</span>
                      </div>
                      <input
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleLicenseFileSelect}
                        className="hidden"
                      />
                    </label>

                    {previewDataUrl && previewDataUrl.startsWith('data:image') && (
                      <img
                        src={previewDataUrl}
                        alt="معاينة الترخيص"
                        className="w-24 h-16 object-contain bg-white rounded-xl border border-slate-300 p-1 shrink-0"
                      />
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!licenseNumber.trim() || !holderName.trim() || !previewDataUrl}
                    className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white font-black text-xs py-3 rounded-xl shadow transition"
                  >
                    حفظ واعتماد ترخيص الصيدلية الجديد
                  </button>
                </form>
              )}

              {/* Legal Text */}
              <div className="bg-slate-50 dark:bg-slate-800/60 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 text-xs leading-relaxed space-y-3 text-slate-700 dark:text-slate-300">
                <div className="font-bold text-slate-900 dark:text-white text-sm flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>مضمون الوثيقة القانونية لحفظ البيانات والرعاية الدوائية:</span>
                </div>
                <p>
                  وفقاً لقانون حماية البيانات الشخصية المصري رقم 151 لسنة 2020، وقرارات هيئة الدواء المصرية المنظمة لصرف الدواء ومتابعة الروشتات والعلاجات الشهرية:
                </p>
                <ol className="list-decimal list-inside space-y-1.5 font-medium">
                  <li><strong>حفظ البيانات الطبية:</strong> يتم تشفير وحفظ السجل الدوائي والروشتات الصادرة بحساب العميل الآمن لاستخدامها حصراً في صرف الدواء.</li>
                  <li><strong>المرجعية الرقابية:</strong> تخضع جميع الإجراءات الرقابية والصرف الدوائي لتعليمات هيئة الدواء المصرية (EDA) ونقابة صيادلة مصر.</li>
                  <li><strong>عدم الإفصاح:</strong> لا يتم مشاركة بيانات المرضى أو الروشتات مع أي طرف ثالث لأغراض تجارية.</li>
                </ol>
              </div>

              {/* Digital Form & Consent Verification */}
              {isSigned ? (
                <div className="bg-emerald-500 text-white p-5 rounded-3xl shadow-xl text-center space-y-3">
                  <CheckCircle2 className="w-12 h-12 mx-auto text-emerald-100" />
                  <h4 className="text-lg font-black">تم توثيق إقرار الموافقة وحفظ البيانات بنجاح</h4>
                  <div className="text-xs text-emerald-100 space-y-1">
                    <div>اسم المريض: <strong>{patientName}</strong></div>
                    <div>رقم الهاتف: <strong>{patientPhone}</strong></div>
                    <div>تاريخ التوثيق: <strong>{signedDate}</strong></div>
                    <div>
                      مرجع التوثيق الرقمي:{' '}
                      <span className="font-mono bg-emerald-700/60 px-2 py-0.5 rounded">{consentRef}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="bg-white text-emerald-900 hover:bg-emerald-50 font-bold text-xs py-2 px-4 rounded-xl inline-flex items-center gap-1.5 transition"
                  >
                    <Printer className="w-4 h-4" />
                    <span>طباعة الإقرار الرقمي</span>
                  </button>
                </div>
              ) : (
                <form
                  onSubmit={handleSignAgreement}
                  className="bg-slate-50 dark:bg-slate-800/60 p-4 sm:p-5 rounded-2xl border border-slate-200 dark:border-slate-700 space-y-4"
                >
                  <h4 className="font-bold text-xs text-slate-800 dark:text-slate-200">
                    نموذج توثيق موافقة العميل الرقمية (تسجيل لمرة واحدة):
                  </h4>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        اسم المريض / العميل بالكامل: *
                      </label>
                      <input
                        type="text"
                        required
                        placeholder="أدخل الاسم الرباعي"
                        value={patientName}
                        onChange={(e) => setPatientName(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs font-medium"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-1">
                        رقم الهاتف المسجل بالصيدلية: *
                      </label>
                      <input
                        type="tel"
                        required
                        placeholder="01xxxxxxxxx"
                        value={patientPhone}
                        onChange={(e) => setPatientPhone(e.target.value)}
                        className="w-full bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-xl p-2.5 text-xs font-medium"
                      />
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 text-xs">
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agreedToEdaRules}
                        onChange={(e) => setAgreedToEdaRules(e.target.checked)}
                        className="mt-0.5 rounded text-bendary-600 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        أقر بأني اطلعت وأوافق على ضوابط هيئة الدواء المصرية وصرف الأدوية الطبية بحسب الإرشادات المعتمدة.
                      </span>
                    </label>
                    <label className="flex items-start gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={agreedToDataStorage}
                        onChange={(e) => setAgreedToDataStorage(e.target.checked)}
                        className="mt-0.5 rounded text-bendary-600 w-4 h-4"
                      />
                      <span className="text-slate-700 dark:text-slate-300 font-medium">
                        أوافق على حفظ وتشفير سجل الروشتات والأدوية الخاصة بي لدى صيدليات البنداري وفقاً لقانون حماية البيانات رقم 151 لسنة 2020.
                      </span>
                    </label>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-amber-400 hover:bg-amber-300 text-slate-950 font-black text-xs py-3 px-4 rounded-xl shadow transition"
                  >
                    اعتماد وتوثيق موافقة العميل الإلكترونية
                  </button>
                </form>
              )}
            </div>
          )}

          {activeTab === 'privacy' && (
            <div className="space-y-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <h3 className="text-base font-black text-slate-900 dark:text-white">سياسة الخصوصية وحماية بيانات المرضى</h3>
              <p>تلتزم صيدليات البنداري بأعلى درجات السرية والتشفير فيما يتعلق بالمعلومات الطبية والشخصية الخاصة بالعملاء.</p>
              <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                <h4 className="font-bold text-slate-900 dark:text-white">1. البيانات التي نجمعها:</h4>
                <p>الاسم، رقم التليفون، العنوان، صورة الروشتة أو التكليف الطبي، والسجل الدوائي للصرف التلقائي.</p>
                <h4 className="font-bold text-slate-900 dark:text-white mt-2">2. كيفية استخدام البيانات:</h4>
                <p>صرف وتوصيل الأدوية، مراجعة التداخلات الدوائية بواسطة الصيادلة عبر BenDa ChaT، ومتابعة الأدوية الشهرية.</p>
              </div>
            </div>
          )}

          {activeTab === 'terms' && (
            <div className="space-y-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <h3 className="text-base font-black text-slate-900 dark:text-white">الشروط والأحكام لاستخدام المنصة</h3>
              <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p>• الأدوية الخاضعة لجدول المخدّرات أو المؤثرات النفسية يلزم صرفها بأصل الروشتة الطبية المختومة وبطاقة الرقم القومي وفق تعليمات وزارة الصحة وهيئة الدواء.</p>
                <p>• الاستشارات الدوائية المقدمة عبر BenDa ChaT &amp; BenDa 12 هي إرشادات صيدلانية تهدف للتثقيف الدوائي ولا تغني عن الفحص الطبي الفوري في الحالات الطارئة.</p>
              </div>
            </div>
          )}

          {activeTab === 'refund' && (
            <div className="space-y-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <h3 className="text-base font-black text-slate-900 dark:text-white">سياسة التوصيل والاسترجاع والاستبدال</h3>
              <div className="space-y-2 bg-slate-50 dark:bg-slate-800/60 p-4 rounded-2xl border border-slate-200 dark:border-slate-700">
                <p><strong>توصيل الأدوية:</strong> يتم التوصيل خلال 30 إلى 60 دقيقة في أكياس مجهزة تحافظ على سلامة الدواء وتبريد الأنسولين والمستحضرات الحساسة.</p>
                <p><strong>استرجاع المستحضرات:</strong> يحق للعميل استرجاع مستحضرات التجميل والأجهزة الطبية خلال 14 يوماً بشرط عدم فتح العبوة ووجود الفاتورة.</p>
                <p><strong>استرجاع الأدوية:</strong> يمنع استرجاع الأدوية بعد خروجها من الصيدلية ضماناً لسلامة الدواء.</p>
              </div>
            </div>
          )}

          {activeTab === 'about' && (
            <div className="space-y-4 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
              <div className="bg-gradient-to-r from-bendary-950 to-slate-900 text-white p-5 rounded-3xl space-y-3">
                <h3 className="text-lg font-black text-amber-300">صيدليات البنداري • رعاية من القلب - 46 سنة</h3>
                <p className="text-xs text-slate-200">
                  تأسست صيدليات البنداري منذ عام 1980 لتقديم أعلى مستويات الرعاية الصيدلانية الإكلينيكية وتوفير كافة الأدوية والمستلزمات الطبية عبر منظومة BenDa ChaT &amp; BenDa 12.
                </p>
                <div className="pt-2 flex flex-wrap gap-3 text-[11px] font-bold text-amber-300 border-t border-slate-800">
                  <span>✔ 11 فرعاً بخدمتكم</span>
                  <span>✔ خط ساخن موحد 01200400094</span>
                  <span>✔ خدمة 24 ساعة طوال أيام الأسبوع</span>
                </div>
                <div className="pt-2 text-center text-[11px] text-amber-400 font-mono font-bold">
                  Powered by BenDa ChaT® &amp; BenDa 12
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
