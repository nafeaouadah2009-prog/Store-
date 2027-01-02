import { runV2AiGeneration } from './v2AiBridge';
import { getNicheLabel } from '../i18n';
import type {
  SparkEstimatedSeconds,
  SparkFormat,
  SparkIdea,
  SparkSource,
  TwistType,
  V2CreatorProfile,
} from '../types';

export interface SparkBatchOptions {
  formatFilter?: SparkFormat | 'all';
  seenTitles?: string[];
  count?: number;
  signal?: AbortSignal;
}

export interface SparkBatchResult {
  ideas: SparkIdea[];
  mode: 'ai' | 'fallback';
}

export interface SparkTwistResult {
  idea: SparkIdea;
  mode: 'ai' | 'fallback';
}

const VALID_FORMATS: readonly SparkFormat[] = [
  'story',
  'tip',
  'myth',
  'list',
  'challenge',
  'comparison',
];

const VALID_SECONDS: readonly SparkEstimatedSeconds[] = [30, 45, 60, 90];

function createId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function normalizeFormat(raw: unknown, fallback: SparkFormat = 'tip'): SparkFormat {
  if (typeof raw === 'string') {
    const clean = raw.trim().toLowerCase();
    if ((VALID_FORMATS as readonly string[]).includes(clean)) {
      return clean as SparkFormat;
    }
  }
  return fallback;
}

function normalizeDuration(
  raw: unknown,
  fallback: SparkEstimatedSeconds = 45
): SparkEstimatedSeconds {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (Number.isFinite(num)) {
    let best: SparkEstimatedSeconds = fallback;
    let bestDiff = Infinity;
    for (const sec of VALID_SECONDS) {
      const diff = Math.abs(sec - num);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = sec;
      }
    }
    return best;
  }
  return fallback;
}

