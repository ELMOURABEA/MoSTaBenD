import { Product, Branch, InsuranceProvider } from '../types/pharmacy';
import { BenDaState } from '../types/chat';

export const pharmacyCategories = [
  { id: 'all', nameAr: 'كافة الأقسام', nameEn: 'All Categories', icon: 'Grid' },
  { id: 'antacids', nameAr: 'مضادات الحموضة والجهاز الهضمي', nameEn: 'Antacids & Digestive', icon: 'Pill' },
  { id: 'medicines', nameAr: 'الأدوية والوصفات الطبية', nameEn: 'Prescriptions & Rx', icon: 'HeartPulse' },
  { id: 'skincare', nameAr: 'العناية بالبشرة', nameEn: 'Skincare', icon: 'Sparkles' },
  { id: 'haircare', nameAr: 'العناية بالشعر', nameEn: 'Haircare', icon: 'Scissors' },
  { id: 'personal_care', nameAr: 'العناية الشخصية', nameEn: 'Personal Care', icon: 'Smile' },
  { id: 'mother_baby', nameAr: 'مستلزمات الأطفال والأمهات', nameEn: 'Baby & Mother', icon: 'Baby' },
  { id: 'vitamins', nameAr: 'الفيتامينات والمكملات', nameEn: 'Vitamins & Supplements', icon: 'Zap' },
  { id: 'medical_devices', nameAr: 'الأجهزة والمستلزمات الطبية', nameEn: 'Medical Devices', icon: 'Activity' },
  { id: 'offers', nameAr: 'العروض والخصومات', nameEn: 'Hot Deals & Offers', icon: 'Tag' },
];

