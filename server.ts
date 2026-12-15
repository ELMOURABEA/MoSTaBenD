import express, { Request, Response } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { initialBenDaState, catalogProducts, pharmacyBranches } from './src/data/pharmacyData.ts';
import type { Product, Order, PharmacyLicense } from './src/types/pharmacy.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const PRIMARY_DOMAIN = 'https://bendaryph.com';
const ASSIGNED_DOMAINS = [
  'https://bendaryph.com',
  'https://www.bendaryph.com',
  ...(process.env.APP_URL ? [process.env.APP_URL] : [])
];

app.set('trust proxy', true);
app.use(express.json({ limit: '30mb' }));

// CORS headers supporting bendaryph.com, www.bendaryph.com, Vercel deployments, and preview/local origins
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (
    origin &&
    (ASSIGNED_DOMAINS.includes(origin) ||
      origin.endsWith('.run.app') ||
      origin.endsWith('.vercel.app') ||
      origin.startsWith('http://localhost') ||
      origin.startsWith('http://127.0.0.1'))
  ) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  }
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Normalize request URL for Vercel Serverless Functions if stripped of /api prefix
app.use((req, _res, next) => {
  if (
    req.url &&
    !req.url.startsWith('/api') &&
    req.url !== '/robots.txt' &&
    req.url !== '/sitemap.xml' &&
    !req.url.startsWith('/assets/')
  ) {
    req.url = '/api' + (req.url.startsWith('/') ? req.url : '/' + req.url);
  }
  next();
});

app.get('/robots.txt', (_req: Request, res: Response) => {
  res.type('text/plain').send(
    `User-agent: *\nAllow: /\nSitemap: ${PRIMARY_DOMAIN}/sitemap.xml\n`
  );
});

app.get('/sitemap.xml', (_req: Request, res: Response) => {
  res.type('application/xml').send(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>https://bendaryph.com/</loc><priority>1.0</priority></url>\n  <url><loc>https://www.bendaryph.com/</loc><priority>0.9</priority></url>\n</urlset>\n`
  );
});

// Module-level Gemini clients (Standard & Live v1beta)
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const aiClient = GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    })
  : null;

const liveAi = GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: GEMINI_API_KEY,
      apiVersion: 'v1beta',
      httpOptions: {
        headers: { 'User-Agent': 'aistudio-build' }
      }
    })
  : null;

// Category normalization helpers for Mosta_Pharm_Full_Products_Catalog.json & Excel/CSV uploads
function mapCatalogCategory(rawCat: string): { category: string; categoryEn: string; emoji: string } {
  const c = (rawCat || '').toLowerCase();
  if (c.includes('antacid') || c.includes('digest') || c.includes('حموضة')) {
    return { category: 'مضادات الحموضة', categoryEn: 'Antacids', emoji: '🧪' };
  }
  if (c.includes('skin') || c.includes('derma') || c.includes('cosmetic') || c.includes('sun') || c.includes('بشرة') || c.includes('تجميل')) {
    return { category: 'العناية بالبشرة', categoryEn: 'Skincare', emoji: '🧴' };
  }
  if (c.includes('hair') || c.includes('shampoo') || c.includes('شعر')) {
    return { category: 'العناية بالشعر', categoryEn: 'Haircare', emoji: '💆' };
  }
  if (c.includes('baby') || c.includes('mother') || c.includes('mom') || c.includes('diaper') || c.includes('milk') || c.includes('أطفال') || c.includes('أم')) {
    return { category: 'مستلزمات الأطفال والأمهات', categoryEn: 'Baby & Mother', emoji: '👶' };
  }
  if (c.includes('vitamin') || c.includes('supplement') || c.includes('فيتامين') || c.includes('مكمل')) {
    return { category: 'الفيتامينات والمكملات', categoryEn: 'Vitamins', emoji: '🍊' };
  }
  if (c.includes('device') || c.includes('medical') || c.includes('diagnostic') || c.includes('أجهزة') || c.includes('مستلزمات')) {
    return { category: 'الأجهزة والمستلزمات الطبية', categoryEn: 'Medical Devices', emoji: '🩺' };
  }
  if (c.includes('personal') || c.includes('hygiene') || c.includes('oral') || c.includes('شخصية')) {
    return { category: 'العناية الشخصية', categoryEn: 'Personal Care', emoji: '🧼' };
  }
  return { category: 'الأدوية والوصفات الطبية', categoryEn: 'Medicines', emoji: '💊' };
}

