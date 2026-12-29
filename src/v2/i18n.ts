import type {
  V2IdeaStatus,
  V2Language,
  V2Platform,
  V2Tone,
} from './types';

export interface V2Copy {
  dir: 'rtl' | 'ltr';
  brand: string;
  tagline: string;
  tabs: {
    spark: string;
    flow: string;
    profile: string;
  };
  niches: Record<string, string>;
  platforms: Record<V2Platform, string>;
  tones: Record<V2Tone, { label: string; hint: string }>;
  statuses: Record<V2IdeaStatus, string>;
  onboarding: {
    skip: string;
    stepOf: (step: number, total: number) => string;
    step1Title: string;
    step1Subtitle: string;
    languageLabel: string;
    nicheLabel: string;
    customNichePlaceholder: string;
    step2Title: string;
    step2Subtitle: string;
    platformLabel: string;
    toneLabel: string;
    back: string;
    continueBtn: string;
    finishBtn: string;
  };
  spark: {
    streakLabel: (days: number) => string;
    heroEyebrow: string;
    heroTitle: string;
    heroBody: string;
    primaryCta: string;
    quickCaptureCta: string;
    deckNotice: string;
    captureTitle: string;
    captureTitleLabel: string;
    captureTitlePlaceholder: string;
    captureHookLabel: string;
    captureHookPlaceholder: string;
    captureSave: string;
    captureCancel: string;
    savedToast: string;
  };
  flow: {
    title: string;
    subtitle: string;
    filterAll: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    noFilterMatches: string;
    advanceStatus: string;
    askAi: string;
    deleteIdea: string;
    notesPlaceholder: string;
  };
  profile: {
    title: string;
    subtitle: string;
    preferencesSection: string;
    languageLabel: string;
    nicheLabel: string;
    customNichePlaceholder: string;
    platformLabel: string;
    toneLabel: string;
    aiSection: string;
    aiModelLabel: string;
    aiStatusLabel: string;
    aiCheckStatus: string;
    aiOpenCopilot: string;
    aiOnline: string;
    aiOfflineOrUnconfigured: string;
    cloudSection: string;
    guestStatusTitle: string;
    guestStatusDesc: string;
    signedInAs: string;
    signInBtn: string;
    manageSyncBtn: string;
    syncNowBtn: string;
    signOutBtn: string;
    replayOnboarding: string;
    savedNotice: string;
  };
  copilot: {
    triggerLabel: string;
    title: string;
    subtitle: string;
    contextPrefix: string;
    emptyPrompt: string;
    quickPrompts: string[];
    inputPlaceholder: string;
    send: string;
    thinking: string;
    saveAsIdea: string;
    savedFromAi: string;
    errorFallback: string;
    close: string;
  };
}

