export interface LanguageInfo {
  code: string; // BCP-47 locale code
  name: string;
  nativeName: string;
  dir: 'ltr' | 'rtl';
  region: string;
  enabledByDefault: boolean;
}

/**
 * Maintained global language & locale dataset with Unicode native labels
 * and accurate LTR/RTL direction flags.
 */
export const SUPPORTED_LANGUAGES: LanguageInfo[] = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', region: 'Global', enabledByDefault: true },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'gu', name: 'Gujarati', nativeName: 'ગુજરાતી', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'mr', name: 'Marathi', nativeName: 'मराठी', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'bn', name: 'Bengali', nativeName: 'বাংলা', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'ta', name: 'Tamil', nativeName: 'தமிழ்', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'te', name: 'Telugu', nativeName: 'తెలుగు', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'kn', name: 'Kannada', nativeName: 'ಕನ್ನಡ', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'ml', name: 'Malayalam', nativeName: 'മലയാളം', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'pa', name: 'Punjabi', nativeName: 'ਪੰਜਾਬੀ', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'ur', name: 'Urdu', nativeName: 'اردو', dir: 'rtl', region: 'South Asia', enabledByDefault: true },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', region: 'MENA', enabledByDefault: true },
  { code: 'zh-Hans', name: 'Chinese (Simplified)', nativeName: '简体中文', dir: 'ltr', region: 'East Asia', enabledByDefault: true },
  { code: 'zh-Hant', name: 'Chinese (Traditional)', nativeName: '繁體中文', dir: 'ltr', region: 'East Asia', enabledByDefault: true },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr', region: 'East Asia', enabledByDefault: true },
  { code: 'ko', name: 'Korean', nativeName: '한국어', dir: 'ltr', region: 'East Asia', enabledByDefault: true },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr', region: 'Global', enabledByDefault: true },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr', region: 'Global', enabledByDefault: true },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr', region: 'Global', enabledByDefault: true },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr', region: 'Europe', enabledByDefault: true },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', dir: 'ltr', region: 'Europe', enabledByDefault: true },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr', region: 'Eurasia', enabledByDefault: true },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr', region: 'MENA / Europe', enabledByDefault: true },
  { code: 'id', name: 'Indonesian', nativeName: 'Bahasa Indonesia', dir: 'ltr', region: 'Southeast Asia', enabledByDefault: true },
  { code: 'ms', name: 'Malay', nativeName: 'Bahasa Melayu', dir: 'ltr', region: 'Southeast Asia', enabledByDefault: true },
  { code: 'th', name: 'Thai', nativeName: 'ไทย', dir: 'ltr', region: 'Southeast Asia', enabledByDefault: true },
  { code: 'vi', name: 'Vietnamese', nativeName: 'Tiếng Việt', dir: 'ltr', region: 'Southeast Asia', enabledByDefault: true },
  { code: 'fa', name: 'Persian', nativeName: 'فارسی', dir: 'rtl', region: 'MENA', enabledByDefault: true },
  { code: 'sw', name: 'Swahili', nativeName: 'Kiswahili', dir: 'ltr', region: 'Africa', enabledByDefault: true },
  { code: 'nl', name: 'Dutch', nativeName: 'Nederlands', dir: 'ltr', region: 'Europe', enabledByDefault: true },
  { code: 'pl', name: 'Polish', nativeName: 'Polski', dir: 'ltr', region: 'Europe', enabledByDefault: true },
  { code: 'uk', name: 'Ukrainian', nativeName: 'Українська', dir: 'ltr', region: 'Europe', enabledByDefault: true },
  { code: 'el', name: 'Greek', nativeName: 'Ελληνικά', dir: 'ltr', region: 'Europe', enabledByDefault: true },
  { code: 'he', name: 'Hebrew', nativeName: 'עברית', dir: 'rtl', region: 'MENA', enabledByDefault: true },
  { code: 'ne', name: 'Nepali', nativeName: 'नेपाली', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'si', name: 'Sinhala', nativeName: 'සිංහල', dir: 'ltr', region: 'South Asia', enabledByDefault: true },
  { code: 'my', name: 'Burmese', nativeName: 'မြန်မာ', dir: 'ltr', region: 'Southeast Asia', enabledByDefault: true },
  { code: 'fil', name: 'Filipino', nativeName: 'Filipino', dir: 'ltr', region: 'Southeast Asia', enabledByDefault: true },
];