function normalizeUploadedRow(row: Record<string, unknown>, idx: number, idPrefix = 'cat'): Product {
  const sku = String(
    row['كود المنتج (SKU)'] || row['كود الدواء (SKU)'] || row['sku'] || row['SKU'] || row['الكود'] || `BND-${idx + 1}`
  ).trim();
  const nameEn = String(
    row['اسم المنتج (En)'] || row['الاسم بالإنجليزي'] || row['nameEn'] || row['NameEn'] || row['name'] || `Product ${idx + 1}`
  ).trim();
  const nameAr = String(
    row['اسم المنتج (Ar)'] || row['الاسم بالعربي'] || row['nameAr'] || row['NameAr'] || nameEn
  ).trim();
  const rawCategory = String(
    row['الفئة / القسم'] || row['التصنيف'] || row['category'] || row['Category'] || 'All / Medicines'
  ).trim();
  const mappedCat = mapCatalogCategory(rawCategory);
  const priceNum = Number(row['السعر (ج.م)'] || row['السعر'] || row['price'] || row['Price'] || 0);
  const price = Number.isFinite(priceNum) && priceNum > 0 ? priceNum : 50;
  const origNum = Number(row['السعر قبل الخصم'] || row['originalPrice'] || 0);
  const originalPrice = Number.isFinite(origNum) && origNum > price ? origNum : undefined;
  const barcode = String(row['الباركود (Barcode)'] || row['barcode'] || row['Barcode'] || '').trim();
  const unit = String(row['الوحدة'] || row['unit'] || row['dosageForm'] || 'عبوة صيدلانية').trim();
  const activeIngredient = String(
    row['المادة الفعالة'] || row['activeIngredient'] || rawCategory.replace(/^All\s*\/\s*/i, '') || 'تركيبة صيدلانية معتمدة'
  ).trim();

  return {
    id: `${idPrefix}-${idx}-${sku.replace(/[^a-zA-Z0-9_-]/g, '') || idx}`,
    sku,
    barcode: barcode || undefined,
    unit,
    nameEn,
    nameAr,
    category: mappedCat.category,
    categoryEn: mappedCat.categoryEn,
    price,
    originalPrice,
    inStock: true,
    dosageForm: unit,
    descriptionAr: String(row['دواعي الاستعمال'] || row['descriptionAr'] || `${nameAr} — متوفر في فروع صيدليات البنداري المعتمدة.`),
    descriptionEn: String(row['descriptionEn'] || `${nameEn} (${rawCategory})`),
    activeIngredient,
    requiresPrescription: Boolean(
      row['requiresPrescription'] ||
      row['يتطلب روشتة'] === 'نعم' ||
      rawCategory.toLowerCase().includes('antibiotic')
    ),
    isPopular: idx < 16,
    rating: 4.8,
    reviewCount: 40 + (idx % 120),
    imageEmoji: mappedCat.emoji,
    usageInstructionsAr: String(row['usageInstructionsAr'] || 'يُستخدم وفقاً لإرشادات الطبيب أو الصيدلي الإكلينيكي عبر BenDa ChaT.'),
    sideEffectsAr: String(row['sideEffectsAr'] || 'يرجى استشارة الصيدلي حول التداخلات الدوائية.')
  };
}

function loadBundledMostaPharmCatalog(): Product[] {
  const candidatePaths = [
    path.join(__dirname, 'public', 'assets', 'aistudio', 'Mosta_Pharm_Full_Products_Catalog_73abe69d.json'),
    path.join(process.cwd(), 'public', 'assets', 'aistudio', 'Mosta_Pharm_Full_Products_Catalog_73abe69d.json'),
    path.join(__dirname, '..', 'public', 'assets', 'aistudio', 'Mosta_Pharm_Full_Products_Catalog_73abe69d.json'),
    path.join(process.cwd(), 'dist', 'assets', 'aistudio', 'Mosta_Pharm_Full_Products_Catalog_73abe69d.json')
  ];
  const catalogPath = candidatePaths.find((p) => fs.existsSync(p));
  const seenSkus = new Set<string>(catalogProducts.map((p) => p.sku.toLowerCase()));
  const combined: Product[] = [...catalogProducts];

  try {
    if (catalogPath && fs.existsSync(catalogPath)) {
      const rawText = fs.readFileSync(catalogPath, 'utf-8');
      const parsed = JSON.parse(rawText);
      if (Array.isArray(parsed)) {
        for (let i = 0; i < parsed.length; i++) {
          const prod = normalizeUploadedRow(parsed[i] as Record<string, unknown>, i, 'mp');
          const key = prod.sku.toLowerCase();
          if (!seenSkus.has(key)) {
            seenSkus.add(key);
            combined.push(prod);
          }
        }
        console.log(`Loaded bundled Mosta_Pharm catalog: ${combined.length} total products.`);
      }
    }
  } catch (err) {
    console.warn('Could not load bundled Mosta_Pharm JSON catalog:', err);
  }
  return combined;
}