export const catalogProducts: Product[] = [
  {
    id: 'prod-1',
    sku: 'GA',
    nameEn: 'GAVISCON LIQUID 24 SACHETS',
    nameAr: 'جافيسكون أكياس شراب 24 كيس',
    category: 'مضادات الحموضة',
    categoryEn: 'Antacids',
    price: 288.0,
    originalPrice: 320.0,
    inStock: true,
    dosageForm: 'أكياس شراب سائلة (Sachets)',
    descriptionAr: 'يخفف حرقة المعدة وعسر الهضم الارتجاعي عن طريق تكوين طبقة واقية فوق محتويات المعدة تمنع ارتداد الحمض.',
    descriptionEn: 'Fast soothing relief from heartburn and acid indigestion by forming a protective raft barrier over stomach contents.',
    activeIngredient: 'Sodium Alginate + Sodium Bicarbonate + Calcium Carbonate',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.9,
    reviewCount: 342,
    imageEmoji: '🧪',
    usageInstructionsAr: 'كيس واحد إلى كيسين بعد الوجبات وقبل النوم، حتى 4 مرات يومياً.',
    sideEffectsAr: 'آمن جداً، نادراً ما قد يسبب انتفاخ بسيط.'
  },
  {
    id: 'prod-2',
    sku: '0063657_2',
    nameEn: 'HEALSEC 20 MG 14 CAP',
    nameAr: 'هيلسيك 20 مجم 14 كبسولة',
    category: 'مضادات الحموضة',
    categoryEn: 'Antacids',
    price: 47.0,
    originalPrice: 52.0,
    inStock: true,
    dosageForm: 'كبسولات معوية المفعول',
    descriptionAr: 'مثبط لمضخة البروتون لعلاج قرحة المعدة والارتجاع المريئي والتهابات المريء التآكلية.',
    descriptionEn: 'Proton pump inhibitor for treating gastroesophageal reflux disease (GERD) and peptic ulcers.',
    activeIngredient: 'Omeprazole 20mg',
    requiresPrescription: true,
    isPopular: true,
    rating: 4.8,
    reviewCount: 198,
    imageEmoji: '💊',
    usageInstructionsAr: 'كبسولة واحدة يومياً صباحاً قبل الإفطار بنصف ساعة مع كوب ماء كامل.',
    sideEffectsAr: 'صداع خفيف أو غثيان عابر في بعض الحالات.'
  },
  {
    id: 'prod-3',
    sku: '771643',
    nameEn: 'GAVISCON SUSPENSION 150ML',
    nameAr: 'جافيسكون شراب معلق 150 مل',
    category: 'مضادات الحموضة',
    categoryEn: 'Antacids',
    price: 144.0,
    inStock: true,
    dosageForm: 'شراب معلق بالنعناع',
    descriptionAr: 'مستحلب سريع المفعول بنكهة النعناع المنعشة لعلاج الحموضة وحرقة الفؤاد.',
    descriptionEn: 'Fast acting soothing mint suspension for rapid heartburn and indigestion relief.',
    activeIngredient: 'Sodium Alginate + Potassium Bicarbonate',
    requiresPrescription: false,
    isPopular: false,
    rating: 4.7,
    reviewCount: 120,
    imageEmoji: '🍶',
    usageInstructionsAr: '10 إلى 20 مل بعد الوجبات وعند النوم.',
    sideEffectsAr: 'لا توجد آثار جانبية ملحوظة.'
  },
  {
    id: 'prod-4',
    sku: '782300',
    nameEn: 'VASELINE 50ML ORIGINAL JELLY',
    nameAr: 'فازلين 50 ملل أصلي نقي',
    category: 'العناية بالبشرة',
    categoryEn: 'Skincare',
    price: 85.0,
    inStock: true,
    dosageForm: 'جل دهاني للبشرة',
    descriptionAr: 'فازلين نقي 100% ثلاثي التنقية لحماية وترطيب البشرة الجافة والتالفة.',
    descriptionEn: 'Triple-purified 100% pure petroleum jelly that locks in moisture to help heal dry skin.',
    activeIngredient: 'Pure White Petrolatum 100%',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.9,
    reviewCount: 412,
    imageEmoji: '🧴',
    usageInstructionsAr: 'يوضع على الشفاه أو المناطق الجافة بالبشرة حسب الحاجة.',
    sideEffectsAr: 'لا يوجد.'
  },
  {
    id: 'prod-5',
    sku: '0004521',
    nameEn: 'LIFEBUOY MILD CARE HAND WASH 450ML',
    nameAr: 'لايفبوي غسول اليدين عناية متكاملة 450 مل',
    category: 'العناية الشخصية',
    categoryEn: 'Personal Care',
    price: 100.0,
    originalPrice: 120.0,
    inStock: true,
    dosageForm: 'سائل غسيل اليدين بمضخة',
    descriptionAr: 'حماية متطورة بنسبة 99.9% من الجراثيم مع كريم مرطب لحماية اليدين من الجفاف.',
    descriptionEn: 'Advanced antibacterial liquid hand wash that kills 99.9% germs while nourishing skin.',
    activeIngredient: 'Active Silver Formula + Moisturizing Cream',
    requiresPrescription: false,
    isPopular: false,
    rating: 4.6,
    reviewCount: 88,
    imageEmoji: '🧼',
    usageInstructionsAr: 'تغسل اليدين بالرغوة لمدة لا تقل عن 20 ثانية ثم تشطف بالماء.',
    sideEffectsAr: 'للاستعمال الخارجي فقط.'
  },
  {
    id: 'prod-6',
    sku: '0038121',
    nameEn: 'ADIDAS AFTER SPORT SHOWER GEL 250ML',
    nameAr: 'أديداس شاور جل للرجال بعد الرياضة 250 مل',
    category: 'العناية الشخصية',
    categoryEn: 'Personal Care',
    price: 175.0,
    inStock: true,
    dosageForm: 'جل استحمام منعش 3 في 1',
    descriptionAr: 'تركيبة 3 في 1 للجسم والشعر والوجه غنية بالبروتينات لإنعاش الجسم بعد التمارين والنشاط البدني.',
    descriptionEn: 'Dynamic 3-in-1 shower gel for body, hair and face with refreshing citrus notes.',
    activeIngredient: 'Protein complex + Pro-Vitamin B5',
    requiresPrescription: false,
    isPopular: false,
    rating: 4.8,
    reviewCount: 165,
    imageEmoji: '🚿',
    usageInstructionsAr: 'يدلك على الجسم الرطب حتى تتكون رغوة غنية ثم يشطف جيداً.',
    sideEffectsAr: 'تجنب ملامسة العينين مباشرة.'
  },
  {
    id: 'prod-7',
    sku: '771148',
    nameEn: 'ACM DEPIWHITE CREAM SPF50+ 50ML',
    nameAr: 'اي سي ام ديباي وايت كريم تفتيح وحماية 50 مل',
    category: 'العناية بالبشرة',
    categoryEn: 'Skincare',
    price: 450.0,
    originalPrice: 510.0,
    inStock: true,
    dosageForm: 'كريم واقي من الشمس ومصحح للبقع',
    descriptionAr: 'واقي شمسي فائق مع مركب فعال ضد التصبغات والبقع البنية وتوحيد لون البشرة.',
    descriptionEn: 'High-protection sun care cream with depigmenting actives to prevent and treat dark spots.',
    activeIngredient: 'Kojic Acid + Plant Extracts + Broad Spectrum SPF50+',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.9,
    reviewCount: 230,
    imageEmoji: '☀️',
    usageInstructionsAr: 'يوضع بسخاء على الوجه والرقبة قبل التعرض للشمس بنصف ساعة ويكرر كل ساعتين.',
    sideEffectsAr: 'اختبار حساسية على جزء صغير من الجلد قبل الاستخدام.'
  },
  {
    id: 'prod-8',
    sku: '0071491',
    nameEn: 'ANUA PDRN HYALURONIC ACID SERUM 30ML',
    nameAr: 'أنوا سيروم الهيالورونيك أسيد و PDRN الكوري 30 مل',
    category: 'العناية بالبشرة',
    categoryEn: 'Skincare',
    price: 1700.0,
    originalPrice: 1950.0,
    inStock: true,
    dosageForm: 'سيروم علاجي مركّز للبشرة',
    descriptionAr: 'سيروم كوري فاخر لترميم حاجز البشرة وترطيب عميق يعزز مرونة الجلد ونضارته الفورية.',
    descriptionEn: 'Premium Korean skin booster serum formulated with Salmon PDRN and multi-depth hyaluronic acid.',
    activeIngredient: 'Salmon DNA PDRN + Hyaluronic Acid Complex 5D',
    requiresPrescription: false,
    isPopular: true,
    rating: 5.0,
    reviewCount: 94,
    imageEmoji: '✨',
    usageInstructionsAr: 'توضع 3 إلى 4 قطرات على بشرة نظيفة ويدلك بلطف حتى الامتصاص صباحاً ومساءً.',
    sideEffectsAr: 'مناسب للبشرة الحساسة.'
  },
  {
    id: 'prod-9',
    sku: '0033037',
    nameEn: 'ALPECIN TUNING SHAMPOO 200ML',
    nameAr: 'البيسين شامبو الكافيين المكثف للشعر 200 مل',
    category: 'العناية بالشعر',
    categoryEn: 'Haircare',
    price: 361.0,
    inStock: true,
    dosageForm: 'شامبو علاجي بالكافيين',
    descriptionAr: 'يقوي بصيلات الشعر ويحفز نمو الشعر الضعيف ويساعد على الحفاظ على لون الشعر الداكن.',
    descriptionEn: 'German caffeine tuning shampoo strengthens hair roots and tones first grey hairs.',
    activeIngredient: 'Caffeine Complex + Zinc + Niacin',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.8,
    reviewCount: 275,
    imageEmoji: '🧴',
    usageInstructionsAr: 'يترك على فروة الرأس لمدة دقيقتين كاملتين لامتصاص الكافيين ثم يشطف.',
    sideEffectsAr: 'لا يوضع على فروة الرأس المجروحة.'
  },
  {
    id: 'prod-10',
    sku: '0040409',
    nameEn: 'ART ANTI HAIR LOSS SHAMPOO 200ML',
    nameAr: 'آرت شامبو مضاد لتساقط الشعر 200 مل',
    category: 'العناية بالشعر',
    categoryEn: 'Haircare',
    price: 500.0,
    originalPrice: 580.0,
    inStock: true,
    dosageForm: 'شامبو طبي مدعم بالبيوتين',
    descriptionAr: 'تركيبة متخصصة لتغذية الجذور والحد من التساقط الموسمي والوراثي مع تنشيط الدورة الدموية.',
    descriptionEn: 'Formulated clinical hair loss therapy shampoo with botanical stimulants and biotin.',
    activeIngredient: 'Biotin + Saw Palmetto + Argan Oil',
    requiresPrescription: false,
    isPopular: false,
    rating: 4.7,
    reviewCount: 140,
    imageEmoji: '💆',
    usageInstructionsAr: 'يستخدم 3 مرات أسبوعياً مع تدليك لطيف لفروة الرأس.',
    sideEffectsAr: 'آمن وخالي من السلفات والبارابين.'
  },
  {
    id: 'prod-11',
    sku: 'PAN-EXTRA',
    nameEn: 'PANADOL EXTRA 24 TABLETS',
    nameAr: 'بنادول إكسترا الأحمر 24 قرص',
    category: 'الأدوية والوصفات الطبية',
    categoryEn: 'Medicines',
    price: 66.0,
    inStock: true,
    dosageForm: 'أقراص مغلفة',
    descriptionAr: 'مسكن فعال لألم الصداع النصفي والصداع العادي والأسنان والحرارة مدعم بالكافيين لامتصاص أسرع.',
    descriptionEn: 'Tough on pain, gentle on stomach. Extra strength pain reliever formulated with caffeine.',
    activeIngredient: 'Paracetamol 500mg + Caffeine 65mg',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.9,
    reviewCount: 890,
    imageEmoji: '🔴',
    usageInstructionsAr: 'قرص إلى قرصين كل 4-6 ساعات عند اللزوم، بحد أقصى 8 أقراص يومياً.',
    sideEffectsAr: 'يحتوي على كافيين، يفضل تجنبه ليلاً قبل النوم.'
  },
  {
    id: 'prod-12',
    sku: 'AUG-1G',
    nameEn: 'AUGMENTIN 1G 14 TABLETS',
    nameAr: 'أوجمنتين 1 جم 14 قرص مضاد حيوي',
    category: 'الأدوية والوصفات الطبية',
    categoryEn: 'Medicines',
    price: 131.0,
    inStock: true,
    dosageForm: 'أقراص مغلفة واسعة المجال',
    descriptionAr: 'مضاد حيوي واسع المجال لعلاج التهابات الجهاز التنفسي والأذن الوسطى والمسالك البولية.',
    descriptionEn: 'Broad-spectrum antibiotic combining amoxicillin and clavulanate potassium.',
    activeIngredient: 'Amoxicillin 875mg + Clavulanic Acid 125mg',
    requiresPrescription: true,
    isPopular: true,
    rating: 4.8,
    reviewCount: 512,
    imageEmoji: '🧫',
    usageInstructionsAr: 'قرص واحد كل 12 ساعة مع بداية الوجبة لتقليل اضطرابات المعدة، مع إكمال الكورس كاملاً.',
    sideEffectsAr: 'قد يسبب إسهال خفيف أو حساسية بنسلين لدى من يعانون منها.'
  },
  {
    id: 'prod-13',
    sku: 'ANT-200',
    nameEn: 'ANTINAL 200MG 24 CAPSULES',
    nameAr: 'أنتينال 200 مجم 24 كبسولة',
    category: 'الأدوية والوصفات الطبية',
    categoryEn: 'Medicines',
    price: 36.0,
    inStock: true,
    dosageForm: 'كبسولات مطهرة للأمعاء',
    descriptionAr: 'مطهر معوي واسع المدى لعلاج النزلات المعوية والإسهال الحاد والتهاب القولون البكتيري.',
    descriptionEn: 'Intestinal antiseptic for acute diarrhea and infectious gastroenteritis.',
    activeIngredient: 'Nifuroxazide 200mg',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.9,
    reviewCount: 620,
    imageEmoji: '🟡',
    usageInstructionsAr: 'كبسولة واحدة 4 مرات يومياً لمدة من 3 إلى 5 أيام مع شرب سوائل كافية.',
    sideEffectsAr: 'آمن جداً ولا يمتص في الدم.'
  },
  {
    id: 'prod-14',
    sku: 'DEV-ACCU',
    nameEn: 'ACCU-CHEK INSTANT GLUCOSE METER',
    nameAr: 'جهاز قياس سكر الدم أكيو تشيك إنستانت',
    category: 'الأجهزة والمستلزمات الطبية',
    categoryEn: 'Medical Devices',
    price: 680.0,
    originalPrice: 780.0,
    inStock: true,
    dosageForm: 'جهاز رقمي مع قلم وخز و 10 شرائط',
    descriptionAr: 'أعلى دقة في القياس مع مؤشر ضوئي لمستوى السكر وتوصيل بلوتوث بالهاتف الذكي مع ضمان مدى الحياة.',
    descriptionEn: 'Instant blood glucose monitoring system with target range indicator and smartphone sync.',
    activeIngredient: 'Roche Diagnostics Electrochemical Biosensor',
    requiresPrescription: false,
    isPopular: true,
    rating: 5.0,
    reviewCount: 310,
    imageEmoji: '🩸',
    usageInstructionsAr: 'قطرة دم صغيرة 0.6 ميكرولتر والنتيجة تظهر خلال 4 ثوانٍ فقط.',
    sideEffectsAr: 'ضمان استبدال معتمد من صيدليات البنداري.'
  },
  {
    id: 'prod-15',
    sku: 'DEV-OMRON',
    nameEn: 'OMRON M3 COMFORT BLOOD PRESSURE MONITOR',
    nameAr: 'جهاز قياس ضغط الدم أومرون M3 كمفورت',
    category: 'الأجهزة والمستلزمات الطبية',
    categoryEn: 'Medical Devices',
    price: 2450.0,
    originalPrice: 2800.0,
    inStock: true,
    dosageForm: 'جهاز ذراع رقمي ياباني',
    descriptionAr: 'دقة سريرية موثوقة مع كفة Intelli Wrap 360 درجة لكشف عدم انتظام ضربات القلب وارتفاع الضغط بدقة تامة.',
    descriptionEn: 'Clinically validated upper arm blood pressure monitor with Intelli Wrap Cuff 360° accuracy.',
    activeIngredient: 'Oscillometric Sensor with Arrhythmia Detection',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.9,
    reviewCount: 225,
    imageEmoji: '🩺',
    usageInstructionsAr: 'يقاس بعد الجلوس باسترخاء لمدة 5 دقائق، مع وضع الكفة بمحاذاة مستوى القلب.',
    sideEffectsAr: 'ضمان 3 سنوات صيدليات البنداري.'
  },
  {
    id: 'prod-16',
    sku: 'VIT-CENTRUM',
    nameEn: 'CENTRUM WITH LUTEIN 100 TABLETS',
    nameAr: 'سنتروم مع لوتين 100 قرص مالتي فيتامين',
    category: 'الفيتامينات والمكملات',
    categoryEn: 'Vitamins',
    price: 490.0,
    originalPrice: 560.0,
    inStock: true,
    dosageForm: 'أقراص مالتي فيتامين يومية',
    descriptionAr: '26 عنصراً غذائياً من الفيتامينات والمعادن الأساسية مع اللوتين لصحة العيون ونشاط الجسم ودعم المناعة.',
    descriptionEn: 'Complete multivitamin and mineral supplement with Lutein for daily vitality, immunity and eye health.',
    activeIngredient: 'Multivitamins + Minerals + Lutein',
    requiresPrescription: false,
    isPopular: true,
    rating: 4.9,
    reviewCount: 450,
    imageEmoji: '🍊',
    usageInstructionsAr: 'قرص واحد يومياً مع وجبة الطعام الرئيسية وكوب ماء.',
    sideEffectsAr: 'لا يتعدى الجرعة اليومية الموصى بها.'
  }
];