const AR_COPY: V2Copy = {
  dir: 'rtl',
  brand: 'CreatorFlow',
  tagline: 'من الفكرة الأولى إلى محتوى جاهز للنشر.',
  tabs: {
    spark: 'الشرارة',
    flow: 'ورشتي',
    profile: 'حسابي',
  },
  niches: {
    Tech: 'تقنية',
    Lifestyle: 'أسلوب حياة',
    Business: 'ريادة وأعمال',
    Gaming: 'ألعاب',
    Education: 'تعليم',
    Comedy: 'كوميديا',
    Cooking: 'طبخ',
  },
  platforms: {
    Reels: 'Reels',
    TikTok: 'TikTok',
    'YouTube Shorts': 'YouTube Shorts',
    YouTube: 'YouTube',
  },
  tones: {
    'Casual / Darja': {
      label: 'عفوية / دارجة',
      hint: 'قريبة من الناس، سريعة وبدون تكلف',
    },
    'Clean Arabic': {
      label: 'عربية مبسطة',
      hint: 'واضحة وسلسة ومفهومة للجميع',
    },
    Energetic: {
      label: 'حماسية وسريعة',
      hint: 'إيقاع عالٍ يجذب الانتباه من الثانية الأولى',
    },
    Storytelling: {
      label: 'سرد قصصي',
      hint: 'بناء مشوق يشد المشاهد حتى النهاية',
    },
  },
  statuses: {
    Building: 'قيد البناء',
    Ready: 'جاهز للنشر',
    Posted: 'تم النشر',
  },
  onboarding: {
    skip: 'تخطي',
    stepOf: (step, total) => `الخطوة ${step} من ${total}`,
    step1Title: 'ابدأ بما يميّز محتواك',
    step1Subtitle: 'اختر لغتك ومجالك لنخصص لك الأفكار والمساعد الذكي من اللحظة الأولى.',
    languageLabel: 'اللغة المفضلة',
    nicheLabel: 'مجال المحتوى',
    customNichePlaceholder: 'أو اكتب مجالك الخاص...',
    step2Title: 'منصتك وأسلوبك',
    step2Subtitle: 'حدد أين تنشر غالباً وكيف تحب أن تخاطب جمهورك.',
    platformLabel: 'المنصة الأساسية',
    toneLabel: 'الأسلوب المفضل',
    back: 'السابق',
    continueBtn: 'متابعة',
    finishBtn: 'ابدأ الآن',
  },
  spark: {
    streakLabel: (days) => `${days} يوم`,
    heroEyebrow: 'تغلب على قفلة الأفكار',
    heroTitle: 'أشعل فكرتك القادمة في ثوانٍ',
    heroBody: 'مساحة هادئة لتوليد الزوايا، التقاط الخطاف الأول، والانطلاق نحو محتوى جاهز للنشر.',
    primaryCta: 'اسأل المساعد الذكي',
    quickCaptureCta: 'التقاط فكرة سريعة',
    deckNotice: 'مجموعة السحب التفاعلية للأفكار قيد التحضير للمرحلة القادمة — يمكنك الآن توليد الأفكار بالذكاء الاصطناعي أو التقاط فكرتك مباشرة.',
    captureTitle: 'فكرة جديدة',
    captureTitleLabel: 'عنوان الفكرة',
    captureTitlePlaceholder: 'مثال: 3 عادات تسرّع المونتاج على الهاتف',
    captureHookLabel: 'الجملة الافتتاحية (Hook)',
    captureHookPlaceholder: 'توقف عن قضاء ساعتين في مونتاج فيديو مدته 30 ثانية...',
    captureSave: 'حفظ في ورشتي',
    captureCancel: 'إلغاء',
    savedToast: 'تم حفظ الفكرة في ورشتي.',
  },
  flow: {
    title: 'ورشتي',
    subtitle: 'الأفكار التي تلتقطها وتبنيها حتى تصبح جاهزة للنشر.',
    filterAll: 'الكل',
    emptyTitle: 'ورشتك بانتظار أول شرارة',
    emptyBody: 'التقط فكرة سريعة أو اطلب من المساعد الذكي اقتراح زاوية تناسب مجالك لتبدأ البناء.',
    emptyCta: 'انتقل إلى الشرارة',
    noFilterMatches: 'لا توجد أفكار بهذه الحالة حالياً.',
    advanceStatus: 'نقل للمرحلة التالية',
    askAi: 'تطوير بالمساعد',
    deleteIdea: 'حذف',
    notesPlaceholder: 'أضف ملاحظة سريعة أو خطوات التصوير...',
  },
  profile: {
    title: 'حسابي',
    subtitle: 'إعدادات أسلوبك، المساعد الذكي، والمزامنة السحابية.',
    preferencesSection: 'تفضيلات صانع المحتوى',
    languageLabel: 'اللغة',
    nicheLabel: 'المجال',
    customNichePlaceholder: 'مجال مخصص...',
    platformLabel: 'المنصة الأساسية',
    toneLabel: 'الأسلوب',
    aiSection: 'المساعد الذكي',
    aiModelLabel: 'النموذج المفضل',
    aiStatusLabel: 'حالة الاتصال بالذكاء الاصطناعي',
    aiCheckStatus: 'فحص الاتصال',
    aiOpenCopilot: 'فتح المساعد',
    aiOnline: 'متصل وجاهز',
    aiOfflineOrUnconfigured: 'يعمل محلياً — تأكد من إعداد الخادم',
    cloudSection: 'الحساب والمزامنة السحابية',
    guestStatusTitle: 'وضع الضيف المحلي',
    guestStatusDesc: 'بياناتك محفوظة بأمان على هذا الجهاز. سجّل الدخول للمزامنة عبر Appwrite.',
    signedInAs: 'مسجل الدخول باسم',
    signInBtn: 'تسجيل الدخول / إنشاء حساب',
    manageSyncBtn: 'إدارة المزامنة',
    syncNowBtn: 'مزامنة الآن',
    signOutBtn: 'تسجيل الخروج',
    replayOnboarding: 'إعادة معالج البداية السريع',
    savedNotice: 'تم الحفظ تلقائياً',
  },
  copilot: {
    triggerLabel: 'المساعد',
    title: 'المساعد الذكي',
    subtitle: 'يفهم مجالك ومنصتك وأسلوبك تلقائياً',
    contextPrefix: 'السياق النشط',
    emptyPrompt: 'اختر طلباً سريعاً أو اكتب ما تريد بناءه الآن.',
    quickPrompts: [
      'أعطني 3 أفكار خاطفة تناسب مجالي الآن',
      'اكتب لي افتتاحية قوية (Hook) من 3 ثوانٍ',
      'رتّب هذه الفكرة في خطوات تصوير سريعة',
    ],
    inputPlaceholder: 'اكتب سؤالك أو الفكرة التي تريد تطويرها...',
    send: 'إرسال',
    thinking: 'يفكر...',
    saveAsIdea: 'حفظ كفكرة',
    savedFromAi: 'تمت إضافة الرد كفكرة جديدة في ورشتي.',
    errorFallback: 'تعذر الاتصال بخدمة الذكاء الاصطناعي حالياً.',
    close: 'إغلاق',
  },
};