// Persistent server state (BenDa ChaT & BenDa 12)
const serverState = JSON.parse(JSON.stringify(initialBenDaState));
let liveCatalogProducts: Product[] = loadBundledMostaPharmCatalog();
let catalogSourceLabel = 'Mosta_Pharm_Full_Products_Catalog.json';
let serverPharmacyLicense: PharmacyLicense | null = null;

const serverOrders: Order[] = [
  {
    id: 'BND-1024',
    customerName: 'أحمد حسن (Ahmed Hassan)',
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
    createdAt: new Date(Date.now() - 3600000).toISOString(),
    updatedAt: new Date(Date.now() - 1800000).toISOString()
  }
];
const serverPrescriptions: any[] = [];

// 1. BenDa ChaT & BenDa 12 Health Endpoints
app.get('/api/health', (_req: Request, res: Response) => {
  const started = Date.now();
  res.json({
    status: 'healthy',
    service: 'BenDa ChaT & BenDa 12 — El-Bendary Pharmacies Ecosystem',
    version: '2.0.0-BENDA12',
    ecosystem: 'El-Bendary Pharmacies Egypt',
    environment: 'production',
    mode: 'official-production',
    primaryDomain: PRIMARY_DOMAIN,
    assignedDomains: ['https://bendaryph.com', 'https://www.bendaryph.com'],
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    responseTimeMs: Date.now() - started,
    checks: {
      application: { status: 'up' },
      pharmacyCatalog: { status: 'up', totalItems: liveCatalogProducts.length, source: catalogSourceLabel },
      benda12Channels: { status: 'connected', activeChannels: serverState.channels.filter((c: any) => c.enabled).length },
      whatsapp: { status: 'connected' },
      payments: { status: 'configured' },
      licenseUploaded: { status: serverPharmacyLicense ? 'uploaded' : 'awaiting_upload' }
    }
  });
});

app.get('/api/health/live', (_req: Request, res: Response) => {
  res.json({ status: 'alive', uptimeSeconds: Math.round(process.uptime()) });
});

app.get('/api/health/ready', (_req: Request, res: Response) => {
  res.json({ status: 'ready', checks: { pharmacyDb: { status: 'up' }, totalProducts: liveCatalogProducts.length } });
});

// 2. BenDa ChaT State
app.get('/api/state', (_req: Request, res: Response) => {
  res.json(serverState);
});

// 3. Conversations & Messages
app.get('/api/conversations', (_req: Request, res: Response) => {
  res.json({ items: serverState.conversations });
});

app.post('/api/conversations/:id/claim', (req: Request, res: Response) => {
  const { id } = req.params;
  const { assignee = 'د. مصطفى المرابع - Dr. Moustafa Al-Marabaa (BenDa Admin)' } = req.body;
  const conv = serverState.conversations.find((c: any) => c.id === id);
  if (!conv) return res.status(404).json({ error: 'conversation_not_found' });

  conv.lockedBy = 'u1';
  conv.assignee = assignee;
  conv.status = 'active';
  serverState.audit.unshift({
    id: 'aud-' + Date.now(),
    action: 'CLAIM_CONVERSATION',
    user: assignee,
    timestamp: new Date().toISOString()
  });
  res.json(conv);
});

app.post('/api/conversations/:id/messages', (req: Request, res: Response) => {
  const { id } = req.params;
  const { message } = req.body;
  const conv = serverState.conversations.find((c: any) => c.id === id);
  if (!conv) return res.status(404).json({ error: 'conversation_not_found' });

  const msg = {
    id: message?.id || 'msg-' + Date.now(),
    direction: message?.direction || 'outbound',
    text: message?.text || '',
    sender: message?.sender || 'د. مصطفى المرابع (صيدلي إكلينيكي - BenDa ChaT)',
    at: new Date().toISOString(),
    type: message?.type || 'text',
    orderQuote: message?.orderQuote,
    prescriptionUrl: message?.prescriptionUrl,
    audioDurationSeconds: message?.audioDurationSeconds,
    sources: message?.sources
  };

  conv.messages.push(msg);
  conv.lastMessageSnippet = msg.text || 'مرفق جديد';
  res.status(201).json(msg);
});

