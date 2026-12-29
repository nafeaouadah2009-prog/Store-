import type {
  ContentLanguage,
  ContentPlatform,
  HookStyleId,
  IdeaItem,
  Project,
  SceneProductionStatus,
  ScriptCollection,
  ScriptFormatType,
  ScriptSection,
  ScriptSectionType,
  ScriptShotType,
  ScriptStatus,
  ScriptTemplate,
  ScriptVersionSnapshot,
  StudioScript,
  VideoScene,
} from '../types/creatorflow';

export const SCRIPT_FORMAT_TYPES: ScriptFormatType[] = [
  'Short-form Video',
  'YouTube Video',
  'Tutorial',
  'Educational',
  'Storytelling',
  'Documentary',
  'Product Demo',
  'Promotional',
  'Explainer',
  'Interview',
  'Podcast',
  'Faceless Video',
  'Shorts',
  'Reels',
  'TikTok',
  'Custom',
];

export const SCRIPT_SECTION_TYPES: Array<{
  type: ScriptSectionType;
  label: string;
  shortLabel: string;
  accentClass: string;
  defaultTitle: string;
}> = [
  { type: 'opening', label: 'Opening', shortLabel: 'Open', accentClass: 'text-sky-700 dark:text-sky-300 border-sky-500/30 bg-sky-500/10', defaultTitle: 'Opening Frame' },
  { type: 'hook', label: 'Hook', shortLabel: 'Hook', accentClass: 'text-cyan-700 dark:text-cyan-300 border-cyan-500/30 bg-cyan-500/10', defaultTitle: 'Opening Hook (0–5s)' },
  { type: 'introduction', label: 'Introduction', shortLabel: 'Intro', accentClass: 'text-indigo-700 dark:text-indigo-300 border-indigo-500/30 bg-indigo-500/10', defaultTitle: 'Introduction & Promise' },
  { type: 'context', label: 'Context', shortLabel: 'Context', accentClass: 'text-slate-700 dark:text-slate-300 border-slate-500/30 bg-slate-500/10', defaultTitle: 'Background & Context' },
  { type: 'main-content', label: 'Main Content', shortLabel: 'Body', accentClass: 'text-violet-700 dark:text-violet-300 border-violet-500/30 bg-violet-500/10', defaultTitle: 'Main Script Body' },
  { type: 'key-points', label: 'Key Points', shortLabel: 'Points', accentClass: 'text-purple-700 dark:text-purple-300 border-purple-500/30 bg-purple-500/10', defaultTitle: 'Key Points Breakdown' },
  { type: 'demonstration', label: 'Demonstration', shortLabel: 'Demo', accentClass: 'text-teal-700 dark:text-teal-300 border-teal-500/30 bg-teal-500/10', defaultTitle: 'Live Demonstration' },
  { type: 'story', label: 'Story', shortLabel: 'Story', accentClass: 'text-amber-700 dark:text-amber-300 border-amber-500/30 bg-amber-500/10', defaultTitle: 'Story Beat' },
  { type: 'supporting-info', label: 'Supporting Info', shortLabel: 'Proof', accentClass: 'text-blue-700 dark:text-blue-300 border-blue-500/30 bg-blue-500/10', defaultTitle: 'Proof & Examples' },
  { type: 'conclusion', label: 'Conclusion', shortLabel: 'Close', accentClass: 'text-emerald-700 dark:text-emerald-300 border-emerald-500/30 bg-emerald-500/10', defaultTitle: 'Takeaway & Conclusion' },
  { type: 'cta', label: 'Call to Action', shortLabel: 'CTA', accentClass: 'text-rose-700 dark:text-rose-300 border-rose-500/30 bg-rose-500/10', defaultTitle: 'Call to Action' },
  { type: 'custom', label: 'Custom Section', shortLabel: 'Custom', accentClass: 'text-zinc-700 dark:text-zinc-300 border-zinc-500/30 bg-zinc-500/10', defaultTitle: 'Custom Section' },
];

export const HOOK_STYLES: Array<{
  id: HookStyleId;
  label: string;
  description: string;
}> = [
  { id: 'curiosity', label: 'Curiosity', description: 'Open an information gap that invites the viewer to stay.' },
  { id: 'question', label: 'Question', description: 'Start with a direct, relatable question the audience is asking.' },
  { id: 'story', label: 'Story', description: 'Drop immediately into a vivid narrative moment.' },
  { id: 'unexpected-fact', label: 'Unexpected Fact', description: 'Lead with a surprising observation or counter-intuitive insight.' },
  { id: 'problem-focused', label: 'Problem-Focused', description: 'Name a painful bottleneck and promise a clear fix.' },
  { id: 'educational', label: 'Educational', description: 'State a clear takeaway or skill viewers will learn.' },
  { id: 'demonstration', label: 'Demonstration', description: 'Show the tangible result or before/after up front.' },
  { id: 'contrast', label: 'Contrast', description: 'Compare the common mistake against the smarter approach.' },
  { id: 'personal-experience', label: 'Personal Experience', description: 'Ground the opening in a candid firsthand lesson.' },
  { id: 'challenge', label: 'Challenge', description: 'Frame the piece around an experiment, constraint, or test.' },
  { id: 'myth-correction', label: 'Myth Correction', description: 'Challenge a widespread misconception respectfully and clearly.' },
];

export const SCRIPT_SHOT_TYPES: ScriptShotType[] = [
  'Talking Head',
  'Wide',
  'Medium',
  'Close-Up',
  'B-Roll',
  'Screen Recording',
  'Motion Graphic',
  'Overhead',
  'Cutaway',
];

export const SCENE_TRANSITIONS: string[] = [
  'Cut',
  'Cross Dissolve',
  'J-Cut',
  'L-Cut',
  'Whip Pan',
  'Zoom In',
  'Match Cut',
  'Fade',
  'None',
];

