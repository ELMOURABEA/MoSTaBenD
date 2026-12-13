import React, { useState } from 'react';
import {
  X, FileSpreadsheet, Upload, CheckCircle2, AlertCircle, Database, Sparkles, RefreshCw
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { apiService } from '../services/apiService';

interface CatalogUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTotal: number;
  currentSource: string;
  onCatalogUpdated: (newTotal: number, source: string) => void;
}

export const CatalogUploadModal: React.FC<CatalogUploadModalProps> = ({
  isOpen,
  onClose,
  currentTotal,
  currentSource,
  onCatalogUpdated
}) => {
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [parsedRows, setParsedRows] = useState<Record<string, unknown>[]>([]);
  const [fileName, setFileName] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setStatusMsg(null);
    setFileName(file.name);

    try {
      if (file.name.toLowerCase().endsWith('.json')) {
        const text = await file.text();
        const json = JSON.parse(text);
        const rows = Array.isArray(json) ? json : Array.isArray(json?.products) ? json.products : [];
        if (rows.length === 0) {
          setErrorMsg('ملف JSON لا يحتوي على مصفوفة منتجات صالحة.');
          return;
        }
        setParsedRows(rows);
        setStatusMsg(`تمت قراءة ${rows.length.toLocaleString()} منتج من ملف ${file.name} وجاهز للرفع.`);
      } else {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array' });
        const firstSheet = wb.SheetNames[0];
        const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[firstSheet]);
        if (!rows || rows.length === 0) {
          setErrorMsg('الملف فارغ أو لا يحتوي على صفوف منتجات.');
          return;
        }
        setParsedRows(rows);
        setStatusMsg(`تمت قراءة ${rows.length.toLocaleString()} منتج من ملف ${file.name} وجاهز للرفع.`);
      }
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر قراءة الملف المختار.');
    }
  };

  const handleUploadSubmit = async () => {
    if (parsedRows.length === 0) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const chunkSize = 5000;
      let latestTotal = currentTotal;
      for (let i = 0; i < parsedRows.length; i += chunkSize) {
        const chunk = parsedRows.slice(i, i + chunkSize);
        const chunkMode = i === 0 ? mode : 'merge';
        const result = await apiService.uploadCatalogProducts(chunk, chunkMode, fileName || 'كتالوج مرفوع');
        latestTotal = result.catalogTotal;
      }
      onCatalogUpdated(latestTotal, fileName || 'كتالوج مرفوع');
      setStatusMsg(`تم رفع وتحديث الكتالوج بنجاح! إجمالي الأصناف المتاحة الآن: ${latestTotal.toLocaleString()} صنف.`);
      setParsedRows([]);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'حدث خطأ أثناء رفع الكتالوج');
    } finally {
      setLoading(false);
    }
  };

  const handleLoadFullMostaPharm = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await apiService.loadFullMostaPharmCatalog();
      onCatalogUpdated(res.catalogTotal, res.source);
      setStatusMsg(`تم تحميل كتالوج Mosta Pharm الكامل بنجاح (${res.catalogTotal.toLocaleString()} صنف دوائي وتجميلي).`);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تحميل الكتالوج الكامل');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        <div className="p-4 sm:p-5 bg-slate-950 text-white flex items-center justify-between border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-600/20 text-emerald-400 rounded-xl border border-emerald-500/30">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-sm sm:text-base">مركز رفع وإدارة كتالوج المنتجات</h3>
              <p className="text-[11px] text-slate-400">
                دعم ملفات Mosta_Pharm_Full_Products_Catalog (.json / .csv / .xlsx)
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
            aria-label="إغلاق"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          {/* Current Catalog Stats */}
          <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Database className="w-8 h-8 text-bendary-600 dark:text-bendary-400 shrink-0" />
              <div>
                <div className="text-xs text-slate-500 dark:text-slate-400">الكتالوج النشط حالياً</div>
                <div className="text-base font-black text-slate-900 dark:text-white tabular-nums">
                  {currentTotal.toLocaleString()} منتج دوائي وتجميلي
                </div>
                <div className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400 truncate max-w-xs">
                  {currentSource}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLoadFullMostaPharm}
              disabled={loading}
              className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-400 text-white text-xs font-bold px-3.5 py-2.5 rounded-xl transition flex items-center justify-center gap-1.5 whitespace-nowrap shadow"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تفعيل كتالوج Mosta Pharm (22,258 صنف)</span>
            </button>
          </div>

          {/* File Upload Dropzone */}
          <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 hover:border-bendary-500 rounded-2xl p-6 text-center space-y-3 bg-slate-50/50 dark:bg-slate-800/30 transition">
            <div className="w-12 h-12 rounded-2xl bg-bendary-50 dark:bg-bendary-950/60 text-bendary-600 dark:text-bendary-400 flex items-center justify-center mx-auto">
              <Upload className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-sm font-black text-slate-900 dark:text-white">
                ارفع ملف كتالوج المنتجات (JSON / CSV / Excel)
              </h4>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                يدعم أعمدة: كود المنتج (SKU)، اسم المنتج (Ar/En)، الفئة، السعر (ج.م)، الباركود، والوحدة
              </p>
            </div>
            <label className="inline-flex items-center gap-2 bg-bendary-600 hover:bg-bendary-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl cursor-pointer transition shadow">
              <FileSpreadsheet className="w-4 h-4" />
              <span>اختيار ملف الكتالوج</span>
              <input
                type="file"
                accept=".json,.csv,.xlsx,.xls"
                onChange={handleFilePick}
                className="hidden"
              />
            </label>
          </div>

          {/* Mode selector */}
          <div className="grid grid-cols-2 gap-2 text-xs">
            <button
              type="button"
              onClick={() => setMode('merge')}
              className={`p-3 rounded-xl border text-right transition ${
                mode === 'merge'
                  ? 'border-bendary-600 bg-bendary-50 dark:bg-bendary-950/40 text-bendary-900 dark:text-white font-bold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div>دمج وتحديث الأصناف (Merge)</div>
              <div className="text-[10px] opacity-75 mt-0.5">يحدث الأسعار ويضيف الأصناف الجديدة</div>
            </button>
            <button
              type="button"
              onClick={() => setMode('replace')}
              className={`p-3 rounded-xl border text-right transition ${
                mode === 'replace'
                  ? 'border-bendary-600 bg-bendary-50 dark:bg-bendary-950/40 text-bendary-900 dark:text-white font-bold'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
              }`}
            >
              <div>استبدال الكتالوج (Replace)</div>
              <div className="text-[10px] opacity-75 mt-0.5">يعتمد الملف المرفوع فقط ككتالوج حالي</div>
            </button>
          </div>

          {statusMsg && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-200 flex items-center gap-2 font-bold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{statusMsg}</span>
            </div>
          )}

          {errorMsg && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 flex items-center gap-2 font-bold">
              <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Preview first 5 parsed items */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center justify-between">
                <span>معاينة أول {Math.min(5, parsedRows.length)} أصناف من الملف:</span>
                <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">
                  {parsedRows.length.toLocaleString()} صف
                </span>
              </div>
              <div className="overflow-x-auto border border-slate-200 dark:border-slate-700 rounded-xl">
                <table className="w-full text-right text-[11px]">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    <tr>
                      <th className="p-2">SKU</th>
                      <th className="p-2">الاسم</th>
                      <th className="p-2">الفئة</th>
                      <th className="p-2">السعر</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {parsedRows.slice(0, 5).map((r, i) => (
                      <tr key={i}>
                        <td className="p-2 font-mono">{String(r['كود المنتج (SKU)'] || r['SKU'] || r['sku'] || '-')}</td>
                        <td className="p-2 font-bold">{String(r['اسم المنتج (Ar)'] || r['اسم المنتج (En)'] || r['الاسم بالعربي'] || r['nameAr'] || '-')}</td>
                        <td className="p-2">{String(r['الفئة / القسم'] || r['التصنيف'] || r['category'] || '-')}</td>
                        <td className="p-2 tabular-nums font-bold">{String(r['السعر (ج.م)'] || r['السعر'] || r['price'] || '-')} ج.م</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <button
                type="button"
                onClick={handleUploadSubmit}
                disabled={loading}
                className="w-full bg-bendary-600 hover:bg-bendary-700 disabled:bg-slate-400 text-white font-black text-xs py-3 rounded-xl shadow-lg transition flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4" />
                <span>{loading ? 'جاري الرفع والمعالجة...' : `اعتماد ورفع ${parsedRows.length.toLocaleString()} صنف إلى المتجر`}</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
