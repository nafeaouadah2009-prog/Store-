import type {
  SparkFormat,
  SparkIdeaStatus,
  SparkSource,
  TwistType,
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
  statuses: Record<SparkIdeaStatus, string>;
  formats: Record<'all' | SparkFormat, string>;
  sources: Record<SparkSource, string>;
  twists: Record<TwistType, { label: string; desc: string }>;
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
    sparkTitle: string;
    streakLabel: (days: number) => string;
    mixerBtn: string;
    remixBtn: string;
    refreshBtn: string;
    filterAriaLabel: string;
    secondsSuffix: (seconds: number) => string;
    stampBuild: string;
    stampSkip: string;
    swipeHint: string;
    deckLoadingTitle: string;
    deckLoadingBody: string;
    deckEmptyTitle: string;
    deckEmptyBody: string;
    deckEmptyCta: string;
    starterPill: string;
    actionSkip: string;
    actionTwist: string;
    actionBuild: string;
    actionUndo: string;
    savedToast: string;
    viewToastCta: string;
    openBuilderCta: string;
    addedToDeckToast: string;
    captureBtnLabel: string;
    captureTitle: string;
    captureTitleLabel: string;
    captureTitlePlaceholder: string;
    captureHookLabel: string;
    captureHookPlaceholder: string;
    captureSave: string;
    captureCancel: string;
  };
  mixer: {
    title: string;
    subtitle: string;
    reelTopic: string;
    reelFormat: string;
    reelEmotion: string;
    customTopicPlaceholder: string;
    spinBtn: string;
    spinningBtn: string;
    sparkComboBtn: string;
    openBuilderBtn: string;
    generatingBtn: string;
    addedToDeckToast: string;
    close: string;
    topicsByNiche: (niche: string) => string[];
    formats: string[];
    emotions: string[];
  };
  remix: {
    title: string;
    subtitle: string;
    inputLabel: string;
    inputPlaceholder: string;
    quickPromptsLabel: string;
    generateBtn: string;
    generatingBtn: string;
    saveAndBuild: string;
    addToDeck: string;
    addedMark: string;
    close: string;
    quickTopicsByNiche: (niche: string) => string[];
  };
  twist: {
    title: string;
    subtitle: string;
    twistingNotice: string;
    twistedToast: string;
    close: string;
  };
  flow: {
    title: string;
    subtitle: string;
    newIdeaBtn: string;
    newIdeaTitle: string;
    newIdeaTitleLabel: string;
    newIdeaTitlePlaceholder: string;
    newIdeaHookLabel: string;
    newIdeaHookPlaceholder: string;
    newIdeaCreateBtn: string;
    newIdeaCancel: string;
    filterAll: string;
    searchToggleLabel: string;
    searchPlaceholder: string;
    emptyTitle: string;
    emptyBody: string;
    emptyCta: string;
    noFilterMatches: string;
    noSearchMatches: string;
    previewHookLabel: string;
    previewAngleLabel: string;
    previewNotesLabel: string;
    previewStatusLabel: string;
    previewContinueBtn: string;
    previewPhase3Hint: string;
    askAi: string;
    deleteIdea: string;
    notesPlaceholder: string;
    closePreview: string;
    secondsShort: (sec: number) => string;
    shotsDoneLabel: (done: number, total: number) => string;
    todayLabel: string;
    yesterdayLabel: string;
    daysAgoLabel: (days: number) => string;
  };
  builder: {
    backLabel: string;
    untitledPlaceholder: string;
    savedIndicator: string;
    savingIndicator: string;
    step1Label: string;
    step2Label: string;
    step3Label: string;
    hookSectionLabel: string;
    hookPlaceholder: string;
    aiSuggest3Hooks: string;
    aiHookBolder: string;
    aiHookShorter: string;
    aiHookCuriosity: string;
    hookDoctorBtn: string;
    hookDoctorTitle: string;
    metricCuriosity: string;
    metricClarity: string;
    metricPacing: string;
    applyStrongerHook: string;
    hookAppliedToast: string;
    hookSuggestionsTitle: string;
    useHookHint: string;
    nextToScript: string;
    scriptHookLabel: string;
    scriptHookPlaceholder: string;
    scriptBodyLabel: string;
    scriptBodyPlaceholder: string;
    scriptCtaLabel: string;
    scriptCtaPlaceholder: string;
    speakingTimeLabel: (sec: number) => string;
    aiDraftScript: string;
    aiTrim30s: string;
    aiMakePunchier: string;
    teleprompterBtn: string;
    backToHook: string;
    nextToReady: string;
    aiReadyKitBannerTitle: string;
    aiReadyKitBannerSubtitle: string;
    aiReadyKitBtn: string;
    shotsSectionLabel: string;
    shotPlaceholder: (idx: number) => string;
    addShotBtn: string;
    removeShotLabel: string;
    captionSectionLabel: string;
    captionPlaceholder: string;
    hashtagsLabel: string;
    hashtagPlaceholder: string;
    addHashtagBtn: string;
    copyCaptionBtn: string;
    copiedCaptionToast: string;
    backToScript: string;
    markReadyBtn: string;
    markPostedBtn: string;
    readyCelebrateToast: string;
    postedCelebrateToast: string;
    deleteIdeaBtn: string;
    confirmDeleteHint: string;
    aiWorking: string;
  };
  teleprompter: {
    title: string;
    closeLabel: string;
    playLabel: string;
    pauseLabel: string;
    resetLabel: string;
    mirrorLabel: string;
    speedLabel: string;
    fontSizeLabel: string;
    sizeSmall: string;
    sizeMedium: string;
    sizeLarge: string;
    countdownToggle: string;
    emptyScriptText: string;
  };
  profile: {
    title: string;
    subtitle: string;
    statsStreak: string;
    statsSaved: string;
    statsSparked: string;
    dnaSection: string;
    dnaSubtitle: string;
    dnaPlaceholder: string;
    dnaPresets: string[];
    preferencesSection: string;
    languageLabel: string;
    nicheLabel: string;
    customNichePlaceholder: string;
    platformLabel: string;
    toneLabel: string;
    aiSection: string;
    connectionTitle: string;
    statusCloud: string;
    statusPersonalKey: string;
    statusUnconfigured: string;
    apiKeyToggle: string;
    apiKeyLabel: string;
    apiKeyPlaceholder: string;
    apiKeySaveBtn: string;
    apiKeyClearBtn: string;
    apiKeySavedToast: string;
    apiKeyLocalNote: string;
    testConnectionBtn: string;
    testingConnection: string;
    testSuccess: (ms?: number) => string;
    testFailure: string;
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
    building: 'قيد البناء',
    ready: 'جاهز للنشر',
    posted: 'تم النشر',
  },
  formats: {
    all: 'الكل',
    tip: 'نصيحة',
    story: 'قصة',
    myth: 'خرافة',
    list: 'قائمة',
    challenge: 'تحدي',
    comparison: 'مقارنة',
  },
  sources: {
    ai: 'ذكاء',
    remix: 'ريمكس',
    starter: 'أساسي',
  },
  twists: {
    bolder: {
      label: 'أكثر جرأة',
      desc: 'رأي حاد ومباشر يثير الفضول والنقاش فوراً',
    },
    shorter: {
      label: 'أقصر وأسرع',
      desc: 'اختصر الفكرة في خطاف سريع وإيقاع 30 ثانية',
    },
    story: {
      label: 'بزاوية قصصية',
      desc: 'حوّلها إلى موقف شخصي يرتبط به المشاهد عاطفياً',
    },
    curiosity: {
      label: 'فجوة فضول',
      desc: 'افتح سؤالاً غامضاً يجبر المشاهد على انتظار النهاية',
    },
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
    sparkTitle: 'الشرارة',
    streakLabel: (days) => `${days}`,
    mixerBtn: 'خلاط',
    remixBtn: 'ريمكس',
    refreshBtn: 'دفعة جديدة',
    filterAriaLabel: 'تصفية نوع الفكرة',
    secondsSuffix: (sec) => `${sec} ث`,
    stampBuild: 'ابنِها',
    stampSkip: 'تخطي',
    swipeHint: 'اسحب يميناً للبناء أو يساراً للتخطي',
    deckLoadingTitle: 'نُشعل لك أفكاراً طازجة...',
    deckLoadingBody: 'نختار زوايا سريعة التفاعل تناسب مجالك ومنصتك.',
    deckEmptyTitle: 'وصلت لنهاية المجموعة الحالية',
    deckEmptyBody: 'ولّد 5 أفكار جديدة الآن أو استخدم الريمكس لتحويل كلمة إلى زاوية مبتكرة.',
    deckEmptyCta: 'توليد أفكار جديدة',
    starterPill: 'وضع البداية · فعّل الذكاء المتقدم',
    actionSkip: 'تخطي',
    actionTwist: 'تدوير بالذكاء',
    actionBuild: 'ابنِ هذه',
    actionUndo: 'تراجع',
    savedToast: 'تم حفظ الفكرة في ورشتي',
    viewToastCta: 'عرض',
    openBuilderCta: 'افتح الورشة',
    addedToDeckToast: 'تمت إضافة الفكرة إلى البطاقات',
    captureBtnLabel: 'التقاط يدوي',
    captureTitle: 'فكرة جديدة',
    captureTitleLabel: 'عنوان الفكرة',
    captureTitlePlaceholder: 'مثال: 3 عادات تسرّع المونتاج على الهاتف',
    captureHookLabel: 'الجملة الافتتاحية (Hook)',
    captureHookPlaceholder: 'توقف عن قضاء ساعتين في مونتاج فيديو مدته 30 ثانية...',
    captureSave: 'حفظ في ورشتي',
    captureCancel: 'إلغاء',
  },
  mixer: {
    title: 'خلاط الأفكار',
    subtitle: 'اجمع موضوعاً مع قالب وإحساس غير متوقع واكسر جمود الأفكار بلحظة.',
    reelTopic: 'الموضوع / الشرارة',
    reelFormat: 'القالب',
    reelEmotion: 'الإحساس الافتتاحي',
    customTopicPlaceholder: 'أو اكتب موضوعاً من عندك...',
    spinBtn: 'دوّر الخلاط',
    spinningBtn: 'جاري الدوران...',
    sparkComboBtn: 'حوّل الخلطة لفكرة',
    openBuilderBtn: 'توليد وبناء مباشر',
    generatingBtn: 'جاري التوليد...',
    addedToDeckToast: 'أضيفت خلطة الأفكار إلى أعلى البطاقات!',
    close: 'إغلاق',
    topicsByNiche: (niche) => {
      const map: Record<string, string[]> = {
        Tech: ['إعداد مخفي', 'تطبيق مجاني', 'غلطة شائعة', 'مقارنة سريعة', 'أداة ذكاء اصطناعي'],
        Lifestyle: ['عادة صباحية', 'ترتيب المكتب', 'مشتت يومي', 'روتين 10 دقائق', 'قرار أسبوع'],
        Business: ['تسعير ذكي', 'أول عميل', 'عرض لا يُرفض', 'خطأ مبتدئ', 'أداة مجانية'],
        Gaming: ['إعداد احترافي', 'سلاح مظلوم', 'تحدي صعب', 'حيلة مخفية', 'خطأ شائع'],
        Education: ['حفظ أسرع', 'قاعدة ذهبية', 'ملخص دقيقة', 'أداة دراسة', 'مفهوم معقد'],
        Comedy: ['موقف محرج', 'توقع vs واقع', 'رسالة غريبة', 'زميل العمل', 'يوم الإثنين'],
        Cooking: ['وصفة 5 دقائق', 'سر القرمشة', 'مكون سري', 'غلطة المطبخ', 'بديل اقتصادي'],
      };
      return map[niche] ?? ['سر مخفي', 'غلطة شائعة', 'تجربة 48 ساعة', 'مقارنة سريعة', 'أداة مجانية'];
    },
    formats: ['فضح خرافة', 'تحدي سريع', 'قصة فشل', 'قبل وبعد', 'سر من الكواليس', '3 أخطاء'],
    emotions: ['صدمة', 'فضول قاتل', 'فائدة فورية', 'ضحك وخفة', 'رأي جريء'],
  },
  remix: {
    title: 'ريمكس فكرة',
    subtitle: 'أدخل كلمة أو فكرة عابرة وسنحوّلها إلى 3 زوايا جذابة.',
    inputLabel: 'موضوعك أو كلمتك المفتاحية',
    inputPlaceholder: 'مثال: التصوير الليلي، تسعير الخدمات، روتين الصباح...',
    quickPromptsLabel: 'مقترحات سريعة لمجالك',
    generateBtn: 'ابتكر 3 زوايا',
    generatingBtn: 'جاري التوليد...',
    saveAndBuild: 'حفظ وبناء',
    addToDeck: 'أضف للبطاقات',
    addedMark: 'تمت الإضافة',
    close: 'إغلاق',
    quickTopicsByNiche: (niche) => {
      const map: Record<string, string[]> = {
        Tech: ['ميزة مخفية في الهاتف', 'تطبيق مجاني بديل', 'خطأ شائع في الإعدادات'],
        Lifestyle: ['روتين الساعة الأولى', 'تنظيم مساحة العمل', 'عادة غيرت يومي'],
        Business: ['أول عميل بدون إعلانات', 'خطأ في التسعير', 'درس من مشروع فاشل'],
        Gaming: ['إعدادات مخفية للفوز', 'سلاح مظلوم في اللعبة', 'تحدي بدون موارد'],
        Education: ['طريقة حفظ أسرع', 'مفهوم صعب في دقيقة', 'أداة مجانية للدراسة'],
        Comedy: ['موقف يومي محرج', 'الفرق بين التوقع والواقع', 'أنواع الناس في العمل'],
        Cooking: ['وصفة في 5 دقائق', 'سر قرمشة مثالية', 'خطأ يفسد الطعم'],
      };
      return map[niche] ?? ['سر لا يخبرك به أحد', 'خطأ يكلفك وقتاً', 'تجربة 7 أيام'];
    },
  },
  twist: {
    title: 'تدوير الفكرة بالذكاء',
    subtitle: 'اختر اتجاهاً جديداً لإعادة صياغة البطاقة الحالية فوراً.',
    twistingNotice: 'جاري إعادة الصياغة...',
    twistedToast: 'تم تحديث البطاقة بزاوية جديدة',
    close: 'إغلاق',
  },
  flow: {
    title: 'ورشتي',
    subtitle: 'الأفكار التي تلتقطها وتبنيها حتى تصبح جاهزة للنشر.',
    newIdeaBtn: 'فكرة جديدة',
    newIdeaTitle: 'فكرة جديدة في ورشتي',
    newIdeaTitleLabel: 'عنوان الفكرة',
    newIdeaTitlePlaceholder: 'مثال: 3 أخطاء تضعف الإضاءة أثناء التصوير بالهاتف',
    newIdeaHookLabel: 'الخطاف المبدئي (اختياري)',
    newIdeaHookPlaceholder: 'لو فيديوهاتك تطلع باهتة رغم جودة الكاميرا، هذا السبب...',
    newIdeaCreateBtn: 'إنشاء وفتح الورشة',
    newIdeaCancel: 'إلغاء',
    filterAll: 'الكل',
    searchToggleLabel: 'بحث في الأفكار',
    searchPlaceholder: 'ابحث بعنوان الفكرة أو الخطاف...',
    emptyTitle: 'ورشتك بانتظار أول شرارة',
    emptyBody: 'اسحب أي بطاقة تعجبك يميناً في الشرارة أو أنشئ فكرتك الخاصة لتبدأ البناء فوراً.',
    emptyCta: 'انتقل إلى الشرارة',
    noFilterMatches: 'لا توجد أفكار بهذه الحالة حالياً.',
    noSearchMatches: 'لا توجد نتائج مطابقة لبحثك.',
    previewHookLabel: 'الخطاف الافتتاحي',
    previewAngleLabel: 'الزاوية الإبداعية',
    previewNotesLabel: 'ملاحظات التصوير',
    previewStatusLabel: 'حالة التنفيذ',
    previewContinueBtn: 'متابعة البناء',
    previewPhase3Hint: 'مُحرر السكربت والملقّن ولقطات التصوير جاهز الآن.',
    askAi: 'تطوير بالمساعد',
    deleteIdea: 'حذف الفكرة',
    notesPlaceholder: 'أضف ملاحظة سريعة أو خطوات التصوير...',
    closePreview: 'إغلاق',
    secondsShort: (sec) => `${sec}ث`,
    shotsDoneLabel: (done, total) => `${done}/${total} لقطات`,
    todayLabel: 'اليوم',
    yesterdayLabel: 'أمس',
    daysAgoLabel: (days) => `منذ ${days} أيام`,
  },
  builder: {
    backLabel: 'رجوع',
    untitledPlaceholder: 'عنوان الفكرة...',
    savedIndicator: 'تم الحفظ',
    savingIndicator: 'يحفظ...',
    step1Label: '١. الخطّاف',
    step2Label: '٢. السكربت',
    step3Label: '٣. التجهيز',
    hookSectionLabel: 'الجملة الافتتاحية (أول 3 ثوانٍ)',
    hookPlaceholder: 'اكتب الجملة التي توقف المشاهد عن التمرير فوراً...',
    aiSuggest3Hooks: 'اقترح 3 خطافات',
    aiHookBolder: 'أكثر جرأة',
    aiHookShorter: 'أقصر (3ث)',
    aiHookCuriosity: 'فضول أعلى',
    hookDoctorBtn: 'فحص الخطّاف',
    hookDoctorTitle: 'تشخيص طبيب الخطّاف',
    metricCuriosity: 'الفضول',
    metricClarity: 'الوضوح',
    metricPacing: 'الإيقاع',
    applyStrongerHook: 'تطبيق النسخة الأقوى',
    hookAppliedToast: 'تم تطبيق النسخة الأقوى على الخطّاف',
    hookSuggestionsTitle: 'اختر خطافاً بالذكاء أو عدّل عليه',
    useHookHint: 'اضغط لاعتماد هذا الخطاف',
    nextToScript: 'التالي: السكربت',
    scriptHookLabel: 'الافتتاحية (متزامنة مع الخطوة 1)',
    scriptHookPlaceholder: 'الجملة الافتتاحية...',
    scriptBodyLabel: 'النقاط الأساسية والمحتوى',
    scriptBodyPlaceholder: 'اكتب ما ستقوله بوضوح وجمل قصيرة مريحة للقراءة...',
    scriptCtaLabel: 'الخاتمة ودعوة التفاعل (CTA)',
    scriptCtaPlaceholder: 'مثال: احفظ الفيديو للعودة إليه، واكتب لي سؤالك في التعليقات.',
    speakingTimeLabel: (sec) => `~${sec} ث`,
    aiDraftScript: 'اكتب مسودة السكربت',
    aiTrim30s: 'اختصر لـ 30ث',
    aiMakePunchier: 'اجعله أقوى إيقاعاً',
    teleprompterBtn: 'الملقّن (Teleprompter)',
    backToHook: 'الخطّاف',
    nextToReady: 'التالي: التجهيز',
    aiReadyKitBannerTitle: 'جهّز قائمة التصوير والوصف تلقائياً',
    aiReadyKitBannerSubtitle: 'يقرأ السكربت الحالي ويستخرج 3 لقطات واضحة وكابشن وهاشتاغات جاهزة.',
    aiReadyKitBtn: 'توليد عدة التجهيز',
    shotsSectionLabel: 'قائمة لقطات التصوير',
    shotPlaceholder: (idx) => `اللقطة ${idx}...`,
    addShotBtn: 'إضافة لقطة',
    removeShotLabel: 'حذف اللقطة',
    captionSectionLabel: 'وصف المنشور (Caption)',
    captionPlaceholder: 'اكتب وصفاً قصيراً يدفع للتعليق والحفظ...',
    hashtagsLabel: 'الهاشتاغات',
    hashtagPlaceholder: 'أضف هاشتاغ مثل #تصوير',
    addHashtagBtn: 'إضافة',
    copyCaptionBtn: 'نسخ الوصف والهاشتاغات',
    copiedCaptionToast: 'تم نسخ الوصف والهاشتاغات',
    backToScript: 'السكربت',
    markReadyBtn: 'تحديد كجاهز للنشر',
    markPostedBtn: 'تم النشر',
    readyCelebrateToast: 'أحسنت! الفكرة الآن جاهزة للتصوير والنشر.',
    postedCelebrateToast: 'مبارك النشر! استمرارك اليوم يعزّز سلسلتك.',
    deleteIdeaBtn: 'حذف الفكرة',
    confirmDeleteHint: 'اضغط مجدداً للتأكيد',
    aiWorking: 'الذكاء يكتب الآن...',
  },
  teleprompter: {
    title: 'وضع الملقّن',
    closeLabel: 'إغلاق الملقّن',
    playLabel: 'تشغيل',
    pauseLabel: 'إيقاف مؤقت',
    resetLabel: 'من البداية',
    mirrorLabel: 'عكس النص',
    speedLabel: 'السرعة',
    fontSizeLabel: 'الحجم',
    sizeSmall: 'S',
    sizeMedium: 'M',
    sizeLarge: 'L',
    countdownToggle: 'عد تنازلي 3-2-1',
    emptyScriptText: 'اكتب الخطّاف أو نص السكربت أولاً لتظهر كلماته هنا بخط واضح للتصوير.',
  },
  profile: {
    title: 'حسابي',
    subtitle: 'إعدادات أسلوبك، المساعد الذكي، والمزامنة السحابية.',
    statsStreak: 'أيام الاستمرار',
    statsSaved: 'أفكار محفوظة',
    statsSparked: 'بطاقات مستعرضة',
    dnaSection: 'بصمة أسلوبي',
    dnaSubtitle: 'صف طريقتك في الكلام والمحتوى ليكتب الذكاء بنفس صوتك الطبيعي.',
    dnaPlaceholder: 'مثال: أتكلم بدارجة خفيفة وسريعة، بلا مقدمات مملة، وأعطي أمثلة واقعية...',
    dnaPresets: [
      'دارجة خفيفة وسريعة، بلا مقدمات مملة',
      'أسلوب قصصي مشوّق',
      'شرح عملي مباشر بأمثلة',
    ],
    preferencesSection: 'تفضيلات صانع المحتوى',
    languageLabel: 'اللغة',
    nicheLabel: 'المجال',
    customNichePlaceholder: 'مجال مخصص...',
    platformLabel: 'المنصة الأساسية',
    toneLabel: 'الأسلوب',
    aiSection: 'المساعد الذكي',
    connectionTitle: 'اتصال الذكاء الاصطناعي',
    statusCloud: 'متصل سحابياً',
    statusPersonalKey: 'مفتاح شخصي',
    statusUnconfigured: 'غير مهيأ',
    apiKeyToggle: 'مفتاح Gemini الشخصي (اختياري)',
    apiKeyLabel: 'مفتاح Gemini API',
    apiKeyPlaceholder: 'AIza...',
    apiKeySaveBtn: 'حفظ المفتاح',
    apiKeyClearBtn: 'مسح',
    apiKeySavedToast: 'تم حفظ المفتاح محلياً على جهازك',
    apiKeyLocalNote: 'يبقى المفتاح محفوظاً محلياً على هذا الجهاز فقط ولا يُرفع إلى أي خادم.',
    testConnectionBtn: 'اختبار الاتصال',
    testingConnection: 'جاري الفحص...',
    testSuccess: (ms) => (ms ? `تم الاتصال بنجاح (${ms}ms)` : 'تم الاتصال بنجاح'),
    testFailure: 'تعذر الاتصال حالياً — تحقق من المفتاح أو عنوان الخادم',
    aiModelLabel: 'النموذج المفضل',
    aiStatusLabel: 'حالة الاتصال بالذكاء الاصطناعي',
    aiCheckStatus: 'فحص الاتصال',
    aiOpenCopilot: 'فتح المساعد',
    aiOnline: 'متصل وجاهز',
    aiOfflineOrUnconfigured: 'يعمل في وضع البداية — تحقق من إعداد الخادم',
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
    triggerLabel: 'مساعد',
    title: 'المساعد الذكي',
    subtitle: 'يفهم مجالك ومنصتك وأسلوبك تلقائياً',
    contextPrefix: 'السياق النشط',
    emptyPrompt: 'اختر طلباً سريعاً أو اكتب ما تريد بناءه الآن.',
    quickPrompts: [
      'اكتب لي 3 افتتاحيات أقوى لهذه الفكرة',
      'رتّب الفكرة في خطوات تصوير سريعة (30–45 ثانية)',
      'اقترح زاوية غير متوقعة تجذب التعليقات',
    ],
    inputPlaceholder: 'اكتب سؤالك أو الفكرة التي تريد تطويرها...',
    send: 'إرسال',
    thinking: 'يفكر...',
    saveAsIdea: 'حفظ في ورشتي',
    savedFromAi: 'تمت إضافة الرد في ورشتي.',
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
    building: 'Building',
    ready: 'Ready',
    posted: 'Posted',
  },
  formats: {
    all: 'All',
    tip: 'Tip',
    story: 'Story',
    myth: 'Myth',
    list: 'List',
    challenge: 'Challenge',
    comparison: 'Comparison',
  },
  sources: {
    ai: 'AI',
    remix: 'Remix',
    starter: 'Starter',
  },
  twists: {
    bolder: {
      label: 'Make It Bolder',
      desc: 'Sharpen into a high-conviction, debate-starting take',
    },
    shorter: {
      label: 'Make It Shorter',
      desc: 'Compress into a punchy 30-second rapid hook',
    },
    story: {
      label: 'Story Angle',
      desc: 'Reframe around a relatable personal moment',
    },
    curiosity: {
      label: 'Curiosity Gap',
      desc: 'Open with an irresistible question that holds attention',
    },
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
    sparkTitle: 'Spark',
    streakLabel: (days) => `${days}`,
    mixerBtn: 'Mixer',
    remixBtn: 'Remix',
    refreshBtn: 'Fresh Batch',
    filterAriaLabel: 'Filter idea format',
    secondsSuffix: (sec) => `${sec}s`,
    stampBuild: 'BUILD',
    stampSkip: 'SKIP',
    swipeHint: 'Swipe right to build, left to skip',
    deckLoadingTitle: 'Sparking fresh ideas...',
    deckLoadingBody: 'Pulling scroll-stopping angles tuned to your niche and tone.',
    deckEmptyTitle: 'You reached the end of this stack',
    deckEmptyBody: 'Generate 5 fresh ideas or remix any single word into unexpected angles.',
    deckEmptyCta: 'Generate Fresh Ideas',
    starterPill: 'Starter Mode · Tap for AI setup',
    actionSkip: 'Skip',
    actionTwist: 'Twist with AI',
    actionBuild: 'Build This',
    actionUndo: 'Undo',
    savedToast: 'Saved to My Flow',
    viewToastCta: 'View',
    openBuilderCta: 'Open Builder',
    addedToDeckToast: 'Added idea to your Spark deck',
    captureBtnLabel: 'Quick capture',
    captureTitle: 'New Spark',
    captureTitleLabel: 'Idea Title',
    captureTitlePlaceholder: 'e.g. 3 phone framing tricks for cleaner talking-head clips',
    captureHookLabel: 'Opening Hook',
    captureHookPlaceholder: 'Stop spending two hours editing a 30-second video...',
    captureSave: 'Save to My Flow',
    captureCancel: 'Cancel',
  },
  mixer: {
    title: 'Spark Slot Machine',
    subtitle: 'Collide a topic, bold format, and emotion to break creative block instantly.',
    reelTopic: 'Topic / Trigger',
    reelFormat: 'Content Format',
    reelEmotion: 'Emotional Hook',
    customTopicPlaceholder: 'Or type a custom topic...',
    spinBtn: 'Spin the Mixer',
    spinningBtn: 'Spinning...',
    sparkComboBtn: 'Spark This Combo with AI',
    openBuilderBtn: 'Spark & Build Now',
    generatingBtn: 'Sparking...',
    addedToDeckToast: 'Mixer spark dropped onto the top of your deck!',
    close: 'Close',
    topicsByNiche: (niche) => {
      const map: Record<string, string[]> = {
        Tech: ['Hidden setting', 'Free app', 'Common mistake', 'Fast comparison', 'AI shortcut'],
        Lifestyle: ['Morning habit', 'Desk reset', 'Daily distraction', '10-minute rule', '7-day shift'],
        Business: ['Smart pricing', 'First client', 'No-brainer offer', 'Rookie mistake', 'Free tool'],
        Gaming: ['Pro setting', 'Underrated gear', 'Hard challenge', 'Hidden trick', 'Rookie error'],
        Education: ['Fast recall', 'Golden rule', '1-minute breakdown', 'Study tool', 'Hard concept'],
        Comedy: ['Awkward moment', 'Expectation vs reality', 'Weird message', 'Coworker type', 'Monday vibe'],
        Cooking: ['5-min recipe', 'Crispy secret', 'Secret ingredient', 'Kitchen mistake', 'Budget swap'],
      };
      return map[niche] ?? ['Hidden trick', 'Common mistake', '48h test', 'Fast comparison', 'Free tool'];
    },
    formats: ['Myth Buster', 'Fast Challenge', 'Failure Story', 'Before & After', 'Behind the Scenes', '3 Mistakes'],
    emotions: ['Shock', 'Curiosity Gap', 'Instant Utility', 'Light Humor', 'Hot Take'],
  },
  remix: {
    title: 'Remix an Idea',
    subtitle: 'Drop one keyword or rough thought to spark 3 unexpected angles.',
    inputLabel: 'Topic or rough thought',
    inputPlaceholder: 'e.g. night photography, freelance pricing, morning routine...',
    quickPromptsLabel: 'Quick prompts for your niche',
    generateBtn: 'Remix 3 Angles',
    generatingBtn: 'Remixing...',
    saveAndBuild: 'Save & Build',
    addToDeck: 'Add to Deck',
    addedMark: 'Added',
    close: 'Close',
    quickTopicsByNiche: (niche) => {
      const map: Record<string, string[]> = {
        Tech: ['Hidden phone setting', 'Free app alternative', 'Setup mistake'],
        Lifestyle: ['First hour morning', 'Desk reset', 'Habit that stuck'],
        Business: ['First client zero ads', 'Pricing mistake', 'Failed launch lesson'],
        Gaming: ['Underrated loadout', 'Pro settings tweak', 'Zero-budget challenge'],
        Education: ['Faster memorization', 'Hard concept in 45s', 'Free study tool'],
        Comedy: ['Awkward daily moment', 'Expectation vs reality', 'Types of coworkers'],
        Cooking: ['5-minute upgrade', 'Crispy texture secret', 'Flavor mistake'],
      };
      return map[niche] ?? ['Nobody tells you this', 'Costly beginner mistake', '7-day test'];
    },
  },
  twist: {
    title: 'Twist with AI',
    subtitle: 'Pick a creative direction to reshape this card in-place.',
    twistingNotice: 'Twisting idea...',
    twistedToast: 'Card twisted with a fresh angle',
    close: 'Close',
  },
  flow: {
    title: 'My Flow',
    subtitle: 'Saved ideas moving smoothly from rough spark to posted.',
    newIdeaBtn: 'New Idea',
    newIdeaTitle: 'Create New Idea',
    newIdeaTitleLabel: 'Idea Title',
    newIdeaTitlePlaceholder: 'e.g. 3 lighting mistakes making phone videos look flat',
    newIdeaHookLabel: 'Opening Hook (optional)',
    newIdeaHookPlaceholder: 'If your phone clips look dull even in daylight, fix this...',
    newIdeaCreateBtn: 'Create & Open Builder',
    newIdeaCancel: 'Cancel',
    filterAll: 'All',
    searchToggleLabel: 'Search ideas',
    searchPlaceholder: 'Search titles, hooks, or angles...',
    emptyTitle: 'Nothing in your flow yet',
    emptyBody: 'Swipe right on any Spark card or create your own idea to start building right away.',
    emptyCta: 'Go to Spark',
    noFilterMatches: 'No ideas in this stage yet.',
    noSearchMatches: 'No saved ideas match your search.',
    previewHookLabel: 'Opening Hook',
    previewAngleLabel: 'Creative Angle',
    previewNotesLabel: 'Production Notes',
    previewStatusLabel: 'Stage',
    previewContinueBtn: 'Continue Building',
    previewPhase3Hint: 'Script editor, teleprompter, and shot checklist are ready inside the builder.',
    askAi: 'Ask AI',
    deleteIdea: 'Delete',
    notesPlaceholder: 'Add a quick shot note or CTA...',
    closePreview: 'Close',
    secondsShort: (sec) => `${sec}s`,
    shotsDoneLabel: (done, total) => `${done}/${total} shots`,
    todayLabel: 'Today',
    yesterdayLabel: 'Yesterday',
    daysAgoLabel: (days) => `${days}d ago`,
  },
  builder: {
    backLabel: 'Back',
    untitledPlaceholder: 'Idea title...',
    savedIndicator: 'Saved',
    savingIndicator: 'Saving...',
    step1Label: '1. Hook',
    step2Label: '2. Script',
    step3Label: '3. Ready',
    hookSectionLabel: 'Opening Hook (first 3 seconds)',
    hookPlaceholder: 'Write the opening line that stops the scroll immediately...',
    aiSuggest3Hooks: 'Suggest 3 Hooks',
    aiHookBolder: 'Bolder',
    aiHookShorter: 'Shorter (3s)',
    aiHookCuriosity: 'More Curiosity',
    hookDoctorBtn: 'Hook Doctor',
    hookDoctorTitle: 'Hook Doctor Diagnosis',
    metricCuriosity: 'Curiosity',
    metricClarity: 'Clarity',
    metricPacing: 'Pacing',
    applyStrongerHook: 'Apply Stronger Hook',
    hookAppliedToast: 'Stronger hook applied',
    hookSuggestionsTitle: 'Tap an AI hook to use or customize it',
    useHookHint: 'Tap to use this hook',
    nextToScript: 'Next: Script',
    scriptHookLabel: 'Opening Hook (synced with Step 1)',
    scriptHookPlaceholder: 'Opening line...',
    scriptBodyLabel: 'Core Points & Body',
    scriptBodyPlaceholder: 'Write crisp, short sentences built to speak naturally...',
    scriptCtaLabel: 'Closing / Call to Action',
    scriptCtaPlaceholder: 'e.g. Save this for your next shoot and drop your question below.',
    speakingTimeLabel: (sec) => `~${sec}s`,
    aiDraftScript: 'Draft Script',
    aiTrim30s: 'Trim to 30s',
    aiMakePunchier: 'Make Punchier',
    teleprompterBtn: 'Teleprompter',
    backToHook: 'Hook',
    nextToReady: 'Next: Ready Kit',
    aiReadyKitBannerTitle: 'Auto-Generate Filming Shots & Caption',
    aiReadyKitBannerSubtitle: 'Reads your current script to build 3 practical shots, caption, and hashtags.',
    aiReadyKitBtn: 'Generate from Script',
    shotsSectionLabel: 'Filming Shot Checklist',
    shotPlaceholder: (idx) => `Shot ${idx}...`,
    addShotBtn: 'Add Shot',
    removeShotLabel: 'Remove shot',
    captionSectionLabel: 'Post Caption',
    captionPlaceholder: 'Write a short, engaging caption ready to paste...',
    hashtagsLabel: 'Hashtags',
    hashtagPlaceholder: 'Add hashtag e.g. #filmmaking',
    addHashtagBtn: 'Add',
    copyCaptionBtn: 'Copy Caption & Hashtags',
    copiedCaptionToast: 'Caption & hashtags copied',
    backToScript: 'Script',
    markReadyBtn: 'Mark Ready',
    markPostedBtn: 'Mark Posted',
    readyCelebrateToast: 'Nice! This idea is marked Ready to film and post.',
    postedCelebrateToast: 'Shipped! Marked Posted — your daily streak stays strong.',
    deleteIdeaBtn: 'Delete Idea',
    confirmDeleteHint: 'Tap again to confirm',
    aiWorking: 'AI is writing...',
  },
  teleprompter: {
    title: 'Teleprompter',
    closeLabel: 'Close Teleprompter',
    playLabel: 'Play',
    pauseLabel: 'Pause',
    resetLabel: 'Reset Top',
    mirrorLabel: 'Mirror',
    speedLabel: 'Speed',
    fontSizeLabel: 'Size',
    sizeSmall: 'S',
    sizeMedium: 'M',
    sizeLarge: 'L',
    countdownToggle: '3-2-1 Countdown',
    emptyScriptText: 'Write your hook or script lines first so they appear large and ready to read while filming.',
  },
  profile: {
    title: 'Profile',
    subtitle: 'Creator defaults, AI Co-Pilot model, and cloud sync.',
    statsStreak: 'Day streak',
    statsSaved: 'Saved ideas',
    statsSparked: 'Cards sparked',
    dnaSection: 'Creator DNA',
    dnaSubtitle: 'Describe how you talk so every AI line sounds unmistakably like you.',
    dnaPlaceholder: 'e.g. Fast conversational delivery, zero boring intros, real-world examples...',
    dnaPresets: [
      'Fast conversational style, zero fluff',
      'Story-driven and suspenseful',
      'Direct practical tips with examples',
    ],
    preferencesSection: 'Creator Preferences',
    languageLabel: 'Language',
    nicheLabel: 'Niche',
    customNichePlaceholder: 'Custom niche...',
    platformLabel: 'Primary Platform',
    toneLabel: 'Tone',
    aiSection: 'AI Co-Pilot',
    connectionTitle: 'AI Connection',
    statusCloud: 'Cloud Connected',
    statusPersonalKey: 'Personal Key',
    statusUnconfigured: 'Not Configured',
    apiKeyToggle: 'Gemini API Key (Optional)',
    apiKeyLabel: 'Personal Gemini API Key',
    apiKeyPlaceholder: 'AIza...',
    apiKeySaveBtn: 'Save Key',
    apiKeyClearBtn: 'Clear',
    apiKeySavedToast: 'API key saved locally on device',
    apiKeyLocalNote: 'Stored locally on this device only — never uploaded to any third-party server.',
    testConnectionBtn: 'Test Connection',
    testingConnection: 'Testing...',
    testSuccess: (ms) => (ms ? `Connected (${ms}ms)` : 'Connected'),
    testFailure: 'Connection failed — check your key or server URL',
    aiModelLabel: 'Preferred Model',
    aiStatusLabel: 'AI Connection Status',
    aiCheckStatus: 'Check Status',
    aiOpenCopilot: 'Open Co-Pilot',
    aiOnline: 'Connected & ready',
    aiOfflineOrUnconfigured: 'Starter mode — verify server URL for live AI',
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
    triggerLabel: 'AI',
    title: 'AI Co-Pilot',
    subtitle: 'Tuned to your niche, platform, and tone',
    contextPrefix: 'Active context',
    emptyPrompt: 'Tap a quick prompt or ask what to build next.',
    quickPrompts: [
      'Write 3 stronger opening hooks for this idea',
      'Turn this into a crisp 45-second shot outline',
      'Suggest a surprising angle that sparks comments',
    ],
    inputPlaceholder: 'Ask for hooks, angles, or next steps...',
    send: 'Send',
    thinking: 'Thinking...',
    saveAsIdea: 'Save to My Flow',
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
