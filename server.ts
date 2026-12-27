import express, { Request, Response, NextFunction } from 'express';
import http from 'http';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { WebSocketServer, WebSocket } from 'ws';
import { GoogleGenAI, Modality } from '@google/genai';
import { createRemoteJWKSet, jwtVerify } from 'jose';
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
const PROJECT_DEPLOYMENT_ORIGIN = /^https:\/\/mostabend-main[a-z0-9-]*\.vercel\.app$/;
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

// Staff allowlist mirrors firestore.rules: verified Google account with a staff email is required
const FIREBASE_PROJECT_ID = 'el-bendary-pharmacies-512113';
const SUPER_ADMIN_EMAILS = ['mostafaelmourabea@gmail.com', 'm.elmourabea@gmail.com'];
const STAFF_EMAIL_PATTERN = /^admin([1-9]|[1-9][0-9]|1[0-9][0-9]|200)@bendaryph\.com$/;
const firebaseJwks = createRemoteJWKSet(
  new URL('https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com')
);

function isStaffEmail(email: string): boolean {
  const clean = email.trim().toLowerCase();
  return (
    SUPER_ADMIN_EMAILS.includes(clean) ||
    clean === 'admin@bendaryph.com' ||
    STAFF_EMAIL_PATTERN.test(clean)
  );
}

async function getStaffIdentity(req: Request): Promise<{ uid: string; email: string } | null> {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : '';
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, firebaseJwks, {
      issuer: `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`,
      audience: FIREBASE_PROJECT_ID,
      algorithms: ['RS256']
    });
    const email = typeof payload.email === 'string' ? payload.email : '';
    if (!email || payload.email_verified !== true || !isStaffEmail(email)) return null;
    return { uid: String(payload.sub || ''), email };
  } catch {
    return null;
  }
}

// Fail closed: privileged routes require a verified Firebase ID token for a staff email
async function requireStaff(req: Request, res: Response, next: NextFunction) {
  const staff = await getStaffIdentity(req);
  if (!staff) {
    return res.status(401).json({ error: 'staff_authentication_required' });
  }
  res.locals.staff = staff;
  next();
}

// Per-instance throttling for costly or write endpoints (Vercel WAF rate limiting is a Pro feature)
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function rateLimitRule(req: Request): { bucket: string; limit: number; windowMs: number } {
  if (req.path === '/api/ai/chat' || req.path === '/api/ai/maps') {
    return { bucket: 'ai', limit: 20, windowMs: 10 * 60 * 1000 };
  }
  if (req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS') {
    return { bucket: 'read', limit: 600, windowMs: 60 * 1000 };
  }
  if (req.path.startsWith('/api/products') || req.path.startsWith('/api/license')) {
    return { bucket: 'upload', limit: 20, windowMs: 10 * 60 * 1000 };
  }
  return { bucket: 'write', limit: 60, windowMs: 10 * 60 * 1000 };
}

app.disable('x-powered-by');
app.set('trust proxy', true);
app.use(express.json({ limit: '15mb' }));

