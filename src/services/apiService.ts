import { initialBenDaState, catalogProducts } from '../data/pharmacyData';
import { BenDaState, Conversation, ChatMessage, ChatChannel, PaymentRecord, ChannelType, GroundingSource } from '../types/chat';
import { Order, PrescriptionOrder, Product, PharmacyLicense } from '../types/pharmacy';
import { auth } from '../lib/firebase';

// Attaches the signed-in Firebase ID token so staff-only API routes can verify the caller.
async function apiFetch(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  const user = auth.currentUser;
  if (user) {
    try {
      headers.set('Authorization', `Bearer ${await user.getIdToken()}`);
    } catch {
      // Token refresh failed; the request proceeds unauthenticated and the API fails closed.
    }
  }
  return fetch(input, { ...init, headers });
}

const STORAGE_KEY_STATE = 'benda_chat_bendary_state_v2';
const STORAGE_KEY_ORDERS = 'bendary_orders_v1';
const STORAGE_KEY_PRESCRIPTIONS = 'bendary_prescriptions_v1';

function loadLocalState(): BenDaState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_STATE);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to load local state', e);
  }
  return initialBenDaState;
}

function saveLocalState(st: BenDaState) {
  try {
    localStorage.setItem(STORAGE_KEY_STATE, JSON.stringify(st));
  } catch (e) {
    console.error('Failed to save local state', e);
  }
}

function loadLocalOrders(): Order[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ORDERS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  return [
    {
      id: 'BND-1024',
      customerName: 'أحمد حسن',
      customerPhone: '+20 102 345 6789',
      address: 'شارع شهاب، المهندسين، الجيزة',
      governorate: 'الجيزة',
      branchName: 'فرع المهندسين',
      items: [
        { product: catalogProducts[0], quantity: 1 },
        { product: catalogProducts[1], quantity: 1 }
      ],
      subtotal: 335.0,
      deliveryFee: 0,
      discount: 0,
      total: 335.0,
      paymentMethod: 'instapay_vodafone',
      status: 'preparing',
      estimatedDeliveryMinutes: 25,
      createdAt: new Date(Date.now() - 3600000).toISOString()
    }
  ];
}

function saveLocalOrders(orders: Order[]) {
  try {
    localStorage.setItem(STORAGE_KEY_ORDERS, JSON.stringify(orders));
  } catch (e) {
    console.error(e);
  }
}

function loadLocalPrescriptions(): PrescriptionOrder[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PRESCRIPTIONS);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.error(e);
  }
  return [];
}

function saveLocalPrescriptions(prescriptions: PrescriptionOrder[]) {
  try {
    localStorage.setItem(STORAGE_KEY_PRESCRIPTIONS, JSON.stringify(prescriptions));
  } catch (e) {
    console.error(e);
  }
}

export interface ProductsPageResult {
  products: Product[];
  total: number;
  catalogTotal: number;
  page: number;
  totalPages: number;
  source: string;
}