export const LANGUAGE_MAP = new Map<string, LanguageInfo>(
  SUPPORTED_LANGUAGES.map((l) => [l.code, l])
);

export function getLanguageInfo(code: string): LanguageInfo {
  return LANGUAGE_MAP.get(code) ?? SUPPORTED_LANGUAGES[0];
}

export type TranslationKeys = {
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  createPoll: string;
  plansPricing: string;
  navExplore: string;
  navCreate: string;
  navAi: string;
  navBusiness: string;
  navAdmin: string;
  signIn: string;
  forYou: string;
  worldwide: string;
  trending: string;
  latest: string;
  saved: string;
  voteNow: string;
  share: string;
};

/**
 * Built-in core UI translations for instant zero-latency switching
 * (additional dynamic poll/comment translations use /api/ai/translate).
 */
export const UI_TRANSLATIONS: Record<string, TranslationKeys> = {
  en: {
    tagline: 'Our Voices. Our Opinions. Our World.',
    heroTitle: 'Real People. Verified Opinions. Live Insights.',
    heroSubtitle:
      'Create country-targeted or global institutional polls, gather verified votes without manipulation, translate across 38 languages, and share authentic opinion cards.',
    createPoll: 'Create a Poll',
    plansPricing: 'Plans & Pricing',
    navExplore: 'Explore',
    navCreate: 'Create',
    navAi: 'AI Studio',
    navBusiness: 'Orgs',
    navAdmin: 'Admin',
    signIn: 'Sign In',
    forYou: 'For You',
    worldwide: 'Worldwide',
    trending: 'Trending',
    latest: 'Latest',
    saved: 'Saved',
    voteNow: 'Vote Now',
    share: 'Share',
  },
  hi: {
    tagline: 'हमारी आवाज़। हमारी राय। हमारी दुनिया।',
    heroTitle: 'असली लोग। सत्यापित राय। लाइव इनसाइट्स।',
    heroSubtitle:
      'देश, राज्य और शहर के अनुसार पोल बनाएं, सत्यापित वोट एकत्र करें, AI से विश्लेषण करें और विश्वसनीय रिपोर्ट साझा करें।',
    createPoll: 'पोल बनाएं',
    plansPricing: 'प्लान और मूल्य',
    navExplore: 'खोजें',
    navCreate: 'बनाएं',
    navAi: 'AI स्टूडियो',
    navBusiness: 'संस्थाएं',
    navAdmin: 'एडमिन',
    signIn: 'साइन इन',
    forYou: 'आपके लिए',
    worldwide: 'विश्वव्यापी',
    trending: 'ट्रेंडिंग',
    latest: 'नवीनतम',
    saved: 'सहेजे गए',
    voteNow: 'अभी वोट करें',
    share: 'शेयर करें',
  },
  mr: {
    tagline: 'आपला आवाज. आपले मत. आपले जग.',
    heroTitle: 'खरे लोक. प्रमाणित मते. थेट अंतर्दृष्टी.',
    heroSubtitle:
      'देश, राज्य व शहरानुसार मतदान तयार करा, प्रमाणित मते मिळवा, AI विश्लेषण करा आणि मूळ पोल स्वरूपात सोशल मीडियावर शेअर करा.',
    createPoll: 'पोल तयार करा',
    plansPricing: 'प्लॅन आणि दर',
    navExplore: 'एक्सप्लोर',
    navCreate: 'तयार करा',
    navAi: 'AI स्टुडिओ',
    navBusiness: 'संस्था',
    navAdmin: 'प्रशासन',
    signIn: 'साइन इन',
    forYou: 'तुमच्यासाठी',
    worldwide: 'जगभरात',
    trending: 'ट्रेंडिंग',
    latest: 'नवीनतम',
    saved: 'जतन केलेले',
    voteNow: 'मत द्या',
    share: 'शेअर करा',
  },
  ar: {
    tagline: 'أصواتنا. آراؤنا. عالمنا.',
    heroTitle: 'أشخاص حقيقيون. آراء موثقة. رؤى مباشرة.',
    heroSubtitle:
      'أنشئ استطلاعات مستهدفة جغرافياً، واجمع أصواتاً موثقة دون تلاعب، وحلل النتائج بالذكاء الاصطناعي وشارك البطاقات الأصلية.',
    createPoll: 'إنشاء استطلاع',
    plansPricing: 'الخطط والأسعار',
    navExplore: 'استكشاف',
    navCreate: 'إنشاء',
    navAi: 'استوديو AI',
    navBusiness: 'المؤسسات',
    navAdmin: 'الإدارة',
    signIn: 'تسجيل الدخول',
    forYou: 'لك',
    worldwide: 'عالمي',
    trending: 'الرائج',
    latest: 'الأحدث',
    saved: 'المحفوظات',
    voteNow: 'صوّت الآن',
    share: 'مشاركة',
  },
  es: {
    tagline: 'Nuestras Voces. Nuestras Opiniones. Nuestro Mundo.',
    heroTitle: 'Personas Reales. Opiniones Verificadas. Datos en Vivo.',
    heroSubtitle:
      'Crea encuestas segmentadas por país, estado o ciudad, reúne votos verificados, traduce contenido y comparte tarjetas oficiales.',
    createPoll: 'Crear Encuesta',
    plansPricing: 'Planes y Precios',
    navExplore: 'Explorar',
    navCreate: 'Crear',
    navAi: 'Estudio IA',
    navBusiness: 'Organizaciones',
    navAdmin: 'Admin',
    signIn: 'Iniciar Sesión',
    forYou: 'Para Ti',
    worldwide: 'Mundial',
    trending: 'Tendencias',
    latest: 'Recientes',
    saved: 'Guardados',
    voteNow: 'Votar Ahora',
    share: 'Compartir',
  },
  ur: {
    tagline: 'ہماری آوازیں۔ ہماری آراء۔ ہماری دنیا۔',
    heroTitle: 'حقیقی لوگ۔ تصدیق شدہ آراء۔ براہِ راست نتائج۔',
    heroSubtitle:
      'ملک، صوبے اور شہر کے مطابق پول بنائیں، تصدیق شدہ ووٹ حاصل کریں اور قابلِ اعتماد رپورٹیں شیئر کریں۔',
    createPoll: 'پول بنائیں',
    plansPricing: 'پلانز اور قیمتیں',
    navExplore: 'دریافت کریں',
    navCreate: 'تخلیق کریں',
    navAi: 'AI اسٹوڈیو',
    navBusiness: 'ادارے',
    navAdmin: 'ایڈمن',
    signIn: 'سائن ان',
    forYou: 'آپ کے لیے',
    worldwide: 'عالمی',
    trending: 'مقبول',
    latest: 'تازہ ترین',
    saved: 'محفوظ شدہ',
    voteNow: 'ووٹ دیں',
    share: 'شیئر کریں',
  },
  fr: {
    tagline: 'Nos Voix. Nos Opinions. Notre Monde.',
    heroTitle: 'Vraies Personnes. Avis Vérifiés. Analyses en Direct.',
    heroSubtitle:
      'Créez des sondages ciblés par pays, région ou ville, collectez des votes vérifiés et partagez vos cartes officielles.',
    createPoll: 'Créer un Sondage',
    plansPricing: 'Plans & Tarifs',
    navExplore: 'Explorer',
    navCreate: 'Créer',
    navAi: 'Studio IA',
    navBusiness: 'Orgs',
    navAdmin: 'Admin',
    signIn: 'Connexion',
    forYou: 'Pour Vous',
    worldwide: 'Monde',
    trending: 'Tendances',
    latest: 'Récents',
    saved: 'Enregistrés',
    voteNow: 'Voter',
    share: 'Partager',
  },
};

export function getUiText(langCode: string): TranslationKeys {
  return UI_TRANSLATIONS[langCode] ?? UI_TRANSLATIONS.en;
}