export const pharmacyBranches: Branch[] = [
  {
    id: 'b-mohandessin',
    nameAr: 'فرع المهندسين',
    nameEn: 'Mohandessin Branch',
    cityAr: 'الجيزة',
    cityEn: 'Giza',
    addressAr: '69 شارع شهاب - تقاطع لبنان (بجوار مزايا)',
    addressEn: '69 Shehab St - Lebanon Intersection (Next to Mazaya)',
    phone: '01210222822 / 01210222922 / 0233463222 / 0233488777',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy 69 Shehab St Mohandessin'
  },
  {
    id: 'b-galaa-mowqaf',
    nameAr: 'فرع الجلاء (موقف الجلاء)',
    nameEn: 'El-Galaa (Mowqaf) Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'شارع الجلاء - أمام موقف الجلاء',
    addressEn: 'El-Galaa St - In front of Mowqaf El-Galaa',
    phone: '0403298793 / 01200400094 / 01207222322',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy El Galaa Tanta'
  },
  {
    id: 'b-galaa-green',
    nameAr: 'فرع الجلاء (جرين بالاس)',
    nameEn: 'El-Galaa (Green Palace) Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'شارع الجلاء - أمام قاعة جرين بالاس',
    addressEn: 'El-Galaa St - In front of Green Palace Hall',
    phone: '0403546290',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Green Palace Tanta'
  },
  {
    id: 'b-galaa-amn',
    nameAr: 'فرع الجلاء (الأمن المركزي)',
    nameEn: 'El-Galaa (Central Security) Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'شارع الجلاء - بجوار الأمن المركزي',
    addressEn: 'El-Galaa St - Beside Central Security',
    phone: '0403282323 / 01200400461',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Central Security Tanta'
  },
  {
    id: 'b-bursa',
    nameAr: 'فرع البورصة',
    nameEn: 'El-Borsa Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'شارع البورصة بجوار قسم أول - أسفل مول الشهاوى',
    addressEn: 'El-Borsa St, next to 1st Police Dept - Ground Floor El-Shahawy Mall',
    phone: '0403358874 / 01121369758',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Borsa Tanta'
  },
  {
    id: 'b-ashraf',
    nameAr: 'فرع الأشرف',
    nameEn: 'El-Ashraf Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'شارع الأشرف مع المرشحة',
    addressEn: 'El-Ashraf St with El-Morashaha',
    phone: '0403313012 / 01200400459',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Ashraf Tanta'
  },
  {
    id: 'b-kafr-essam',
    nameAr: 'فرع كفر عصام',
    nameEn: 'Kafr Essam Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'كفر عصام - بجوار مدرسة أم المؤمنين',
    addressEn: 'Kafr Essam - Beside Om El-Moameneen School',
    phone: '0403332816 / 01207271272',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Kafr Essam'
  },
  {
    id: 'b-saeed',
    nameAr: 'فرع شارع سعيد',
    nameEn: 'Saeed St Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'آخر شارع سعيد مع عمرو بن عبد العزيز',
    addressEn: 'End of Saeed St with Amr Ibn El-Aas',
    phone: '0403318734 / 01200400469',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Saeed St Tanta'
  },
  {
    id: 'b-maarad',
    nameAr: 'فرع المعرض',
    nameEn: 'El-Maarad Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'طريق القاهرة الزراعي - أمام مديرية الطب البيطري',
    addressEn: 'Cairo Agricultural Road - In front of Veterinary Directorate',
    phone: '0403329519 / 01200400424',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Maarad Tanta'
  },
  {
    id: 'b-alex-road',
    nameAr: 'فرع طريق اسكندرية الزراعي',
    nameEn: 'Alex Agricultural Road Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'بعد بنزينة أندريا - أمام بوابة الجامعة (الطب النفسي)',
    addressEn: 'After Andrea Gas Station - In front of University Gate (Psychiatry)',
    phone: '0403344350 / 01200400471',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Alex Road Tanta'
  },
  {
    id: 'b-mohafaza',
    nameAr: 'فرع المحافظة',
    nameEn: 'El-Mohafaza Branch',
    cityAr: 'طنطا',
    cityEn: 'Tanta',
    addressAr: 'أول شارع النحاس من شارع البحر',
    addressEn: 'Beginning of El-Nahas St from El-Bahr St',
    phone: '0403333406 / 01222258867',
    hotline: '01200400094',
    is24Hours: true,
    whatsapp: '+201200400094',
    googleMapsQuery: 'El-Bendary Pharmacy Mohafaza Tanta'
  }
];