const EN_COPY: V2Copy = {
  dir: 'ltr',
  brand: 'CreatorFlow',
  tagline: 'From first spark to ready-to-post.',
  tabs: {
    spark: 'Spark',
    flow: 'My Flow',
    profile: 'Profile',
  },
  niches: {
    Tech: 'Tech',
    Lifestyle: 'Lifestyle',
    Business: 'Business',
    Gaming: 'Gaming',
    Education: 'Education',
    Comedy: 'Comedy',
    Cooking: 'Cooking',
  },
  platforms: {
    Reels: 'Reels',
    TikTok: 'TikTok',
    'YouTube Shorts': 'YouTube Shorts',
    YouTube: 'YouTube',
  },
  tones: {
    'Casual / Darja': {
      label: 'Casual / Darja',
      hint: 'Conversational, warm, and natural',
    },
    'Clean Arabic': {
      label: 'Clean Arabic',
      hint: 'Clear, modern, and easy to follow',
    },
    Energetic: {
      label: 'Energetic',
      hint: 'Fast-paced hooks built to stop the scroll',
    },
    Storytelling: {
      label: 'Storytelling',
      hint: 'Narrative arc from setup to payoff',
    },
  },
  statuses: {
    Building: 'Building',
    Ready: 'Ready',
    Posted: 'Posted',
  },
  onboarding: {
    skip: 'Skip',
    stepOf: (step, total) => `Step ${step} of ${total}`,
    step1Title: 'Set your creative lane',
    step1Subtitle: 'Pick your language and niche so every idea and AI suggestion fits right away.',
    languageLabel: 'Language',
    nicheLabel: 'Content Niche',
    customNichePlaceholder: 'Or type a custom niche...',
    step2Title: 'Choose your format & voice',
    step2Subtitle: 'Tell us where you post most and how you want to sound.',
    platformLabel: 'Primary Platform',
    toneLabel: 'Preferred Tone',
    back: 'Back',
    continueBtn: 'Continue',
    finishBtn: 'Start Creating',
  },
  spark: {
    streakLabel: (days) => `${days}d streak`,
    heroEyebrow: "Beat creator's block",
    heroTitle: 'Spark your next piece in seconds',
    heroBody: 'A focused space to catch an angle, sharpen the hook, and move smoothly to ready-to-post.',
    primaryCta: 'Ask AI Co-Pilot',
    quickCaptureCta: 'Quick Capture',
    deckNotice: 'The interactive Swipe Idea Deck arrives in Phase 2 — right now you can brainstorm with AI Assist or capture an idea directly.',
    captureTitle: 'New Spark',
    captureTitleLabel: 'Idea Title',
    captureTitlePlaceholder: 'e.g. 3 phone framing tricks for cleaner talking-head clips',
    captureHookLabel: 'Opening Hook',
    captureHookPlaceholder: 'Stop spending two hours editing a 30-second video...',
    captureSave: 'Save to My Flow',
    captureCancel: 'Cancel',
    savedToast: 'Idea saved to My Flow.',
  },
  flow: {
    title: 'My Flow',
    subtitle: 'Saved ideas moving smoothly from rough spark to posted.',
    filterAll: 'All',
    emptyTitle: 'Nothing in your flow yet',
    emptyBody: 'Capture a quick spark or ask your AI Co-Pilot for fresh angles tailored to your niche.',
    emptyCta: 'Go to Spark',
    noFilterMatches: 'No ideas in this stage yet.',
    advanceStatus: 'Advance status',
    askAi: 'Refine with AI',
    deleteIdea: 'Delete',
    notesPlaceholder: 'Add a quick shot note or CTA...',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Creator defaults, AI Co-Pilot model, and cloud sync.',
    preferencesSection: 'Creator Preferences',
    languageLabel: 'Language',
    nicheLabel: 'Niche',
    customNichePlaceholder: 'Custom niche...',
    platformLabel: 'Primary Platform',
    toneLabel: 'Tone',
    aiSection: 'AI Co-Pilot',
    aiModelLabel: 'Preferred Model',
    aiStatusLabel: 'AI Connection Status',
    aiCheckStatus: 'Check Status',
    aiOpenCopilot: 'Open Co-Pilot',
    aiOnline: 'Connected & ready',
    aiOfflineOrUnconfigured: 'Local mode — verify server URL for live AI',
    cloudSection: 'Account & Cloud Sync',
    guestStatusTitle: 'Local Guest Mode',
    guestStatusDesc: 'Your workspace is safely saved on this device. Sign in to sync with Appwrite.',
    signedInAs: 'Signed in as',
    signInBtn: 'Sign In / Create Account',
    manageSyncBtn: 'Manage Sync',
    syncNowBtn: 'Sync Now',
    signOutBtn: 'Sign Out',
    replayOnboarding: 'Reopen Quick Setup',
    savedNotice: 'Saved locally',
  },
  copilot: {
    triggerLabel: 'AI Assist',
    title: 'AI Co-Pilot',
    subtitle: 'Tuned to your niche, platform, and tone',
    contextPrefix: 'Active context',
    emptyPrompt: 'Tap a quick prompt or ask what to build next.',
    quickPrompts: [
      'Give me 3 scroll-stopping hooks for my niche',
      'Turn my topic into a punchy 45-second outline',
      'Rewrite this hook to match my preferred tone',
    ],
    inputPlaceholder: 'Ask for hooks, angles, or next steps...',
    send: 'Send',
    thinking: 'Thinking...',
    saveAsIdea: 'Save as Idea',
    savedFromAi: 'Added AI response to My Flow.',
    errorFallback: 'Could not reach the AI service right now.',
    close: 'Close',
  },
};

export function getV2Copy(language: V2Language): V2Copy {
  return language === 'ar' ? AR_COPY : EN_COPY;
}

export function getNicheLabel(niche: string, language: V2Language): string {
  const copy = getV2Copy(language);
  return copy.niches[niche] ?? niche;
}