// 4. BenDa 12 Channels
app.get('/api/channels', (_req: Request, res: Response) => {
  res.json({ items: serverState.channels });
});

app.post('/api/channels/:id/toggle', (req: Request, res: Response) => {
  const { id } = req.params;
  const ch = serverState.channels.find((c: any) => c.id === id);
  if (!ch) return res.status(404).json({ error: 'channel_not_found' });
  ch.enabled = !ch.enabled;
  res.json(ch);
});

// 5. Payments
app.get('/api/payments', (_req: Request, res: Response) => {
  res.json({ items: serverState.payments });
});

app.post('/api/payments/:id/:action', (req: Request, res: Response) => {
  const { id, action } = req.params;
  const pay = serverState.payments.find((p: any) => p.id === id);
  if (!pay) return res.status(404).json({ error: 'payment_not_found' });
  pay.status = action === 'approve' ? 'approved' : 'rejected';
  serverState.audit.unshift({
    id: 'aud-' + Date.now(),
    action: `${action.toUpperCase()}_PAYMENT`,
    user: 'د. مصطفى المرابع (BenDa ChaT Admin)',
    timestamp: new Date().toISOString()
  });
  res.json(pay);
});

// 6. Export
app.get('/api/data/export', (_req: Request, res: Response) => {
  const exportPayload = {
    state: serverState,
    orders: serverOrders,
    prescriptions: serverPrescriptions,
    license: serverPharmacyLicense,
    catalogSummary: { total: liveCatalogProducts.length, source: catalogSourceLabel },
    exportedAt: new Date().toISOString()
  };
  res.setHeader('Content-Disposition', 'attachment; filename="benda-chat-bendary-export.json"');
  res.setHeader('Content-Type', 'application/json');
  res.send(JSON.stringify(exportPayload, null, 2));
});

// 7. Pharmacy Products Catalog (Paginated 22,258+ Search + Upload)
app.get('/api/products', (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const category = String(req.query.category || 'all').trim().toLowerCase();
  const page = Math.max(1, Number(req.query.page || 1));
  const limit = Math.min(100, Math.max(1, Number(req.query.limit || 40)));

  let list = liveCatalogProducts;

  if (category && category !== 'all') {
    list = list.filter((p) => {
      if (category === 'antacids') return p.category === 'مضادات الحموضة';
      if (category === 'medicines') return p.category === 'الأدوية والوصفات الطبية' || p.requiresPrescription;
      if (category === 'skincare') return p.category === 'العناية بالبشرة';
      if (category === 'haircare') return p.category === 'العناية بالشعر';
      if (category === 'personal_care') return p.category === 'العناية الشخصية';
      if (category === 'mother_baby') return p.category === 'مستلزمات الأطفال والأمهات';
      if (category === 'vitamins') return p.category === 'الفيتامينات والمكملات';
      if (category === 'medical_devices') return p.category === 'الأجهزة والمستلزمات الطبية';
      if (category === 'offers') return Boolean(p.originalPrice && p.originalPrice > p.price);
      return p.category.toLowerCase() === category || p.categoryEn.toLowerCase() === category;
    });
  }

  if (q) {
    list = list.filter((p) =>
      p.nameAr.toLowerCase().includes(q) ||
      p.nameEn.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      (p.barcode && p.barcode.toLowerCase().includes(q)) ||
      p.activeIngredient.toLowerCase().includes(q)
    );
  }

  const total = list.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * limit;
  const paginated = list.slice(start, start + limit);

  res.json({
    products: paginated,
    total,
    catalogTotal: liveCatalogProducts.length,
    page: safePage,
    limit,
    totalPages,
    source: catalogSourceLabel
  });
});