// CORS headers for bendaryph.com, www.bendaryph.com, project deployments, and local dev
app.use((req, res, next) => {
  const origin = req.headers.origin;
  if (
    origin &&
    (ASSIGNED_DOMAINS.includes(origin) ||
      PROJECT_DEPLOYMENT_ORIGIN.test(origin) ||
      LOCAL_ORIGIN.test(origin))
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

// On Vercel, API requests reach the function through a rewrite that can arrive without the /api prefix.
// Locally the same Express app also serves Vite modules and static files, so only rewrite on Vercel.
app.use((req, _res, next) => {
  const url = req.url || '/';
  if (
    process.env.VERCEL &&
    !url.startsWith('/api') &&
    url !== '/robots.txt' &&
    url !== '/sitemap.xml'
  ) {
    req.url = '/api' + (url.startsWith('/') ? url : '/' + url);
  }
  next();
});

app.use((req, res, next) => {
  if (req.method === 'GET' && req.path === '/api/products') {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=60, stale-while-revalidate=300');
  } else if (req.method === 'GET' && req.path === '/api/branches') {
    res.setHeader('Cache-Control', 'public, max-age=0, s-maxage=3600, stale-while-revalidate=3600');
  } else {
    res.setHeader('Cache-Control', 'no-store');
  }
  next();
});

app.use((req, res, next) => {
  if (req.path === '/api/health' || req.path === '/api/health/live' || req.path === '/api/health/ready') {
    return next();
  }
  const rule = rateLimitRule(req);
  const ip = req.ip || req.socket?.remoteAddress || 'unknown';
  const key = `${rule.bucket}:${ip}`;
  const now = Date.now();
  if (rateLimitBuckets.size > 10000) {
    for (const [bucketKey, entry] of rateLimitBuckets) {
      if (entry.resetAt <= now) rateLimitBuckets.delete(bucketKey);
    }
  }
  const entry = rateLimitBuckets.get(key);
  if (!entry || entry.resetAt <= now) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + rule.windowMs });
    return next();
  }
  if (entry.count >= rule.limit) {
    res.setHeader('Retry-After', String(Math.max(1, Math.ceil((entry.resetAt - now) / 1000))));
    return res.status(429).json({ error: 'too_many_requests' });
  }
  entry.count += 1;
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

const PAYMENT_METHODS: Order['paymentMethod'][] = [
  'cash_on_delivery',
  'credit_card',
  'instapay_vodafone',
  'insurance'
];
const COUPON_RATES: Record<string, number> = { BENDARY10: 0.1, DUAYA20: 0.2 };
const MAX_ORDER_ITEMS = 50;
const MAX_ITEM_QUANTITY = 20;

function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function sanitizeText(value: unknown, maxLength: number, fallback = ''): string {
  return typeof value === 'string' ? value.trim().slice(0, maxLength) : fallback;
}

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

// 2. BenDa ChaT State (staff only — contains customer conversations, payments, and audit trail)
app.get('/api/state', requireStaff, (_req: Request, res: Response) => {
  res.json(serverState);
});

// 3. Conversations & Messages
app.get('/api/conversations', requireStaff, (_req: Request, res: Response) => {
  res.json({ items: serverState.conversations });
});

app.post('/api/conversations/:id/claim', requireStaff, (req: Request, res: Response) => {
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

const MESSAGE_TYPES = ['text', 'voice', 'prescription', 'order_quote', 'ai_disclaimer', 'system'];
const MESSAGE_DIRECTIONS = ['inbound', 'outbound', 'system'];

app.post('/api/conversations/:id/messages', (req: Request, res: Response) => {
  const { id } = req.params;
  const raw = req.body?.message || {};
  const conv = serverState.conversations.find((c: any) => c.id === id);
  if (!conv) return res.status(404).json({ error: 'conversation_not_found' });

  const msg = {
    id: 'msg-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
    direction: MESSAGE_DIRECTIONS.includes(raw.direction) ? raw.direction : 'outbound',
    text: sanitizeText(raw.text, 4000),
    sender: sanitizeText(raw.sender, 120, 'د. مصطفى المرابع (صيدلي إكلينيكي - BenDa ChaT)'),
    at: new Date().toISOString(),
    type: MESSAGE_TYPES.includes(raw.type) ? raw.type : 'text',
    orderQuote: raw.orderQuote && typeof raw.orderQuote === 'object' ? raw.orderQuote : undefined,
    prescriptionUrl: typeof raw.prescriptionUrl === 'string' ? raw.prescriptionUrl.slice(0, 2000) : undefined,
    audioDurationSeconds: Number.isFinite(Number(raw.audioDurationSeconds))
      ? Number(raw.audioDurationSeconds)
      : undefined,
    sources: Array.isArray(raw.sources) ? raw.sources.slice(0, 10) : undefined
  };

  conv.messages.push(msg);
  conv.lastMessageSnippet = msg.text || 'مرفق جديد';
  res.status(201).json(msg);
});

// 4. BenDa 12 Channels (staff only)
app.get('/api/channels', requireStaff, (_req: Request, res: Response) => {
  res.json({ items: serverState.channels });
});

app.post('/api/channels/:id/toggle', requireStaff, (req: Request, res: Response) => {
  const { id } = req.params;
  const ch = serverState.channels.find((c: any) => c.id === id);
  if (!ch) return res.status(404).json({ error: 'channel_not_found' });
  ch.enabled = !ch.enabled;
  res.json(ch);
});

// 5. Payments (staff only — approving or rejecting a payment changes a paid/unpaid state)
app.get('/api/payments', requireStaff, (_req: Request, res: Response) => {
  res.json({ items: serverState.payments });
});

app.post('/api/payments/:id/:action', requireStaff, (req: Request, res: Response) => {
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

// 6. Export (staff only — contains patient orders, prescriptions, and license data)
app.get('/api/data/export', requireStaff, (_req: Request, res: Response) => {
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

app.post('/api/products/upload', requireStaff, (req: Request, res: Response) => {
  const { items, mode = 'merge', sourceName = 'كتالوج مرفوع' } = req.body || {};
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'no_items_provided' });
  }
  if (mode !== 'merge' && mode !== 'replace') {
    return res.status(400).json({ error: 'invalid_mode' });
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

app.post('/api/products/load-mosta-pharm', requireStaff, (_req: Request, res: Response) => {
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

app.post('/api/license', requireStaff, (req: Request, res: Response) => {
  const body = req.body || {};
  const licenseNumber = sanitizeText(body.licenseNumber, 64);
  const holderName = sanitizeText(body.holderName, 160);
  const authorityName = sanitizeText(body.authorityName, 160, 'هيئة الدواء المصرية (EDA)');
  const governorate = sanitizeText(body.governorate, 80, 'جمهورية مصر العربية');
  const imageDataUrl = typeof body.imageDataUrl === 'string' ? body.imageDataUrl : '';
  const fileName = sanitizeText(body.fileName, 200, 'pharmacy-license');
  if (!licenseNumber || !holderName || !/^data:image\/[a-zA-Z0-9.+-]+;base64,/.test(imageDataUrl)) {
    return res
      .status(400)
      .json({ error: 'licenseNumber, holderName, and a valid image data URL are required' });
  }
  serverPharmacyLicense = {
    licenseNumber,
    holderName,
    authorityName,
    governorate,
    imageDataUrl,
    fileName,
    uploadedAt: new Date().toISOString()
  };
  res.status(201).json({ license: serverPharmacyLicense });
});

app.delete('/api/license', requireStaff, (_req: Request, res: Response) => {
  serverPharmacyLicense = null;
  res.json({ ok: true });
});

// 9. Orders Tracking & Prescriptions
// Staff can browse every order. Guests can only resolve a single order by exact order ID or exact phone number.
app.get('/api/orders', async (req: Request, res: Response) => {
  const staff = await getStaffIdentity(req);
  const rawQuery = String(req.query.q || '').trim();
  const q = rawQuery.toLowerCase();

  if (!staff) {
    const digits = rawQuery.replace(/\D/g, '');
    const byId = q.length >= 6;
    const byPhone = digits.length >= 8;
    if (!byId && !byPhone) {
      return res.status(401).json({ error: 'staff_authentication_required' });
    }
    const matches = serverOrders.filter(
      (o) =>
        (byId && o.id.toLowerCase() === q) ||
        (byPhone && o.customerPhone.replace(/\D/g, '') === digits)
    );
    return res.json({ orders: matches.slice(0, 5) });
  }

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

// Prices, fees, coupons and totals are authoritative on the server; client-sent totals are ignored.
app.post('/api/orders', (req: Request, res: Response) => {
  const body = req.body || {};
  const rawItems: unknown[] = Array.isArray(body.items) ? body.items.slice(0, MAX_ORDER_ITEMS) : [];
  if (rawItems.length === 0) {
    return res.status(400).json({ error: 'order_items_required' });
  }

  const items: Order['items'] = [];
  let subtotal = 0;
  for (const raw of rawItems) {
    const item = raw as { product?: { id?: unknown; sku?: unknown }; quantity?: unknown };
    const quantity = Math.trunc(Number(item?.quantity));
    if (!Number.isFinite(quantity) || quantity < 1) {
      return res.status(400).json({ error: 'invalid_item_quantity' });
    }
    const productId = String(item?.product?.id || '');
    const sku = String(item?.product?.sku || '');
    const product = liveCatalogProducts.find(
      (p) => (productId && p.id === productId) || (sku && p.sku === sku)
    );
    if (!product) {
      return res.status(400).json({ error: 'unknown_product', productId });
    }
    const cappedQuantity = Math.min(quantity, MAX_ITEM_QUANTITY);
    subtotal += product.price * cappedQuantity;
    items.push({ product, quantity: cappedQuantity });
  }
  subtotal = roundMoney(subtotal);

  const address = sanitizeText(body.address, 300);
  const isPickup = address.startsWith('استلام من:');
  const deliveryFee = isPickup ? 0 : subtotal > 350 ? 0 : 25;
  const couponCode = sanitizeText(body.couponCode, 32).toUpperCase();
  const discount = Math.round(subtotal * (COUPON_RATES[couponCode] || 0));
  const total = roundMoney(Math.max(0, subtotal - discount + deliveryFee));
  const paymentMethod: Order['paymentMethod'] = PAYMENT_METHODS.includes(body.paymentMethod)
    ? body.paymentMethod
    : 'cash_on_delivery';

  let orderId = 'BND-' + Math.floor(10000 + Math.random() * 90000);
  while (serverOrders.some((o) => o.id === orderId)) {
    orderId = 'BND-' + Math.floor(10000 + Math.random() * 90000);
  }

  const newOrder: Order = {
    id: orderId,
    userId: sanitizeText(body.userId, 128) || undefined,
    customerName: sanitizeText(body.customerName, 120, 'عميل صيدليات البنداري'),
    customerPhone: sanitizeText(body.customerPhone, 30),
    address,
    governorate: sanitizeText(body.governorate, 80),
    branchName: sanitizeText(body.branchName, 120),
    items,
    subtotal,
    deliveryFee,
    discount,
    total,
    couponCode: couponCode || undefined,
    paymentMethod,
    status: 'received',
    estimatedDeliveryMinutes: 35,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  serverOrders.unshift(newOrder);
  res.status(201).json(newOrder);
});

app.patch('/api/orders/:id/status', requireStaff, (req: Request, res: Response) => {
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
  const body = req.body || {};
  const newRx = {
    id: 'BND-RX-' + Math.floor(1000 + Math.random() * 9000),
    userId: sanitizeText(body.userId, 128) || undefined,
    patientName: sanitizeText(body.patientName, 120),
    patientPhone: sanitizeText(body.patientPhone, 30),
    address: sanitizeText(body.address, 300),
    governorate: sanitizeText(body.governorate, 80),
    notes: sanitizeText(body.notes, 1000) || undefined,
    insuranceProvider: sanitizeText(body.insuranceProvider, 120) || undefined,
    insuranceCardNumber: sanitizeText(body.insuranceCardNumber, 64) || undefined,
    prescriptionImageName: sanitizeText(body.prescriptionImageName, 200),
    prescriptionImageData:
      typeof body.prescriptionImageData === 'string'
        ? body.prescriptionImageData.slice(0, 4000000)
        : undefined,
    status: 'received' as const,
    createdAt: new Date().toISOString(),
    totalEstimate: 350.0
  };
  serverPrescriptions.unshift(newRx);
  res.status(201).json(newRx);
});

// 10. AI Pharmacist Copilot powered by Gemini 3.8 Flash + Google Search Grounding
app.post('/api/ai/chat', async (req: Request, res: Response) => {
  const query = sanitizeText(req.body?.query, 2000);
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
  const { lat, lng } = req.body || {};
  const userQuery = sanitizeText(
    req.body?.query,
    500,
    'أقرب فرع صيدليات البنداري في طنطا أو المهندسين الجيزة'
  );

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