export const insuranceProviders: InsuranceProvider[] = [
  { id: 'axa', nameAr: 'أكسا لتأمينات الحياة (AXA Egypt)', nameEn: 'AXA Insurance Egypt', logoText: 'AXA', coverageRatio: '80% - 100%', hotline: '19753' },
  { id: 'metlife', nameAr: 'متلايف أليكو (MetLife Alico)', nameEn: 'MetLife Alico Egypt', logoText: 'MetLife', coverageRatio: '85% - 100%', hotline: '19979' },
  { id: 'nextcare', nameAr: 'نكست كير للرعاية الصحية (NextCare)', nameEn: 'NextCare Egypt', logoText: 'NextCare', coverageRatio: '80% - 100%', hotline: '19277' },
  { id: 'mednet', nameAr: 'ميدنت مصر (MedNet Egypt)', nameEn: 'MedNet Egypt', logoText: 'MedNet', coverageRatio: '80% - 100%', hotline: '16280' },
  { id: 'prime_health', nameAr: 'برايم هيلث (Prime Health)', nameEn: 'Prime Health Egypt', logoText: 'PrimeHealth', coverageRatio: '85% - 100%', hotline: '16538' },
  { id: 'misr_health', nameAr: 'مصر للرعاية الصحية (Misr Healthcare)', nameEn: 'Misr Healthcare Network', logoText: 'MisrCare', coverageRatio: '80% - 100%', hotline: '19062' }
];