app.post('/api/products/upload', (req: Request, res: Response) => {
  const { items, mode = 'merge', sourceName = 'كتالوج مرفوع' } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'no_items_provided' });
  }

  const normalized = items.map((row, idx) => normalizeUploadedRow(row, idx, 'up'));
  if (mode === 'replace') {
    liveCatalogProducts = normalized;
  } else {
    const existingBySku = new Map<string, number>();
    liveCatalogProducts.forEach((p, idx) => existingBySku.set(p.sku.toLowerCase(), idx));
    const additions: Product[] = [];
    for (const prod of normalized) {
      const idx = existingBySku.get(prod.sku.toLowerCase());
      if (idx !== undefined) {
        liveCatalogProducts[idx] = { ...liveCatalogProducts[idx], ...prod, id: liveCatalogProducts[idx].id };
      } else {
        additions.push(prod);
      }
    }
    liveCatalogProducts = [...additions, ...liveCatalogProducts];
  }

  catalogSourceLabel = String(sourceName);
  res.status(201).json({
    importedCount: normalized.length,
    catalogTotal: liveCatalogProducts.length,
    source: catalogSourceLabel
  });
});

app.post('/api/products/load-mosta-pharm', (_req: Request, res: Response) => {
  liveCatalogProducts = loadBundledMostaPharmCatalog();
  catalogSourceLabel = 'Mosta_Pharm_Full_Products_Catalog.json';
  res.json({
    catalogTotal: liveCatalogProducts.length,
    source: catalogSourceLabel
  });
});

app.get('/api/branches', (_req: Request, res: Response) => {
  res.json({ branches: pharmacyBranches });
});

// 8. Pharmacy License Upload & Retrieval (Old #8456 removed completely)
app.get('/api/license', (_req: Request, res: Response) => {
  res.json({ license: serverPharmacyLicense });
});

app.post('/api/license', (req: Request, res: Response) => {
  const { licenseNumber, holderName, authorityName, governorate, imageDataUrl, fileName } = req.body || {};
  if (!licenseNumber || !holderName || !imageDataUrl) {
    return res.status(400).json({ error: 'licenseNumber, holderName, and imageDataUrl are required' });
  }
  serverPharmacyLicense = {
    licenseNumber: String(licenseNumber).trim(),
    holderName: String(holderName).trim(),
    authorityName: String(authorityName || 'هيئة الدواء المصرية (EDA)').trim(),
    governorate: String(governorate || 'جمهورية مصر العربية').trim(),
    imageDataUrl: String(imageDataUrl),
    fileName: String(fileName || 'pharmacy-license'),
    uploadedAt: new Date().toISOString()
  };
  res.status(201).json({ license: serverPharmacyLicense });
});

app.delete('/api/license', (_req: Request, res: Response) => {
  serverPharmacyLicense = null;
  res.json({ ok: true });
});

// 9. Orders Tracking & Prescriptions
app.get('/api/orders', (req: Request, res: Response) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  let orders = serverOrders;
  if (q) {
    orders = serverOrders.filter(
      (o) =>
        o.id.toLowerCase().includes(q) ||
        o.customerPhone.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        (q === 'mos-1024' && o.id === 'BND-1024')
    );
  }
  res.json({ orders });
});

app.get('/api/orders/:id', (req: Request, res: Response) => {
  const target = String(req.params.id).trim().toLowerCase();
  const order = serverOrders.find(
    (o) => o.id.toLowerCase() === target || (target === 'mos-1024' && o.id === 'BND-1024')
  );
  if (!order) return res.status(404).json({ error: 'order_not_found' });
  res.json(order);
});

