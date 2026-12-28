import type {
  AiToolCategory,
  AiToolDefinition,
  AiToolId,
} from '../types/ai';

export const AI_TONE_PRESETS: string[] = [
  'Clear, engaging, and practical',
  'Direct & punchy (short-form)',
  'Editorial & authoritative',
  'Warm, conversational & story-driven',
  'Analytical & data-minded',
  'Bold, contrarian & high-energy',
];

export const AI_TOOL_CATEGORIES: AiToolCategory[] = [
  'Ideation & Strategy',
  'Scripting & Copy',
  'Production & Storyboard',
  'Distribution & Growth',
];

export const CREATOR_AI_TOOLS: AiToolDefinition[] = [
  // A. Content idea generation
  {
    id: 'idea-generation',
    code: 'A',
    name: 'Content Idea Generation',
    shortName: 'Idea Generator',
    category: 'Ideation & Strategy',
    description:
      'Generate 5 fresh, platform-fit content concepts with hooks and clear audience value.',
    inputLabel: 'Topic, niche, or creator goal',
    inputPlaceholder:
      'e.g., Solo studio lighting tips for beginner YouTube educators on a budget',
    defaultOutputFormat: '5 Concept Cards + Hooks',
    outputFormats: ['5 Concept Cards + Hooks', 'Series Roadmap', 'Quick Viral Angles'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['idea-lab', 'planner'],
    relatedPages: ['idea-lab', 'dashboard', 'projects'],
    presets: [
      {
        id: 'idea-weekly',
        label: 'Weekly pillar concepts',
        prompt: 'Generate 5 weekly pillar video ideas aligned with my project niche and audience.',
      },
      {
        id: 'idea-beginner',
        label: 'Beginner problem solvers',
        prompt: 'Generate 5 high-search tutorial ideas solving the top beginner frustrations in this topic.',
      },
    ],
  },
  // B. Topic exploration and content-angle generation
  {
    id: 'topic-exploration',
    code: 'B',
    name: 'Topic Exploration & Angles',
    shortName: 'Content Angles',
    category: 'Ideation & Strategy',
    description:
      'Unpack one core topic into 5 distinct editorial angles—contrarian, teardown, myth-busting, and case study.',
    inputLabel: 'Core topic to explore',
    inputPlaceholder: 'e.g., Why most creators quit after 10 videos',
    defaultOutputFormat: '5 Editorial Angles',
    outputFormats: ['5 Editorial Angles', 'Myth vs Reality Matrix', 'Audience Pain Points'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['idea-lab', 'script-hook'],
    relatedPages: ['idea-lab', 'projects'],
    presets: [
      {
        id: 'angle-contrarian',
        label: 'Contrarian + teardown',
        prompt: 'Explore this topic with contrarian takes, behind-the-scenes teardowns, and common mistakes.',
      },
    ],
  },
  // C. Hook generation
  {
    id: 'hook-generation',
    code: 'C',
    name: 'Hook Generation',
    shortName: 'Hook Writer',
    category: 'Scripting & Copy',
    description:
      'Craft 6 high-retention opening hooks (first 3–5 seconds) across curiosity, proof, and story styles.',
    inputLabel: 'Video premise or key takeaway',
    inputPlaceholder: 'e.g., How to cut editing time in half using structured templates',
    defaultOutputFormat: '6 Varied Hooks (3–5 sec)',
    outputFormats: ['6 Varied Hooks (3–5 sec)', 'Visual + Spoken Hook Pairs', 'Short-form Punchy Hooks'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-hook', 'design-headline'],
    relatedPages: ['script-studio', 'video-studio'],
    presets: [
      {
        id: 'hook-retention',
        label: 'High-retention openers',
        prompt: 'Write 6 spoken opening hooks designed to stop scrolling in the first 3 seconds.',
      },
      {
        id: 'hook-story',
        label: 'Story-first openers',
        prompt: 'Write 6 story-driven opening hooks that pull the viewer immediately into a real tension.',
      },
    ],
  },
  // D. Script generation
  {
    id: 'script-generation',
    code: 'D',
    name: 'Script Generation',
    shortName: 'Full Script',
    category: 'Scripting & Copy',
    description:
      'Draft a complete structured script (Hook, Intro, Main Body, Outro) ready to send directly to Script Studio.',
    inputLabel: 'Topic, key points, and desired duration',
    inputPlaceholder: 'e.g., 2-minute explainer on batching a week of creator content in one afternoon',
    defaultOutputFormat: '4-Section Studio Script',
    outputFormats: ['4-Section Studio Script', 'Teleprompter Spoken Script', 'Bullet Talking-Point Script'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-full', 'script-hook', 'script-body'],
    relatedPages: ['script-studio', 'projects'],
    presets: [
      {
        id: 'script-60s',
        label: '60-second tight script',
        prompt: 'Write a crisp 60-second spoken script with a strong hook, fast intro, 3 core steps, and clear outro.',
      },
      {
        id: 'script-deep',
        label: 'Deep-dive explainer',
        prompt: 'Write a detailed 5-minute educational script with examples, transitions, and an engaging outro CTA.',
      },
    ],
  },
  // E. Script improvement
  {
    id: 'script-improvement',
    code: 'E',
    name: 'Script Improvement',
    shortName: 'Script Polish',
    category: 'Scripting & Copy',
    description:
      'Tighten pacing, cut filler, sharpen transitions, and elevate clarity on an existing script draft.',
    inputLabel: 'Draft script or improvement focus',
    inputPlaceholder: 'Paste your draft or describe what feels weak (or leave brief when project script is attached)',
    defaultOutputFormat: 'Polished Script + Edit Notes',
    outputFormats: ['Polished Script + Edit Notes', '20% Tighter Cut', 'Stronger Retention Rewrite'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-full', 'script-body'],
    relatedPages: ['script-studio'],
    presets: [
      {
        id: 'improve-pacing',
        label: 'Tighten pacing & flow',
        prompt: 'Tighten the attached script by removing filler words, improving transitions, and strengthening the hook.',
      },
    ],
  },
  // F. Title generation
  {
    id: 'title-generation',
    code: 'F',
    name: 'Title Generation',
    shortName: 'Title Lab',
    category: 'Distribution & Growth',
    description:
      'Generate 8 high-CTR, non-clickbait titles paired with clear psychological framing.',
    inputLabel: 'Core topic or working title',
    inputPlaceholder: 'e.g., My complete YouTube pre-production workflow in 2026',
    defaultOutputFormat: '8 Ranked Titles + Rationale',
    outputFormats: ['8 Ranked Titles + Rationale', 'Thumbnail + Title Pairs', 'Search-Optimized Titles'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['design-headline', 'idea-lab'],
    relatedPages: ['design-studio', 'publish-center', 'projects'],
    presets: [
      {
        id: 'title-thumb',
        label: 'Title + Thumbnail pairs',
        prompt: 'Generate 8 complementary video titles paired with 2–4 word thumbnail headlines.',
      },
    ],
  },
  // G. Description generation
  {
    id: 'description-generation',
    code: 'G',
    name: 'Description Generation',
    shortName: 'Description',
    category: 'Distribution & Growth',
    description:
      'Create a structured, search-friendly video or episode description with summary, takeaways, and CTA.',
    inputLabel: 'Summary, links, or chapters to highlight',
    inputPlaceholder: 'e.g., Include key takeaways, timestamps placeholder, and newsletter CTA',
    defaultOutputFormat: 'SEO Description + Chapters',
    outputFormats: ['SEO Description + Chapters', 'Compact Summary', 'Podcast Show Notes'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['publish-caption'],
    relatedPages: ['publish-center'],
    presets: [
      {
        id: 'desc-youtube',
        label: 'YouTube description',
        prompt: 'Write a complete YouTube description with an above-the-fold hook, key takeaways, chapter placeholders, and CTA.',
      },
    ],
  },
  // H. Caption generation
  {
    id: 'caption-generation',
    code: 'H',
    name: 'Caption Generation',
    shortName: 'Social Captions',
    category: 'Distribution & Growth',
    description:
      'Draft 3 platform-native social captions (punchy, storytelling, value-packed) with clean formatting.',
    inputLabel: 'Post message, platform goal, or key quote',
    inputPlaceholder: 'e.g., Instagram Reel caption sharing 3 microphone placement fixes',
    defaultOutputFormat: '3 Caption Variations',
    outputFormats: ['3 Caption Variations', 'Short Punchy Caption', 'Storytelling Carousel Caption'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['publish-caption', 'publish-hashtags'],
    relatedPages: ['publish-center', 'design-studio'],
    presets: [
      {
        id: 'cap-engage',
        label: 'Comment-driving caption',
        prompt: 'Write 3 engaging social captions ending with a natural question that invites audience replies.',
      },
    ],
  },
  // I. Hashtag suggestions
  {
    id: 'hashtag-suggestions',
    code: 'I',
    name: 'Hashtag Suggestions',
    shortName: 'Hashtags',
    category: 'Distribution & Growth',
    description:
      'Build a balanced set of niche, audience, and discovery hashtags without spammy generic tags.',
    inputLabel: 'Topic, platform, and target niche',
    inputPlaceholder: 'e.g., Educational video editing tips on Instagram and TikTok',
    defaultOutputFormat: 'Grouped Hashtag Sets',
    outputFormats: ['Grouped Hashtag Sets', 'Compact 5-Tag Set', 'Discovery + Niche Mix'],
    supportsLanguage: true,
    supportsTone: false,
    recommendedTargets: ['publish-hashtags'],
    relatedPages: ['publish-center'],
    presets: [
      {
        id: 'hash-balanced',
        label: 'Balanced 12-tag mix',
        prompt: 'Suggest 12 targeted hashtags split across niche, community, and discovery tiers.',
      },
    ],
  },
  // J. Content repurposing
  {
    id: 'content-repurposing',
    code: 'J',
    name: 'Content Repurposing',
    shortName: 'Repurpose',
    category: 'Distribution & Growth',
    description:
      'Turn one flagship idea or script into 4 native assets across Short-form, LinkedIn, X/Twitter, and Newsletter.',
    inputLabel: 'Source content or flagship idea',
    inputPlaceholder: 'Paste source talking points or attach your active project script',
    defaultOutputFormat: '4 Cross-Platform Assets',
    outputFormats: ['4 Cross-Platform Assets', 'Thread + Carousel Pack', 'Newsletter + Short Pack'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['publish-caption', 'idea-lab', 'planner'],
    relatedPages: ['publish-center', 'planner', 'script-studio'],
    presets: [
      {
        id: 'rep-multi',
        label: 'YouTube → 4 channels',
        prompt: 'Repurpose this project into a Short/Reel hook, a LinkedIn post, an X thread opener, and a Newsletter blurb.',
      },
    ],
  },
  // K. Audience-focused content adaptation
  {
    id: 'audience-adaptation',
    code: 'K',
    name: 'Audience Adaptation',
    shortName: 'Audience Fit',
    category: 'Scripting & Copy',
    description:
      'Adapt messaging, examples, and framing to resonate deeply with a specific creator audience segment.',
    inputLabel: 'New target audience & source message',
    inputPlaceholder: 'e.g., Adapt this script for busy SaaS founders instead of beginner hobbyists',
    defaultOutputFormat: 'Adapted Copy + Shifts',
    outputFormats: ['Adapted Copy + Shifts', 'Beginner-Friendly Rewrite', 'Executive/Pro Rewrite'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-body', 'publish-caption'],
    relatedPages: ['script-studio', 'projects'],
    presets: [
      {
        id: 'aud-beginner',
        label: 'Simplify for beginners',
        prompt: 'Adapt the content for complete beginners—remove jargon and add concrete everyday examples.',
      },
    ],
  },
  // L. Tone/style transformation
  {
    id: 'tone-transformation',
    code: 'L',
    name: 'Tone & Style Transformation',
    shortName: 'Tone Shift',
    category: 'Scripting & Copy',
    description:
      'Shift your copy into a new voice (punchy, cinematic, editorial, warm, or analytical) without losing meaning.',
    inputLabel: 'Source text and desired voice',
    inputPlaceholder: 'Paste the paragraph or hook you want rewritten in a new tone',
    defaultOutputFormat: 'Primary Rewrite + 2 Variants',
    outputFormats: ['Primary Rewrite + 2 Variants', 'Punchier Spoken Delivery', 'Editorial Polish'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-body', 'script-hook', 'publish-caption'],
    relatedPages: ['script-studio', 'publish-center'],
    presets: [
      {
        id: 'tone-spoken',
        label: 'Make it sound natural spoken',
        prompt: 'Rewrite this so it sounds natural, conversational, and effortless when spoken on camera.',
      },
    ],
  },
  // M. Outline generation
  {
    id: 'outline-generation',
    code: 'M',
    name: 'Outline Generation',
    shortName: 'Outline',
    category: 'Ideation & Strategy',
    description:
      'Create a structured beat-by-beat content outline with section objectives, talking points, and pacing.',
    inputLabel: 'Core topic and key takeaways',
    inputPlaceholder: 'e.g., Complete guide to setting up a reliable content production calendar',
    defaultOutputFormat: 'Beat-by-Beat Outline',
    outputFormats: ['Beat-by-Beat Outline', 'Problem-Solution Arc', 'Tutorial Step Outline'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-body', 'idea-lab'],
    relatedPages: ['script-studio', 'idea-lab', 'projects'],
    presets: [
      {
        id: 'outline-tutorial',
        label: 'Structured tutorial arc',
        prompt: 'Create a beat-by-beat tutorial outline with hook, context, 3 actionable steps, pitfalls, and recap.',
      },
    ],
  },
  // N. Scene breakdown
  {
    id: 'scene-breakdown',
    code: 'N',
    name: 'Scene Breakdown',
    shortName: 'Scene Builder',
    category: 'Production & Storyboard',
    description:
      'Convert your script or concept into structured Video Studio scenes with duration, narration, visual notes, and captions.',
    inputLabel: 'Script excerpt or video concept',
    inputPlaceholder: 'Describe the video flow or leave brief to break down your attached project script',
    defaultOutputFormat: '4–6 Video Studio Scenes',
    outputFormats: ['4–6 Video Studio Scenes', 'Fast-Cut Short (5–8s/scene)', 'Documentary Beats'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['video-scenes'],
    relatedPages: ['video-studio', 'script-studio'],
    presets: [
      {
        id: 'scene-from-script',
        label: 'Break project script into scenes',
        prompt: 'Break down the attached project script into 5 sequential scenes with narration, visual descriptions, and captions.',
      },
    ],
  },
  // O. Storyboard assistance
  {
    id: 'storyboard-assistance',
    code: 'O',
    name: 'Storyboard Assistance',
    shortName: 'Storyboard',
    category: 'Production & Storyboard',
    description:
      'Design shot compositions, B-roll lists, on-screen text graphics, and visual transitions for your production.',
    inputLabel: 'Visual style, constraints, or scenes to enhance',
    inputPlaceholder: 'e.g., Desk A-roll + screen recordings + clean kinetic captions',
    defaultOutputFormat: 'Visual Shot List + B-Roll',
    outputFormats: ['Visual Shot List + B-Roll', 'Faceless B-Roll Plan', 'A-Roll + Overlay Plan'],
    supportsLanguage: true,
    supportsTone: false,
    recommendedTargets: ['video-scenes'],
    relatedPages: ['video-studio', 'design-studio'],
    presets: [
      {
        id: 'story-broll',
        label: 'B-roll & overlay direction',
        prompt: 'Propose concrete B-roll shots, framing cues, and kinetic text overlays for each scene of this project.',
      },
    ],
  },
  // P. Content review and improvement suggestions
  {
    id: 'content-review',
    code: 'P',
    name: 'Content Review & Audit',
    shortName: 'Content Review',
    category: 'Production & Storyboard',
    description:
      'Run a candid editorial audit across Hook, Clarity, Audience Fit, Pacing, and CTA with prioritized fixes.',
    inputLabel: 'Content to review or specific concern',
    inputPlaceholder: 'Paste draft or leave brief to audit the attached project brief, script, and scenes',
    defaultOutputFormat: '5-Point Editorial Rubric',
    outputFormats: ['5-Point Editorial Rubric', 'Pre-Publish QA Check', 'Retention Risk Audit'],
    supportsLanguage: true,
    supportsTone: false,
    recommendedTargets: ['script-body'],
    relatedPages: ['publish-center', 'projects', 'script-studio'],
    presets: [
      {
        id: 'review-prepub',
        label: 'Pre-publish quality review',
        prompt: 'Audit this project before publishing—identify the weakest moments in hook, pacing, clarity, and CTA.',
      },
    ],
  },
  // Q. Call-to-action suggestions
  {
    id: 'cta-suggestions',
    code: 'Q',
    name: 'Call-to-Action Suggestions',
    shortName: 'CTA Writer',
    category: 'Distribution & Growth',
    description:
      'Generate 6 natural, non-salesy calls to action tailored to comments, saves, follows, or next-video bridges.',
    inputLabel: 'Desired viewer action or next step',
    inputPlaceholder: 'e.g., Drive viewers to save the checklist and comment their biggest bottleneck',
    defaultOutputFormat: '6 Goal-Specific CTAs',
    outputFormats: ['6 Goal-Specific CTAs', 'Spoken Video Outro CTAs', 'Overlay Banner CTAs'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-outro', 'design-headline', 'publish-caption'],
    relatedPages: ['script-studio', 'design-studio', 'publish-center'],
    presets: [
      {
        id: 'cta-natural',
        label: 'Natural outro CTAs',
        prompt: 'Write 6 natural outro CTAs that feel helpful rather than pushy for this project.',
      },
    ],
  },
  // R. Content calendar suggestions
  {
    id: 'calendar-suggestions',
    code: 'R',
    name: 'Content Calendar Suggestions',
    shortName: 'Calendar Plan',
    category: 'Ideation & Strategy',
    description:
      'Plan a realistic 2-week publishing sequence mixing anchor pieces and supporting posts ready for Content Planner.',
    inputLabel: 'Publishing cadence, theme, or launch date',
    inputPlaceholder: 'e.g., 3 posts per week around our upcoming workflow launch',
    defaultOutputFormat: '2-Week Publishing Sequence',
    outputFormats: ['2-Week Publishing Sequence', 'Launch Week Countdown', 'Evergreen Weekly Cadence'],
    supportsLanguage: true,
    supportsTone: false,
    recommendedTargets: ['planner', 'idea-lab'],
    relatedPages: ['planner', 'calendar', 'dashboard'],
    presets: [
      {
        id: 'cal-2week',
        label: '2-week balanced schedule',
        prompt: 'Build a realistic 2-week content calendar with 5 scheduled slots balancing long-form and short-form posts.',
      },
    ],
  },
  // S. Short-form content adaptation
  {
    id: 'short-form-adaptation',
    code: 'S',
    name: 'Short-Form Adaptation',
    shortName: 'Short-Form 9:16',
    category: 'Production & Storyboard',
    description:
      'Distill a big idea or long-form script into a tight 30–60s vertical script and rapid scene cutlist.',
    inputLabel: 'Source topic or long-form script excerpt',
    inputPlaceholder: 'Paste a section to condense or attach your active project',
    defaultOutputFormat: '45s Vertical Script + Scenes',
    outputFormats: ['45s Vertical Script + Scenes', '30s Rapid Punch', '60s Mini-Story'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-full', 'video-scenes'],
    relatedPages: ['script-studio', 'video-studio'],
    presets: [
      {
        id: 'short-45s',
        label: 'Condense to 45s Reel/Short',
        prompt: 'Distill this project into a punchy 45-second vertical 9:16 script with 4 rapid visual scenes.',
      },
    ],
  },
  // T. Long-form content planning
  {
    id: 'long-form-planning',
    code: 'T',
    name: 'Long-Form Content Planning',
    shortName: 'Long-Form Plan',
    category: 'Ideation & Strategy',
    description:
      'Architect an 8–15 minute flagship video, podcast, or article with chapter arc, pattern interrupts, and packaging.',
    inputLabel: 'Flagship theme, target length, and core promise',
    inputPlaceholder: 'e.g., 12-minute YouTube documentary on building a sustainable creator studio',
    defaultOutputFormat: 'Flagship Production Blueprint',
    outputFormats: ['Flagship Production Blueprint', 'Chapter Retention Map', 'Packaging + Research Brief'],
    supportsLanguage: true,
    supportsTone: true,
    recommendedTargets: ['script-body', 'idea-lab', 'planner'],
    relatedPages: ['projects', 'idea-lab', 'script-studio'],
    presets: [
      {
        id: 'long-youtube',
        label: '10-min YouTube blueprint',
        prompt: 'Plan a 10-minute flagship YouTube video with packaging, chapter pacing, retention resets, and proof points.',
      },
    ],
  },
];

export const AI_TOOL_MAP: Record<AiToolId, AiToolDefinition> = Object.fromEntries(
  CREATOR_AI_TOOLS.map((tool) => [tool.id, tool])
) as Record<AiToolId, AiToolDefinition>;

export function getAiToolById(toolId: AiToolId): AiToolDefinition {
  return AI_TOOL_MAP[toolId];
}