export const BENDA_RX_SAMPLE_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="320" viewBox="0 0 600 320">
    <rect width="600" height="320" rx="18" fill="#f8fafc" stroke="#cbd5e1" stroke-width="2"/>
    <rect x="0" y="0" width="600" height="58" rx="18" fill="#7f1d1d"/>
    <text x="570" y="36" text-anchor="end" fill="#ffffff" font-family="sans-serif" font-size="20" font-weight="bold">روشتة طبية إلكترونية معتمدة • BenDa ChaT Rx</text>
    <text x="30" y="36" fill="#fde047" font-family="monospace" font-size="14" font-weight="bold">Rx #BND-1024</text>
    <text x="560" y="105" text-anchor="end" fill="#0f172a" font-family="sans-serif" font-size="18" font-weight="bold">1. HEALSEC 20 MG (Omeprazole) - 14 Cap</text>
    <text x="560" y="132" text-anchor="end" fill="#475569" font-family="sans-serif" font-size="14">كبسولة صباحاً قبل الإفطار بنصف ساعة</text>
    <line x1="40" y1="152" x2="560" y2="152" stroke="#e2e8f0" stroke-width="1.5"/>
    <text x="560" y="185" text-anchor="end" fill="#0f172a" font-family="sans-serif" font-size="18" font-weight="bold">2. GAVISCON LIQUID - 24 Sachets</text>
    <text x="560" y="212" text-anchor="end" fill="#475569" font-family="sans-serif" font-size="14">كيس واحد بعد الوجبات وعند النوم</text>
    <rect x="40" y="245" width="520" height="46" rx="10" fill="#ecfdf5" stroke="#10b981"/>
    <text x="300" y="273" text-anchor="middle" fill="#065f46" font-family="sans-serif" font-size="14" font-weight="bold">تمت المراجعة عبر BenDa ChaT • صيدليات البنداري</text>
  </svg>`
)}`;