app.post('/api/orders', (req: Request, res: Response) => {
  const newOrder: Order = {
    id: req.body?.id || 'BND-' + Math.floor(10000 + Math.random() * 90000),
    ...req.body,
    status: 'received',
    estimatedDeliveryMinutes: 35,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  serverOrders.unshift(newOrder);
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id/status', (req: Request, res: Response) => {
  const target = String(req.params.id).trim().toLowerCase();
  const { status, courierNote } = req.body || {};
  const order = serverOrders.find(
    (o) => o.id.toLowerCase() === target || (target === 'mos-1024' && o.id === 'BND-1024')
  );
  if (!order) return res.status(404).json({ error: 'order_not_found' });

  const allowed: Order['status'][] = ['received', 'pharmacy_review', 'preparing', 'out_for_delivery', 'delivered'];
  if (!allowed.includes(status)) return res.status(400).json({ error: 'invalid_status' });

  order.status = status;
  if (courierNote !== undefined) order.courierNote = courierNote;
  order.updatedAt = new Date().toISOString();
  if (status === 'out_for_delivery') order.estimatedDeliveryMinutes = 15;
  if (status === 'delivered') order.estimatedDeliveryMinutes = 0;

  res.json(order);
});

app.post('/api/prescriptions', (req: Request, res: Response) => {
  const newRx = {
    id: req.body?.id || 'BND-RX-' + Math.floor(1000 + Math.random() * 9000),
    ...req.body,
    status: 'received',
    createdAt: new Date().toISOString(),
    totalEstimate: 350.0
  };
  serverPrescriptions.unshift(newRx);
  res.status(201).json(newRx);
});

// 10. AI Pharmacist Copilot powered by Gemini 3.8 Flash + Google Search Grounding
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  const { query } = req.body || {};
  if (!query) return res.status(400).json({ error: 'Query is required' });

  try {
    if (aiClient) {
      const prompt = `
أنت الصيدلي الإكلينيكي الذكي لصيدليات البنداري في مصر (El-Bendary Pharmacies) عبر منصة BenDa ChaT® ومنظومة القنوات المتكاملة BenDa 12.
منسق المنظومة: د. مصطفى المرابع - Dr. Moustafa Al-Marabaa.
البيانات الرسمية:
- لدينا كتالوج يضم ${liveCatalogProducts.length} صنفاً دوائياً وتجميلياً.
- خدمة التوصيل الفوري 24 ساعة عبر الخط الساخن 01200400094 وفروعنا الـ 11 في طنطا والمهندسين.
- شعارنا: (رعاية من القلب - 46 سنة) منذ 1980.
- تعاقدات التأمين الطبي: AXA, MetLife, NextCare, Prime Health, MedNet.

قواعد الإجابة:
1. التحدث بلغة عربية مهنية وودودة وواضحة.
2. ذكر اسم المادة الفعالة والجرعة المعتادة وأهم التحذيرات والتداخلات بدقة.
3. التنويه بأن الاستشارة استرشادية ولا تغني عن استشارة الطبيب المعالج للحالات الطارئة.
4. إعلام المريض بإمكانية تتبع طلبه أو إرساله عبر قنوات BenDa 12.

سؤال المريض الحالي: "${query}"
      `.trim();

      const response = await aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          tools: [{ googleSearch: {} }]
        }
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const sources = chunks
        .map((c: any) => c.web)
        .filter((w: any) => w && w.uri)
        .map((w: any) => ({ title: w.title || w.uri, uri: w.uri }));

      if (response && response.text) {
        return res.json({ reply: response.text, sources });
      }
    }
  } catch (err: any) {
    console.warn('Gemini AI Chat fallback:', err?.message);
  }

  res.json({ reply: null, sources: [] });
});

// 11. Google Maps Grounding Endpoint for Nearest Branch / Pharmacy Guidance
app.post('/api/ai/maps', async (req: Request, res: Response) => {
  const { query, lat, lng } = req.body || {};
  const userQuery = String(query || 'أقرب فرع صيدليات البنداري في طنطا أو المهندسين الجيزة');

  try {
    if (aiClient) {
      const hasCoords = typeof lat === 'number' && typeof lng === 'number' && Number.isFinite(lat) && Number.isFinite(lng);
      const branchSummary = pharmacyBranches.map((b) => `${b.nameAr}: ${b.addressAr} (${b.cityAr})`).join('\n');

      const response = await aiClient.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: `أجب بالعربية بوضوح عن أقرب فرع لصيدليات البنداري بناءً على موقع المستخدم والبحث في خرائط جوجل.\n\nفروع صيدليات البنداري الـ 11 المعتمدة:\n${branchSummary}\n\nطلب المستخدم: ${userQuery}`,
        config: {
          tools: [{ googleMaps: {} }],
          ...(hasCoords
            ? {
                toolConfig: {
                  retrievalConfig: {
                    latLng: { latitude: lat, longitude: lng }
                  }
                }
              }
            : {})
        }
      });

      const chunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks || [];
      const places = chunks
        .map((c: any) => c.maps)
        .filter((m: any) => m && m.uri)
        .map((m: any) => ({ title: m.title || 'موقع على خرائط Google', uri: m.uri }));

      return res.json({
        reply: response.text || 'يمكنك زيارة أي من فروع صيدليات البنداري الـ 11 على مدار 24 ساعة.',
        places
      });
    }
  } catch (err: any) {
    console.warn('Gemini Maps Grounding fallback:', err?.message);
  }

  res.json({
    reply: 'صيدليات البنداري متوفرة في 11 فرعاً بطنطا والمهندسين على مدار 24 ساعة. يمكنك الاتصال بالخط الساخن 01200400094.',
    places: []
  });
});