function stripMarkdownFences(raw: string): string {
  return raw
    .replace(/```json\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim();
}

function parseJsonArrayFromAi(raw: string): Array<Record<string, unknown>> | null {
  const cleaned = stripMarkdownFences(raw);
  const startIdx = cleaned.indexOf('[');
  const endIdx = cleaned.lastIndexOf(']');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return null;
  }
  const slice = cleaned.slice(startIdx, endIdx + 1);
  try {
    const parsed = JSON.parse(slice);
    if (!Array.isArray(parsed)) return null;
    return parsed.filter(
      (item): item is Record<string, unknown> => Boolean(item && typeof item === 'object')
    );
  } catch {
    return null;
  }
}

function parseJsonObjectFromAi(raw: string): Record<string, unknown> | null {
  const cleaned = stripMarkdownFences(raw);
  const startIdx = cleaned.indexOf('{');
  const endIdx = cleaned.lastIndexOf('}');
  if (startIdx === -1 || endIdx === -1 || endIdx <= startIdx) {
    return null;
  }
  const slice = cleaned.slice(startIdx, endIdx + 1);
  try {
    const parsed = JSON.parse(slice);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return null;
    }
    return parsed as Record<string, unknown>;
  } catch {
    return null;
  }
}

function buildVoiceGuidance(prefs: V2CreatorProfile): string {
  if (prefs.language === 'ar') {
    if (prefs.tone === 'Casual / Darja') {
      return 'Write in natural, punchy spoken Arabic / light conversational Darja (عفوية وقريبة من الناس بدون تعقيد).';
    }
    if (prefs.tone === 'Energetic') {
      return 'Write in crisp, high-energy modern Arabic built for fast short-form hooks.';
    }
    if (prefs.tone === 'Storytelling') {
      return 'Write in warm, narrative Arabic that pulls viewers into a personal moment.';
    }
    return 'Write in clean, modern, effortless Arabic (عربية مبسطة واضحة وجذابة).';
  }
  return `Write in sharp, conversational English matching the "${prefs.tone}" creator tone.`;
}

function toSparkIdea(
  item: Record<string, unknown>,
  prefs: V2CreatorProfile,
  source: SparkSource,
  forcedFormat?: SparkFormat
): SparkIdea | null {
  const title = typeof item.title === 'string' ? item.title.trim() : '';
  const hookPreview =
    typeof item.hookPreview === 'string'
      ? item.hookPreview.trim()
      : typeof item.hook === 'string'
      ? item.hook.trim()
      : '';
  const angle = typeof item.angle === 'string' ? item.angle.trim() : '';

  if (!title || !hookPreview) return null;

  const now = new Date().toISOString();
  return {
    id: createId('spark'),
    title,
    hookPreview,
    angle: angle || (prefs.language === 'ar' ? 'زاوية سريعة تثير التفاعل' : 'High-retention creator angle'),
    format: forcedFormat || normalizeFormat(item.format, 'tip'),
    estimatedSeconds: normalizeDuration(item.estimatedSeconds, prefs.platform === 'YouTube' ? 90 : 45),
    niche: prefs.niche,
    platform: prefs.platform,
    tone: prefs.tone,
    source,
    status: 'building',
    createdAt: now,
    updatedAt: now,
  };
}

function withTimeoutSignal(
  externalSignal?: AbortSignal,
  timeoutMs = 18000
): { signal: AbortSignal; cleanup: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      controller.abort();
    } else {
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
  }

  return {
    signal: controller.signal,
    cleanup: () => {
      clearTimeout(timer);
      if (externalSignal) {
        externalSignal.removeEventListener('abort', onExternalAbort);
      }
    },
  };
}

// ---------------- Creative Niche-Adapted Starter Fallback Bank ----------------

interface StarterTemplate {
  title: string;
  hookPreview: string;
  angle: string;
  format: SparkFormat;
  estimatedSeconds: SparkEstimatedSeconds;
}

const AR_STARTER_BANK: Record<string, StarterTemplate[]> = {
  Tech: [
    {
      title: 'إعداد واحد في هاتفك يضاعف سرعة التصوير والمونتاج',
      hookPreview: 'لا تشترِ تطبيقاً مدفوعاً قبل أن تفتح هذا الخيار المخفي في الكاميرا...',
      angle: 'كشف اختصار عملي يشعر المشاهد أنه اكتشف سراً فورياً',
      format: 'tip',
      estimatedSeconds: 30,
    },
    {
      title: 'خرافة أنك تحتاج أحدث هاتف لتبدأ صناعة المحتوى',
      hookPreview: 'صورت أنجح 3 فيديوهات عندي بهذا الهاتف القديم والسبب لم يكن الكاميرا...',
      angle: 'كسر عذر التأجيل بمقارنة واقعية بين الإضاءة والمعدات',
      format: 'myth',
      estimatedSeconds: 45,
    },
    {
      title: 'قصة أداة مجانية أنقذت مشروعاً كاملاً قبل النشر بدقائق',
      hookPreview: 'قبل العرض بـ 10 دقائق تعطل الملف الرئيسي... وهذه الأداة أنقذت الموقف.',
      angle: 'سرد موقف متوتر ينتهي بحل تقني يسهل تطبيقه',
      format: 'story',
      estimatedSeconds: 60,
    },
    {
      title: '3 تطبيقات خفيفة تستبدل بها برامج التصميم الثقيلة',
      hookPreview: 'إذا كان جهازك يبطئ أثناء التعديل، احفظ هذه القائمة الآن...',
      angle: 'قائمة سريعة مركزة على توفير الوقت والمساحة',
      format: 'list',
      estimatedSeconds: 45,
    },
    {
      title: 'تحدي: صنع إعلان احترافي كامل بالهاتف في 15 دقيقة فقط',
      hookPreview: 'هل تقدر تخرج فيديو إعلاني مقنع بدون كمبيوتر؟ شغّلنا المؤقت وبدأنا...',
      angle: 'تجربة بوقت حقيقي تشد المشاهد لمعرفة النتيجة النهائية',
      format: 'challenge',
      estimatedSeconds: 60,
    },
    {
      title: 'التصوير بالذكاء الاصطناعي مقابل التصوير اليدوي السريع',
      hookPreview: 'جرّبت الأسلوبين في نفس اليوم على نفس الفكرة... والفرق في التفاعل صادم.',
      angle: 'مقارنة عادلة بأرقام ونتائج ملموسة بدون تحيز',
      format: 'comparison',
      estimatedSeconds: 60,
    },
  ],
  Business: [
    {
      title: 'الخطأ الذي يجعل العميل يطلب خصماً قبل أن يسمع السعر',
      hookPreview: 'إذا كان العملاء يفاوضونك دائماً على السعر، فالمشكلة في هذه الجملة الأولى...',
      angle: 'تصحيح خطأ شائع في طريقة عرض القيمة قبل السعر',
      format: 'tip',
      estimatedSeconds: 45,
    },
    {
      title: 'قصة أول صفقة أغلقتها برسالة واحدة من 3 سطور',
      hookPreview: 'بدون موقع ولا إعلانات مدفوعة... هذه الرسالة القصيرة فتحت لي أول مشروع.',
      angle: 'مشاركة نموذج عملي قابل للنسخ مع سياق حقيقي',
      format: 'story',
      estimatedSeconds: 60,
    },
    {
      title: 'خرافة أن البداية تحتاج رأس مال كبيراً أو مكتباً فخماً',
      hookPreview: 'أكبر كذبة تؤخرك عن إطلاق خدمتك هذا الشهر هي انتظار الجاهزية الكاملة...',
      angle: 'تفكيك الخوف المالي بخطوات إطلاق مجانية في أسبوع',
      format: 'myth',
      estimatedSeconds: 45,
    },
    {
      title: '3 علامات تكشف أن فكرة مشروعك جاهزة للبيع اليوم',
      hookPreview: 'لا تبنِ منتجاً لستة أشهر قبل أن تتأكد من هذه المؤشرات الثلاثة...',
      angle: 'اختبار عملي سريع لفرز الأفكار الرابحة',
      format: 'list',
      estimatedSeconds: 45,
    },
    {
      title: 'تحدي: الحصول على أول عميل من الصفر خلال 72 ساعة',
      hookPreview: 'أغلقت كل الحسابات القديمة وبدأت بخطة بسيطة لـ 3 أيام فقط...',
      angle: 'تحدي شفاف يوثق الخطوات اليومية والنتيجة الحقيقية',
      format: 'challenge',
      estimatedSeconds: 90,
    },
    {
      title: 'البيع عبر القيمة مقابل البيع عبر العروض والخصومات',
      hookPreview: 'لماذا يربح صاحب السعر الأعلى أحياناً ضعف مبيعات الأرخص؟',
      angle: 'مقارنة ذكية تغير نظرة المتابع لتسعير خدماته',
      format: 'comparison',
      estimatedSeconds: 60,
    },
  ],
  Lifestyle: [
    {
      title: 'قاعدة الدقائق العشر التي أنقذت تركيزي الصباحي',
      hookPreview: 'بدل أن تفتح الهاتف فور الاستيقاظ، جرب هذه الدقائق العشر لأسبوع واحد...',
      angle: 'عادة بسيطة غير مرهقة تعطي أثراً فورياً',
      format: 'tip',
      estimatedSeconds: 30,
    },
    {
      title: 'كيف غيرت ترتيب غرفتي فتضاعف هدوئي وإنتاجيتي',
      hookPreview: 'لم أكن أدرك أن الفوضى البصرية تسرق طاقتي حتى غيرت زاوية واحدة...',
      angle: 'قصة تحول بصري قبل وبعد في المساحة الشخصية',
      format: 'story',
      estimatedSeconds: 45,
    },
    {
      title: 'خرافة أن الروتين المثالي يجب أن يبدأ الساعة الخامسة فجراً',
      hookPreview: 'الروتين الذي يناسبك هو الروتين الذي تستطيع الاستمرار عليه فعلاً...',
      angle: 'رأي مريح وواقعي يكسر ضغط المثالية الزائفة',
      format: 'myth',
      estimatedSeconds: 45,
    },
    {
      title: '3 أشياء أخرجتها من يومي فارتفع نشاطي للنصف الثاني',
      hookPreview: 'أحياناً الإنجاز لا يبدأ بإضافة عادة جديدة، بل بحذف هذه العادات الثلاث...',
      angle: 'قائمة طرح ذكية عكس قوائم الإضافة التقليدية',
      format: 'list',
      estimatedSeconds: 45,
    },
    {
      title: 'تحدي أسبوع كامل بدون تصفح عشوائي قبل النوم',
      hookPreview: 'قررت أترك الشاشات قبل النوم بساعة لـ 7 أيام... النتيجة في اليوم الرابع فاجأتني.',
      angle: 'تجربة شخصية بنتائج حسية ملموسة',
      format: 'challenge',
      estimatedSeconds: 60,
    },
    {
      title: 'يومي في عطلة مخطط لها مقابل عطلة عفوية تماماً',
      hookPreview: 'أيهما يعيد شحن طاقتك أسرع فعلاً؟ جربت الاثنين وهذا ما اكتشفته...',
      angle: 'مقارنة ممتعة تفتح نقاشاً في التعليقات',
      format: 'comparison',
      estimatedSeconds: 60,
    },
  ],
  Cooking: [
    {
      title: 'حيلة بسيطة تجعل أي مقلاة غير لاصقة تدوم أطول وتطهو أسرع',
      hookPreview: 'توقف عن غسل المقلاة وهي ساخنة فوراً... هذا الخطأ الصغير يفسد الطعم!',
      angle: 'سر مطبخي سريع يحفظ الأدوات ويحسن التحمير',
      format: 'tip',
      estimatedSeconds: 30,
    },
    {
      title: 'قصة الوصفة التي فشلت 4 مرات حتى ضبطت المكون السري',
      hookPreview: 'كل مرة كانت تخرج ناشفة... إلى أن اكتشفت التعديل الذي غير كل شيء.',
      angle: 'رحلة تجربة وخطأ تنتهي بوصفة مضمونة',
      format: 'story',
      estimatedSeconds: 60,
    },
    {
      title: 'خرافة أن التتبيل الطويل دائماً يعطي طعماً أفضل',
      hookPreview: 'بعض المكونات تفسد أنسجتها إذا بقيت في التتبيلة أكثر من ساعتين...',
      angle: 'تصحيح معلومة شائعة بطريقة علمية مبسطة',
      format: 'myth',
      estimatedSeconds: 45,
    },
    {
      title: '3 إضافات من مطبخك ترفع طعم أي طبق عادي لمستوى المطاعم',
      hookPreview: 'لا تحتاج توابل غالية... هذه الإضافات الثلاث موجودة في كل بيت الآن.',
      angle: 'قائمة سريعة سهلة التنفيذ بمكونات متوفرة',
      format: 'list',
      estimatedSeconds: 45,
    },
    {
      title: 'تحدي عشاء متكامل بميزانية محدودة وفي 12 دقيقة فقط',
      hookPreview: 'هل يكفي هذا المبلغ لصنع وجبة مشبعة ولذيذة؟ لنجرب معاً...',
      angle: 'تحدي سريع يجمع التوفير والسرعة والطعم',
      format: 'challenge',
      estimatedSeconds: 60,
    },
    {
      title: 'القلي الهوائي مقابل الفرن التقليدي لنفس الوصفة المقرمشة',
      hookPreview: 'نفس التتبيلة ونفس التوقيت تقريباً... أيهما يعطي قرمشة أعمق؟',
      angle: 'مقارنة بصرية وصوتية واضحة للنتيجة',
      format: 'comparison',
      estimatedSeconds: 45,
    },
  ],
};

const EN_STARTER_BANK: Record<string, StarterTemplate[]> = {
  Tech: [
    {
      title: 'One hidden phone setting that instantly sharpens your clips',
      hookPreview: 'Before you buy another editing app, toggle this single camera option...',
      angle: 'Immediate tactile win that viewers can test in 10 seconds',
      format: 'tip',
      estimatedSeconds: 30,
    },
    {
      title: 'Stop thinking you need flagship gear to look studio-grade',
      hookPreview: 'My highest-retention clip was shot on a 3-year-old phone—here is why...',
      angle: 'Bust the gear excuse by comparing lighting vs camera body',
      format: 'myth',
      estimatedSeconds: 45,
    },
    {
      title: 'The free workflow shortcut that saved my upload 10 minutes before deadline',
      hookPreview: 'My main project file froze right before launch, and this tiny tool saved it.',
      angle: 'High-stakes mini story with a practical takeaway',
      format: 'story',
      estimatedSeconds: 60,
    },
    {
      title: '3 lightweight apps that replace heavy desktop suites on mobile',
      hookPreview: 'If your phone heats up while editing, save these three clean alternatives...',
      angle: 'Curated stack focused on speed and simplicity',
      format: 'list',
      estimatedSeconds: 45,
    },
    {
      title: 'Challenge: Shoot and cut a full product reel in 15 minutes flat',
      hookPreview: 'Can a 15-minute phone shoot beat a 3-hour studio edit? Timer starts now...',
      angle: 'Time-boxed experiment with suspense up to the reveal',
      format: 'challenge',
      estimatedSeconds: 60,
    },
    {
      title: 'AI rough-cut workflow vs manual pace editing side by side',
      hookPreview: 'I cut the exact same talking-head clip both ways—look at the pacing difference.',
      angle: 'Fair side-by-side comparison viewers love debating',
      format: 'comparison',
      estimatedSeconds: 60,
    },
  ],
  Business: [
    {
      title: 'The opening line that stops clients from asking for a discount',
      hookPreview: 'If prospects always push back on your price, change how you frame the first 10 seconds...',
      angle: 'Actionable positioning shift before naming the price',
      format: 'tip',
      estimatedSeconds: 45,
    },
    {
      title: 'How one 3-sentence pitch landed my cleanest client project',
      hookPreview: 'No deck, no ad spend—just three honest lines that hit the exact problem.',
      angle: 'Real breakdown of a short message viewers can adapt today',
      format: 'story',
      estimatedSeconds: 60,
    },
    {
      title: 'The biggest myth keeping solo founders stuck in planning mode',
      hookPreview: 'You do not need a 20-page brand guide before talking to your first 5 buyers...',
      angle: 'Contrarian nudge toward fast real-world validation',
      format: 'myth',
      estimatedSeconds: 45,
    },
    {
      title: '3 signs your offer is ready to sell this week',
      hookPreview: 'Skip six months of overbuilding—check these three simple signals first...',
      angle: 'Quick diagnostic checklist for creators and builders',
      format: 'list',
      estimatedSeconds: 45,
    },
    {
      title: '72-hour zero-budget challenge to book a real discovery call',
      hookPreview: 'Starting from scratch with zero warm leads for 3 days—here is every step.',
      angle: 'Transparent build-in-public experiment',
      format: 'challenge',
      estimatedSeconds: 90,
    },
    {
      title: 'Value-based pricing vs hourly billing on the exact same project',
      hookPreview: 'Why charging by the hour quietly punishes you for getting faster...',
      angle: 'Clear contrast that sparks thoughtful comments',
      format: 'comparison',
      estimatedSeconds: 60,
    },
  ],
  Lifestyle: [
    {
      title: 'The 10-minute morning reset that protects your focus all day',
      hookPreview: 'Before you touch a single notification, try these ten quiet minutes for a week...',
      angle: 'Low-friction habit anyone can start tomorrow',
      format: 'tip',
      estimatedSeconds: 30,
    },
    {
      title: 'Changing one corner of my desk doubled how fast I start work',
      hookPreview: 'I blamed procrastination for months until I realized my setup was fighting me.',
      angle: 'Visual before-and-after personal shift',
      format: 'story',
      estimatedSeconds: 45,
    },
    {
      title: 'Why the 5 AM routine fails most creative people',
      hookPreview: 'The best routine is not the earliest one—it is the one you actually keep...',
      angle: 'Refreshing anti-hustle perspective',
      format: 'myth',
      estimatedSeconds: 45,
    },
    {
      title: '3 tiny things I removed from my evenings to wake up sharper',
      hookPreview: 'Sometimes better energy comes from subtracting three habits, not adding ten...',
      angle: 'Subtraction list that feels immediately doable',
      format: 'list',
      estimatedSeconds: 45,
    },
    {
      title: '7 days with zero doomscrolling in the first hour awake',
      hookPreview: 'I locked my feeds until 9 AM for a full week—day four changed my mood.',
      angle: 'Relatable personal experiment with honest checkpoints',
      format: 'challenge',
      estimatedSeconds: 60,
    },
    {
      title: 'Hyper-planned Sunday reset vs spontaneous weekend flow',
      hookPreview: 'Which one actually leaves you feeling rested on Monday morning?',
      angle: 'Fun relatable comparison inviting audience votes',
      format: 'comparison',
      estimatedSeconds: 60,
    },
  ],
};

function buildGenericFallbackTemplates(
  prefs: V2CreatorProfile,
  formatFilter?: SparkFormat | 'all'
): StarterTemplate[] {
  const nicheLabel = getNicheLabel(prefs.niche, prefs.language);
  const isDarja = prefs.language === 'ar' && prefs.tone === 'Casual / Darja';

  const templates: StarterTemplate[] =
    prefs.language === 'ar'
      ? [
          {
            title: isDarja
              ? `حيلة صغيرة في ${nicheLabel} توفر عليك نص الوقت`
              : `اختصار عملي في ${nicheLabel} يضاعف جودة النتيجة`,
            hookPreview: isDarja
              ? `لو كنت مازلت تدير ${nicheLabel} بالطريقة القديمة، شوف هذا التعديل البسيط...`
              : `توقف عن إضاعة وقتك في خطوات متكررة داخل ${nicheLabel} وجرب هذه الطريقة...`,
            angle: `تقديم فائدة سريعة ومباشرة في ${nicheLabel}`,
            format: 'tip',
            estimatedSeconds: 30,
          },
          {
            title: isDarja
              ? `غلطة في ${nicheLabel} كلنا طحنا فيها في البداية`
              : `قصة درس تعلّمته بالطريقة الصعبة في ${nicheLabel}`,
            hookPreview: isDarja
              ? `فكرتها ماشية مية بالمية، حتى بان هذا التفصيل الصغير وغيّر كل شيء...`
              : `كنت أظن أنني أتقن الأساسيات، لكن تجربة واحدة كشفت لي زاوية مختلفة...`,
            angle: `مشاركة موقف واقعي يصنع ثقة فورية مع الجمهور`,
            format: 'story',
            estimatedSeconds: 60,
          },
          {
            title: `أكبر خرافة منتشرة عن ${nicheLabel} ويجب أن تتوقف اليوم`,
            hookPreview: `الجميع يكرر هذه النصيحة في ${nicheLabel}، لكن الواقع يثبت عكسها تماماً...`,
            angle: `موقف مخالف واضح يثير النقاش في التعليقات`,
            format: 'myth',
            estimatedSeconds: 45,
          },
          {
            title: `3 تفاصيل في ${nicheLabel} تصنع الفارق بين العادي والمحترف`,
            hookPreview: `ليست المعدات ولا الحظ—راقب هذه النقاط الثلاث في أي عمل ناجح...`,
            angle: `قائمة سريعة سهلة الحفظ والمشاركة`,
            format: 'list',
            estimatedSeconds: 45,
          },
          {
            title: `تحدي تطبيق خطة جديدة في ${nicheLabel} لمدة 7 أيام فقط`,
            hookPreview: `سألتزم بهذه الخطوة الواحدة لأسبوع كامل وأشارككم النتيجة بدون تجميل...`,
            angle: `تجربة عملية بنتيجة قابلة للقياس`,
            format: 'challenge',
            estimatedSeconds: 60,
          },
          {
            title: `الأسلوب السريع مقابل الأسلوب المتقن في ${nicheLabel}`,
            hookPreview: `جربت الطريقتين في نفس الأسبوع... وهذه كانت النتيجة التي لم أتوقعها.`,
            angle: `مقارنة عملية تساعد المتابع على اختيار الأنسب له`,
            format: 'comparison',
            estimatedSeconds: 60,
          },
        ]
      : [
          {
            title: `One underrated ${nicheLabel} tweak that saves hours every week`,
            hookPreview: `Stop doing ${nicheLabel} the slow manual way—try this tiny shift first...`,
            angle: `Fast, tactile win tailored to ${nicheLabel}`,
            format: 'tip',
            estimatedSeconds: 30,
          },
          {
            title: `The ${nicheLabel} mistake that taught me more than any tutorial`,
            hookPreview: `Everything looked solid on paper until one small detail changed the whole outcome...`,
            angle: `Honest personal story that builds instant trust`,
            format: 'story',
            estimatedSeconds: 60,
          },
          {
            title: `Stop believing this common ${nicheLabel} myth`,
            hookPreview: `Everyone repeats this advice in ${nicheLabel}, yet it quietly holds beginners back...`,
            angle: `Sharp contrarian angle designed to spark comments`,
            format: 'myth',
            estimatedSeconds: 45,
          },
          {
            title: `3 tiny ${nicheLabel} details that separate pros from beginners`,
            hookPreview: `It is rarely talent or expensive gear—watch for these three subtle moves...`,
            angle: 'Save-worthy 3-point breakdown',
            format: 'list',
            estimatedSeconds: 45,
          },
          {
            title: `7-day ${nicheLabel} experiment with one simple rule`,
            hookPreview: `I tested one strict constraint for seven days straight—here is what actually moved the needle.`,
            angle: 'Real-world test with a clear before/after payoff',
            format: 'challenge',
            estimatedSeconds: 60,
          },
          {
            title: `Fast & scrappy vs polished & slow in ${nicheLabel}`,
            hookPreview: 'Which approach wins attention faster right now? I put both head-to-head.',
            angle: 'Side-by-side comparison with an honest verdict',
            format: 'comparison',
            estimatedSeconds: 60,
          },
        ];

  if (formatFilter && formatFilter !== 'all') {
    const exact = templates.filter((t) => t.format === formatFilter);
    const others = templates.filter((t) => t.format !== formatFilter);
    return [
      ...exact,
      ...others.slice(0, 4).map((t) => ({ ...t, format: formatFilter })),
    ];
  }
  return templates;
}

function buildFallbackBatch(
  prefs: V2CreatorProfile,
  options: SparkBatchOptions
): SparkIdea[] {
  const bank = prefs.language === 'ar' ? AR_STARTER_BANK : EN_STARTER_BANK;
  const nicheSpecific = bank[prefs.niche] || [];
  const genericTemplates = buildGenericFallbackTemplates(prefs, options.formatFilter);

  const combinedPool = [...nicheSpecific, ...genericTemplates];
  const seenSet = new Set((options.seenTitles || []).map((t) => t.trim().toLowerCase()));

  let candidates = combinedPool;
  if (options.formatFilter && options.formatFilter !== 'all') {
    const matched = combinedPool.filter((t) => t.format === options.formatFilter);
    candidates = matched.length >= 3 ? matched : genericTemplates;
  }

  const unseen = candidates.filter((t) => !seenSet.has(t.title.trim().toLowerCase()));
  const finalTemplates = (unseen.length >= 3 ? unseen : candidates).slice(
    0,
    options.count || 5
  );

  const now = new Date().toISOString();
  return finalTemplates.map((t, index) => ({
    id: createId(`starter-${index}`),
    title: t.title,
    hookPreview: t.hookPreview,
    angle: t.angle,
    format:
      options.formatFilter && options.formatFilter !== 'all'
        ? options.formatFilter
        : t.format,
    estimatedSeconds: t.estimatedSeconds,
    niche: prefs.niche,
    platform: prefs.platform,
    tone: prefs.tone,
    source: 'starter',
    status: 'building',
    createdAt: now,
    updatedAt: now,
  }));
}

function buildFallbackRemix(topic: string, prefs: V2CreatorProfile): SparkIdea[] {
  const cleanTopic = topic.trim() || getNicheLabel(prefs.niche, prefs.language);
  const now = new Date().toISOString();
  const isDarja = prefs.language === 'ar' && prefs.tone === 'Casual / Darja';

  const items: StarterTemplate[] =
    prefs.language === 'ar'
      ? [
          {
            title: isDarja
              ? `الوجه المخفي في "${cleanTopic}" اللي ما يقولوش عليه`
              : `زاوية معاكسة: لماذا يفهم الجميع "${cleanTopic}" بشكل خاطئ؟`,
            hookPreview: isDarja
              ? `كل الناس تحكي على ${cleanTopic} بنفس الطريقة، بصح الحقيقة فيها جانب آخر تماماً...`
              : `قبل أن تطبق النصائح الشائعة حول "${cleanTopic}"، اسمع هذه الفكرة المختلفة...`,
            angle: 'طرح رأي مخالف يفتح نقاشاً فورياً في التعليقات',
            format: 'myth',
            estimatedSeconds: 45,
          },
          {
            title: `قصة شخصية: كيف غيّر "${cleanTopic}" طريقتي خلال أسبوع`,
            hookPreview: `لم أكن مقتنعاً بفكرة "${cleanTopic}" في البداية، حتى جربتها بنفسي...`,
            angle: 'سرد موقف واقعي يربط المشاهد بالتجربة الإنسانية',
            format: 'story',
            estimatedSeconds: 60,
          },
          {
            title: `تحدي سريع: اختبار "${cleanTopic}" في 24 ساعة بأقل جهد`,
            hookPreview: `أعطيت نفسي يوماً واحداً فقط لتطبيق "${cleanTopic}"—وهذه هي النتيجة الصريحة.`,
            angle: 'تجربة عملية سريعة تمنح المشاهد فضول معرفة النهاية',
            format: 'challenge',
            estimatedSeconds: 45,
          },
        ]
      : [
          {
            title: `Contrarian take: Why most advice on "${cleanTopic}" misses the point`,
            hookPreview: `Everyone repeats the same rule about ${cleanTopic}—here is why flipping it works better...`,
            angle: 'High-conviction contrarian take that triggers saves and debate',
            format: 'myth',
            estimatedSeconds: 45,
          },
          {
            title: `Story angle: The moment "${cleanTopic}" clicked for me`,
            hookPreview: `I ignored ${cleanTopic} for months until one awkward week forced me to test it...`,
            angle: 'Relatable personal arc from skepticism to payoff',
            format: 'story',
            estimatedSeconds: 60,
          },
          {
            title: `Fast experiment: Testing "${cleanTopic}" for 48 hours straight`,
            hookPreview: `I put ${cleanTopic} through a 48-hour stress test with zero extra budget—watch what broke.`,
            angle: 'Rapid live test with a concrete reveal at the end',
            format: 'challenge',
            estimatedSeconds: 45,
          },
        ];

  return items.map((t, idx) => ({
    id: createId(`remix-${idx}`),
    title: t.title,
    hookPreview: t.hookPreview,
    angle: t.angle,
    format: t.format,
    estimatedSeconds: t.estimatedSeconds,
    niche: prefs.niche,
    platform: prefs.platform,
    tone: prefs.tone,
    source: 'remix',
    status: 'building',
    createdAt: now,
    updatedAt: now,
  }));
}

function buildFallbackTwist(
  idea: SparkIdea,
  twistType: TwistType,
  prefs: V2CreatorProfile
): SparkIdea {
  const isAr = prefs.language === 'ar';
  const now = new Date().toISOString();

  if (twistType === 'bolder') {
    return {
      ...idea,
      title: isAr
        ? `الحقيقة الصادمة حول: ${idea.title}`
        : `Unpopular truth: ${idea.title}`,
      hookPreview: isAr
        ? `توقف عن اتباع الطريقة التقليدية الآن—${idea.hookPreview}`
        : `Stop playing it safe with the usual advice—${idea.hookPreview}`,
      angle: isAr
        ? 'صياغة جريئة ومباشرة تحسم الموقف من الثانية الأولى'
        : 'Sharper, high-conviction framing designed to stop mid-scroll',
      updatedAt: now,
    };
  }

  if (twistType === 'shorter') {
    return {
      ...idea,
      title: idea.title.length > 52 ? `${idea.title.slice(0, 49).trim()}...` : idea.title,
      hookPreview: isAr
        ? `في 30 ثانية فقط: ${idea.hookPreview.slice(0, 80)}`
        : `In 30 seconds flat: ${idea.hookPreview.slice(0, 80)}`,
      angle: isAr
        ? 'نسخة مضغوطة بإيقاع سريع وبدون مقدمات'
        : 'Ultra-tight 30s pacing with zero fluff',
      estimatedSeconds: 30,
      updatedAt: now,
    };
  }

  if (twistType === 'story') {
    return {
      ...idea,
      title: isAr
        ? `كيف تعلّمت هذا الدرس شخصياً: ${idea.title}`
        : `How I learned this the hard way: ${idea.title}`,
      hookPreview: isAr
        ? `الأسبوع الماضي وقعت في هذا الموقف تحديداً، وهذه الخلاصة التي غيرت كل شيء...`
        : `Last week I ran straight into this exact problem, and one small shift fixed it...`,
      angle: isAr
        ? 'تحويل الفكرة إلى قصة قصيرة قريبة من التجربة الشخصية'
        : 'Personal narrative setup leading into the core insight',
      format: 'story',
      updatedAt: now,
    };
  }

  // curiosity
  return {
    ...idea,
    title: isAr
      ? `السر الصغير الذي لا يلاحظه أحد في: ${idea.title}`
      : `The subtle detail nobody notices about: ${idea.title}`,
    hookPreview: isAr
      ? `هل تساءلت يوماً لماذا تنجح هذه الفكرة مع البعض وتفشل مع الأغلبية؟ الإجابة في الخطوة الأخيرة...`
      : `Ever wonder why this works effortlessly for a few creators while most miss it? Wait for the last part...`,
    angle: isAr
      ? 'فجوة فضول تشد المشاهد حتى اللحظة الأخيرة'
      : 'Open loop curiosity hook engineered for high completion rate',
    updatedAt: now,
  };
}

// ---------------- Public AI Engine Functions ----------------

export async function generateSparkBatch(
  prefs: V2CreatorProfile,
  options: SparkBatchOptions = {}
): Promise<SparkBatchResult> {
  const count = options.count || 5;
  const formatFilter = options.formatFilter || 'all';
  const seenSlice = (options.seenTitles || []).slice(0, 25);

  const formatInstruction =
    formatFilter === 'all'
      ? 'Mix formats cleanly across: story, tip, myth, list, challenge, comparison.'
      : `All ${count} ideas MUST use format "${formatFilter}".`;
  const avoidBlock =
    seenSlice.length > 0
      ? `Do NOT repeat or closely paraphrase any of these already-seen titles:\n- ${seenSlice.join('\n- ')}`
      : '';

  const prompt = [
    `Generate ${count} fresh, scroll-stopping short-form content ideas for a creator.`,
    `Niche: ${prefs.niche}`,
    `Platform: ${prefs.platform}`,
    `Tone: ${prefs.tone}`,
    `Language: ${prefs.language === 'ar' ? 'Arabic' : 'English'}`,
    buildVoiceGuidance(prefs),
    formatInstruction,
    avoidBlock,
    `Return ONLY a STRICT JSON array (no markdown fences, no commentary before or after).`,
    `Each array object must follow this exact schema:`,
    `{"title":"concise punchy idea title","hookPreview":"opening 1-2 sentence hook spoken in first 3 seconds","angle":"short 1-line note explaining why this angle retains viewers","format":"story|tip|myth|list|challenge|comparison","estimatedSeconds":30|45|60|90}`,
  ]
    .filter(Boolean)
    .join('\n');

  const { signal, cleanup } = withTimeoutSignal(options.signal, 18000);
  try {
    const response = await runV2AiGeneration({
      profile: prefs,
      projectId: 'v2-spark-deck',
      title: `${prefs.niche} Spark Deck`,
      description: `Niche: ${prefs.niche} | Platform: ${prefs.platform} | Tone: ${prefs.tone}`,
      workflowStage: 'Idea',
      messages: [{ role: 'user', content: prompt }],
      signal,
    });

    const parsed = parseJsonArrayFromAi(response.content);
    if (parsed && parsed.length > 0) {
      const normalized = parsed
        .map((item) =>
          toSparkIdea(
            item,
            prefs,
            'ai',
            formatFilter === 'all' ? undefined : formatFilter
          )
        )
        .filter((item): item is SparkIdea => item !== null)
        .slice(0, count);

      if (normalized.length > 0) {
        return { ideas: normalized, mode: 'ai' };
      }
    }
  } catch {
    // Graceful fallback handled below
  } finally {
    cleanup();
  }

  return {
    ideas: buildFallbackBatch(prefs, options),
    mode: 'fallback',
  };
}

export async function generateRemixIdeas(
  topic: string,
  prefs: V2CreatorProfile,
  externalSignal?: AbortSignal
): Promise<SparkBatchResult> {
  const cleanTopic = topic.trim();
  if (!cleanTopic) {
    return { ideas: buildFallbackRemix(prefs.niche, prefs), mode: 'fallback' };
  }

  const prompt = [
    `Take this single keyword / rough topic from a creator and remix it into 3 unexpected, high-retention angles:`,
    `Topic: "${cleanTopic}"`,
    `Niche: ${prefs.niche}`,
    `Platform: ${prefs.platform}`,
    `Tone: ${prefs.tone}`,
    `Language: ${prefs.language === 'ar' ? 'Arabic' : 'English'}`,
    buildVoiceGuidance(prefs),
    `Create 3 distinct angles such as: 1) Contrarian / Myth Take, 2) Personal Story, 3) Fast Experiment or Challenge.`,
    `Return ONLY a STRICT JSON array of 3 objects (no markdown fences, no commentary).`,
    `Schema per item: {"title":"...","hookPreview":"...","angle":"...","format":"story|tip|myth|list|challenge|comparison","estimatedSeconds":30|45|60|90}`,
  ].join('\n');

  const { signal, cleanup } = withTimeoutSignal(externalSignal, 18000);
  try {
    const response = await runV2AiGeneration({
      profile: prefs,
      projectId: 'v2-spark-remix',
      title: `Remix: ${cleanTopic}`,
      description: `Remixing "${cleanTopic}" for ${prefs.niche} on ${prefs.platform}`,
      workflowStage: 'Idea',
      messages: [{ role: 'user', content: prompt }],
      signal,
    });

    const parsed = parseJsonArrayFromAi(response.content);
    if (parsed && parsed.length > 0) {
      const normalized = parsed
        .map((item) => toSparkIdea(item, prefs, 'remix'))
        .filter((item): item is SparkIdea => item !== null)
        .slice(0, 3);

      if (normalized.length > 0) {
        return { ideas: normalized, mode: 'ai' };
      }
    }
  } catch {
    // Graceful fallback handled below
  } finally {
    cleanup();
  }

  return {
    ideas: buildFallbackRemix(cleanTopic, prefs),
    mode: 'fallback',
  };
}

export async function twistSparkIdea(
  idea: SparkIdea,
  twistType: TwistType,
  prefs: V2CreatorProfile,
  externalSignal?: AbortSignal
): Promise<SparkTwistResult> {
  const twistDirections: Record<TwistType, string> = {
    bolder:
      'Make it bolder, punchier, and more opinionated so it triggers instant curiosity and debate.',
    shorter:
      'Compress it for a rapid 30-second clip with zero fluff and an ultra-tight opening hook.',
    story:
      'Reframe it through a relatable personal story moment with emotional stakes.',
    curiosity:
      'Reframe with a strong curiosity gap / open loop that holds viewers until the final payoff.',
  };

  const prompt = [
    `Twist this existing content idea in-place while keeping its core subject:`,
    `Original Title: "${idea.title}"`,
    `Original Hook: "${idea.hookPreview}"`,
    `Original Angle: "${idea.angle}"`,
    `Requested Twist: ${twistType} — ${twistDirections[twistType]}`,
    `Niche: ${prefs.niche}`,
    `Platform: ${prefs.platform}`,
    `Tone: ${prefs.tone}`,
    `Language: ${prefs.language === 'ar' ? 'Arabic' : 'English'}`,
    buildVoiceGuidance(prefs),
    `Return ONLY a STRICT JSON object (no markdown fences, no commentary):`,
    `{"title":"rewritten title","hookPreview":"rewritten 3-second opening hook","angle":"rewritten 1-line creative angle","format":"story|tip|myth|list|challenge|comparison","estimatedSeconds":30|45|60|90}`,
  ].join('\n');

  const { signal, cleanup } = withTimeoutSignal(externalSignal, 16000);
  try {
    const response = await runV2AiGeneration({
      profile: prefs,
      activeIdea: idea,
      projectId: idea.id,
      title: idea.title,
      description: `Twisting idea (${twistType}) for ${prefs.platform}`,
      workflowStage: 'Idea',
      messages: [{ role: 'user', content: prompt }],
      signal,
    });

    const parsed = parseJsonObjectFromAi(response.content);
    if (parsed) {
      const nextTitle = typeof parsed.title === 'string' ? parsed.title.trim() : '';
      const nextHook =
        typeof parsed.hookPreview === 'string' ? parsed.hookPreview.trim() : '';
      const nextAngle =
        typeof parsed.angle === 'string' ? parsed.angle.trim() : idea.angle;

      if (nextTitle && nextHook) {
        return {
          idea: {
            ...idea,
            title: nextTitle,
            hookPreview: nextHook,
            angle: nextAngle || idea.angle,
            format:
              twistType === 'story'
                ? 'story'
                : normalizeFormat(parsed.format, idea.format),
            estimatedSeconds:
              twistType === 'shorter'
                ? 30
                : normalizeDuration(parsed.estimatedSeconds, idea.estimatedSeconds),
            source: 'ai',
            updatedAt: new Date().toISOString(),
          },
          mode: 'ai',
        };
      }
    }
  } catch {
    // Graceful fallback handled below
  } finally {
    cleanup();
  }

  return {
    idea: buildFallbackTwist(idea, twistType, prefs),
    mode: 'fallback',
  };
}

export interface SlotComboInput {
  topic: string;
  formatLabel: string;
  emotion: string;
}

export async function sparkFromSlotCombo(
  combo: SlotComboInput,
  prefs: V2CreatorProfile,
  externalSignal?: AbortSignal
): Promise<SparkTwistResult> {
  const prompt = [
    `Combine these 3 playful slot-machine creative ingredients into ONE bold, high-retention short video idea:`,
    `1) Topic / Trigger: "${combo.topic}"`,
    `2) Content Format: "${combo.formatLabel}"`,
    `3) Emotional Hook: "${combo.emotion}"`,
    `Niche: ${prefs.niche}`,
    `Platform: ${prefs.platform}`,
    `Tone: ${prefs.tone}`,
    `Language: ${prefs.language === 'ar' ? 'Arabic' : 'English'}`,
    buildVoiceGuidance(prefs),
    `Return ONLY a STRICT JSON object (no markdown fences):`,
    `{"title":"...","hookPreview":"opening 1-2 sentence hook driven by the emotion","angle":"short 1-line retention reason","format":"story|tip|myth|list|challenge|comparison","estimatedSeconds":30|45|60|90}`,
  ].join('\n');

  const { signal, cleanup } = withTimeoutSignal(externalSignal, 18000);
  try {
    const response = await runV2AiGeneration({
      profile: prefs,
      projectId: 'v2-spark-mixer',
      title: `Mixer: ${combo.topic}`,
      description: `${combo.formatLabel} · ${combo.emotion}`,
      workflowStage: 'Idea',
      messages: [{ role: 'user', content: prompt }],
      signal,
    });

    const parsed = parseJsonObjectFromAi(response.content);
    if (parsed) {
      const converted = toSparkIdea(parsed, prefs, 'remix');
      if (converted) {
        return { idea: converted, mode: 'ai' };
      }
    }
  } catch {
    // Graceful offline combo fallback below
  } finally {
    cleanup();
  }

  const now = new Date().toISOString();
  const isAr = prefs.language === 'ar';
  const fallbackIdea: SparkIdea = {
    id: createId('mixer'),
    title: isAr
      ? `${combo.formatLabel}: ${combo.topic}`
      : `${combo.formatLabel}: ${combo.topic}`,
    hookPreview: isAr
      ? `(${combo.emotion}) قبل أن تبدأ في "${combo.topic}"، هناك تفصيل واحد يقلب النتيجة تماماً...`
      : `(${combo.emotion}) Before you touch "${combo.topic}", one shift flips the whole result...`,
    angle: isAr
      ? `خلطة خلاط الأفكار: ${combo.formatLabel} بزاوية ${combo.emotion}`
      : `Slot Mixer combo: ${combo.formatLabel} driven by ${combo.emotion}`,
    format: 'challenge',
    estimatedSeconds: prefs.platform === 'YouTube' ? 90 : 45,
    niche: prefs.niche,
    platform: prefs.platform,
    tone: prefs.tone,
    source: 'starter',
    status: 'building',
    createdAt: now,
    updatedAt: now,
  };

  return { idea: fallbackIdea, mode: 'fallback' };
}
