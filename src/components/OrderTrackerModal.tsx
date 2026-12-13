import React, { useEffect, useState } from 'react';
import {
  X, Search, PackageCheck, Clock, CheckCircle2, Truck,
  UserCheck, MessageSquare, AlertCircle, RefreshCw
} from 'lucide-react';
import { apiService } from '../services/apiService';
import { Order } from '../types/pharmacy';
import { getOrderFromFirestore, subscribeToOrder } from '../lib/firebase';

interface OrderTrackerModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialOrderId?: string;
  onOpenChatWithOrder: (orderId: string) => void;
}

export const OrderTrackerModal: React.FC<OrderTrackerModalProps> = ({
  isOpen,
  onClose,
  initialOrderId = '',
  onOpenChatWithOrder
}) => {
  const [searchId, setSearchId] = useState(initialOrderId || 'BND-1024');
  const [order, setOrder] = useState<Order | null>(null);
  const [recentOrders, setRecentOrders] = useState<Order[]>([]);
  const [notFound, setNotFound] = useState(false);
  const [loading, setLoading] = useState(false);

  const loadRecentOrders = async () => {
    const list = await apiService.getOrders();
    setRecentOrders(list.slice(0, 6));
  };

  const handleSearch = async (idToSearch?: string) => {
    const query = (idToSearch || searchId).trim();
    if (!query) return;

    setLoading(true);
    setNotFound(false);
    try {
      let found = await apiService.trackOrder(query);
      if (!found) {
        found = await getOrderFromFirestore(query);
      }
      if (found) {
        setOrder(found);
      } else {
        setOrder(null);
        setNotFound(true);
      }
    } catch (e) {
      console.error(e);
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadRecentOrders();
    const target = initialOrderId || 'BND-1024';
    setSearchId(target);
    handleSearch(target);
  }, [initialOrderId, isOpen]);

  // Live Firestore updates when tracking a specific order ID
  useEffect(() => {
    if (!isOpen || !order?.id) return;
    const unsub = subscribeToOrder(order.id, (liveOrder) => {
      if (liveOrder) {
        setOrder(liveOrder);
      }
    });
    return () => unsub();
  }, [isOpen, order?.id]);

  if (!isOpen) return null;

  const steps = [
    { key: 'received', title: 'تم استلام الطلب', desc: 'تم تسجيل الطلب في نظام صيدليات البنداري', icon: CheckCircle2 },
    { key: 'pharmacy_review', title: 'المراجعة الصيدلانية', desc: 'مراجعة الجرعات والروشتة بواسطة د. مصطفى المرابع', icon: UserCheck },
    { key: 'preparing', title: 'قيد التجهيز والتغليف الدوائي', desc: 'صرف الأدوية الأصلية وفحص تاريخ الصلاحية وسلسلة التبريد', icon: PackageCheck },
    { key: 'out_for_delivery', title: 'في الطريق مع مندوب التوصيل', desc: 'مندوب البنداري في طريقه إلى عنوانك', icon: Truck },
    { key: 'delivered', title: 'تم التسليم بنجاح', desc: 'نتمنى لك دوام الصحة والعافية', icon: CheckCircle2 }
  ];

  const getStepStatus = (stepKey: string, currentStatus: Order['status']) => {
    const orderIndex = steps.findIndex((s) => s.key === currentStatus);
    const stepIndex = steps.findIndex((s) => s.key === stepKey);
    if (stepIndex < orderIndex) return 'completed';
    if (stepIndex === orderIndex) return 'current';
    return 'upcoming';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl border border-slate-200 dark:border-slate-800 relative flex flex-col"
        onClick={(e) => e.stopPropagation()}
        dir="rtl"
      >
        {/* Header */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-900 text-white rounded-t-3xl">
          <div className="flex items-center gap-2">
            <PackageCheck className="w-5 h-5 text-amber-400" />
            <div>
              <h3 className="font-extrabold text-base leading-tight">تتبع حالة الطلبات الدوائية</h3>
              <span className="text-[11px] text-slate-400">
                متابعة حية لحظة بلحظة عبر منظومة BenDa ChaT • صيدليات البنداري
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handleSearch(order?.id || searchId)}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              title="تحديث حالة الطلب"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              aria-label="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-5">
          {/* Search Bar */}
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="ابحث برقم الطلب (BND-1024) أو رقم الهاتف..."
              value={searchId}
              onChange={(e) => setSearchId(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              className="flex-1 p-3 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-mono focus:ring-2 focus:ring-bendary-500 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => handleSearch()}
              className="bg-bendary-600 hover:bg-bendary-700 text-white text-xs font-bold px-5 rounded-2xl transition shadow flex items-center gap-1.5"
            >
              <Search className="w-4 h-4" />
              <span>تتبع</span>
            </button>
          </div>

          {/* Quick recent orders switcher */}
          {recentOrders.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
                أحدث الطلبات المسجلة:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {recentOrders.map((ord) => (
                  <button
                    key={ord.id}
                    type="button"
                    onClick={() => {
                      setSearchId(ord.id);
                      setOrder(ord);
                      setNotFound(false);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold border transition ${
                      order?.id === ord.id
                        ? 'bg-bendary-600 text-white border-bendary-600'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-bendary-400'
                    }`}
                  >
                    {ord.id} • {ord.total.toFixed(0)} ج.م
                  </button>
                ))}
              </div>
            </div>
          )}

          {loading && (
            <div className="py-8 text-center text-xs text-slate-500 font-bold">
              جاري فحص حالة الطلب في قاعدة البيانات...
            </div>
          )}

          {notFound && !loading && (
            <div className="bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-4 rounded-2xl text-xs text-amber-900 dark:text-amber-200 text-center space-y-2">
              <AlertCircle className="w-6 h-6 text-amber-600 mx-auto" />
              <p className="font-bold">لم يتم العثور على طلب مطابق لـ: {searchId}</p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400">
                يمكنك الاستعلام برقم الطلب الصادر (مثال: <strong>BND-1024</strong>) أو الاتصال بالخط الساخن: <strong>01200400094</strong>
              </p>
            </div>
          )}

          {order && !loading && (
            <div className="space-y-6">
              {/* Order Info Card */}
              <div className="bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 p-4 rounded-2xl space-y-3">
                <div className="flex justify-between items-center border-b border-slate-200 dark:border-slate-700 pb-2">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-medium">رقم الطلب</span>
                    <span className="text-base font-black text-slate-900 dark:text-white font-mono">{order.id}</span>
                  </div>
                  <div className="text-left">
                    <span className="text-[10px] text-slate-400 block font-medium">الفرع المجهز</span>
                    <span className="text-xs font-bold text-bendary-700 dark:text-bendary-400">{order.branchName}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block text-[10px]">اسم العميل:</span>
                    <span className="font-bold text-slate-800 dark:text-slate-100">{order.customerName}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">الوقت المتبقي المقدر:</span>
                    <span className="font-black text-emerald-600 dark:text-emerald-400 flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5" />
                      {order.status === 'delivered' ? 'تم التسليم' : `${order.estimatedDeliveryMinutes} دقيقة`}
                    </span>
                  </div>
                </div>

                {order.courierNote && (
                  <div className="bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-2.5 rounded-xl text-[11px] text-blue-900 dark:text-blue-200 font-semibold">
                    ملاحظة الصيدلية/المندوب: {order.courierNote}
                  </div>
                )}

                <div className="border-t border-slate-200 dark:border-slate-700 pt-2 space-y-1">
                  <span className="text-[10px] text-slate-400 block">محتويات الطلبية:</span>
                  {order.items.map((it, idx) => (
                    <div key={idx} className="flex justify-between text-xs font-medium text-slate-700 dark:text-slate-300">
                      <span>• {it.product.nameAr} (×{it.quantity})</span>
                      <span className="font-bold text-slate-900 dark:text-white tabular-nums">
                        {(it.product.price * it.quantity).toFixed(2)} ج.م
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between text-xs font-black text-bendary-800 dark:text-amber-300 border-t border-slate-200 dark:border-slate-700 pt-1">
                    <span>الإجمالي الكلي:</span>
                    <span className="tabular-nums">{order.total.toFixed(2)} ج.م</span>
                  </div>
                </div>
              </div>

              {/* Timeline */}
              <div className="space-y-4">
                <h4 className="text-xs font-black text-slate-900 dark:text-white">خط سير الطلب والتحضير الدوائي:</h4>
                <div className="relative pr-6 space-y-6 before:absolute before:right-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-700">
                  {steps.map((st, i) => {
                    const status = getStepStatus(st.key, order.status);
                    const isCompleted = status === 'completed';
                    const isCurrent = status === 'current';

                    return (
                      <div key={st.key} className="relative flex items-start gap-3">
                        <div
                          className={`absolute -right-6 w-5 h-5 rounded-full flex items-center justify-center transition ${
                            isCompleted
                              ? 'bg-emerald-500 text-white'
                              : isCurrent
                              ? 'bg-bendary-600 text-white ring-4 ring-bendary-100 dark:ring-bendary-900/60'
                              : 'bg-slate-200 dark:bg-slate-700 text-slate-400'
                          }`}
                        >
                          {isCompleted ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <span className="text-[10px] font-bold">{i + 1}</span>
                          )}
                        </div>

                        <div>
                          <h5
                            className={`text-xs font-bold ${
                              isCurrent
                                ? 'text-bendary-700 dark:text-amber-300 text-sm'
                                : isCompleted
                                ? 'text-slate-800 dark:text-slate-100'
                                : 'text-slate-400'
                            }`}
                          >
                            {st.title}{' '}
                            {isCurrent && (
                              <span className="text-[10px] bg-bendary-100 dark:bg-bendary-900 text-bendary-800 dark:text-amber-200 px-1.5 py-0.5 rounded font-bold mr-1">
                                الحالة الحالية
                              </span>
                            )}
                          </h5>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{st.desc}</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  onOpenChatWithOrder(order.id);
                  onClose();
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-3.5 rounded-2xl shadow-lg transition flex items-center justify-center gap-2 text-xs"
              >
                <MessageSquare className="w-4 h-4" />
                <span>محادثة الصيدلي المناوب بخصوص الطلب {order.id} (BenDa ChaT)</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