export const SCENE_PRODUCTION_STATUSES: Array<{
  id: SceneProductionStatus;
  label: string;
  toneClass: string;
}> = [
  { id: 'planned', label: 'Planned', toneClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25' },
  { id: 'drafted', label: 'Drafted', toneClass: 'bg-indigo-500/10 text-indigo-700 dark:text-indigo-300 border-indigo-500/25' },
  { id: 'ready', label: 'Ready to Film', toneClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25' },
  { id: 'filmed', label: 'Filmed', toneClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25' },
  { id: 'edited', label: 'Edited', toneClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25' },
];

export const SCRIPT_STATUS_META: Record<
  ScriptStatus,
  { label: string; badgeClass: string }
> = {
  draft: {
    label: 'Draft',
    badgeClass: 'bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/25',
  },
  'in-progress': {
    label: 'In Progress',
    badgeClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-300 border-cyan-500/25',
  },
  review: {
    label: 'In Review',
    badgeClass: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/25',
  },
  completed: {
    label: 'Completed',
    badgeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
  },
  archived: {
    label: 'Archived',
    badgeClass: 'bg-zinc-500/10 text-zinc-700 dark:text-zinc-400 border-zinc-500/25',
  },
};

export interface ScenePresetTemplate {
  id: string;
  name: string;
  shotType: ScriptShotType;
  durationSec: number;
  transition: string;
  visualDescription: string;
  cameraInstructions: string;
  audioNotes: string;
  notes: string;
}

export const SCENE_PRESET_TEMPLATES: ScenePresetTemplate[] = [
  {
    id: 'sp-hook-cam',
    name: 'Direct-to-Camera Hook',
    shotType: 'Medium',
    durationSec: 6,
    transition: 'Cut',
    visualDescription: 'Creator centered at eye level with clean studio lighting and subtle kinetic keyword pop-up.',
    cameraInstructions: 'Medium shot, slight 5% slow push-in on final line.',
    audioNotes: 'Crisp lav/shotgun mic, subtle whoosh on opening title card.',
    notes: 'Record 2 energy variations for tightest first 3 seconds.',
  },
  {
    id: 'sp-screen-demo',
    name: 'Screen Walkthrough / Demo',
    shotType: 'Screen Recording',
    durationSec: 18,
    transition: 'J-Cut',
    visualDescription: 'Clean 1080p/4K screen capture highlighting key UI steps with gentle cursor zoom.',
    cameraInstructions: 'Picture-in-picture talking head optional in lower corner.',
    audioNotes: 'Voiceover leads 0.5s before visual cut (J-cut).',
    notes: 'Hide notifications and bookmarks bar before recording.',
  },
  {
    id: 'sp-broll-story',
    name: 'Atmospheric B-Roll Beat',
    shotType: 'B-Roll',
    durationSec: 12,
    transition: 'Cross Dissolve',
    visualDescription: 'Over-the-shoulder lifestyle or workspace footage illustrating the concept in motion.',
    cameraInstructions: 'Slow pan or handheld stabilized movement at 60fps for subtle slow-mo.',
    audioNotes: 'Ambient room tone ducked to -22dB under narration.',
    notes: 'Pair with a concise 4–6 word on-screen summary.',
  },
  {
    id: 'sp-motion-explainer',
    name: 'Visual Diagram / Motion Graphic',
    shotType: 'Motion Graphic',
    durationSec: 14,
    transition: 'Match Cut',
    visualDescription: 'High-contrast 3-step visual diagram animating one node per spoken beat.',
    cameraInstructions: 'Full-frame graphic canvas matching project aspect ratio.',
    audioNotes: 'Soft UI pop ticks synced with each revealed step.',
    notes: 'Keep on-screen labels under 6 words per node.',
  },
  {
    id: 'sp-cta-close',
    name: 'Warm CTA & Closing Frame',
    shotType: 'Talking Head',
    durationSec: 8,
    transition: 'Fade',
    visualDescription: 'Direct eye contact closing with clean end-card overlay pointing to next resource.',
    cameraInstructions: 'Static medium close-up, leave safe margins for platform UI buttons.',
    audioNotes: 'Music bed swells softly for final 3 seconds.',
    notes: 'One single clear CTA — avoid stacking 3 competing asks.',
  },
];

export const INITIAL_SCRIPT_COLLECTIONS: ScriptCollection[] = [
  {
    id: 'scol-flagship',
    name: 'Flagship Series',
    description: 'Anchor YouTube and deep-dive educational scripts.',
    color: 'cyan',
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'scol-shorts',
    name: 'Short-Form Sprints',
    description: 'High-clarity Reels, Shorts, and TikTok scripts under 60s.',
    color: 'violet',
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'scol-launches',
    name: 'Product & Launches',
    description: 'Walkthroughs, demos, and announcement scripts.',
    color: 'emerald',
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
];

export const INITIAL_SCRIPT_TEMPLATES: ScriptTemplate[] = [
  {
    id: 'stpl-short-edu',
    name: 'Short-Form Educational Breakdown',
    category: 'Short-form Video',
    description: 'Tight 45–60 second vertical script teaching one clear concept with proof and a crisp CTA.',
    platform: 'TikTok',
    language: 'English',
    tone: 'Clear, punchy, practical',
    estimatedDurationSec: 50,
    isBuiltIn: true,
    tags: ['short-form', 'educational', 'vertical'],
    sections: [
      {
        type: 'hook',
        title: 'Opening Hook (0–4s)',
        order: 1,
        content: 'Most creators waste hours on [common friction] when one simple shift cuts the time in half.',
        onScreenText: 'Stop wasting hours on [friction]',
        visualDirections: 'Direct-to-camera medium shot with bold top-third caption.',
        estimatedSec: 5,
      },
      {
        type: 'context',
        title: 'Why It Matters',
        order: 2,
        content: 'Here is why the usual approach stalls right before publishing.',
        visualDirections: 'Quick cutaway showing the messy workflow.',
        estimatedSec: 10,
      },
      {
        type: 'key-points',
        title: '3-Step Framework',
        order: 3,
        content: 'Step 1: Define the single viewer takeaway.\nStep 2: Structure into 3 visual beats.\nStep 3: Script spoken lines at 135 words per minute.',
        onScreenText: '1. One Takeaway · 2. Three Beats · 3. Natural Pace',
        visualDirections: 'On-screen checklist revealing one item per sentence.',
        estimatedSec: 25,
      },
      {
        type: 'cta',
        title: 'Closing CTA',
        order: 4,
        content: 'Save this checklist for your next shoot and comment which step you want a full breakdown on.',
        onScreenText: 'Save for your next shoot',
        visualDirections: 'Return to talking head, clean end-frame.',
        estimatedSec: 10,
      },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-storytelling',
    name: 'Narrative Storytelling Arc',
    category: 'Storytelling',
    description: 'Tension-to-insight story structure for personal lessons, case studies, and creator journeys.',
    platform: 'YouTube',
    language: 'English',
    tone: 'Reflective, vivid, authentic',
    estimatedDurationSec: 180,
    isBuiltIn: true,
    tags: ['storytelling', 'narrative', 'retention'],
    sections: [
      {
        type: 'opening',
        title: 'In Medias Res Opening',
        order: 1,
        content: 'Start right inside the turning-point moment before explaining how you got there.',
        visualDirections: 'Atmospheric B-roll matching the emotional setting.',
        estimatedSec: 15,
      },
      {
        type: 'context',
        title: 'The Setup & Stakes',
        order: 2,
        content: 'Briefly establish what you were trying to accomplish and what was genuinely at risk.',
        estimatedSec: 30,
      },
      {
        type: 'story',
        title: 'The Friction & Turning Point',
        order: 3,
        content: 'Walk through the mistake or obstacle, the exact moment things shifted, and what changed.',
        estimatedSec: 75,
      },
      {
        type: 'conclusion',
        title: 'Universal Takeaway',
        order: 4,
        content: 'Distill the experience into one practical principle your viewer can apply today.',
        estimatedSec: 40,
      },
      {
        type: 'cta',
        title: 'Conversation Starter CTA',
        order: 5,
        content: 'Invite the viewer to share their own turning point or watch the companion deep-dive.',
        estimatedSec: 20,
      },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-tutorial',
    name: 'Step-by-Step Tutorial',
    category: 'Tutorial',
    description: 'Actionable walkthrough template with outcome preview, prerequisites, live demo, and common pitfalls.',
    platform: 'YouTube',
    language: 'English',
    tone: 'Structured, encouraging, clear',
    estimatedDurationSec: 300,
    isBuiltIn: true,
    tags: ['tutorial', 'how-to', 'walkthrough'],
    sections: [
      {
        type: 'hook',
        title: 'Outcome Preview',
        order: 1,
        content: 'By the end of this walkthrough, you will have a working [result] built cleanly from scratch.',
        visualDirections: 'Show the finished output on screen for 4 seconds.',
        estimatedSec: 15,
      },
      {
        type: 'introduction',
        title: 'Who This Is For & Prerequisites',
        order: 2,
        content: 'Outline the 2–3 things needed before starting so viewers feel ready.',
        estimatedSec: 25,
      },
      {
        type: 'demonstration',
        title: 'Step-by-Step Build',
        order: 3,
        content: 'Step 1: Setup.\nStep 2: Core configuration.\nStep 3: Verification & polish.',
        visualDirections: 'Screen capture with zoomed callouts on each clicked element.',
        estimatedSec: 180,
      },
      {
        type: 'supporting-info',
        title: 'Common Pitfalls to Avoid',
        order: 4,
        content: 'Highlight the two mistakes beginners hit most often and how to fix them in seconds.',
        estimatedSec: 50,
      },
      {
        type: 'cta',
        title: 'Next Step & Resource CTA',
        order: 5,
        content: 'Point viewers to the checklist in the description and the next tutorial in the series.',
        estimatedSec: 30,
      },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-product-demo',
    name: 'Product Demo & Workflow Showcase',
    category: 'Product Demo',
    description: 'Show a product solving a concrete problem without sounding pushy or overly salesy.',
    platform: 'LinkedIn',
    language: 'English',
    tone: 'Credible, clear, outcome-driven',
    estimatedDurationSec: 90,
    isBuiltIn: true,
    tags: ['product-demo', 'saas', 'launch'],
    sections: [
      {
        type: 'hook',
        title: 'Problem Snapshot',
        order: 1,
        content: 'Name the exact everyday workflow bottleneck your audience recognizes immediately.',
        estimatedSec: 10,
      },
      {
        type: 'demonstration',
        title: 'Core Capability in Action',
        order: 2,
        content: 'Demonstrate the 3 highest-impact clicks from start to finished deliverable.',
        visualDirections: 'Clean UI capture with subtle spotlight callouts.',
        estimatedSec: 45,
      },
      {
        type: 'supporting-info',
        title: 'Real-World Use Case',
        order: 3,
        content: 'Explain how a specific persona uses this output across their weekly workflow.',
        estimatedSec: 20,
      },
      {
        type: 'cta',
        title: 'Low-Friction CTA',
        order: 4,
        content: 'Invite viewers to try it directly or reach out with workflow questions.',
        estimatedSec: 15,
      },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-youtube-deep',
    name: 'YouTube Flagship Episode',
    category: 'YouTube Video',
    description: 'Full long-form YouTube architecture with retention re-hooks, chapters, and next-video bridge.',
    platform: 'YouTube',
    language: 'English',
    tone: 'Authoritative, conversational, visual',
    estimatedDurationSec: 480,
    isBuiltIn: true,
    tags: ['youtube', 'long-form', 'chapters'],
    sections: [
      { type: 'hook', title: 'Cold Open & Stakes (0–20s)', order: 1, content: 'Confirm the thumbnail promise immediately and open a compelling central question.', estimatedSec: 20 },
      { type: 'introduction', title: 'Roadmap & Credibility', order: 2, content: 'Preview the 3 chapters so viewers know the exact payoff ahead.', estimatedSec: 35 },
      { type: 'main-content', title: 'Chapter 1: Foundation', order: 3, content: 'Establish the core mental model with one clean example.', estimatedSec: 130 },
      { type: 'key-points', title: 'Chapter 2: Deep Dive & Proof', order: 4, content: 'Unpack the nuanced tactics, trade-offs, and concrete evidence.', estimatedSec: 150 },
      { type: 'demonstration', title: 'Chapter 3: Practical Application', order: 5, content: 'Show how to put the system into practice this week.', estimatedSec: 100 },
      { type: 'conclusion', title: 'Synthesis & Next-Video Bridge', order: 6, content: 'Wrap cleanly and bridge directly into the next logical video on your channel.', estimatedSec: 45 },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-faceless',
    name: 'Faceless Documentary / Visual Essay',
    category: 'Faceless Video',
    description: 'Narration-first script paired with rich B-roll, archival overlays, and sound design cues.',
    platform: 'YouTube',
    language: 'English',
    tone: 'Cinematic, curious, crisp',
    estimatedDurationSec: 210,
    isBuiltIn: true,
    tags: ['faceless', 'voiceover', 'visual-essay'],
    sections: [
      { type: 'hook', title: 'Visual Cold Open', order: 1, content: 'Lead with an evocative sensory statement synced to striking B-roll.', visualDirections: 'Fast 3-shot visual montage with clean kinetic typography.', audioNotes: 'Low sub-bass swell + crisp VO entry.', estimatedSec: 15 },
      { type: 'context', title: 'The Hidden Mechanism', order: 2, content: 'Explain the context behind why this topic matters more than people notice.', visualDirections: 'Animated timeline or map graphic.', estimatedSec: 45 },
      { type: 'main-content', title: 'Evidence & Breakdown', order: 3, content: 'Deliver 3 escalating insights, each anchored to a fresh visual motif.', visualDirections: 'Alternate archival imagery, clean diagrams, and motion text.', estimatedSec: 105 },
      { type: 'conclusion', title: 'Memorable Closing Line', order: 4, content: 'Loop back to the opening image with new clarity and invite viewers to explore the next topic.', estimatedSec: 45 },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-promo',
    name: 'Promotional Spotlight',
    category: 'Promotional',
    description: 'Concise offer or launch script focused on clarity, concrete benefits, and honest proof.',
    platform: 'Instagram',
    language: 'English',
    tone: 'Energetic, direct, trustworthy',
    estimatedDurationSec: 45,
    isBuiltIn: true,
    tags: ['promotional', 'campaign', 'launch'],
    sections: [
      { type: 'hook', title: 'Attention-Grabbing Pain Point', order: 1, content: 'Call out the exact audience and challenge in under 4 seconds.', estimatedSec: 6 },
      { type: 'main-content', title: 'The Solution & Key Benefits', order: 2, content: 'Highlight 2–3 concrete ways the offer saves time or upgrades quality.', estimatedSec: 22 },
      { type: 'supporting-info', title: 'Concrete Proof / Snapshot', order: 3, content: 'Show a tangible snippet, walkthrough frame, or real deliverable.', estimatedSec: 10 },
      { type: 'cta', title: 'Direct Call to Action', order: 4, content: 'Give one unmistakable next step and deadline or link cue.', estimatedSec: 7 },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-interview',
    name: 'Structured Interview Guide',
    category: 'Interview',
    description: 'Host intro, warm-up, deep-dive questions, rapid-fire segment, and guest outro.',
    platform: 'YouTube',
    language: 'English',
    tone: 'Curious, warm, insightful',
    estimatedDurationSec: 600,
    isBuiltIn: true,
    tags: ['interview', 'guest', 'conversation'],
    sections: [
      { type: 'opening', title: 'Highlight Teaser Clip Cue', order: 1, content: 'Note the strongest 12-second soundbite to pull to the front in editing.', estimatedSec: 15 },
      { type: 'introduction', title: 'Host Intro & Guest Context', order: 2, content: 'Introduce the guest through the lens of what viewers will learn from them today.', estimatedSec: 45 },
      { type: 'key-points', title: 'Core Question Arc (5 Questions)', order: 3, content: 'Q1: Origin moment.\nQ2: Biggest misconception in their field.\nQ3: Tactical workflow breakdown.\nQ4: Lesson from a hard setback.\nQ5: What they are focusing on next.', estimatedSec: 420 },
      { type: 'conclusion', title: 'Rapid-Fire & Guest Links', order: 4, content: 'Close with 2 quick-hit questions and clearly direct viewers to the guest’s work.', estimatedSec: 120 },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-podcast',
    name: 'Solo Podcast Episode Outline',
    category: 'Podcast',
    description: 'Audio-first talking points script engineered for natural, unscripted-feeling spoken delivery.',
    platform: 'Podcast',
    language: 'English',
    tone: 'Conversational, thoughtful, unhurried',
    estimatedDurationSec: 720,
    isBuiltIn: true,
    tags: ['podcast', 'audio', 'solo'],
    sections: [
      { type: 'hook', title: 'Cold Open Listener Question', order: 1, content: 'Pose the central dilemma listeners will explore with you in this episode.', audioNotes: 'Transition into 5-second show theme music.', estimatedSec: 30 },
      { type: 'context', title: 'Why We Are Talking About This Now', order: 2, content: 'Share the recent observation, listener question, or industry shift that sparked this episode.', estimatedSec: 120 },
      { type: 'main-content', title: '3 Main Discussion Segments', order: 3, content: 'Segment 1: Core framing.\nSegment 2: Real examples & nuance.\nSegment 3: Actionable takeaways.', estimatedSec: 480 },
      { type: 'cta', title: 'Outro & Listener Prompt', order: 4, content: 'Summarize one action to test this week and invite listener voice notes or replies.', estimatedSec: 90 },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-explainer',
    name: 'Clear Concept Explainer',
    category: 'Explainer',
    description: 'Turn a complex or technical idea into a crisp visual explanation anyone can grasp.',
    platform: 'YouTube',
    language: 'English',
    tone: 'Lucid, structured, accessible',
    estimatedDurationSec: 150,
    isBuiltIn: true,
    tags: ['explainer', 'clarity', 'education'],
    sections: [
      { type: 'hook', title: 'Everyday Analogy Hook', order: 1, content: 'Anchor the complex concept to a familiar everyday object or habit.', estimatedSec: 15 },
      { type: 'context', title: 'Plain-English Definition', order: 2, content: 'Define what it actually is in one jargon-free sentence.', estimatedSec: 25 },
      { type: 'main-content', title: 'How It Works (3 Visual Steps)', order: 3, content: 'Break the mechanism into input, process, and output with simple graphics.', estimatedSec: 75 },
      { type: 'conclusion', title: 'When to Use It + CTA', order: 4, content: 'Clarify when it helps, when to skip it, and point to a practical next step.', estimatedSec: 35 },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-review',
    name: 'Balanced Product / Tool Review',
    category: 'Educational',
    description: 'Honest, structured review covering real testing, pros, trade-offs, and who should skip it.',
    platform: 'YouTube',
    language: 'English',
    tone: 'Objective, grounded, practical',
    estimatedDurationSec: 360,
    isBuiltIn: true,
    tags: ['review', 'comparison', 'honest'],
    sections: [
      { type: 'hook', title: 'Upfront Verdict Tease', order: 1, content: 'State how long you tested it and the one surprise that stood out most.', estimatedSec: 20 },
      { type: 'context', title: 'Testing Criteria & Setup', order: 2, content: 'Be transparent about how you evaluated it and what alternatives you compared it against.', estimatedSec: 45 },
      { type: 'key-points', title: 'What Works Really Well', order: 3, content: 'Walk through 3 concrete strengths with real footage or screenshots.', estimatedSec: 120 },
      { type: 'supporting-info', title: 'Real Trade-Offs & Limitations', order: 4, content: 'Highlight honest downsides so viewers trust your recommendation.', estimatedSec: 110 },
      { type: 'conclusion', title: 'Who Should Use It (and Who Should Skip)', order: 5, content: 'Give a crisp persona-based recommendation and invite questions in comments.', estimatedSec: 65 },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
  {
    id: 'stpl-arabic-short',
    name: 'قالب فيديو تعليمي قصير (العربية)',
    category: 'Reels',
    description: 'قالب احترافي باللغة العربية لمقاطع الريلز والشورتس التعليمية بأسلوب سلس وواضح.',
    platform: 'Instagram',
    language: 'Arabic',
    tone: 'واضح، عملي، قريب من الجمهور',
    estimatedDurationSec: 50,
    isBuiltIn: true,
    tags: ['arabic', 'reels', 'educational'],
    sections: [
      {
        type: 'hook',
        title: 'الجملة الافتتاحية (Hook)',
        order: 1,
        content: 'أغلب صناع المحتوى يقعون في هذا الخطأ البسيط قبل التصوير، والحل يأخذ أقل من دقيقتين.',
        onScreenText: 'خطأ بسيط يضيع وقتك قبل التصوير',
        visualDirections: 'لقطة متوسطة مباشرة للكاميرا مع عنوان عربي واضح أعلى الإطار.',
        estimatedSec: 6,
      },
      {
        type: 'key-points',
        title: 'النقاط الأساسية (3 خطوات)',
        order: 2,
        content: 'أولاً: حدّد فكرة واحدة واضحة للمقطع.\nثانياً: قسّم النص إلى مشاهد قصيرة وسهلة القراءة.\nثالثاً: راجع النغمة وسرعة الإلقاء قبل التسجيل.',
        onScreenText: '1. فكرة واحدة · 2. مشاهد واضحة · 3. إلقاء طبيعي',
        estimatedSec: 32,
      },
      {
        type: 'cta',
        title: 'دعوة للتفاعل (CTA)',
        order: 3,
        content: 'احفظ المقطع للرجوع إليه قبل مشروعك القادم، واكتب في التعليقات الموضوع الذي تريد شرحه لاحقاً.',
        onScreenText: 'احفظ المقطع لمشروعك القادم',
        estimatedSec: 12,
      },
    ],
    createdAt: '2025-05-01',
    updatedAt: '2025-05-01',
  },
];

// ---------------- Metrics, Word/Char Count, Speaking Duration ----------------

export function countWords(text: string): number {
  const cleaned = String(text || '').trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function countCharacters(text: string): number {
  return String(text || '').length;
}

/**
 * Estimates spoken narration duration in seconds.
 * Uses ~135 WPM for English and ~115 WPM for Arabic (natural teleprompter pacing).
 */
export function estimateSpeakingDurationSec(
  wordCount: number,
  language: ContentLanguage = 'English'
): number {
  if (wordCount <= 0) return 0;
  const wpm = language === 'Arabic' ? 115 : 135;
  return Math.max(1, Math.round((wordCount / wpm) * 60));
}

export function formatDurationLabel(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  if (mins === 0) return `${secs}s`;
  return `${mins}m ${String(secs).padStart(2, '0')}s`;
}

export function formatDurationMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getScriptSpokenText(script: Pick<StudioScript, 'sections'>): string {
  return [...script.sections]
    .sort((a, b) => a.order - b.order)
    .map((sec) => [sec.content, sec.dialogue].filter((v) => v && v.trim()).join('\n'))
    .filter(Boolean)
    .join('\n\n');
}

export function computeScriptMetrics(script: Pick<StudioScript, 'sections' | 'scenes' | 'language'>): {
  wordCount: number;
  charCount: number;
  estimatedSpeakingSec: number;
  totalSceneDurationSec: number;
  sectionCount: number;
  sceneCount: number;
  completeSceneCount: number;
} {
  const spoken = getScriptSpokenText(script);
  const wordCount = countWords(spoken);
  const charCount = countCharacters(spoken);
  const estimatedSpeakingSec = estimateSpeakingDurationSec(wordCount, script.language);
  const totalSceneDurationSec = computeTotalSceneDurationSec(script.scenes);
  const completeSceneCount = script.scenes.filter((s) => computeSceneCompleteness(s).percent >= 75).length;

  return {
    wordCount,
    charCount,
    estimatedSpeakingSec,
    totalSceneDurationSec,
    sectionCount: script.sections.length,
    sceneCount: script.scenes.length,
    completeSceneCount,
  };
}

export function computeTotalSceneDurationSec(scenes: VideoScene[]): number {
  return scenes.reduce((sum, s) => sum + Math.max(0, Number(s.durationSec) || 0), 0);
}

export function computeSceneCompleteness(scene: VideoScene): {
  percent: number;
  completedFields: number;
  totalFields: number;
  missingLabels: string[];
} {
  const checks: Array<{ label: string; filled: boolean }> = [
    { label: 'Title', filled: Boolean(scene.title?.trim()) },
    { label: 'Narration / Dialogue', filled: Boolean(scene.narration?.trim() || scene.dialogue?.trim()) },
    { label: 'Visual Instructions', filled: Boolean(scene.visualDescription?.trim()) },
    { label: 'Camera / Shot', filled: Boolean(scene.shotType || scene.cameraInstructions?.trim()) },
    { label: 'On-Screen Text', filled: Boolean(scene.captionText?.trim()) },
    { label: 'Audio / Transition', filled: Boolean(scene.audioNotes?.trim() || scene.transition?.trim()) },
    { label: 'Duration', filled: Number(scene.durationSec) > 0 },
  ];

  const completedFields = checks.filter((c) => c.filled).length;
  const missingLabels = checks.filter((c) => !c.filled).map((c) => c.label);
  return {
    percent: Math.round((completedFields / checks.length) * 100),
    completedFields,
    totalFields: checks.length,
    missingLabels,
  };
}

// ---------------- Conversion & Project Bidirectional Sync ----------------

export function mapProjectTypeToScriptFormat(project: Project): ScriptFormatType {
  if (project.projectType === 'Shorts / Reels') return 'Short-form Video';
  if (project.projectType === 'Explainer') return 'Explainer';
  if (project.projectType === 'Faceless') return 'Faceless Video';
  if (project.projectType === 'Promotional') return 'Promotional';
  if (project.primaryPlatform === 'Podcast') return 'Podcast';
  if (project.primaryPlatform === 'YouTube') return 'YouTube Video';
  if (project.primaryPlatform === 'TikTok') return 'TikTok';
  if (project.primaryPlatform === 'Instagram') return 'Reels';
  return 'Educational';
}

export function mapProjectStatusToScriptStatus(project: Project): ScriptStatus {
  if (project.isArchived) return 'archived';
  if (project.status === 'Published' || project.status === 'Ready to Publish') return 'completed';
  if (project.workflowStage === 'Review') return 'review';
  if (
    project.script.hook.trim() ||
    project.script.mainBody.trim() ||
    project.status === 'In Progress'
  ) {
    return 'in-progress';
  }
  return 'draft';
}

export function buildSectionsFromLegacyProjectScript(
  legacy: Project['script'],
  language: ContentLanguage = 'English'
): ScriptSection[] {
  const sections: ScriptSection[] = [
    {
      id: `sec-hook-${Math.random().toString(36).slice(2, 7)}`,
      type: 'hook',
      title: 'Opening Hook',
      order: 1,
      content: legacy.hook || '',
      estimatedSec: estimateSpeakingDurationSec(countWords(legacy.hook || ''), language) || 6,
    },
    {
      id: `sec-intro-${Math.random().toString(36).slice(2, 7)}`,
      type: 'introduction',
      title: 'Introduction',
      order: 2,
      content: legacy.intro || '',
      estimatedSec: estimateSpeakingDurationSec(countWords(legacy.intro || ''), language) || 12,
    },
    {
      id: `sec-body-${Math.random().toString(36).slice(2, 7)}`,
      type: 'main-content',
      title: 'Main Content',
      order: 3,
      content: legacy.mainBody || '',
      estimatedSec: estimateSpeakingDurationSec(countWords(legacy.mainBody || ''), language) || 40,
    },
    {
      id: `sec-cta-${Math.random().toString(36).slice(2, 7)}`,
      type: 'cta',
      title: 'Outro & Call to Action',
      order: 4,
      content: legacy.outro || '',
      estimatedSec: estimateSpeakingDurationSec(countWords(legacy.outro || ''), language) || 10,
    },
  ];
  return sections;
}

/**
 * Flattens flexible ScriptSection[] into the 4 legacy Project.script fields
 * so existing pages (Dashboard, Video Studio, Publish Center) and Appwrite
 * `project_scripts` remain 100% synchronized without schema breakage.
 */
export function flattenSectionsToLegacyScript(sections: ScriptSection[]): {
  hook: string;
  intro: string;
  mainBody: string;
  outro: string;
} {
  const ordered = [...sections].sort((a, b) => a.order - b.order);
  const hookParts: string[] = [];
  const introParts: string[] = [];
  const bodyParts: string[] = [];
  const outroParts: string[] = [];

  for (const sec of ordered) {
    const combined = [sec.content?.trim(), sec.dialogue?.trim()]
      .filter(Boolean)
      .join('\n');
    if (!combined) continue;

    if (sec.type === 'hook' || sec.type === 'opening') {
      hookParts.push(combined);
    } else if (sec.type === 'introduction' || sec.type === 'context') {
      introParts.push(combined);
    } else if (sec.type === 'conclusion' || sec.type === 'cta') {
      outroParts.push(combined);
    } else {
      bodyParts.push(
        ordered.length > 4 && sec.title ? `[${sec.title}]\n${combined}` : combined
      );
    }
  }

  return {
    hook: hookParts.join('\n\n'),
    intro: introParts.join('\n\n'),
    mainBody: bodyParts.join('\n\n'),
    outro: outroParts.join('\n\n'),
  };
}

export function deriveStudioScriptFromProject(project: Project): StudioScript {
  const sections = buildSectionsFromLegacyProjectScript(project.script, project.language);
  const metrics = computeScriptMetrics({
    sections,
    scenes: project.scenes,
    language: project.language,
  });

  return {
    id: `script-proj-${project.id}`,
    title: project.title,
    description: project.description || '',
    scriptType: mapProjectTypeToScriptFormat(project),
    platform: project.primaryPlatform,
    targetAudience: project.targetAudience || '',
    language: project.language || 'English',
    tone: project.tone || 'Clear, engaging, practical',
    objective: project.objective || '',
    status: mapProjectStatusToScriptStatus(project),
    estimatedDurationSec: metrics.estimatedSpeakingSec || metrics.totalSceneDurationSec || 60,
    sections,
    scenes: project.scenes.map((s, idx) => ({
      ...s,
      order: s.order || idx + 1,
      productionStatus: s.productionStatus || 'drafted',
    })),
    cta: project.script.outro || '',
    productionNotes: '',
    tags: Array.isArray(project.tags) ? [...project.tags] : [],
    collectionId:
      project.projectType === 'Shorts / Reels' ? 'scol-shorts' : 'scol-flagship',
    projectId: project.id,
    ideaId: null,
    plannerItemId: null,
    mediaAssetIds: project.scenes
      .map((s) => s.assignedAssetId)
      .filter((id): id is string => Boolean(id)),
    templateId: null,
    versions: project.script.versions.map((v) => ({ ...v })),
    lastAnalysis: null,
    createdAt: project.createdAt || new Date().toISOString().slice(0, 10),
    updatedAt: project.updatedAt || new Date().toISOString().slice(0, 10),
    lastOpenedAt: project.lastAccessedAt || project.updatedAt,
    isSampleData: project.isSampleData,
  };
}

export function deriveInitialScriptsFromProjects(
  projects: Project[],
  existingScripts?: StudioScript[]
): StudioScript[] {
  const normalizedExisting = Array.isArray(existingScripts)
    ? existingScripts.map(normalizeStudioScript)
    : [];
  const linkedProjectIds = new Set(
    normalizedExisting.map((s) => s.projectId).filter((id): id is string => Boolean(id))
  );

  const derivedMissing = projects
    .filter((p) => !linkedProjectIds.has(p.id))
    .map((p) => deriveStudioScriptFromProject(p));

  return [...normalizedExisting, ...derivedMissing];
}

export function normalizeStudioScript(script: StudioScript): StudioScript {
  const sections =
    Array.isArray(script.sections) && script.sections.length > 0
      ? [...script.sections]
          .sort((a, b) => a.order - b.order)
          .map((sec, idx) => ({
            ...sec,
            id: sec.id || `sec-${idx + 1}-${Date.now()}`,
            order: idx + 1,
            type: sec.type || 'main-content',
            title: sec.title || `Section ${idx + 1}`,
            content: sec.content ?? '',
          }))
      : [
          {
            id: `sec-hook-${Date.now()}`,
            type: 'hook' as const,
            title: 'Opening Hook',
            order: 1,
            content: '',
          },
          {
            id: `sec-body-${Date.now() + 1}`,
            type: 'main-content' as const,
            title: 'Main Content',
            order: 2,
            content: '',
          },
          {
            id: `sec-cta-${Date.now() + 2}`,
            type: 'cta' as const,
            title: 'Call to Action',
            order: 3,
            content: '',
          },
        ];

  const scenes = Array.isArray(script.scenes)
    ? [...script.scenes]
        .sort((a, b) => a.order - b.order)
        .map((sc, idx) => ({
          ...sc,
          id: sc.id || `scene-${idx + 1}-${Date.now()}`,
          order: idx + 1,
          title: sc.title || `Scene ${idx + 1}`,
          narration: sc.narration ?? '',
          visualDescription: sc.visualDescription ?? '',
          durationSec: Math.max(0, Number(sc.durationSec) || 0),
          notes: sc.notes ?? '',
          captionText: sc.captionText ?? '',
        }))
    : [];

  return {
    ...script,
    title: script.title?.trim() || 'Untitled Script',
    description: script.description ?? '',
    scriptType: script.scriptType || 'YouTube Video',
    platform: script.platform || 'YouTube',
    targetAudience: script.targetAudience ?? '',
    language: script.language || 'English',
    tone: script.tone ?? '',
    objective: script.objective ?? '',
    status: script.status || 'draft',
    sections,
    scenes,
    cta: script.cta ?? '',
    productionNotes: script.productionNotes ?? '',
    tags: Array.isArray(script.tags) ? script.tags : [],
    mediaAssetIds: Array.isArray(script.mediaAssetIds) ? script.mediaAssetIds : [],
    versions: Array.isArray(script.versions) ? script.versions : [],
    createdAt: script.createdAt || new Date().toISOString().slice(0, 10),
    updatedAt: script.updatedAt || new Date().toISOString().slice(0, 10),
  };
}

/**
 * Synchronizes a StudioScript back into its linked Project cleanly without
 * duplicating projects or losing non-script project fields.
 */
export function syncScriptToProject(
  project: Project,
  script: StudioScript,
  options?: { syncScenes?: boolean; markWorkflowStage?: Project['workflowStage'] }
): Project {
  const flat = flattenSectionsToLegacyScript(script.sections);
  const today = new Date().toISOString().slice(0, 10);
  const normalizedScenes = script.scenes.map((scene, idx) => ({
    ...scene,
    order: idx + 1,
  }));

  const shouldSyncScenes = options?.syncScenes !== false;
  const nextScenes =
    shouldSyncScenes && normalizedScenes.length > 0 ? normalizedScenes : project.scenes;

  return {
    ...project,
    language: script.language,
    tone: script.tone || project.tone,
    targetAudience: script.targetAudience || project.targetAudience,
    objective: script.objective || project.objective,
    workflowStage: options?.markWorkflowStage || project.workflowStage,
    updatedAt: today,
    script: {
      hook: flat.hook,
      intro: flat.intro,
      mainBody: flat.mainBody,
      outro: flat.outro,
      versions: script.versions.map((v) => ({ ...v })),
    },
    scenes: nextScenes,
  };
}

export function buildBlankStudioScript(opts?: {
  title?: string;
  platform?: ContentPlatform;
  language?: ContentLanguage;
  scriptType?: ScriptFormatType;
  projectId?: string | null;
  ideaId?: string | null;
  collectionId?: string | null;
}): StudioScript {
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  return {
    id: `script-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: opts?.title?.trim() || 'Untitled Script',
    description: '',
    scriptType: opts?.scriptType || 'YouTube Video',
    platform: opts?.platform || 'YouTube',
    targetAudience: '',
    language: opts?.language || 'English',
    tone: 'Clear, engaging, practical',
    objective: '',
    status: 'draft',
    estimatedDurationSec: 60,
    sections: [
      {
        id: `sec-${now}-1`,
        type: 'hook',
        title: 'Opening Hook (0–5s)',
        order: 1,
        content: '',
        estimatedSec: 6,
      },
      {
        id: `sec-${now}-2`,
        type: 'introduction',
        title: 'Introduction',
        order: 2,
        content: '',
        estimatedSec: 12,
      },
      {
        id: `sec-${now}-3`,
        type: 'main-content',
        title: 'Main Content',
        order: 3,
        content: '',
        estimatedSec: 35,
      },
      {
        id: `sec-${now}-4`,
        type: 'cta',
        title: 'Conclusion & CTA',
        order: 4,
        content: '',
        estimatedSec: 10,
      },
    ],
    scenes: [],
    cta: '',
    productionNotes: '',
    tags: [],
    collectionId: opts?.collectionId ?? null,
    projectId: opts?.projectId ?? null,
    ideaId: opts?.ideaId ?? null,
    plannerItemId: null,
    mediaAssetIds: [],
    templateId: null,
    versions: [],
    lastAnalysis: null,
    createdAt: today,
    updatedAt: today,
    lastOpenedAt: new Date().toISOString(),
    isSampleData: false,
  };
}

export function buildScriptFromTemplate(
  template: ScriptTemplate,
  overrides?: { title?: string; projectId?: string | null; collectionId?: string | null }
): StudioScript {
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  const sections: ScriptSection[] = template.sections.map((sec, idx) => ({
    ...sec,
    id: `sec-${now}-${idx + 1}`,
    order: idx + 1,
  }));
  const scenes: VideoScene[] = (template.sceneBlueprints || []).map((sc, idx) => ({
    ...sc,
    id: `scene-${now}-${idx + 1}`,
    order: idx + 1,
  }));

  return {
    id: `script-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: overrides?.title?.trim() || `${template.name} Draft`,
    description: template.description,
    scriptType: template.category,
    platform: template.platform,
    targetAudience: '',
    language: template.language,
    tone: template.tone,
    objective: '',
    status: 'draft',
    estimatedDurationSec: template.estimatedDurationSec,
    sections,
    scenes,
    cta:
      sections.find((s) => s.type === 'cta')?.content || '',
    productionNotes: '',
    tags: [...template.tags],
    collectionId: overrides?.collectionId ?? null,
    projectId: overrides?.projectId ?? null,
    ideaId: null,
    plannerItemId: null,
    mediaAssetIds: [],
    templateId: template.id,
    versions: [],
    lastAnalysis: null,
    createdAt: today,
    updatedAt: today,
    lastOpenedAt: new Date().toISOString(),
    isSampleData: false,
  };
}

export function buildScriptFromIdeaItem(
  idea: IdeaItem,
  projectId?: string | null
): StudioScript {
  const today = new Date().toISOString().slice(0, 10);
  const now = Date.now();
  const outlineLines =
    idea.suggestedOutline && idea.suggestedOutline.length > 0
      ? idea.suggestedOutline
      : ['Core problem & stakes', 'Main step-by-step insight', 'Practical takeaway'];

  const sections: ScriptSection[] = [
    {
      id: `sec-${now}-1`,
      type: 'hook',
      title: 'Opening Hook',
      order: 1,
      content: idea.hook || `What if ${idea.topic || idea.title} was 2x easier than you thought?`,
      estimatedSec: 6,
    },
    {
      id: `sec-${now}-2`,
      type: 'introduction',
      title: 'Introduction & Context',
      order: 2,
      content: idea.coreConcept || idea.description || `Today we break down ${idea.title} for ${idea.targetAudience || 'creators'}.`,
      estimatedSec: 15,
    },
    {
      id: `sec-${now}-3`,
      type: 'key-points',
      title: 'Core Outline Beats',
      order: 3,
      content: outlineLines.map((step, i) => `${i + 1}. ${step}`).join('\n\n'),
      estimatedSec: 45,
    },
    {
      id: `sec-${now}-4`,
      type: 'cta',
      title: 'Conclusion & CTA',
      order: 4,
      content: idea.cta || 'Save this framework and share your biggest takeaway in the comments.',
      estimatedSec: 10,
    },
  ];

  return {
    id: `script-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: idea.title,
    description: idea.description || idea.coreConcept || '',
    scriptType:
      idea.contentFormat === 'Short-form Vertical'
        ? 'Short-form Video'
        : idea.contentFormat === 'Audio Episode'
          ? 'Podcast'
          : 'YouTube Video',
    platform: idea.platform,
    targetAudience: idea.targetAudience || '',
    language: idea.language || 'English',
    tone: idea.tone || 'Clear, engaging, practical',
    objective: idea.goal || '',
    status: 'draft',
    estimatedDurationSec: 76,
    sections,
    scenes: buildScenesFromScriptSections(sections, idea.language || 'English'),
    cta: idea.cta || '',
    productionNotes: idea.notes || '',
    tags: Array.isArray(idea.tags) ? [...idea.tags] : [],
    collectionId: null,
    projectId: projectId ?? idea.linkedProjectId ?? idea.convertedProjectId ?? null,
    ideaId: idea.id,
    plannerItemId: null,
    mediaAssetIds: [],
    templateId: null,
    versions: [],
    lastAnalysis: null,
    createdAt: today,
    updatedAt: today,
    lastOpenedAt: new Date().toISOString(),
    isSampleData: false,
  };
}

export function buildScenesFromScriptSections(
  sections: ScriptSection[],
  language: ContentLanguage = 'English'
): VideoScene[] {
  const now = Date.now();
  return [...sections]
    .sort((a, b) => a.order - b.order)
    .map((sec, idx) => {
      const words = countWords([sec.content, sec.dialogue].filter(Boolean).join(' '));
      const estSec =
        sec.estimatedSec && sec.estimatedSec > 0
          ? sec.estimatedSec
          : Math.max(5, estimateSpeakingDurationSec(words, language) || 12);

      const defaultShot: ScriptShotType =
        sec.type === 'hook' || sec.type === 'cta'
          ? 'Talking Head'
          : sec.type === 'demonstration'
            ? 'Screen Recording'
            : sec.type === 'story'
              ? 'B-Roll'
              : 'Medium';

      return {
        id: `scene-${now}-${idx + 1}`,
        order: idx + 1,
        title: sec.title || `Scene ${idx + 1}`,
        description: `Visual scene derived from "${sec.title}" (${sec.type}).`,
        narration: sec.content || '',
        dialogue: sec.dialogue || '',
        visualDescription:
          sec.visualDirections ||
          `Visual framing supporting "${sec.title}".`,
        cameraInstructions: sec.cameraNotes || '',
        shotType: defaultShot,
        captionText:
          sec.onScreenText ||
          (sec.content ? sec.content.split(/[.!?\n]/)[0].trim().slice(0, 72) : ''),
        audioNotes: sec.audioNotes || '',
        transition: sec.transition || (idx === 0 ? 'None' : 'Cut'),
        durationSec: estSec,
        productionStatus: 'drafted' as SceneProductionStatus,
        groupLabel: sec.type === 'hook' || sec.type === 'opening' ? 'Opening' : sec.type === 'cta' || sec.type === 'conclusion' ? 'Closing' : 'Body',
        sectionId: sec.id,
        notes: sec.productionNotes || '',
      };
    });
}

export function createScriptVersionSnapshot(
  script: StudioScript,
  opts: { label: string; description?: string; isAutoBackup?: boolean }
): ScriptVersionSnapshot {
  const flat = flattenSectionsToLegacyScript(script.sections);
  const metrics = computeScriptMetrics(script);
  return {
    id: `ver-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    label: opts.label.trim() || 'Manual Snapshot',
    description: opts.description?.trim() || undefined,
    isAutoBackup: Boolean(opts.isAutoBackup),
    savedAt: new Date().toLocaleString([], {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }),
    hook: flat.hook,
    intro: flat.intro,
    mainBody: flat.mainBody,
    outro: flat.outro,
    sections: script.sections.map((s) => ({ ...s })),
    scenes: script.scenes.map((sc) => ({ ...sc })),
    wordCount: metrics.wordCount,
  };
}

export function restoreScriptFromVersionSnapshot(
  script: StudioScript,
  snapshot: ScriptVersionSnapshot
): StudioScript {
  const autoSafetyBackup = createScriptVersionSnapshot(script, {
    label: `Auto-Backup before restoring "${snapshot.label}"`,
    description: 'Automatic non-destructive backup created before version restore.',
    isAutoBackup: true,
  });

  const restoredSections: ScriptSection[] =
    Array.isArray(snapshot.sections) && snapshot.sections.length > 0
      ? snapshot.sections.map((s, idx) => ({ ...s, order: idx + 1 }))
      : buildSectionsFromLegacyProjectScript(
          {
            hook: snapshot.hook,
            intro: snapshot.intro,
            mainBody: snapshot.mainBody,
            outro: snapshot.outro,
            versions: [],
          },
          script.language
        );

  const restoredScenes: VideoScene[] =
    Array.isArray(snapshot.scenes) && snapshot.scenes.length > 0
      ? snapshot.scenes.map((sc, idx) => ({ ...sc, order: idx + 1 }))
      : script.scenes;

  return {
    ...script,
    sections: restoredSections,
    scenes: restoredScenes,
    versions: [autoSafetyBackup, ...script.versions],
    updatedAt: new Date().toISOString().slice(0, 10),
  };
}

export function duplicateStudioScript(script: StudioScript): StudioScript {
  const now = Date.now();
  const today = new Date().toISOString().slice(0, 10);
  return {
    ...script,
    id: `script-${now}-${Math.random().toString(36).slice(2, 6)}`,
    title: `${script.title} (Copy)`,
    status: 'draft',
    projectId: null, // Do NOT conflict with original script's 1:1 project link
    sections: script.sections.map((s, idx) => ({
      ...s,
      id: `sec-${now}-${idx + 1}`,
      order: idx + 1,
    })),
    scenes: script.scenes.map((sc, idx) => ({
      ...sc,
      id: `scene-${now}-${idx + 1}`,
      order: idx + 1,
    })),
    versions: [],
    createdAt: today,
    updatedAt: today,
    lastOpenedAt: new Date().toISOString(),
    isSampleData: false,
  };
}

/**
 * Safely deletes a custom script template without EVER deleting or modifying
 * any existing scripts that were created from it (only clears templateId reference).
 */
export function removeScriptTemplateSafely(
  templates: ScriptTemplate[],
  scripts: StudioScript[],
  templateId: string
): { templates: ScriptTemplate[]; scripts: StudioScript[] } {
  return {
    templates: templates.filter((t) => t.id !== templateId || t.isBuiltIn),
    scripts: scripts.map((s) =>
      s.templateId === templateId ? { ...s, templateId: null } : s
    ),
  };
}

/**
 * Safely deletes a script collection without deleting any scripts in it.
 */
export function removeScriptCollectionSafely(
  collections: ScriptCollection[],
  scripts: StudioScript[],
  collectionId: string
): { collections: ScriptCollection[]; scripts: StudioScript[] } {
  return {
    collections: collections.filter((c) => c.id !== collectionId),
    scripts: scripts.map((s) =>
      s.collectionId === collectionId ? { ...s, collectionId: null } : s
    ),
  };
}

export function buildTemplateFromScript(
  script: StudioScript,
  name: string,
  description?: string
): ScriptTemplate {
  const today = new Date().toISOString().slice(0, 10);
  const metrics = computeScriptMetrics(script);
  return {
    id: `stpl-custom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
    name: name.trim() || `${script.title} Template`,
    category: script.scriptType,
    description:
      description?.trim() ||
      script.description ||
      `Custom template saved from "${script.title}".`,
    platform: script.platform,
    language: script.language,
    tone: script.tone,
    estimatedDurationSec:
      metrics.estimatedSpeakingSec || script.estimatedDurationSec || 60,
    isBuiltIn: false,
    tags: [...script.tags],
    sections: script.sections.map(({ id: _id, ...rest }, idx) => ({
      ...rest,
      order: idx + 1,
    })),
    sceneBlueprints: script.scenes.map(({ id: _id, ...rest }, idx) => ({
      ...rest,
      order: idx + 1,
    })),
    createdAt: today,
    updatedAt: today,
  };
}

// ---------------- Filtering & Sorting ----------------

export type ScriptWorkspaceTab =
  | 'all'
  | 'recent'
  | 'drafts'
  | 'completed'
  | 'archived'
  | 'templates'
  | 'collections';

export type ScriptSortOption =
  | 'updated-desc'
  | 'opened-desc'
  | 'title-asc'
  | 'words-desc'
  | 'duration-desc';

export interface ScriptFilterOptions {
  tab: ScriptWorkspaceTab;
  search: string;
  platform: ContentPlatform | 'all';
  scriptType: ScriptFormatType | 'all';
  status: ScriptStatus | 'all';
  collectionId: string | 'all';
  projectId: string | 'all';
  sortBy: ScriptSortOption;
}

export function filterAndSortScripts(
  scripts: StudioScript[],
  opts: ScriptFilterOptions
): StudioScript[] {
  const q = opts.search.trim().toLowerCase();

  let list = scripts.filter((s) => {
    if (opts.tab === 'archived') {
      if (s.status !== 'archived') return false;
    } else if (opts.tab === 'drafts') {
      if (s.status !== 'draft' && s.status !== 'in-progress') return false;
    } else if (opts.tab === 'completed') {
      if (s.status !== 'completed') return false;
    } else if (opts.tab === 'all' || opts.tab === 'recent') {
      if (opts.status === 'all' && s.status === 'archived') return false;
    }

    if (opts.status !== 'all' && s.status !== opts.status) return false;
    if (opts.platform !== 'all' && s.platform !== opts.platform) return false;
    if (opts.scriptType !== 'all' && s.scriptType !== opts.scriptType) return false;
    if (opts.collectionId !== 'all' && s.collectionId !== opts.collectionId) return false;
    if (opts.projectId !== 'all' && s.projectId !== opts.projectId) return false;

    if (q) {
      const hay = [
        s.title,
        s.description,
        s.scriptType,
        s.platform,
        s.objective,
        s.targetAudience,
        s.tags.join(' '),
        s.sections.map((sec) => `${sec.title} ${sec.content}`).join(' '),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }

    return true;
  });

  const effectiveSort: ScriptSortOption =
    opts.tab === 'recent' ? 'opened-desc' : opts.sortBy;

  list = [...list].sort((a, b) => {
    if (effectiveSort === 'title-asc') {
      return a.title.localeCompare(b.title);
    }
    if (effectiveSort === 'words-desc') {
      return computeScriptMetrics(b).wordCount - computeScriptMetrics(a).wordCount;
    }
    if (effectiveSort === 'duration-desc') {
      return (
        computeScriptMetrics(b).estimatedSpeakingSec -
        computeScriptMetrics(a).estimatedSpeakingSec
      );
    }
    if (effectiveSort === 'opened-desc') {
      return String(b.lastOpenedAt || b.updatedAt).localeCompare(
        String(a.lastOpenedAt || a.updatedAt)
      );
    }
    return String(b.updatedAt).localeCompare(String(a.updatedAt));
  });

  return list;
}

// ---------------- Line Diff Utility for Version Comparison ----------------

export interface DiffLine {
  kind: 'same' | 'added' | 'removed';
  text: string;
}

export function computeLineDiff(beforeText: string, afterText: string): DiffLine[] {
  const beforeLines = String(beforeText || '').split('\n');
  const afterLines = String(afterText || '').split('\n');

  const n = beforeLines.length;
  const m = afterLines.length;
  // Guard memory on huge scripts
  if (n * m > 80_000) {
    return [
      ...beforeLines.map((text) => ({ kind: 'removed' as const, text })),
      ...afterLines.map((text) => ({ kind: 'added' as const, text })),
    ];
  }

  const dp: number[][] = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (beforeLines[i] === afterLines[j]) {
        dp[i][j] = dp[i + 1][j + 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (beforeLines[i] === afterLines[j]) {
      out.push({ kind: 'same', text: beforeLines[i] });
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ kind: 'removed', text: beforeLines[i] });
      i += 1;
    } else {
      out.push({ kind: 'added', text: afterLines[j] });
      j += 1;
    }
  }
  while (i < n) {
    out.push({ kind: 'removed', text: beforeLines[i] });
    i += 1;
  }
  while (j < m) {
    out.push({ kind: 'added', text: afterLines[j] });
    j += 1;
  }
  return out;
}

export function formatSnapshotAsComparableText(snapshot: ScriptVersionSnapshot): string {
  if (Array.isArray(snapshot.sections) && snapshot.sections.length > 0) {
    return [...snapshot.sections]
      .sort((a, b) => a.order - b.order)
      .map((s) => `## ${s.title}\n${s.content || ''}${s.dialogue ? `\n[Dialogue] ${s.dialogue}` : ''}`)
      .join('\n\n');
  }
  return [
    snapshot.hook ? `## Hook\n${snapshot.hook}` : '',
    snapshot.intro ? `## Introduction\n${snapshot.intro}` : '',
    snapshot.mainBody ? `## Main Content\n${snapshot.mainBody}` : '',
    snapshot.outro ? `## Outro / CTA\n${snapshot.outro}` : '',
  ]
    .filter(Boolean)
    .join('\n\n');
}

// ---------------- Safe Export Builders (TXT, JSON, Escaped Print HTML) ----------------

export interface ScriptExportOptions {
  selectedSectionIds?: string[]; // empty or undefined => all sections
  includeNarration: boolean;
  includeDialogue: boolean;
  includeOnScreenText: boolean;
  includeVisualAndCamera: boolean;
  includeProductionNotes: boolean;
  includeScenes: boolean;
  includeMetadata: boolean;
}

export const DEFAULT_SCRIPT_EXPORT_OPTIONS: ScriptExportOptions = {
  includeNarration: true,
  includeDialogue: true,
  includeOnScreenText: true,
  includeVisualAndCamera: true,
  includeProductionNotes: true,
  includeScenes: true,
  includeMetadata: true,
};

function selectExportSections(
  script: StudioScript,
  opts: ScriptExportOptions
): ScriptSection[] {
  const ordered = [...script.sections].sort((a, b) => a.order - b.order);
  if (opts.selectedSectionIds && opts.selectedSectionIds.length > 0) {
    const idSet = new Set(opts.selectedSectionIds);
    return ordered.filter((s) => idSet.has(s.id));
  }
  return ordered;
}

export function buildScriptTxtExport(
  script: StudioScript,
  opts: ScriptExportOptions = DEFAULT_SCRIPT_EXPORT_OPTIONS
): string {
  const metrics = computeScriptMetrics(script);
  const sections = selectExportSections(script, opts);
  const lines: string[] = [];

  lines.push(`=== ${script.title.toUpperCase()} ===`);
  if (opts.includeMetadata) {
    lines.push(
      `Format: ${script.scriptType} | Platform: ${script.platform} | Language: ${script.language} | Status: ${script.status}`
    );
    if (script.targetAudience) lines.push(`Audience: ${script.targetAudience}`);
    if (script.objective) lines.push(`Objective: ${script.objective}`);
    if (script.tone) lines.push(`Tone: ${script.tone}`);
    lines.push(
      `Word Count: ${metrics.wordCount} | Est. Speaking Time: ${formatDurationLabel(metrics.estimatedSpeakingSec)}`
    );
    if (script.tags.length > 0) lines.push(`Tags: ${script.tags.join(', ')}`);
    if (script.description) lines.push(`Summary: ${script.description}`);
  }
  lines.push('');

  for (const sec of sections) {
    lines.push(`----------------------------------------`);
    lines.push(`${sec.order}. ${sec.title.toUpperCase()} [${sec.type}]`);
    if (opts.includeNarration && sec.content?.trim()) {
      lines.push(`\n[NARRATION]\n${sec.content.trim()}`);
    }
    if (opts.includeDialogue && sec.dialogue?.trim()) {
      lines.push(`\n[DIALOGUE]\n${sec.dialogue.trim()}`);
    }
    if (opts.includeOnScreenText && sec.onScreenText?.trim()) {
      lines.push(`\n[ON-SCREEN TEXT]\n${sec.onScreenText.trim()}`);
    }
    if (opts.includeVisualAndCamera) {
      if (sec.visualDirections?.trim()) {
        lines.push(`\n[VISUAL DIRECTIONS]\n${sec.visualDirections.trim()}`);
      }
      if (sec.cameraNotes?.trim()) {
        lines.push(`[CAMERA] ${sec.cameraNotes.trim()}`);
      }
      if (sec.audioNotes?.trim()) {
        lines.push(`[AUDIO / MUSIC] ${sec.audioNotes.trim()}`);
      }
      if (sec.transition?.trim()) {
        lines.push(`[TRANSITION] ${sec.transition.trim()}`);
      }
    }
    if (opts.includeProductionNotes && sec.productionNotes?.trim()) {
      lines.push(`[PRODUCTION NOTE] ${sec.productionNotes.trim()}`);
    }
    lines.push('');
  }

  if (opts.includeProductionNotes && (script.cta?.trim() || script.productionNotes?.trim())) {
    lines.push(`========================================`);
    if (script.cta?.trim()) lines.push(`PRIMARY CTA: ${script.cta.trim()}`);
    if (script.productionNotes?.trim()) {
      lines.push(`OVERALL PRODUCTION NOTES:\n${script.productionNotes.trim()}`);
    }
    lines.push('');
  }

  if (opts.includeScenes && script.scenes.length > 0) {
    lines.push(`========================================`);
    lines.push(
      `SCENE BREAKDOWN (${script.scenes.length} Scenes · Total ${formatDurationLabel(metrics.totalSceneDurationSec)})`
    );
    lines.push(`========================================`);
    for (const sc of [...script.scenes].sort((a, b) => a.order - b.order)) {
      lines.push(
        `\nScene ${sc.order}: ${sc.title} (${sc.durationSec}s${sc.shotType ? ` · ${sc.shotType}` : ''}${sc.productionStatus ? ` · ${sc.productionStatus}` : ''})`
      );
      if (sc.description?.trim()) lines.push(`  Description: ${sc.description.trim()}`);
      if (opts.includeNarration && sc.narration?.trim()) {
        lines.push(`  Narration: ${sc.narration.trim()}`);
      }
      if (opts.includeDialogue && sc.dialogue?.trim()) {
        lines.push(`  Dialogue: ${sc.dialogue.trim()}`);
      }
      if (opts.includeVisualAndCamera && sc.visualDescription?.trim()) {
        lines.push(`  Visuals: ${sc.visualDescription.trim()}`);
      }
      if (opts.includeVisualAndCamera && sc.cameraInstructions?.trim()) {
        lines.push(`  Camera: ${sc.cameraInstructions.trim()}`);
      }
      if (opts.includeOnScreenText && sc.captionText?.trim()) {
        lines.push(`  On-Screen Text: ${sc.captionText.trim()}`);
      }
      if (opts.includeVisualAndCamera && sc.audioNotes?.trim()) {
        lines.push(`  Audio: ${sc.audioNotes.trim()}`);
      }
      if (opts.includeVisualAndCamera && sc.transition?.trim()) {
        lines.push(`  Transition: ${sc.transition.trim()}`);
      }
      if (opts.includeProductionNotes && sc.notes?.trim()) {
        lines.push(`  Notes: ${sc.notes.trim()}`);
      }
    }
  }

  return lines.join('\n').trim() + '\n';
}

export function buildScriptJsonExport(
  script: StudioScript,
  opts: ScriptExportOptions = DEFAULT_SCRIPT_EXPORT_OPTIONS
): string {
  const metrics = computeScriptMetrics(script);
  const sections = selectExportSections(script, opts).map((sec) => ({
    order: sec.order,
    type: sec.type,
    title: sec.title,
    ...(opts.includeNarration ? { narration: sec.content } : {}),
    ...(opts.includeDialogue && sec.dialogue ? { dialogue: sec.dialogue } : {}),
    ...(opts.includeOnScreenText && sec.onScreenText
      ? { onScreenText: sec.onScreenText }
      : {}),
    ...(opts.includeVisualAndCamera
      ? {
          visualDirections: sec.visualDirections || '',
          cameraNotes: sec.cameraNotes || '',
          audioNotes: sec.audioNotes || '',
          transition: sec.transition || '',
        }
      : {}),
    ...(opts.includeProductionNotes && sec.productionNotes
      ? { productionNotes: sec.productionNotes }
      : {}),
    estimatedSec: sec.estimatedSec,
  }));

  const payload = {
    exportedAt: new Date().toISOString(),
    exportFormat: 'creatorflow-script-v1',
    title: script.title,
    ...(opts.includeMetadata
      ? {
          metadata: {
            description: script.description,
            scriptType: script.scriptType,
            platform: script.platform,
            language: script.language,
            targetAudience: script.targetAudience,
            tone: script.tone,
            objective: script.objective,
            status: script.status,
            tags: script.tags,
            wordCount: metrics.wordCount,
            estimatedSpeakingSec: metrics.estimatedSpeakingSec,
            totalSceneDurationSec: metrics.totalSceneDurationSec,
          },
        }
      : {}),
    sections,
    ...(opts.includeProductionNotes
      ? { cta: script.cta, productionNotes: script.productionNotes }
      : {}),
    ...(opts.includeScenes
      ? {
          scenes: [...script.scenes]
            .sort((a, b) => a.order - b.order)
            .map((sc) => ({
              order: sc.order,
              title: sc.title,
              durationSec: sc.durationSec,
              shotType: sc.shotType || '',
              productionStatus: sc.productionStatus || 'planned',
              ...(opts.includeNarration ? { narration: sc.narration } : {}),
              ...(opts.includeDialogue ? { dialogue: sc.dialogue || '' } : {}),
              ...(opts.includeVisualAndCamera
                ? {
                    visualDescription: sc.visualDescription,
                    cameraInstructions: sc.cameraInstructions || '',
                    audioNotes: sc.audioNotes || '',
                    transition: sc.transition || '',
                  }
                : {}),
              ...(opts.includeOnScreenText ? { onScreenText: sc.captionText } : {}),
              ...(opts.includeProductionNotes ? { notes: sc.notes } : {}),
            })),
        }
      : {}),
  };

  return JSON.stringify(payload, null, 2);
}

export function escapeHtmlText(raw: string): string {
  return String(raw || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Generates a strictly HTML-escaped print-ready document suitable for
 * browser Print / Save as PDF via an isolated print iframe.
 */
export function buildEscapedPrintableHtml(
  script: StudioScript,
  opts: ScriptExportOptions = DEFAULT_SCRIPT_EXPORT_OPTIONS
): string {
  const dir = script.language === 'Arabic' ? 'rtl' : 'ltr';
  const metrics = computeScriptMetrics(script);
  const sections = selectExportSections(script, opts);

  const sectionBlocks = sections
    .map((sec) => {
      const parts: string[] = [];
      if (opts.includeNarration && sec.content?.trim()) {
        parts.push(
          `<div class="block"><div class="label">Narration</div><div class="body">${escapeHtmlText(sec.content.trim())}</div></div>`
        );
      }
      if (opts.includeDialogue && sec.dialogue?.trim()) {
        parts.push(
          `<div class="block"><div class="label">Dialogue</div><div class="body">${escapeHtmlText(sec.dialogue.trim())}</div></div>`
        );
      }
      if (opts.includeOnScreenText && sec.onScreenText?.trim()) {
        parts.push(
          `<div class="meta-line"><strong>On-Screen Text:</strong> ${escapeHtmlText(sec.onScreenText.trim())}</div>`
        );
      }
      if (opts.includeVisualAndCamera) {
        if (sec.visualDirections?.trim()) {
          parts.push(
            `<div class="meta-line"><strong>Visual Directions:</strong> ${escapeHtmlText(sec.visualDirections.trim())}</div>`
          );
        }
        if (sec.cameraNotes?.trim()) {
          parts.push(
            `<div class="meta-line"><strong>Camera:</strong> ${escapeHtmlText(sec.cameraNotes.trim())}</div>`
          );
        }
        if (sec.audioNotes?.trim()) {
          parts.push(
            `<div class="meta-line"><strong>Audio / Music:</strong> ${escapeHtmlText(sec.audioNotes.trim())}</div>`
          );
        }
        if (sec.transition?.trim()) {
          parts.push(
            `<div class="meta-line"><strong>Transition:</strong> ${escapeHtmlText(sec.transition.trim())}</div>`
          );
        }
      }
      if (opts.includeProductionNotes && sec.productionNotes?.trim()) {
        parts.push(
          `<div class="meta-line"><strong>Production Notes:</strong> ${escapeHtmlText(sec.productionNotes.trim())}</div>`
        );
      }
      return `<section class="section-card">
        <div class="section-header">
          <h2>${sec.order}. ${escapeHtmlText(sec.title)}</h2>
          <span class="pill">${escapeHtmlText(sec.type)}</span>
        </div>
        ${parts.join('')}
      </section>`;
    })
    .join('\n');

  const scenesBlock =
    opts.includeScenes && script.scenes.length > 0
      ? `<div class="page-break"></div>
        <h2 class="heading">Scene Breakdown (${script.scenes.length} Scenes · ${escapeHtmlText(formatDurationLabel(metrics.totalSceneDurationSec))})</h2>
        <table>
          <thead>
            <tr>
              <th>#</th>
              <th>Scene & Shot</th>
              <th>Narration / Dialogue</th>
              <th>Visual & On-Screen</th>
              <th>Dur.</th>
            </tr>
          </thead>
          <tbody>
            ${[...script.scenes]
              .sort((a, b) => a.order - b.order)
              .map(
                (sc) => `<tr>
                  <td>${sc.order}</td>
                  <td><strong>${escapeHtmlText(sc.title)}</strong><div class="sub">${escapeHtmlText(sc.shotType || 'Medium')} · ${escapeHtmlText(sc.transition || 'Cut')}</div></td>
                  <td class="pre">${escapeHtmlText([opts.includeNarration ? sc.narration : '', opts.includeDialogue ? sc.dialogue : ''].filter(Boolean).join('\n'))}</td>
                  <td class="pre">${escapeHtmlText([opts.includeVisualAndCamera ? sc.visualDescription : '', opts.includeOnScreenText && sc.captionText ? `Text: ${sc.captionText}` : ''].filter(Boolean).join('\n'))}</td>
                  <td>${sc.durationSec}s</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '';

  return `<!DOCTYPE html>
<html lang="${script.language === 'Arabic' ? 'ar' : 'en'}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlText(script.title)} — Script Export</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; margin: 32px; line-height: 1.6; }
    h1 { margin: 0 0 8px 0; font-size: 24px; }
    .meta { color: #475569; font-size: 13px; margin-bottom: 20px; border-bottom: 1px solid #cbd5e1; padding-bottom: 12px; }
    .section-card { border: 1px solid #e2e8f0; border-radius: 8px; padding: 16px; margin-bottom: 14px; break-inside: avoid; }
    .section-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .section-header h2 { margin: 0; font-size: 16px; }
    .pill { font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; background: #f1f5f9; padding: 2px 8px; border-radius: 4px; color: #334155; }
    .label { font-size: 11px; font-weight: 700; text-transform: uppercase; color: #64748b; margin-top: 8px; }
    .body { white-space: pre-wrap; font-size: 14px; margin-top: 2px; }
    .meta-line { font-size: 12.5px; color: #334155; margin-top: 6px; }
    .heading { font-size: 18px; margin-top: 24px; margin-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
    th, td { border: 1px solid #cbd5e1; padding: 8px; vertical-align: top; text-align: ${dir === 'rtl' ? 'right' : 'left'}; }
    th { background: #f8fafc; font-weight: 600; }
    .sub { font-size: 11px; color: #64748b; margin-top: 2px; }
    .pre { white-space: pre-wrap; }
    .page-break { page-break-before: always; }
  </style>
</head>
<body>
  <h1>${escapeHtmlText(script.title)}</h1>
  ${
    opts.includeMetadata
      ? `<div class="meta">
          <div><strong>Format:</strong> ${escapeHtmlText(script.scriptType)} &nbsp;|&nbsp; <strong>Platform:</strong> ${escapeHtmlText(script.platform)} &nbsp;|&nbsp; <strong>Language:</strong> ${escapeHtmlText(script.language)} &nbsp;|&nbsp; <strong>Words:</strong> ${metrics.wordCount} (~${escapeHtmlText(formatDurationLabel(metrics.estimatedSpeakingSec))})</div>
          ${script.targetAudience ? `<div><strong>Audience:</strong> ${escapeHtmlText(script.targetAudience)}</div>` : ''}
          ${script.objective ? `<div><strong>Objective:</strong> ${escapeHtmlText(script.objective)}</div>` : ''}
          ${script.description ? `<div>${escapeHtmlText(script.description)}</div>` : ''}
        </div>`
      : ''
  }
  ${sectionBlocks}
  ${
    opts.includeProductionNotes && (script.cta?.trim() || script.productionNotes?.trim())
      ? `<section class="section-card">
          <div class="section-header"><h2>Production & CTA Summary</h2></div>
          ${script.cta?.trim() ? `<div class="meta-line"><strong>Primary CTA:</strong> ${escapeHtmlText(script.cta.trim())}</div>` : ''}
          ${script.productionNotes?.trim() ? `<div class="block"><div class="label">Production Notes</div><div class="body">${escapeHtmlText(script.productionNotes.trim())}</div></div>` : ''}
        </section>`
      : ''
  }
  ${scenesBlock}
</body>
</html>`;
}