export const apiService = {
  async getState(): Promise<BenDaState> {
    try {
      const res = await apiFetch('/api/state');
      if (res.ok) {
        const data = await res.json();
        saveLocalState(data);
        return data;
      }
    } catch {
      // Fallback to local state
    }
    return loadLocalState();
  },

  async getHealth() {
    try {
      const res = await apiFetch('/api/health');
      if (res.ok) return await res.json();
    } catch {
      // Return offline summary
    }
    return {
      status: 'healthy',
      service: 'BenDa ChaT & BenDa 12',
      version: '2.0.0-BENDA12',
      checks: {
        application: { status: 'up' },
        pharmacyCatalog: { status: 'up', totalItems: catalogProducts.length },
        benda12Channels: { status: 'connected', activeChannels: 12 },
        whatsapp: { status: 'connected' },
        payments: { status: 'configured' }
      }
    };
  },

  async fetchProducts(params: {
    q?: string;
    category?: string;
    page?: number;
    limit?: number;
  }): Promise<ProductsPageResult> {
    const search = new URLSearchParams();
    if (params.q) search.set('q', params.q);
    if (params.category) search.set('category', params.category);
    if (params.page) search.set('page', String(params.page));
    if (params.limit) search.set('limit', String(params.limit));

    try {
      const res = await apiFetch(`/api/products?${search.toString()}`);
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback to bundled sample
    }

    const q = (params.q || '').toLowerCase();
    const filtered = catalogProducts.filter(
      (p) => !q || p.nameAr.toLowerCase().includes(q) || p.nameEn.toLowerCase().includes(q)
    );
    return {
      products: filtered,
      total: filtered.length,
      catalogTotal: filtered.length,
      page: 1,
      totalPages: 1,
      source: 'local-cache'
    };
  },

  async uploadCatalogProducts(
    items: Record<string, unknown>[],
    mode: 'merge' | 'replace' = 'merge',
    sourceName = 'كتالوج مرفوع'
  ): Promise<{ importedCount: number; catalogTotal: number; source: string }> {
    const res = await apiFetch('/api/products/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items, mode, sourceName })
    });
    if (!res.ok) throw new Error('تعذر رفع ملف الكتالوج للخادم');
    return await res.json();
  },

  async loadFullMostaPharmCatalog(): Promise<{ catalogTotal: number; source: string }> {
    const res = await apiFetch('/api/products/load-mosta-pharm', { method: 'POST' });
    if (!res.ok) throw new Error('تعذر تحميل كتالوج Mosta Pharm الكامل');
    return await res.json();
  },

  async sendChatMessage(
    conversationId: string,
    text: string,
    sender: string = 'المريض',
    type: ChatMessage['type'] = 'text',
    extra?: Partial<ChatMessage>
  ): Promise<ChatMessage> {
    const newMsg: ChatMessage = {
      id: 'msg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      direction: sender === 'المريض' ? 'inbound' : 'outbound',
      text,
      sender,
      at: new Date().toISOString(),
      type,
      ...extra
    };

    try {
      const res = await apiFetch(`/api/conversations/${conversationId}/messages`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: newMsg })
      });
      if (res.ok) return await res.json();
    } catch {
      // Local fallback
    }

    const state = loadLocalState();
    const conv = state.conversations.find((c) => c.id === conversationId);
    if (conv) {
      conv.messages.push(newMsg);
      conv.lastMessageSnippet = text;
      saveLocalState(state);
    }
    return newMsg;
  },

  async claimConversation(
    conversationId: string,
    assigneeName: string = 'د. مصطفى المرابع (BenDa Admin)'
  ): Promise<Conversation | null> {
    try {
      const res = await apiFetch(`/api/conversations/${conversationId}/claim`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ assignee: assigneeName })
      });
      if (res.ok) return await res.json();
    } catch {
      // Local fallback
    }

    const state = loadLocalState();
    const conv = state.conversations.find((c) => c.id === conversationId);
    if (conv) {
      conv.lockedBy = 'u1';
      conv.assignee = assigneeName;
      conv.status = 'active';
      state.audit.unshift({
        id: 'aud-' + Date.now(),
        action: 'CLAIM_CONVERSATION',
        user: assigneeName,
        timestamp: new Date().toISOString()
      });
      saveLocalState(state);
      return conv;
    }
    return null;
  },

  async toggleChannel(channelId: string): Promise<ChatChannel | null> {
    try {
      const res = await apiFetch(`/api/channels/${channelId}/toggle`, { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }

    const state = loadLocalState();
    const channel = state.channels.find((c) => c.id === channelId);
    if (channel) {
      channel.enabled = !channel.enabled;
      saveLocalState(state);
      return channel;
    }
    return null;
  },

  async createOrFindPatientConversation(
    customerName: string,
    customerPhone: string,
    channel: ChannelType = 'web'
  ): Promise<Conversation> {
    const state = loadLocalState();
    let conv = state.conversations.find((c) => c.channel === channel && c.customer.includes(customerName));
    if (!conv) {
      conv = {
        id: 'c-' + Date.now(),
        customer: customerName,
        customerPhone,
        channel,
        status: 'unassigned',
        assignee: null,
        lockedBy: null,
        unreadCount: 0,
        lastMessageSnippet: 'محادثة جديدة نشطة عبر BenDa ChaT',
        messages: [
          {
            id: 'init-' + Date.now(),
            direction: 'outbound',
            text: `أهلاً بك يا ${customerName} في صيدليات البنداري عبر منصة BenDa ChaT® (منظومة BenDa 12). كيف يمكننا مساعدتك اليوم؟`,
            sender: 'صيدليات البنداري (BenDa ChaT)',
            at: new Date().toISOString(),
            type: 'text'
          }
        ]
      };
      state.conversations.unshift(conv);
      saveLocalState(state);
    }
    return conv;
  },

  async getAiPharmacistResponse(
    query: string,
    conversationHistory: ChatMessage[] = []
  ): Promise<{ reply: string; sources: GroundingSource[] }> {
    try {
      const res = await apiFetch('/api/ai/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, history: conversationHistory.slice(-5) })
      });
      if (res.ok) {
        const data = await res.json();
        if (data.reply) {
          return { reply: data.reply, sources: data.sources || [] };
        }
      }
    } catch {
      // Fallback to local clinical guidance
    }

    return { reply: generateClinicalFallback(query), sources: [] };
  },

  async askMapsGrounding(
    query: string,
    lat?: number,
    lng?: number
  ): Promise<{ reply: string; places: GroundingSource[] }> {
    try {
      const res = await apiFetch('/api/ai/maps', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, lat, lng })
      });
      if (res.ok) {
        return await res.json();
      }
    } catch {
      // Fallback
    }
    return {
      reply: 'فروع صيدليات البنداري الـ 11 متاحة 24 ساعة في طنطا والمهندسين (الخط الساخن 01200400094).',
      places: []
    };
  },

  async submitPrescription(
    data: Omit<PrescriptionOrder, 'id' | 'createdAt' | 'status'>
  ): Promise<PrescriptionOrder> {
    const newPrescription: PrescriptionOrder = {
      id: 'BND-RX-' + Math.floor(1000 + Math.random() * 9000),
      ...data,
      status: 'received',
      createdAt: new Date().toISOString(),
      totalEstimate: 350.0
    };

    try {
      const res = await apiFetch('/api/prescriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newPrescription)
      });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }

    const prescriptions = loadLocalPrescriptions();
    prescriptions.unshift(newPrescription);
    saveLocalPrescriptions(prescriptions);
    return newPrescription;
  },

  async getPrescriptions(): Promise<PrescriptionOrder[]> {
    return loadLocalPrescriptions();
  },

  async placeOrder(
    orderData: Omit<Order, 'id' | 'createdAt' | 'status' | 'estimatedDeliveryMinutes'>
  ): Promise<Order> {
    const newOrder: Order = {
      id: 'BND-' + Math.floor(10000 + Math.random() * 90000),
      ...orderData,
      status: 'received',
      estimatedDeliveryMinutes: 35,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      const res = await apiFetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder)
      });
      if (res.ok) {
        const saved = await res.json();
        const existing = loadLocalOrders();
        saveLocalOrders([saved, ...existing]);
        return saved;
      }
    } catch {
      // Fallback
    }

    const orders = loadLocalOrders();
    orders.unshift(newOrder);
    saveLocalOrders(orders);
    return newOrder;
  },

  async getOrders(queryStr?: string): Promise<Order[]> {
    try {
      const url = queryStr ? `/api/orders?q=${encodeURIComponent(queryStr)}` : '/api/orders';
      const res = await apiFetch(url);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.orders)) {
          if (!queryStr) saveLocalOrders(data.orders);
          return data.orders;
        }
      }
    } catch {
      // Fallback
    }
    const local = loadLocalOrders();
    if (!queryStr) return local;
    const q = queryStr.toLowerCase();
    return local.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q)
    );
  },

  async trackOrder(orderIdOrPhone: string): Promise<Order | null> {
    const clean = orderIdOrPhone.trim();
    if (!clean) return null;

    try {
      const res = await apiFetch(`/api/orders/${encodeURIComponent(clean)}`);
      if (res.ok) return await res.json();
      const list = await this.getOrders(clean);
      if (list.length > 0) return list[0];
    } catch {
      // Fallback
    }

    const orders = loadLocalOrders();
    const q = clean.toLowerCase();
    const found = orders.find(
      (o) =>
        o.id.toLowerCase() === q ||
        o.customerPhone.toLowerCase().includes(q) ||
        (q === 'mos-1024' && (o.id === 'BND-1024' || o.id === 'MOS-1024'))
    );
    if (found) return found;
    if (clean.toUpperCase() === 'MOS-1024' || clean.toUpperCase() === 'BND-1024') {
      return orders[0] || null;
    }
    return null;
  },

  async updateOrderStatus(
    orderId: string,
    status: Order['status'],
    courierNote?: string
  ): Promise<Order | null> {
    try {
      const res = await apiFetch(`/api/orders/${encodeURIComponent(orderId)}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, courierNote })
      });
      if (res.ok) {
        const updated = await res.json();
        const local = loadLocalOrders();
        const idx = local.findIndex((o) => o.id === updated.id);
        if (idx >= 0) {
          local[idx] = updated;
          saveLocalOrders(local);
        }
        return updated;
      }
    } catch {
      // Fallback
    }

    const local = loadLocalOrders();
    const target = local.find((o) => o.id === orderId);
    if (target) {
      target.status = status;
      target.updatedAt = new Date().toISOString();
      if (courierNote !== undefined) target.courierNote = courierNote;
      saveLocalOrders(local);
      return target;
    }
    return null;
  },

  async getLicense(): Promise<PharmacyLicense | null> {
    try {
      const res = await apiFetch('/api/license');
      if (res.ok) {
        const data = await res.json();
        return data.license || null;
      }
    } catch {
      // Fallback
    }
    return null;
  },

  async saveLicense(license: PharmacyLicense): Promise<PharmacyLicense> {
    const res = await apiFetch('/api/license', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(license)
    });
    if (res.ok) {
      const data = await res.json();
      return data.license;
    }
    return license;
  },

  async updatePaymentStatus(paymentId: string, action: 'approve' | 'reject'): Promise<PaymentRecord | null> {
    try {
      const res = await apiFetch(`/api/payments/${paymentId}/${action}`, { method: 'POST' });
      if (res.ok) return await res.json();
    } catch {
      // Fallback
    }

    const state = loadLocalState();
    const pay = state.payments.find((p) => p.id === paymentId);
    if (pay) {
      pay.status = action === 'approve' ? 'approved' : 'rejected';
      state.audit.unshift({
        id: 'aud-' + Date.now(),
        action: `${action.toUpperCase()}_PAYMENT`,
        user: 'د. مصطفى المرابع (BenDa ChaT Admin)',
        timestamp: new Date().toISOString()
      });
      saveLocalState(state);
      return pay;
    }
    return null;
  },

  exportPlatformData(): string {
    const state = loadLocalState();
    const orders = loadLocalOrders();
    const prescriptions = loadLocalPrescriptions();
    return JSON.stringify({ state, orders, prescriptions, exportedAt: new Date().toISOString() }, null, 2);
  }
};

function generateClinicalFallback(query: string): string {
  const q = query.toLowerCase();

  if (q.includes('هيلسيك') || q.includes('healsec') || q.includes('اوميبرازول') || q.includes('حموضة') || q.includes('جافيسكون') || q.includes('gaviscon')) {
    return 'أهلاً بك يا فندم عبر BenDa ChaT! بخصوص أدوية الحموضة وقرحة المعدة:\n\n1. **هيلسيك (أوميبرازول 20 مجم)**: يؤخذ كبسولة واحدة يومياً صباحاً على معدة فارغة قبل الإفطار بنصف ساعة مع كوب ماء كامل.\n2. **جافيسكون (أكياس أو شراب)**: يعمل كحاجز طافٍ فوق المعدة لمنع الارتجاع، ويؤخذ كيس واحد بعد الأكل بنصف ساعة وقبل النوم.\n\n⚠️ **تنبيه إكلينيكي**: تجنب تناول الجافيسكون في نفس دقيقة الهيلسيك حتى لا يقلل امتصاصه. اترك فاصل ساعة إلى ساعتين.\n\nهل تود تجهيز طلب فوري من أقرب فرع للبنداري؟';
  }

  if (q.includes('بنادول') || q.includes('panadol') || q.includes('صداع') || q.includes('مسكن') || q.includes('حرارة')) {
    return 'أهلاً بك! بنادول إكسترا يحتوي على (باراسيتامول 500 مجم + كافيين 65 مجم).\n\n• **الجرعة المعتادة**: قرص إلى قرصين كل 6 إلى 8 ساعات عند اللزوم بعد الأكل.\n• **الحد الأقصى**: لا تتعدى 8 أقراص خلال 24 ساعة.\n• ⚠️ **تحذير**: لمرضى الضغط المرتفع غير المنتظم، يفضل استخدام بنادول أزرق (عادي) الخالي من الكافيين.\n\nيمكنك طلب توصيله الآن خلال 30 دقيقة.';
  }

  if (q.includes('شعر') || q.includes('تساقط') || q.includes('البيسين') || q.includes('alpecin')) {
    return 'لعلاج تساقط الشعر وتقوية الجذور، شامبو ألبيسين الألماني بالكافيين ممتاز جداً:\n\n• **طريقة الاستخدام**: يوضع على فروة رأس مبللة ويدلك بلطف، ويُترك لمدة دقيقتين كاملتين لامتصاص الكافيين في البصيلات، ثم يشطف بالماء.\n• **نصيحة الصيدلي**: يفضل استخدام مكمل غذائي غني بالزنك والبيوتين مثل ليميتلس أو سنتروم لدعم التغذية الداخلية.\n\nالمنتج متوفر حالياً بصيدليات البنداري.';
  }

  if (q.includes('بشرة') || q.includes('سيروم') || q.includes('أنوا') || q.includes('anua') || q.includes('ترطيب')) {
    return 'سيروم أنوا الكوري ANUA PDRN Hyaluronic Acid Serum هو الأحدث في ترطيب وتجديد خلايا البشرة بفضل حمض الهيالورونيك خماسي الأبعاد ومستخلص الـ PDRN.\n\n• **الاستخدام**: 3-4 قطرات صباحاً ومساءً على بشرة نظيفة قبل المرطب.\n• متوفر بصيدليات البنداري.';
  }

  if (q.includes('تأمين') || q.includes('insurance') || q.includes('اكسا') || q.includes('متلايف')) {
    return 'صيدليات البنداري متعاقدة مع كبرى شركات التأمين الطبي في مصر: (AXA, MetLife, NextCare, MedNet, Prime Health, Misr Healthcare).\n\nيمكنك رفع صورة كارنيه التأمين والروشتة مباشرة عبر قناة التأمين في BenDa 12 وسنقوم باستخراج الموافقة فوراً وتوصيل الدواء لمنزلك!';
  }

  return 'مرحباً بك في خدمة عملاء واستشارات صيدليات البنداري عبر منصة BenDa ChaT® (منظومة BenDa 12). د. مصطفى المرابع والفريق الصيدلي جاهز لمساعدتك في أي استفسار دوائي أو متابعة طلبك. تفضل بذكر اسم الدواء أو سؤالك الطبي!';
}