export const initialBenDaState: BenDaState = {
  channels: [
    {
      id: 'ch-1-wa',
      channelNumber: 1,
      type: 'whatsapp',
      name: 'واتساب صيدليات البنداري الرسمي',
      nameEn: 'WhatsApp Business Cloud',
      descriptionAr: 'تواصل فوري وإرسال روشتات ومتابعة طلبات عبر 01200400094',
      enabled: true,
      status: 'live',
      accountHandle: '+201200400094',
      edgeFunction: 'benda-12/whatsapp-webhook'
    },
    {
      id: 'ch-2-web',
      channelNumber: 2,
      type: 'web',
      name: 'شات BenDa ChaT المباشر بالمتجر',
      nameEn: 'BenDa ChaT Web Widget',
      descriptionAr: 'محادثة فورية بالذكاء الاصطناعي والصيدلي الإكلينيكي داخل الموقع',
      enabled: true,
      status: 'live',
      accountHandle: 'bendary.app/benda-chat',
      edgeFunction: 'benda-12/web-socket-router'
    },
    {
      id: 'ch-3-fb',
      channelNumber: 3,
      type: 'messenger',
      name: 'فيسبوك ماسنجر صيدليات البنداري',
      nameEn: 'Facebook Messenger API',
      descriptionAr: 'ربط مباشر مع رسائل الصفحة الرسمية واستقبال استفسارات العملاء',
      enabled: true,
      status: 'connected',
      accountHandle: 'facebook.com/elbendarypharmacies',
      edgeFunction: 'benda-12/meta-messenger'
    },
    {
      id: 'ch-4-ig',
      channelNumber: 4,
      type: 'instagram',
      name: 'إنستغرام دايركت (Derma & Care)',
      nameEn: 'Instagram Direct Messaging',
      descriptionAr: 'استشارات مستحضرات التجميل والعناية بالبشرة والشعر',
      enabled: true,
      status: 'connected',
      accountHandle: '@elbendary.pharmacy',
      edgeFunction: 'benda-12/meta-instagram'
    },
    {
      id: 'ch-5-tg',
      channelNumber: 5,
      type: 'telegram',
      name: 'بوت تيليجرام البنداري السريع',
      nameEn: 'Telegram Pharmacy Bot',
      descriptionAr: 'بحث تلقائي عن الأدوية والأسعار وتتبع الطلبات عبر تيليجرام',
      enabled: true,
      status: 'connected',
      accountHandle: '@BenDa12_Bot',
      edgeFunction: 'benda-12/telegram-bot'
    },
    {
      id: 'ch-6-voice',
      channelNumber: 6,
      type: 'voice_live',
      name: 'المكالمة الصوتية الذكية (BenDa Voice AI)',
      nameEn: 'Gemini Live Voice AI',
      descriptionAr: 'تحدث بالصوت مباشرة باللهجة المصرية مع الصيدلي الإكلينيكي الذكي 24/7',
      enabled: true,
      status: 'live',
      accountHandle: 'wss://benda-12/live-voice',
      edgeFunction: 'benda-12/live-voice-bridge'
    },
    {
      id: 'ch-7-qr',
      channelNumber: 7,
      type: 'qr_counter',
      name: 'مسح كود كاونتر الفروع (BenDa V6 QR)',
      nameEn: 'BenDa V6 Branch QR Scan',
      descriptionAr: 'مسح سريع من داخل الفروع الـ 11 لبدء استشارة أو دفع أو تتبع وصفة',
      enabled: true,
      status: 'live',
      accountHandle: 'QR-V6-BENDARY-11',
      edgeFunction: 'benda-12/v6-qr-dispatch'
    },
    {
      id: 'ch-8-sms',
      channelNumber: 8,
      type: 'sms',
      name: 'إشعارات الرسائل النصية SMS',
      nameEn: 'SMS Order Dispatch Alerts',
      descriptionAr: 'إرسال كود التتبع وتأكيد خروج المندوب تلقائياً لرقم هاتف المريض',
      enabled: true,
      status: 'connected',
      accountHandle: 'El-Bendary SMS Gateway',
      edgeFunction: 'benda-12/sms-notify'
    },
    {
      id: 'ch-9-app',
      channelNumber: 9,
      type: 'mobile_app',
      name: 'تطبيق الهاتف (Android & iOS)',
      nameEn: 'Bendary Mobile Push Channel',
      descriptionAr: 'تذكير مواعيد الجرعات الدوائية وإعادة صرف العلاج الشهري',
      enabled: true,
      status: 'live',
      accountHandle: 'com.bendarypharmacy.duaya',
      edgeFunction: 'benda-12/fcm-push'
    },
    {
      id: 'ch-10-ocr',
      channelNumber: 10,
      type: 'rx_ocr',
      name: 'قارئ الروشتات الذكي (Rx OCR)',
      nameEn: 'BenDa Rx Vision Scanner',
      descriptionAr: 'استخراج أسماء الأدوية والجرعات من صور الروشتات وإحالتها للصيدلي',
      enabled: true,
      status: 'live',
      accountHandle: 'ocr.benda12.local',
      edgeFunction: 'benda-12/rx-ocr-parser'
    },
    {
      id: 'ch-11-ins',
      channelNumber: 11,
      type: 'insurance',
      name: 'مكتب موافقات التأمين الطبي',
      nameEn: 'Medical Insurance Desk',
      descriptionAr: 'قناة سريعة لاستخراج موافقات AXA و MetLife و NextCare و MedNet',
      enabled: true,
      status: 'connected',
      accountHandle: 'insurance@bendaryph.com',
      edgeFunction: 'benda-12/insurance-claims'
    },
    {
      id: 'ch-12-mail',
      channelNumber: 12,
      type: 'email',
      name: 'البريد الإكلينيكي وتقارير الشركات',
      nameEn: 'Clinical Support & Corporate Email',
      descriptionAr: 'استقبال التعاقدات المؤسسية والروشتات المزمنة والتقارير الطبية',
      enabled: true,
      status: 'connected',
      accountHandle: 'care@bendaryph.com',
      edgeFunction: 'benda-12/smtp-relay'
    }
  ],
  conversations: [
    {
      id: 'c1',
      customer: 'أحمد حسن (Ahmed Hassan)',
      customerPhone: '+20 102 345 6789',
      channel: 'whatsapp',
      status: 'active',
      assignee: 'د. مصطفى المرابع',
      lockedBy: 'u1',
      unreadCount: 0,
      priority: 'urgent',
      lastMessageSnippet: 'تم اعتماد الروشتة وتجهيز الطلب BND-1024 عبر BenDa ChaT',
      messages: [
        {
          id: 'm1',
          direction: 'inbound',
          text: 'السلام عليكم، محتاج أستشير الصيدلي بخصوص روشتة المعدة دي، والجرعة المناسبة لهيلسيك وجافيسكون مع بعض.',
          sender: 'أحمد حسن',
          at: new Date(Date.now() - 3600000 * 2).toISOString(),
          type: 'text'
        },
        {
          id: 'm2',
          direction: 'inbound',
          text: 'روشتة الطبيب المرفقة للكشف الأخير',
          sender: 'أحمد حسن',
          at: new Date(Date.now() - 3600000 * 2 + 60000).toISOString(),
          type: 'prescription',
          prescriptionUrl: BENDA_RX_SAMPLE_SVG
        },
        {
          id: 'm3',
          direction: 'outbound',
          text: 'وعليكم السلام ورحمة الله وبركاته يا فندم. أهلاً بك في صيدليات البنداري عبر BenDa ChaT مع د. مصطفى المرابع. الروشتة واضحة ومسجل بها هيلسيك 20 مجم كبسول وجافيسكون أكياس.',
          sender: 'د. مصطفى المرابع (صيدلي إكلينيكي)',
          at: new Date(Date.now() - 3600000 * 1.5).toISOString(),
          type: 'text'
        },
        {
          id: 'm4',
          direction: 'outbound',
          text: 'تعليمات الجرعات الهامة: كبسولة هيلسيك تؤخذ مرة واحدة صباحاً على معدة فارغة قبل الإفطار بنصف ساعة. أما جافيسكون فيؤخذ كيس واحد بعد الغداء وكيس قبل النوم بربع ساعة. لا تأخذهما في نفس اللحظة ليظل امتصاص الهيلسيك كاملاً.',
          sender: 'د. مصطفى المرابع (صيدلي إكلينيكي)',
          at: new Date(Date.now() - 3600000 * 1.4).toISOString(),
          type: 'text'
        },
        {
          id: 'm5',
          direction: 'outbound',
          text: 'عرض سعر الطلبية المجهزة من صيدلية البنداري - فرع المهندسين',
          sender: 'د. مصطفى المرابع (صيدلي إكلينيكي)',
          at: new Date(Date.now() - 3600000 * 1.2).toISOString(),
          type: 'order_quote',
          orderQuote: {
            orderId: 'BND-1024',
            itemsSummary: 'جافيسكون 24 كيس (288 ج.م) + هيلسيك 20 مجم (47 ج.م)',
            totalEgp: 335.0,
            patientName: 'أحمد حسن'
          }
        }
      ]
    },
    {
      id: 'c2',
      customer: 'مريم الشريف (Mariam El-Sherif)',
      customerPhone: '+20 111 876 5432',
      channel: 'web',
      status: 'unassigned',
      assignee: null,
      lockedBy: null,
      unreadCount: 1,
      priority: 'normal',
      lastMessageSnippet: 'هل سيروم أنوا الكوري PDRN متوفر في فرع المهندسين أو الجلاء؟',
      messages: [
        {
          id: 'm21',
          direction: 'inbound',
          text: 'مساء الخير، هل سيروم أنوا الكوري PDRN متوفر في فرع المهندسين أو فرع الجلاء؟ وهل عليه عرض حالياً؟',
          sender: 'مريم الشريف',
          at: new Date(Date.now() - 900000).toISOString(),
          type: 'text'
        }
      ]
    }
  ],
  payments: [
    {
      id: 'PAY-1001',
      company: 'صيدليات البنداري - فرع المهندسين',
      plan: 'BenDa 12 Enterprise',
      method: 'QR',
      reference: 'BND-INSTAPAY-9821',
      amount: 335.0,
      currency: 'EGP',
      status: 'approved',
      date: new Date(Date.now() - 3600000 * 2).toISOString()
    },
    {
      id: 'PAY-1002',
      company: 'مريم الشريف (طلب إلكتروني)',
      plan: 'Patient Direct Pay',
      method: 'VodafoneCash',
      reference: 'VF-CASH-449102',
      amount: 1700.0,
      currency: 'EGP',
      status: 'pending_verification',
      date: new Date(Date.now() - 600000).toISOString()
    }
  ],
  audit: [
    {
      id: 'aud-1',
      action: 'CLAIM_CONVERSATION',
      user: 'د. مصطفى المرابع (BenDa ChaT Admin)',
      timestamp: new Date(Date.now() - 3600000 * 1.5).toISOString()
    }
  ]
};

export const initialMoSTaaState = initialBenDaState;

export const SUPER_ADMIN_EMAILS = [
  'mostafaelmourabea@gmail.com',
  'm.elmourabea@gmail.com'
];

export function isSuperAdminEmail(email: string): boolean {
  if (!email) return false;
  return SUPER_ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

// Approved 200 admin emails for "بوابة الفريق" + Super Admins
export function isApprovedTeamEmail(email: string): boolean {
  if (!email) return false;
  const clean = email.trim().toLowerCase();
  if (isSuperAdminEmail(clean) || clean === 'admin@bendaryph.com') return true;
  const match = clean.match(/^admin([1-9]|[1-9][0-9]|1[0-9][0-9]|200)@bendaryph\.com$/);
  return !!match;
}