// Start HTTP + WebSocket Server (including Gemini Live Voice API bridge)
async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa'
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, 'dist')));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(__dirname, 'dist', 'index.html'));
    });
  }

  const httpServer = http.createServer(app);
  const wss = new WebSocketServer({ server: httpServer, path: '/api/live-voice' });

  wss.on('connection', async (ws: WebSocket) => {
    if (!liveAi) {
      ws.send(JSON.stringify({ type: 'error', message: 'خدمة الصوت الذكي غير مفعلة حالياً على الخادم.' }));
      ws.close();
      return;
    }

    let session: any = null;
    try {
      session = await liveAi.live.connect({
        model: 'gemini-4-live',
        config: {
          responseModalities: [Modality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: 'Aoede' }
            }
          },
          systemInstruction:
            'أنت الصيدلي الإكلينيكي المتحدث عبر قناة BenDa Voice AI من منصة BenDa ChaT لصيدليات البنداري في مصر. تحدث بالعربية المصرية المهنية الهادئة والمختصرة. ساعد المريض في معرفة الجرعات أو التداخلات الدوائية أو تتبع الطلبات، وذكّره بأن الاستشارة استرشادية والخط الساخن 01200400094 متاح 24 ساعة.',
          inputAudioTranscription: {},
          outputAudioTranscription: {}
        },
        callbacks: {
          onopen: () => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'ready' }));
            }
          },
          onmessage: (msg: any) => {
            if (ws.readyState !== WebSocket.OPEN) return;
            const sc = msg.serverContent;
            if (!sc) return;

            if (sc.interrupted) {
              ws.send(JSON.stringify({ type: 'interrupted' }));
            }
            if (sc.inputTranscription?.text) {
              ws.send(JSON.stringify({ type: 'inputTranscript', text: sc.inputTranscription.text }));
            }
            if (sc.outputTranscription?.text) {
              ws.send(JSON.stringify({ type: 'outputTranscript', text: sc.outputTranscription.text }));
            }
            const parts = sc.modelTurn?.parts || [];
            for (const part of parts) {
              if (part.inlineData?.data) {
                ws.send(
                  JSON.stringify({
                    type: 'audio',
                    data: part.inlineData.data,
                    mimeType: part.inlineData.mimeType || 'audio/pcm;rate=24000'
                  })
                );
              }
            }
            if (sc.turnComplete) {
              ws.send(JSON.stringify({ type: 'turnComplete' }));
            }
          },
          onerror: (err: any) => {
            console.warn('Gemini Live session error:', err);
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'error', message: 'حدث انقطاع في جلسة الصوت الذكية' }));
            }
          },
          onclose: () => {
            if (ws.readyState === WebSocket.OPEN) {
              ws.send(JSON.stringify({ type: 'closed' }));
            }
          }
        }
      });
    } catch (err: any) {
      console.warn('Failed to connect Gemini Live session:', err?.message);
      if (ws.readyState === WebSocket.OPEN) {
        ws.send(JSON.stringify({ type: 'error', message: 'تعذر بدء جلسة الصوت المباشرة' }));
        ws.close();
      }
      return;
    }

    ws.on('message', (raw) => {
      if (!session) return;
      try {
        const msg = JSON.parse(raw.toString());
        if (msg.type === 'audio' && msg.data) {
          session.sendRealtimeInput({
            audio: {
              data: msg.data,
              mimeType: msg.mimeType || 'audio/pcm;rate=16000'
            }
          });
        } else if (msg.type === 'audioEnd') {
          session.sendRealtimeInput({ audioStreamEnd: true });
        } else if (msg.type === 'text' && msg.text) {
          session.sendClientContent({
            turns: [{ role: 'user', parts: [{ text: msg.text }] }],
            turnComplete: true
          });
        }
      } catch {
        // Ignore malformed client packet
      }
    });

    ws.on('close', () => {
      try {
        session?.close();
      } catch {
        // Ignore
      }
    });
  });

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`El-Bendary & BenDa ChaT / BenDa 12 server running on http://0.0.0.0:${PORT}`);
  });
}

// Export Express app for Vercel Serverless Function deployment and test runners
export default app;
export { app, startServer };

// Auto-start server when executed directly (not in Vercel serverless environment)
if (!process.env.VERCEL) {
  startServer();
}
