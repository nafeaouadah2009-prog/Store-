import type {
  AspectRatioOption,
  ContentLanguage,
  ContentPlatform,
  MediaAsset,
  ProductionChecklistCategory,
  Project,
  ShotListType,
  StudioScript,
  VideoFormatType,
  VideoFrameRatePreference,
  VideoProductionMethod,
  VideoProductionProject,
  VideoProductionTask,
  VideoProductionTemplate,
  VideoProjectStatus,
  VideoQualityCheckReport,
  VideoQualityIssue,
  VideoResolutionPreference,
  VideoScene,
  VideoShotItem,
  VisualPromptEntry,
  VoiceoverSegment,
} from '../types/creatorflow';
import { escapeHtmlText } from './scriptStudioUtils';

export const VIDEO_FORMAT_TYPES: VideoFormatType[] = [
  'Short-form Vertical',
  'YouTube Shorts',
  'Reels',
  'TikTok',
  'Long-form YouTube',
  'Explainer',
  'Documentary',
  'Faceless Video',
  'Tutorial',
  'Promotional Video',
  'Interview',
  'Podcast Video',
  'Custom',
];

export const VIDEO_RESOLUTIONS: VideoResolutionPreference[] = [
  '720p HD',
  '1080p Full HD',
  '1440p QHD',
  '4K UHD',
];

export const VIDEO_FRAME_RATES: VideoFrameRatePreference[] = [
  '24fps',
  '25fps',
  '30fps',
  '60fps',
];

export const VIDEO_PRODUCTION_METHODS: VideoProductionMethod[] = [
  'Live Camera',
  'Screen Recording',
  'Faceless / Stock & Motion',
  'Hybrid',
  'Animation / Slides',
  'Podcast / Multi-Cam',
];

export const SHOT_LIST_TYPES: ShotListType[] = [
  'Wide Shot',
  'Medium Shot',
  'Close-Up',
  'Extreme Close-Up',
  'Establishing Shot',
  'Over-the-Shoulder',
  'POV',
  'Tracking Shot',
  'Custom',
];

export const CHECKLIST_CATEGORIES: Array<{
  id: ProductionChecklistCategory;
  label: string;
}> = [
  { id: 'pre-production', label: 'Pre-Production' },
  { id: 'script', label: 'Script' },
  { id: 'storyboard', label: 'Storyboard' },
  { id: 'shot-planning', label: 'Shot Planning' },
  { id: 'media-preparation', label: 'Media Preparation' },
  { id: 'filming', label: 'Filming' },
  { id: 'recording', label: 'Recording' },
  { id: 'editing', label: 'Editing' },
  { id: 'audio', label: 'Audio' },
  { id: 'design', label: 'Design' },
  { id: 'review', label: 'Review' },
  { id: 'export', label: 'Export' },
];

export const VIDEO_PROJECT_STATUSES: Array<{
  id: VideoProjectStatus;
  label: string;
  badgeClass: string;
}> = [
  { id: 'draft', label: 'Draft', badgeClass: 'border-slate-500/35 bg-slate-500/15 text-slate-700 dark:text-slate-200' },
  { id: 'in-production', label: 'In Production', badgeClass: 'border-cyan-500/35 bg-cyan-500/15 text-cyan-800 dark:text-cyan-200' },
  { id: 'ready-for-review', label: 'Ready for Review', badgeClass: 'border-amber-500/35 bg-amber-500/15 text-amber-800 dark:text-amber-200' },
  { id: 'completed', label: 'Completed', badgeClass: 'border-emerald-500/35 bg-emerald-500/15 text-emerald-800 dark:text-emerald-200' },
  { id: 'archived', label: 'Archived', badgeClass: 'border-zinc-500/35 bg-zinc-500/15 text-zinc-700 dark:text-zinc-300' },
];

export const VIDEO_QUALITY_HONEST_DISCLAIMER =
  'This quality check evaluates your written production plan, storyboard scenes, shot list, media attachments, checklist completion, and export preferences — it does not inspect an uploaded or externally rendered video file.';

export const VIDEO_SETUP_HONEST_NOTE =
  'Resolution, frame rate, and aspect ratio settings define your production plan and export specification. Server-side FFmpeg animatic renders honor your aspect ratio and scene timing within server caps; full 4K/60fps raw camera finishing happens in your external NLE.';

export const TIMELINE_HONEST_NOTE =
  'CreatorFlow Timeline is a visual production & timing planner with interactive storyboard preview playback and server-side FFmpeg animatic export. It does not perform frame-accurate raw camera video compositing or audio waveform mixing.';

export const VISUAL_PROMPT_HONEST_NOTE =
  'Visual Prompt Studio crafts structured, copy-ready text prompts and creative reference briefs for external image/video tools. It does not generate AI images or video files inside this panel.';

export const VOICEOVER_HONEST_NOTE =
  'Voiceover & Audio Planning prepares spoken narration scripts, speaker labels, WPM timing estimates, and recording checklists. CreatorFlow does not synthesize AI voice audio files.';

export function createVideoEntityId(prefix = 'vid'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

export function formatVideoDuration(totalSec: number): string {
  const safe = Math.max(0, Math.round(Number(totalSec) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function estimateNarrationSeconds(text: string, language: ContentLanguage = 'English'): number {
  const words = String(text || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
  if (words === 0) return 0;
  const wpm = language === 'Arabic' ? 115 : 135;
  return Math.max(2, Math.round((words / wpm) * 60));
}

export function getTotalScenesDuration(scenes: VideoScene[]): number {
  return scenes.reduce((sum, s) => sum + Math.max(1, Number(s.durationSec) || 0), 0);
}

export function computeSceneCompleteness(scene: VideoScene): {
  percent: number;
  missingFields: string[];
} {
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Title', ok: Boolean(scene.title?.trim()) },
    { label: 'Narration', ok: Boolean(scene.narration?.trim()) },
    { label: 'Visual Description', ok: Boolean(scene.visualDescription?.trim()) },
    { label: 'On-Screen Text', ok: Boolean(scene.captionText?.trim()) },
    { label: 'Camera / Shot', ok: Boolean(scene.shotType || scene.cameraInstructions?.trim() || scene.cameraAngle?.trim()) },
    { label: 'Transition', ok: Boolean(scene.transition?.trim()) },
    {
      label: 'Media Linked',
      ok: Boolean(
        scene.assignedAssetId ||
          scene.associatedImageId ||
          scene.associatedVideoId ||
          (scene.mediaAssetIds && scene.mediaAssetIds.length > 0)
      ),
    },
  ];
  const passed = checks.filter((c) => c.ok).length;
  return {
    percent: Math.round((passed / checks.length) * 100),
    missingFields: checks.filter((c) => !c.ok).map((c) => c.label),
  };
}

export function computeVideoProductionProgress(project: VideoProductionProject): {
  overallPercent: number;
  scenesReady: number;
  totalScenes: number;
  shotsCompleted: number;
  totalShots: number;
  tasksCompleted: number;
  totalTasks: number;
  totalDurationSec: number;
} {
  const totalScenes = project.scenes.length;
  const scenesReady = project.scenes.filter(
    (s) => s.productionStatus === 'ready' || s.productionStatus === 'filmed' || computeSceneCompleteness(s).percent >= 75
  ).length;
  const totalShots = project.shots.length;
  const shotsCompleted = project.shots.filter(
    (s) => s.status === 'filmed' || s.status === 'approved'
  ).length;
  const totalTasks = project.checklistTasks.length;
  const tasksCompleted = project.checklistTasks.filter((t) => t.completed).length;

  const sceneScore = totalScenes > 0 ? (scenesReady / totalScenes) * 40 : 0;
  const taskScore = totalTasks > 0 ? (tasksCompleted / totalTasks) * 40 : 0;
  const setupScore =
    project.title.trim() && project.aspectRatio && project.resolutionPreference ? 10 : 0;
  const shotOrVoiceScore =
    totalShots > 0
      ? (shotsCompleted / totalShots) * 10
      : project.voiceoverSegments.length > 0
      ? 5
      : 0;

  return {
    overallPercent: Math.min(100, Math.round(sceneScore + taskScore + setupScore + shotOrVoiceScore)),
    scenesReady,
    totalScenes,
    shotsCompleted,
    totalShots,
    tasksCompleted,
    totalTasks,
    totalDurationSec: getTotalScenesDuration(project.scenes),
  };
}

export function computeVideoMediaAudit(
  project: VideoProductionProject,
  allMediaAssets: MediaAsset[]
): {
  attachedAssetIds: string[];
  scenesMissingMedia: VideoScene[];
  missingRequiredItems: VideoProductionProject['requiredMediaItems'];
  unusedProjectAssets: MediaAsset[];
  unusedLibraryAssets: MediaAsset[];
} {
  const sceneUsedIds = new Set<string>();
  const shotUsedIds = new Set<string>();

  for (const scene of project.scenes) {
    if (scene.assignedAssetId) sceneUsedIds.add(scene.assignedAssetId);
    if (scene.associatedImageId) sceneUsedIds.add(scene.associatedImageId);
    if (scene.associatedVideoId) sceneUsedIds.add(scene.associatedVideoId);
    for (const id of scene.mediaAssetIds || []) {
      if (id) sceneUsedIds.add(id);
    }
  }
  for (const shot of project.shots) {
    for (const id of shot.mediaAssetIds || []) {
      if (id) shotUsedIds.add(id);
    }
  }

  const allAttachedSet = new Set<string>([
    ...project.projectMediaAssetIds,
    ...sceneUsedIds,
    ...shotUsedIds,
  ]);
  for (const req of project.requiredMediaItems) {
    if (req.fulfilledAssetId) allAttachedSet.add(req.fulfilledAssetId);
  }

  const scenesMissingMedia = project.scenes.filter(
    (s) =>
      !s.assignedAssetId &&
      !s.associatedImageId &&
      !s.associatedVideoId &&
      (!s.mediaAssetIds || s.mediaAssetIds.length === 0)
  );

  const missingRequiredItems = project.requiredMediaItems.filter((item) => !item.fulfilledAssetId);

  const unusedProjectAssets = allMediaAssets.filter(
    (asset) =>
      project.projectMediaAssetIds.includes(asset.id) &&
      !sceneUsedIds.has(asset.id) &&
      !shotUsedIds.has(asset.id)
  );

  const unusedLibraryAssets = allMediaAssets.filter((asset) => !allAttachedSet.has(asset.id));

  return {
    attachedAssetIds: Array.from(allAttachedSet),
    scenesMissingMedia,
    missingRequiredItems,
    unusedProjectAssets,
    unusedLibraryAssets,
  };
}

export function generateDefaultRecordingChecklist(): Array<{
  id: string;
  text: string;
  completed: boolean;
}> {
  return [
    { id: createVideoEntityId('rec'), text: 'Check microphone gain, pop filter, and room noise floor', completed: false },
    { id: createVideoEntityId('rec'), text: 'Record 5 seconds of clean room tone before narration', completed: false },
    { id: createVideoEntityId('rec'), text: 'Read opening hook with 2 pacing variations (energetic & calm)', completed: false },
    { id: createVideoEntityId('rec'), text: 'Verify pronunciation of names, brands, and technical terms', completed: false },
    { id: createVideoEntityId('rec'), text: 'Export clean WAV/MP3 take and back up to Media Library', completed: false },
  ];
}

export function generateDefaultProductionTasks(): VideoProductionTask[] {
  return [
    { id: createVideoEntityId('task'), title: 'Confirm video concept, hook, and audience promise', category: 'pre-production', priority: 'high', completed: false },
    { id: createVideoEntityId('task'), title: 'Finalize spoken script and CTA wording', category: 'script', priority: 'high', completed: false },
    { id: createVideoEntityId('task'), title: 'Complete visual descriptions and durations for every scene', category: 'storyboard', priority: 'high', completed: false },
    { id: createVideoEntityId('task'), title: 'Prepare shot list and verify lighting & framing setup', category: 'shot-planning', priority: 'medium', completed: false },
    { id: createVideoEntityId('task'), title: 'Collect B-roll, screen captures, and graphic overlays', category: 'media-preparation', priority: 'medium', completed: false },
    { id: createVideoEntityId('task'), title: 'Record primary camera / voiceover tracks', category: 'recording', priority: 'high', completed: false },
    { id: createVideoEntityId('task'), title: 'Assemble rough cut, captions, and pacing transitions', category: 'editing', priority: 'medium', completed: false },
    { id: createVideoEntityId('task'), title: 'Balance narration loudness, music bed, and SFX levels', category: 'audio', priority: 'medium', completed: false },
    { id: createVideoEntityId('task'), title: 'Review captions, safe margins, and final export specs', category: 'review', priority: 'high', completed: false },
    { id: createVideoEntityId('task'), title: 'Export final deliverables and archive project manifest', category: 'export', priority: 'medium', completed: false },
  ];
}

export const INITIAL_VIDEO_TEMPLATES: VideoProductionTemplate[] = [
  {
    id: 'vtmpl-youtube-long',
    name: 'Long-Form YouTube Deep Dive',
    category: 'Long-form YouTube',
    description: 'Structured 16:9 YouTube episode with cold open hook, context bridge, 3 core chapters, proof, and end-screen CTA.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Hybrid',
    visualStyle: 'Clean studio A-roll + crisp UI/B-roll overlays',
    editingStyle: 'Rhythmic J-cuts with chapter lower-thirds',
    language: 'English',
    estimatedDurationSec: 420,
    isBuiltIn: true,
    tags: ['youtube', 'long-form', 'chapters'],
    sceneBlueprints: [
      { order: 1, title: 'Cold Open Hook', narration: 'State the high-stakes problem and promise the exact transformation viewers will see.', visualDescription: 'Medium close-up A-roll with quick preview montage of the final outcome.', durationSec: 18, notes: 'Cut fast in first 5s', captionText: 'The exact system in 7 minutes', shotType: 'Medium', cameraAngle: 'Eye-level', cameraMovement: 'Slow push-in', lightingNotes: 'Soft key 45 deg + cyan rim', transition: 'J-Cut', productionStatus: 'draft', groupLabel: 'Act 1: Hook' },
      { order: 2, title: 'Context & Roadmap', narration: 'Briefly frame why common approaches fail and preview the 3 steps ahead.', visualDescription: 'Clean graphic roadmap overlay beside host frame.', durationSec: 25, notes: 'Keep under 30s', captionText: '3 steps you can reuse today', shotType: 'Talking Head', cameraAngle: 'Eye-level', cameraMovement: 'Static', lightingNotes: 'Balanced studio fill', transition: 'Cut', productionStatus: 'draft', groupLabel: 'Act 1: Hook' },
      { order: 3, title: 'Step 1 — Core Framework', narration: 'Walk through the first foundational shift with a tangible example.', visualDescription: 'Screen recording or tabletop demonstration with callout highlights.', durationSec: 90, notes: 'Zoom into key UI areas', captionText: 'Step 1: Build the foundation', shotType: 'Screen Recording', cameraAngle: 'Direct capture', cameraMovement: 'Zoom highlights', lightingNotes: 'High-contrast UI', transition: 'Cross Dissolve', productionStatus: 'draft', groupLabel: 'Act 2: Core' },
      { order: 4, title: 'Step 2 — Execution & Proof', narration: 'Demonstrate the real workflow live and show before/after impact.', visualDescription: 'Split-screen comparison and close-up B-roll.', durationSec: 95, notes: 'Add subtle whoosh SFX on reveal', captionText: 'Before vs. After', shotType: 'B-Roll', cameraAngle: 'High angle desk', cameraMovement: 'Gentle slider', lightingNotes: 'Practical desk lamp + key', transition: 'Match Cut', productionStatus: 'draft', groupLabel: 'Act 2: Core' },
      { order: 5, title: 'Recap & Next-Video CTA', narration: 'Summarize the single takeaway and point viewers to the logical next video.', visualDescription: 'Host returns on camera with clean end-screen safe area.', durationSec: 32, notes: 'Leave bottom-right clear for end cards', captionText: 'Watch the workflow template next', shotType: 'Medium', cameraAngle: 'Eye-level', cameraMovement: 'Static', lightingNotes: 'Match Scene 1', transition: 'Fade', productionStatus: 'draft', groupLabel: 'Act 3: Close' },
    ],
    shotBlueprints: [
      { shotNumber: 1, description: 'Host studio A-roll intro & transitions', shotType: 'Medium Shot', cameraAngle: 'Eye-level', cameraMovement: 'Static / Tripod', framing: 'Rule of thirds, headroom clean', subject: 'Creator host', environment: 'Home studio desk', lighting: 'Softbox key + subtle accent rim', visualReferences: 'Clean modern tech studio', durationSec: 45, requiredMedia: 'A-roll camera recording', mediaAssetIds: [], productionNotes: 'Check audio peaks at -12dB', status: 'planned' },
      { shotNumber: 2, description: 'Close-up workflow demonstration / screen walkthrough', shotType: 'Close-Up', cameraAngle: 'Top-down / Direct', cameraMovement: 'Static', framing: 'Centered workspace', subject: 'Product / Interface', environment: 'Desktop / Screen', lighting: 'Even glare-free illumination', visualReferences: 'Crisp tutorial callouts', durationSec: 60, requiredMedia: '1080p screen capture', mediaAssetIds: [], productionNotes: 'Hide notifications before recording', status: 'planned' },
    ],
    checklistBlueprints: [
      { title: 'Lock cold open hook and chapter timestamps', category: 'script', priority: 'high', completed: false },
      { title: 'Record studio A-roll and screen capture walkthrough', category: 'filming', priority: 'high', completed: false },
      { title: 'Design high-contrast thumbnail + chapter lower thirds', category: 'design', priority: 'medium', completed: false },
      { title: 'Check loudness (-14 LUFS) and end-screen safe zone', category: 'export', priority: 'medium', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-shorts-reels',
    name: '60s Vertical Short / Reel / TikTok',
    category: 'Short-form Vertical',
    description: 'High-retention 9:16 vertical structure built around a 3-second visual hook, 3 fast value beats, and crisp loop/CTA.',
    platform: 'TikTok',
    aspectRatio: '9:16',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Live Camera',
    visualStyle: 'Bold mobile captions + tight framing',
    editingStyle: 'Fast cuts every 3–5 seconds',
    language: 'English',
    estimatedDurationSec: 52,
    isBuiltIn: true,
    tags: ['vertical', 'reels', 'tiktok', 'shorts'],
    sceneBlueprints: [
      { order: 1, title: 'Pattern-Interrupt Hook (0–4s)', narration: 'Most creators waste 3 hours doing this the hard way — try this 30-second fix instead.', visualDescription: 'Tight medium close-up with immediate visual prop or before/after card.', durationSec: 5, notes: 'Keep captions inside center safe zone', captionText: 'Stop doing this the hard way', shotType: 'Close-Up', cameraAngle: 'Eye-level', cameraMovement: 'Handheld subtle', lightingNotes: 'Bright window key', transition: 'Cut', productionStatus: 'draft', groupLabel: 'Hook' },
      { order: 2, title: 'Beat 1 — The Mistake', narration: 'Show the exact bottleneck everyone hits first.', visualDescription: 'Quick B-roll insert illustrating the friction point.', durationSec: 12, notes: 'Add subtle pop SFX', captionText: 'Mistake #1: Scattered workflow', shotType: 'B-Roll', cameraAngle: 'Over-the-shoulder', cameraMovement: 'Quick pan', lightingNotes: 'Natural daylight', transition: 'Whip Pan', productionStatus: 'draft', groupLabel: 'Value' },
      { order: 3, title: 'Beat 2 — The Better Workflow', narration: 'Demonstrate the cleaner 2-step system in real time.', visualDescription: 'Split vertical screen showing live demo on top, reaction below.', durationSec: 22, notes: 'Keep pacing tight', captionText: 'Do this 2-step setup instead', shotType: 'Screen Recording', cameraAngle: 'Direct', cameraMovement: 'Zoom in', lightingNotes: 'Clean bright UI', transition: 'Cut', productionStatus: 'draft', groupLabel: 'Value' },
      { order: 4, title: 'Payoff & Save CTA', narration: 'Save this checklist before your next shoot and drop a comment if you want the template.', visualDescription: 'Host smiles directly into lens with clean visual summary.', durationSec: 13, notes: 'Avoid bottom 20% UI overlap', captionText: 'Save this for your next shoot', shotType: 'Medium', cameraAngle: 'Eye-level', cameraMovement: 'Static', lightingNotes: 'Match Beat 1', transition: 'Cut', productionStatus: 'draft', groupLabel: 'Close' },
    ],
    shotBlueprints: [
      { shotNumber: 1, description: 'Vertical talking-head hook & payoff', shotType: 'Close-Up', cameraAngle: 'Eye-level', cameraMovement: 'Tripod vertical mount', framing: 'Center-safe 9:16', subject: 'Creator', environment: 'Clean vertical background', lighting: 'Soft frontal ring/key', visualReferences: 'Crisp short-form framing', durationSec: 18, requiredMedia: 'Vertical 9:16 A-roll', mediaAssetIds: [], productionNotes: 'Keep eyes in upper third', status: 'planned' },
    ],
    checklistBlueprints: [
      { title: 'Verify 9:16 caption safe margins (avoid TikTok/Reels HUD)', category: 'design', priority: 'high', completed: false },
      { title: 'Trim pauses and dead air in opening 3 seconds', category: 'editing', priority: 'high', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-product-demo',
    name: 'Product Demo & Launch Explainer',
    category: 'Promotional Video',
    description: 'Crisp 16:9 launch video moving from customer pain point to feature showcase, real use-case proof, and action CTA.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Screen Recording',
    visualStyle: 'Dark modern product UI + kinetic headlines',
    editingStyle: 'Smooth motion zooms and clean dissolves',
    language: 'English',
    estimatedDurationSec: 90,
    isBuiltIn: true,
    tags: ['product', 'demo', 'launch'],
    sceneBlueprints: [
      { order: 1, title: 'The Friction', narration: 'Show the real headache teams face today in one crisp sentence.', visualDescription: 'Minimal kinetic typography over dark slate canvas.', durationSec: 12, notes: 'Clean typographic entry', captionText: 'Too many tabs. Too little shipped.', shotType: 'Motion Graphic', transition: 'Cut', productionStatus: 'draft' },
      { order: 2, title: 'Product Reveal', narration: 'Introduce the product clearly and what makes it different.', visualDescription: 'Clean full-frame product hero reveal with subtle cursor zoom.', durationSec: 18, notes: 'Show real UI, not vague fluff', captionText: 'One workspace from idea to export', shotType: 'Screen Recording', transition: 'Cross Dissolve', productionStatus: 'draft' },
      { order: 3, title: 'Core Feature Walkthrough', narration: 'Demonstrate the 3 flagship capabilities in logical sequence.', visualDescription: 'Annotated 1080p screen capture with spotlight zooms.', durationSec: 42, notes: 'Pause 1s on key UI states', captionText: 'Plan · Script · Storyboard · Export', shotType: 'Screen Recording', transition: 'Match Cut', productionStatus: 'draft' },
      { order: 4, title: 'Call to Action', narration: 'Invite viewers to try it today with zero friction.', visualDescription: 'Clean brand lockup and clear URL/action card.', durationSec: 18, notes: 'Hold final card 4 seconds', captionText: 'Start building in minutes', shotType: 'Motion Graphic', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'Clean browser bookmarks and test demo dataset before capture', category: 'pre-production', priority: 'high', completed: false },
      { title: 'Record high-DPI screen captures at consistent 16:9 zoom', category: 'recording', priority: 'high', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-tutorial',
    name: 'Step-by-Step Creator Tutorial',
    category: 'Tutorial',
    description: 'Actionable walkthrough format with final result preview, prerequisites, numbered steps, troubleshooting tip, and recap.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Hybrid',
    visualStyle: 'Clear step badges + picture-in-picture host',
    editingStyle: 'Clean cuts with keyboard/step callouts',
    language: 'English',
    estimatedDurationSec: 240,
    isBuiltIn: true,
    tags: ['tutorial', 'education', 'walkthrough'],
    sceneBlueprints: [
      { order: 1, title: 'Final Result Preview', narration: 'Show exactly what viewers will build by the end of this tutorial.', visualDescription: 'Full-frame preview of finished result with concise badge.', durationSec: 15, notes: 'Prove value immediately', captionText: 'What we are building today', shotType: 'Screen Recording', transition: 'Cut', productionStatus: 'draft' },
      { order: 2, title: 'Setup & Prerequisites', narration: 'List the tools and starting state cleanly.', visualDescription: 'Checklist slide + quick studio host cut.', durationSec: 25, notes: 'Keep brisk', captionText: 'Before we start', shotType: 'Medium', transition: 'Cut', productionStatus: 'draft' },
      { order: 3, title: 'Guided Step-by-Step Build', narration: 'Walk through each step slowly enough to follow along.', visualDescription: 'Screen recording with magnified callouts on settings.', durationSec: 160, notes: 'Add chapter markers', captionText: 'Step-by-step walkthrough', shotType: 'Screen Recording', transition: 'Cross Dissolve', productionStatus: 'draft' },
      { order: 4, title: 'Common Pitfall & Summary', narration: 'Highlight one mistake to avoid and wrap with next steps.', visualDescription: 'Host full screen with summary card.', durationSec: 40, notes: 'Link resources in description', captionText: 'Avoid this common mistake', shotType: 'Talking Head', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'Prepare clean starter file and verify every step end-to-end', category: 'pre-production', priority: 'high', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-faceless-explainer',
    name: 'Faceless Documentary / Visual Explainer',
    category: 'Faceless Video',
    description: 'Voiceover-led visual essay combining stock B-roll, archival stills, motion graphics, and atmospheric pacing.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '24fps',
    productionMethod: 'Faceless / Stock & Motion',
    visualStyle: 'Editorial stills, slow Ken Burns motion, subtle grain',
    editingStyle: 'Cinematic L-cuts and ambient sound design',
    language: 'English',
    estimatedDurationSec: 300,
    isBuiltIn: true,
    tags: ['faceless', 'explainer', 'voiceover'],
    sceneBlueprints: [
      { order: 1, title: 'Atmospheric Opening Question', narration: 'Open with a compelling visual mystery or turning point.', visualDescription: 'Slow push-in on moody establishing B-roll with clean title card.', durationSec: 20, notes: 'Low ambient swell', captionText: 'How did this happen?', shotType: 'Wide', transition: 'Cross Dissolve', productionStatus: 'draft' },
      { order: 2, title: 'Act 1 — The Backstory', narration: 'Establish the key players, timeline, and stakes clearly.', visualDescription: 'Animated timeline card + licensed archival/stock clips.', durationSec: 90, notes: 'Verify media licenses', captionText: 'Chapter 1: The Origin', shotType: 'Motion Graphic', transition: 'L-Cut', productionStatus: 'draft' },
      { order: 3, title: 'Act 2 — The Turning Point', narration: 'Build tension into the pivotal decision or breakthrough.', visualDescription: 'Contrasting visual montage + highlighted quote graphic.', durationSec: 110, notes: 'Shift music mood gently', captionText: 'The Turning Point', shotType: 'B-Roll', transition: 'J-Cut', productionStatus: 'draft' },
      { order: 4, title: 'Resolution & Reflection', narration: 'Deliver the lasting lesson and prompt viewer discussion.', visualDescription: 'Calm wide establishing shot fading to end card.', durationSec: 80, notes: 'Let final note breathe', captionText: 'What do you think?', shotType: 'Wide', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'Verify commercial license for every stock clip and music track', category: 'media-preparation', priority: 'urgent', completed: false },
      { title: 'Record full voiceover before locking B-roll timing', category: 'recording', priority: 'high', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-arabic-short',
    name: 'فيديو قصير عمودي احترافي (ريلز / شورتس / تيك توك)',
    category: 'Reels',
    description: 'قالب إنتاج فيديو عمودي 9:16 باللغة العربية مع خطاف بصري سريع في أول 3 ثوانٍ وثلاث نقاط مركزة وخاتمة واضحة.',
    platform: 'Instagram',
    aspectRatio: '9:16',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Live Camera',
    visualStyle: 'إضاءة نظيفة مع نصوص عربية واضحة وسط الشاشة',
    editingStyle: 'انتقالات سريعة كل 3 إلى 5 ثوانٍ مع إيقاع مشوق',
    language: 'Arabic',
    estimatedDurationSec: 50,
    isBuiltIn: true,
    tags: ['عربي', 'ريلز', 'تيك-توك', 'عمودي'],
    sceneBlueprints: [
      { order: 1, title: 'الخطاف الافتتاحي (أول 3 ثوانٍ)', narration: 'أغلب صناع المحتوى يضيعون ساعات في هذه الخطوة — إليك الطريقة الأسرع.', visualDescription: 'لقطة قريبة للمقدم مع حركة بصرية سريعة وعنوان عريض واضح.', durationSec: 6, notes: 'تأكد من ترك هوامش آمنة للنص', captionText: 'وفّر ساعات في إنتاج فيديوهاتك', shotType: 'Close-Up', transition: 'Cut', productionStatus: 'draft', groupLabel: 'البداية' },
      { order: 2, title: 'المشكلة الشائعة', narration: 'اشرح السبب الذي يجعل التخطيط العشوائي يبطئ التصوير والمونتاج.', visualDescription: 'لقطة B-Roll لمكتب مزدحم أو ملاحظات مبعثرة.', durationSec: 14, notes: 'أضف مؤثراً صوتياً خفيفاً', captionText: 'المشكلة: غياب خطة المشاهد', shotType: 'B-Roll', transition: 'Cut', productionStatus: 'draft', groupLabel: 'المحتوى' },
      { order: 3, title: 'الحل العملي بخطوتين', narration: 'اعرض الخطوات العملية بوضوح على الشاشة مع مثال مباشر.', visualDescription: 'تسجيل شاشة عمودي منظم مع إبراز العناصر الأساسية.', durationSec: 20, notes: 'اجعل الخط كبيراً ومقروءاً على الجوال', captionText: 'خطة واضحة = تصوير أسرع', shotType: 'Screen Recording', transition: 'Match Cut', productionStatus: 'draft', groupLabel: 'المحتوى' },
      { order: 4, title: 'الخلاصة والدعوة للتفاعل', narration: 'احفظ هذا الفيديو لمرجعك القادم واكتب لي في التعليقات نوع محتواك.', visualDescription: 'عودة للمقدم بابتسامة وإطار واضح للخاتمة.', durationSec: 10, notes: 'تجنب أسفل الشاشة بسبب أزرار المنصة', captionText: 'احفظ الفيديو لمشروعك القادم', shotType: 'Medium', transition: 'Fade', productionStatus: 'draft', groupLabel: 'الخاتمة' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'مراجعة وضوح الخط العربي والهوامش الآمنة في 9:16', category: 'design', priority: 'high', completed: false },
      { title: 'تسجيل الصوت في غرفة هادئة ومراجعة الإيقاع', category: 'recording', priority: 'high', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-arabic-youtube',
    name: 'حلقة يوتيوب تعليمية متكاملة (عربي)',
    category: 'Long-form YouTube',
    description: 'قالب حلقة يوتيوب عربية 16:9 يبدأ بمقدمة جذابة ثم شرح منهجي وأمثلة عملية وملخص ختامي.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Hybrid',
    visualStyle: 'استوديو مرتب مع شرائح توضيحية عربية',
    editingStyle: 'انتقالات سلسة وفواصل فصول منظمة',
    language: 'Arabic',
    estimatedDurationSec: 360,
    isBuiltIn: true,
    tags: ['عربي', 'يوتيوب', 'تعليمي'],
    sceneBlueprints: [
      { order: 1, title: 'مقدمة مشوقة ووعد الحلقة', narration: 'ابدأ بالنتيجة النهائية التي سيحصل عليها المشاهد بنهاية هذا الفيديو.', visualDescription: 'لقطة متوسطة للمقدم مع عرض سريع للنتيجة النهائية.', durationSec: 20, notes: 'تجنب المقدمات الطويلة', captionText: 'دليلك العملي خطوة بخطوة', shotType: 'Medium', transition: 'J-Cut', productionStatus: 'draft' },
      { order: 2, title: 'المحور الأول — الأساسيات', narration: 'اشرح الفكرة المحورية بلغة بسيطة وأمثلة من واقع المشاهد.', visualDescription: 'مزيج بين لقطة المقدم ورسوم توضيحية مبسطة.', durationSec: 120, notes: 'أضف عناوين فصول واضحة', captionText: 'أولاً: بناء الأساس الصحيح', shotType: 'Motion Graphic', transition: 'Cut', productionStatus: 'draft' },
      { order: 3, title: 'المحور الثاني — التطبيق العملي', narration: 'طبّق الخطوات مباشرة على الشاشة ووضّح التفاصيل الدقيقة.', visualDescription: 'تسجيل شاشة عالي الدقة مع تكبير على النقاط المهمة.', durationSec: 160, notes: 'تأكد من وضوح الصوت أثناء الشرح', captionText: 'ثانياً: التطبيق المباشر', shotType: 'Screen Recording', transition: 'Cross Dissolve', productionStatus: 'draft' },
      { order: 4, title: 'الملخص والخطوة التالية', narration: 'لخّص أهم ثلاث نقاط ووجّه المشاهد للفيديو التالي في السلسلة.', visualDescription: 'لقطة ختامية مع مساحة مخصصة لشاشة النهاية.', durationSec: 60, notes: 'اترك مساحة لشاشات النهاية في يوتيوب', captionText: 'شاهد الحلقة التالية الآن', shotType: 'Talking Head', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'إعداد الصورة المصغرة والعنوان قبل التصوير', category: 'design', priority: 'high', completed: false },
      { title: 'تجهيز فواصل الفصول للوصف على يوتيوب', category: 'export', priority: 'medium', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-podcast-video',
    name: 'Video Podcast Episode & Clip Highlights',
    category: 'Podcast Video',
    description: 'Multi-cam 16:9 conversation structure with cold-open teaser clip, guest intro, thematic chapters, and clip markers.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '24fps',
    productionMethod: 'Podcast / Multi-Cam',
    visualStyle: 'Warm two-shot + isolated close-up angles',
    editingStyle: 'Clean camera switches on speaker turns',
    language: 'English',
    estimatedDurationSec: 600,
    isBuiltIn: true,
    tags: ['podcast', 'interview', 'multi-cam'],
    sceneBlueprints: [
      { order: 1, title: 'Cold-Open Teaser Clip', narration: 'Pull the most insightful 20-second quote from the episode to open strong.', visualDescription: 'Tight close-up of guest delivering key insight with clean captions.', durationSec: 20, notes: 'Reuse as vertical promo clip', captionText: 'The turning point nobody talks about', shotType: 'Close-Up', transition: 'Cut', productionStatus: 'draft' },
      { order: 2, title: 'Host Welcome & Guest Context', narration: 'Introduce the guest and why this conversation matters today.', visualDescription: 'Wide two-shot establishing both mics and studio warmth.', durationSec: 40, notes: 'Lower-third name title', captionText: 'Guest Introduction', shotType: 'Wide', transition: 'Cut', productionStatus: 'draft' },
      { order: 3, title: 'Core Discussion Chapters', narration: 'Guide through 3 structured pillars with clear follow-up prompts.', visualDescription: 'Alternating single camera angles with occasional two-shot.', durationSec: 480, notes: 'Drop clip markers during recording', captionText: 'Deep Dive Conversation', shotType: 'Medium', transition: 'Cut', productionStatus: 'draft' },
      { order: 4, title: 'Rapid-Fire Takeaway & Outro', narration: 'Ask one signature closing question and thank the guest.', visualDescription: 'Warm wide two-shot fade to show links.', durationSec: 60, notes: 'Verify guest handle spelling', captionText: 'Final Takeaway', shotType: 'Wide', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'Sync clap/timecode across all cameras and audio recorder', category: 'recording', priority: 'urgent', completed: false },
      { title: 'Record separate isolated mic tracks for host and guest', category: 'audio', priority: 'high', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-interview',
    name: 'Creator / Customer Case-Study Interview',
    category: 'Interview',
    description: 'Story-driven mini case study pairing interview soundbites with workplace B-roll and measurable workflow outcomes.',
    platform: 'LinkedIn',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '24fps',
    productionMethod: 'Live Camera',
    visualStyle: 'Natural depth of field + authentic B-roll',
    editingStyle: 'L-cut interview audio over documentary B-roll',
    language: 'English',
    estimatedDurationSec: 150,
    isBuiltIn: true,
    tags: ['interview', 'case-study', 'linkedin'],
    sceneBlueprints: [
      { order: 1, title: 'Who & Why', narration: 'Subject introduces their role and the core challenge they faced.', visualDescription: 'Off-axis interview framing with soft background bokeh.', durationSec: 25, notes: 'Include name & role lower third', captionText: 'Before the change', shotType: 'Medium', transition: 'L-Cut', productionStatus: 'draft' },
      { order: 2, title: 'The Turning Point', narration: 'Explain what prompted the switch and how onboarding felt.', visualDescription: 'Workplace B-roll layered cleanly over interview voice.', durationSec: 50, notes: 'Natural room ambiance under track', captionText: 'Making the switch', shotType: 'B-Roll', transition: 'Cross Dissolve', productionStatus: 'draft' },
      { order: 3, title: 'Real Workflow Results', narration: 'Share concrete day-to-day improvements observed by the team.', visualDescription: 'Close-up B-roll + clean callout card with verified quote.', durationSec: 55, notes: 'Only cite verified customer quotes', captionText: 'What changed day to day', shotType: 'Close-Up', transition: 'Cut', productionStatus: 'draft' },
      { order: 4, title: 'Closing Endorsement', narration: 'Final takeaway and gentle invitation to learn more.', visualDescription: 'Return to interviewee smiling + clean end card.', durationSec: 20, notes: 'Confirm signed media release', captionText: 'Learn more', shotType: 'Medium', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'Confirm written appearance & quote approval before publishing', category: 'pre-production', priority: 'urgent', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-explainer',
    name: '2-Minute Visual Concept Explainer',
    category: 'Explainer',
    description: 'Clear 16:9 visual breakdown for simplifying complex technical, business, or educational concepts.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Animation / Slides',
    visualStyle: 'Clean vector diagrams + minimal dark typography',
    editingStyle: 'Steady explanatory pacing with animated diagrams',
    language: 'English',
    estimatedDurationSec: 120,
    isBuiltIn: true,
    tags: ['explainer', 'slides', 'education'],
    sceneBlueprints: [
      { order: 1, title: 'The Big Question', narration: 'Pose the single concept viewers find confusing.', visualDescription: 'Clean animated question card with bold visual metaphor.', durationSec: 15, notes: 'Simple visual focal point', captionText: 'How does it actually work?', shotType: 'Motion Graphic', transition: 'Cut', productionStatus: 'draft' },
      { order: 2, title: 'Simple Mental Model', narration: 'Replace jargon with a memorable everyday analogy.', visualDescription: 'Step-by-step diagram build-up.', durationSec: 45, notes: 'Animate one element per sentence', captionText: 'Think of it like this', shotType: 'Motion Graphic', transition: 'Cross Dissolve', productionStatus: 'draft' },
      { order: 3, title: 'Real-World Application', narration: 'Show how the concept works in practice.', visualDescription: 'Clean annotated example slide.', durationSec: 45, notes: 'Keep text concise', captionText: 'In practice', shotType: 'Motion Graphic', transition: 'Cut', productionStatus: 'draft' },
      { order: 4, title: 'One-Line Takeaway', narration: 'Summarize the core insight cleanly.', visualDescription: 'Recap card with visual icon.', durationSec: 15, notes: 'Hold 3s for readability', captionText: 'Key takeaway', shotType: 'Motion Graphic', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-mini-doc',
    name: 'Mini Documentary / Behind-the-Scenes Story',
    category: 'Documentary',
    description: 'Narrative 4-act documentary arc designed for creator journeys, studio builds, or craft showcases.',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '4K UHD',
    frameRatePreference: '24fps',
    productionMethod: 'Live Camera',
    visualStyle: 'Cinematic 24fps natural light + handheld intimacy',
    editingStyle: 'Story-first sound bridges and natural pauses',
    language: 'English',
    estimatedDurationSec: 300,
    isBuiltIn: true,
    tags: ['documentary', 'storytelling', 'bts'],
    sceneBlueprints: [
      { order: 1, title: 'In-Media-Res Opening', narration: 'Drop viewers straight into a real working moment with natural sound.', visualDescription: 'Close-up hands working + ambient audio swell.', durationSec: 25, notes: 'Let natural audio lead', captionText: 'Day 1', shotType: 'Close-Up', transition: 'J-Cut', productionStatus: 'draft' },
      { order: 2, title: 'The Ambition & Stakes', narration: 'Explain what is being built and why it matters personally.', visualDescription: 'Establishing location shot + candid voiceover.', durationSec: 75, notes: 'Wide environmental context', captionText: 'The Goal', shotType: 'Wide', transition: 'Cross Dissolve', productionStatus: 'draft' },
      { order: 3, title: 'The Friction & Breakthrough', narration: 'Show an honest obstacle and how it was solved.', visualDescription: 'Handheld documentary moments + close detail shots.', durationSec: 130, notes: 'Keep authentic reactions', captionText: 'When plans break', shotType: 'B-Roll', transition: 'L-Cut', productionStatus: 'draft' },
      { order: 4, title: 'The Finished Moment', narration: 'Reveal the completed work and reflect on what was learned.', visualDescription: 'Hero reveal shot with warm pacing and closing title.', durationSec: 70, notes: 'Subtle musical resolution', captionText: 'What we learned', shotType: 'Wide', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
  {
    id: 'vtmpl-linkedin-square',
    name: 'LinkedIn Executive Insight (1:1 / 4:5)',
    category: 'Custom',
    description: 'Scroll-stopping square or 4:5 founder insight video optimized for silent-autoplay feeds with bold burnt-in captions.',
    platform: 'LinkedIn',
    aspectRatio: '4:5',
    resolutionPreference: '1080p Full HD',
    frameRatePreference: '30fps',
    productionMethod: 'Live Camera',
    visualStyle: 'Clean editorial framing + permanent high-contrast captions',
    editingStyle: 'Tight cuts, zero fluff, bold stat/takeaway cards',
    language: 'English',
    estimatedDurationSec: 75,
    isBuiltIn: true,
    tags: ['linkedin', 'founder', 'captions'],
    sceneBlueprints: [
      { order: 1, title: 'Bold Insight Opener', narration: 'Lead with a clear, experience-backed observation in 1 sentence.', visualDescription: 'Medium talking-head shot framed for 4:5 with top headline banner.', durationSec: 10, notes: 'Must work with sound muted', captionText: 'What we changed after 100 launches', shotType: 'Medium', transition: 'Cut', productionStatus: 'draft' },
      { order: 2, title: '3-Point Breakdown', narration: 'Walk through the three practical takeaways succinctly.', visualDescription: 'Clean numbered overlay graphics beside presenter.', durationSec: 50, notes: 'Keep captions legible on mobile', captionText: '3 practical lessons', shotType: 'Talking Head', transition: 'Cut', productionStatus: 'draft' },
      { order: 3, title: 'Conversation Prompt', narration: 'Ask a thoughtful question to invite peer comments.', visualDescription: 'Clean close with brief summary card.', durationSec: 15, notes: 'Avoid pushy sales pitch', captionText: 'How does your team handle this?', shotType: 'Medium', transition: 'Fade', productionStatus: 'draft' },
    ],
    shotBlueprints: [],
    checklistBlueprints: [
      { title: 'Review full video muted to confirm captions tell the complete story', category: 'review', priority: 'high', completed: false },
    ],
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  },
];

export function buildBlankVideoProject(overrides?: Partial<VideoProductionProject>): VideoProductionProject {
  const now = new Date().toISOString();
  return {
    id: createVideoEntityId('vproj'),
    title: 'Untitled Video Production',
    description: '',
    videoType: 'Long-form YouTube',
    platform: 'YouTube',
    aspectRatio: '16:9',
    resolutionPreference: '1080p Full HD',
    estimatedDurationSec: 90,
    targetAudience: '',
    language: 'English',
    tone: 'Clear & Practical',
    objective: 'Educate & engage audience',
    visualStyle: 'Clean studio + crisp graphic overlays',
    editingStyle: 'Rhythmic cuts with clear captions',
    frameRatePreference: '30fps',
    productionMethod: 'Hybrid',
    contentCategory: 'Creator Education',
    tags: [],
    status: 'draft',
    projectId: null,
    ideaId: null,
    scriptId: null,
    plannerItemId: null,
    templateId: null,
    scenes: [
      {
        id: createVideoEntityId('scene'),
        order: 1,
        title: 'Opening Hook',
        description: 'Grab viewer attention immediately with the core promise.',
        narration: '',
        visualDescription: 'Clean studio opening frame or bold visual hook.',
        durationSec: 10,
        notes: '',
        captionText: 'Opening hook headline',
        shotType: 'Medium',
        cameraAngle: 'Eye-level',
        cameraMovement: 'Static',
        lightingNotes: 'Soft frontal key light',
        transition: 'Cut',
        productionStatus: 'draft',
        groupLabel: 'Opening',
      },
    ],
    shots: [],
    visualPrompts: [],
    voiceoverSegments: [],
    recordingChecklist: generateDefaultRecordingChecklist(),
    checklistTasks: generateDefaultProductionTasks(),
    projectMediaAssetIds: [],
    requiredMediaItems: [],
    editingNotes: '',
    potentialChallenges: [],
    lastQualityReport: null,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    ...overrides,
  };
}

export function buildVideoProjectFromTemplate(
  template: VideoProductionTemplate,
  overrides?: Partial<VideoProductionProject>
): VideoProductionProject {
  const now = new Date().toISOString();
  const scenes: VideoScene[] = template.sceneBlueprints.map((bp, idx) => ({
    ...bp,
    id: createVideoEntityId('scene'),
    order: idx + 1,
  }));
  const shots: VideoShotItem[] = template.shotBlueprints.map((bp, idx) => ({
    ...bp,
    id: createVideoEntityId('shot'),
    shotNumber: idx + 1,
    mediaAssetIds: [...(bp.mediaAssetIds || [])],
  }));
  const checklistTasks: VideoProductionTask[] =
    template.checklistBlueprints.length > 0
      ? template.checklistBlueprints.map((t) => ({ ...t, id: createVideoEntityId('task') }))
      : generateDefaultProductionTasks();

  const voiceoverSegments = generateVoiceoverSegmentsFromScenes(scenes, template.language);

  return buildBlankVideoProject({
    title: `${template.name} — Production`,
    description: template.description,
    videoType: template.category,
    platform: template.platform,
    aspectRatio: template.aspectRatio,
    resolutionPreference: template.resolutionPreference,
    frameRatePreference: template.frameRatePreference,
    productionMethod: template.productionMethod,
    visualStyle: template.visualStyle,
    editingStyle: template.editingStyle,
    language: template.language,
    estimatedDurationSec: template.estimatedDurationSec,
    tags: [...template.tags],
    templateId: template.id,
    scenes,
    shots,
    voiceoverSegments,
    checklistTasks,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
    ...overrides,
  });
}

export function normalizeVideoProject(raw: Partial<VideoProductionProject>): VideoProductionProject {
  const base = buildBlankVideoProject();
  const scenes = Array.isArray(raw.scenes)
    ? raw.scenes.map((s, idx) => ({
        ...s,
        id: s.id || createVideoEntityId('scene'),
        order: idx + 1,
        title: s.title || `Scene ${idx + 1}`,
        narration: s.narration || '',
        visualDescription: s.visualDescription || '',
        durationSec: Math.max(1, Number(s.durationSec) || 10),
        notes: s.notes || '',
        captionText: s.captionText || '',
      }))
    : base.scenes;

  return {
    ...base,
    ...raw,
    id: raw.id || base.id,
    title: raw.title || base.title,
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    scenes,
    shots: Array.isArray(raw.shots)
      ? raw.shots.map((sh, idx) => ({
          ...sh,
          id: sh.id || createVideoEntityId('shot'),
          shotNumber: idx + 1,
          mediaAssetIds: Array.isArray(sh.mediaAssetIds) ? sh.mediaAssetIds : [],
        }))
      : [],
    visualPrompts: Array.isArray(raw.visualPrompts) ? raw.visualPrompts : [],
    voiceoverSegments: Array.isArray(raw.voiceoverSegments) ? raw.voiceoverSegments : [],
    recordingChecklist:
      Array.isArray(raw.recordingChecklist) && raw.recordingChecklist.length > 0
        ? raw.recordingChecklist
        : base.recordingChecklist,
    checklistTasks: Array.isArray(raw.checklistTasks) ? raw.checklistTasks : base.checklistTasks,
    projectMediaAssetIds: Array.isArray(raw.projectMediaAssetIds)
      ? raw.projectMediaAssetIds
      : [],
    requiredMediaItems: Array.isArray(raw.requiredMediaItems) ? raw.requiredMediaItems : [],
    potentialChallenges: Array.isArray(raw.potentialChallenges) ? raw.potentialChallenges : [],
  };
}

export function deriveInitialVideoProjectsFromProjects(
  projects: Project[],
  scripts: StudioScript[] = []
): VideoProductionProject[] {
  return projects.map((proj) => {
    const linkedScript = scripts.find((s) => s.projectId === proj.id);
    const totalSec = getTotalScenesDuration(proj.scenes);
    const statusMap: Record<Project['status'], VideoProjectStatus> = {
      Draft: 'draft',
      'In Progress': 'in-production',
      'Ready to Publish': 'ready-for-review',
      Published: 'completed',
    };
    const videoType: VideoFormatType =
      proj.aspectRatio === '9:16'
        ? 'Short-form Vertical'
        : proj.projectType === 'Explainer'
        ? 'Explainer'
        : proj.projectType === 'Faceless'
        ? 'Faceless Video'
        : proj.projectType === 'Promotional'
        ? 'Promotional Video'
        : 'Long-form YouTube';

    const scenes: VideoScene[] = proj.scenes.map((s, idx) => ({
      ...s,
      order: idx + 1,
      productionStatus: s.productionStatus || (proj.status === 'Published' ? 'ready' : 'draft'),
    }));

    return normalizeVideoProject({
      id: `vproj-${proj.id}`,
      title: proj.title,
      description: proj.description,
      videoType,
      platform: proj.primaryPlatform,
      aspectRatio: proj.aspectRatio,
      resolutionPreference: '1080p Full HD',
      frameRatePreference: '30fps',
      productionMethod: 'Hybrid',
      estimatedDurationSec: totalSec || 90,
      targetAudience: proj.targetAudience || '',
      language: proj.language,
      tone: proj.tone || 'Clear & Engaging',
      objective: proj.objective || proj.description,
      visualStyle: proj.design?.accentColor
        ? `Studio framing aligned with ${proj.design.accentColor} accent palette`
        : 'Clean creator studio visuals',
      editingStyle: 'Rhythmic cuts with clear lower-thirds & captions',
      contentCategory: proj.projectType || 'Video Production',
      tags: [...(proj.tags || [])],
      status: statusMap[proj.status] || 'draft',
      projectId: proj.id,
      scriptId: linkedScript?.id || null,
      scenes,
      shots: generateShotsFromScenes(scenes),
      voiceoverSegments: generateVoiceoverSegmentsFromScenes(scenes, proj.language),
      checklistTasks: generateDefaultProductionTasks(),
      projectMediaAssetIds: scenes
        .map((s) => s.assignedAssetId)
        .filter((id): id is string => Boolean(id)),
      createdAt: proj.createdAt || new Date().toISOString(),
      updatedAt: proj.updatedAt || new Date().toISOString(),
      lastOpenedAt: proj.lastAccessedAt || proj.updatedAt || new Date().toISOString(),
      isSampleData: proj.isSampleData,
    });
  });
}

export function duplicateVideoProject(source: VideoProductionProject): VideoProductionProject {
  const now = new Date().toISOString();
  const sceneIdMap = new Map<string, string>();
  const scenes = source.scenes.map((s, idx) => {
    const newId = createVideoEntityId('scene');
    sceneIdMap.set(s.id, newId);
    return {
      ...s,
      id: newId,
      order: idx + 1,
      mediaAssetIds: s.mediaAssetIds ? [...s.mediaAssetIds] : undefined,
      sceneChecklist: s.sceneChecklist
        ? s.sceneChecklist.map((c) => ({ ...c, id: createVideoEntityId('chk') }))
        : undefined,
    };
  });

  return {
    ...source,
    id: createVideoEntityId('vproj'),
    title: `${source.title} (Copy)`,
    status: 'draft',
    scenes,
    shots: source.shots.map((sh, idx) => ({
      ...sh,
      id: createVideoEntityId('shot'),
      shotNumber: idx + 1,
      sceneId: sh.sceneId ? sceneIdMap.get(sh.sceneId) || null : null,
      mediaAssetIds: [...sh.mediaAssetIds],
    })),
    visualPrompts: source.visualPrompts.map((vp) => ({
      ...vp,
      id: createVideoEntityId('vprm'),
      sceneId: vp.sceneId ? sceneIdMap.get(vp.sceneId) || null : null,
      createdAt: now,
      updatedAt: now,
    })),
    voiceoverSegments: source.voiceoverSegments.map((vo, idx) => ({
      ...vo,
      id: createVideoEntityId('vo'),
      order: idx + 1,
      sceneId: vo.sceneId ? sceneIdMap.get(vo.sceneId) || null : null,
    })),
    recordingChecklist: source.recordingChecklist.map((c) => ({
      ...c,
      id: createVideoEntityId('rec'),
    })),
    checklistTasks: source.checklistTasks.map((t) => ({
      ...t,
      id: createVideoEntityId('task'),
      sceneId: t.sceneId ? sceneIdMap.get(t.sceneId) || null : null,
    })),
    requiredMediaItems: source.requiredMediaItems.map((m) => ({
      ...m,
      id: createVideoEntityId('reqm'),
      sceneId: m.sceneId ? sceneIdMap.get(m.sceneId) || null : null,
    })),
    projectMediaAssetIds: [...source.projectMediaAssetIds],
    tags: [...source.tags],
    potentialChallenges: [...source.potentialChallenges],
    isSampleData: false,
    createdAt: now,
    updatedAt: now,
    lastOpenedAt: now,
  };
}

/**
 * Safely deletes a custom video template without EVER deleting or corrupting
 * existing video projects created from that template.
 */
export function removeVideoTemplateSafely(
  templates: VideoProductionTemplate[],
  videoProjects: VideoProductionProject[],
  templateId: string
): {
  templates: VideoProductionTemplate[];
  videoProjects: VideoProductionProject[];
} {
  const nextTemplates = templates.filter((t) => t.id !== templateId || t.isBuiltIn);
  const nextProjects = videoProjects.map((vp) =>
    vp.templateId === templateId ? { ...vp, templateId: null } : vp
  );
  return { templates: nextTemplates, videoProjects: nextProjects };
}

export function buildTemplateFromVideoProject(
  project: VideoProductionProject,
  customName?: string
): VideoProductionTemplate {
  const now = new Date().toISOString();
  return {
    id: createVideoEntityId('vtmpl'),
    name: (customName || `${project.title} Template`).trim(),
    category: project.videoType,
    description:
      project.description ||
      `Reusable production blueprint based on "${project.title}" (${project.scenes.length} scenes).`,
    platform: project.platform,
    aspectRatio: project.aspectRatio,
    resolutionPreference: project.resolutionPreference,
    frameRatePreference: project.frameRatePreference,
    productionMethod: project.productionMethod,
    visualStyle: project.visualStyle,
    editingStyle: project.editingStyle,
    language: project.language,
    estimatedDurationSec: getTotalScenesDuration(project.scenes) || project.estimatedDurationSec,
    isBuiltIn: false,
    tags: [...project.tags],
    sceneBlueprints: project.scenes.map(({ id: _id, ...rest }, idx) => ({
      ...rest,
      order: idx + 1,
      productionStatus: 'draft',
    })),
    shotBlueprints: project.shots.map(({ id: _id, ...rest }, idx) => ({
      ...rest,
      shotNumber: idx + 1,
      sceneId: null,
      status: 'planned',
    })),
    checklistBlueprints: project.checklistTasks.map(({ id: _id, ...rest }) => ({
      ...rest,
      completed: false,
      sceneId: null,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Converts a StudioScript (either its explicit scenes or structured sections) into
 * storyboard VideoScenes, deduplicating cleanly by sectionId so repeated conversions
 * update existing linked scenes instead of creating duplicates.
 */
export function convertScriptToVideoScenes(
  script: StudioScript,
  existingScenes: VideoScene[] = [],
  mode: 'merge' | 'replace' = 'merge'
): VideoScene[] {
  const incoming: VideoScene[] =
    script.scenes && script.scenes.length > 0
      ? script.scenes.map((sc, idx) => ({
          ...sc,
          id: sc.id || createVideoEntityId('scene'),
          order: idx + 1,
          sectionId: sc.sectionId || script.sections[idx]?.id,
          productionStatus: sc.productionStatus || 'draft',
        }))
      : script.sections.map((sec, idx) => ({
          id: createVideoEntityId('scene'),
          order: idx + 1,
          title: sec.title || `Scene ${idx + 1}`,
          description: `${sec.type} beat imported from "${script.title}"`,
          narration: sec.content || '',
          dialogue: sec.dialogue || undefined,
          visualDescription:
            sec.visualDirections || `Visual framing supporting "${sec.title}"`,
          cameraInstructions: sec.cameraNotes || undefined,
          audioNotes: sec.audioNotes || undefined,
          transition: sec.transition || 'Cut',
          durationSec:
            sec.estimatedSec ||
            Math.max(4, estimateNarrationSeconds(sec.content || '', script.language) || 10),
          notes: sec.productionNotes || '',
          captionText: sec.onScreenText || sec.title || '',
          sectionId: sec.id,
          productionStatus: 'draft',
          groupLabel: sec.type,
        }));

  if (mode === 'replace') {
    return incoming.map((sc, idx) => ({ ...sc, order: idx + 1 }));
  }

  const bySectionId = new Map<string, VideoScene>();
  const result: VideoScene[] = [];

  for (const ex of existingScenes) {
    if (ex.sectionId) {
      bySectionId.set(ex.sectionId, ex);
    }
    result.push({ ...ex });
  }

  for (const inc of incoming) {
    if (inc.sectionId && bySectionId.has(inc.sectionId)) {
      const targetIdx = result.findIndex((s) => s.sectionId === inc.sectionId);
      if (targetIdx >= 0) {
        const prev = result[targetIdx];
        result[targetIdx] = {
          ...prev,
          title: inc.title,
          narration: inc.narration || prev.narration,
          visualDescription: inc.visualDescription || prev.visualDescription,
          captionText: inc.captionText || prev.captionText,
          cameraInstructions: inc.cameraInstructions || prev.cameraInstructions,
          audioNotes: inc.audioNotes || prev.audioNotes,
          transition: inc.transition || prev.transition,
          durationSec: inc.durationSec || prev.durationSec,
        };
        continue;
      }
    }
    // Avoid duplicating by identical title + narration when no sectionId exists
    const sameAlready = result.some(
      (s) =>
        s.title.trim().toLowerCase() === inc.title.trim().toLowerCase() &&
        s.narration.trim() === inc.narration.trim()
    );
    if (!sameAlready) {
      result.push(inc);
    }
  }

  return result.map((s, idx) => ({ ...s, order: idx + 1 }));
}

export function generateShotsFromScenes(scenes: VideoScene[]): VideoShotItem[] {
  const mapShotType = (raw?: VideoScene['shotType']): ShotListType => {
    if (!raw) return 'Medium Shot';
    if (raw === 'Wide') return 'Wide Shot';
    if (raw === 'Close-Up') return 'Close-Up';
    if (raw === 'Overhead') return 'POV';
    if (raw === 'Talking Head' || raw === 'Medium') return 'Medium Shot';
    return 'Custom';
  };

  return scenes.map((scene, idx) => ({
    id: createVideoEntityId('shot'),
    shotNumber: idx + 1,
    sceneId: scene.id,
    description: scene.visualDescription || `Primary visual coverage for ${scene.title}`,
    shotType: mapShotType(scene.shotType),
    cameraAngle: scene.cameraAngle || 'Eye-level',
    cameraMovement: scene.cameraMovement || 'Static / Tripod',
    framing: 'Rule of thirds with caption-safe margin',
    subject: scene.title,
    environment: 'Primary filming setup / workspace',
    lighting: scene.lightingNotes || 'Soft key light with subtle background separation',
    visualReferences: scene.groupLabel ? `${scene.groupLabel} reference framing` : '',
    durationSec: Math.max(2, scene.durationSec || 8),
    requiredMedia: scene.assignedAssetId ? 'Linked Media Asset' : 'Primary footage / B-roll',
    mediaAssetIds: scene.assignedAssetId ? [scene.assignedAssetId] : [],
    productionNotes: scene.cameraInstructions || scene.notes || '',
    status: scene.productionStatus === 'filmed' || scene.productionStatus === 'ready' ? 'filmed' : 'planned',
  }));
}

export function generateVoiceoverSegmentsFromScenes(
  scenes: VideoScene[],
  language: ContentLanguage = 'English'
): VoiceoverSegment[] {
  return scenes.map((scene, idx) => ({
    id: createVideoEntityId('vo'),
    sceneId: scene.id,
    order: idx + 1,
    speakerLabel: 'Host / Narrator',
    narrationText: scene.narration || '',
    estimatedSec:
      estimateNarrationSeconds(scene.narration || '', language) || Math.max(3, scene.durationSec || 8),
    audioNotes: scene.audioNotes || 'Clear spoken delivery, steady pacing',
    musicNotes: scene.musicCues || '',
    sfxNotes: scene.soundEffects || '',
    status: scene.narration?.trim() ? 'ready' : 'draft',
  }));
}

export function splitSceneAtBoundary(
  scenes: VideoScene[],
  sceneId: string
): VideoScene[] {
  const index = scenes.findIndex((s) => s.id === sceneId);
  if (index < 0) return scenes;
  const target = scenes[index];
  const totalDur = Math.max(2, Number(target.durationSec) || 10);
  const firstDur = Math.max(1, Math.floor(totalDur / 2));
  const secondDur = Math.max(1, totalDur - firstDur);

  const words = (target.narration || '').trim().split(/\s+/).filter(Boolean);
  const midpoint = Math.ceil(words.length / 2);
  const firstNarration = words.length > 1 ? words.slice(0, midpoint).join(' ') : target.narration;
  const secondNarration = words.length > 1 ? words.slice(midpoint).join(' ') : '';

  const partA: VideoScene = {
    ...target,
    title: target.title.endsWith('(Part 1)') ? target.title : `${target.title} (Part 1)`,
    narration: firstNarration,
    durationSec: firstDur,
  };

  const partB: VideoScene = {
    ...target,
    id: createVideoEntityId('scene'),
    title: `${target.title.replace(/\s*\(Part 1\)$/, '')} (Part 2)`,
    narration: secondNarration,
    durationSec: secondDur,
    sectionId: undefined,
  };

  const next = [...scenes.slice(0, index), partA, partB, ...scenes.slice(index + 1)];
  return next.map((s, idx) => ({ ...s, order: idx + 1 }));
}

export function runDeterministicQualityCheck(
  project: VideoProductionProject,
  allMediaAssets: MediaAsset[]
): VideoQualityCheckReport {
  const issues: VideoQualityIssue[] = [];
  const dependencies: string[] = [];
  const recommendations: string[] = [];

  // 1. Missing scenes
  if (project.scenes.length === 0) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'critical',
      category: 'missing-scenes',
      title: 'No storyboard scenes created yet',
      detail: 'Your video project currently has 0 scenes. Storyboard, timeline, and animatic export require at least one scene.',
      recommendation: 'Import a script from Script Studio, apply a template, or add scenes manually.',
    });
  }

  let incompleteCount = 0;
  let missingVisualCount = 0;
  let missingNarrationCount = 0;
  let missingTransitionCount = 0;
  let missingCaptionCount = 0;
  let pacingWarnings = 0;

  for (const scene of project.scenes) {
    const comp = computeSceneCompleteness(scene);
    if (comp.percent < 60) {
      incompleteCount += 1;
    }
    if (!scene.visualDescription?.trim() || scene.visualDescription.trim().length < 12) {
      missingVisualCount += 1;
      issues.push({
        id: createVideoEntityId('qi'),
        severity: 'warning',
        category: 'visual-clarity',
        title: `Scene ${scene.order} needs clearer visual direction`,
        detail: `"${scene.title}" has a missing or overly brief visual description.`,
        sceneId: scene.id,
        recommendation: 'Describe the foreground subject, framing, and background or run AI "Improve Visuals".',
      });
    }
    if (!scene.narration?.trim()) {
      missingNarrationCount += 1;
      issues.push({
        id: createVideoEntityId('qi'),
        severity: 'warning',
        category: 'missing-narration',
        title: `Scene ${scene.order} has no narration text`,
        detail: `"${scene.title}" has an empty spoken narration field.`,
        sceneId: scene.id,
        recommendation: 'Write spoken narration or mark as a visual-only B-roll beat in notes.',
      });
    }
    if (!scene.transition?.trim()) {
      missingTransitionCount += 1;
    }
    if (!scene.captionText?.trim()) {
      missingCaptionCount += 1;
    }
    const estSpoken = estimateNarrationSeconds(scene.narration || '', project.language);
    if (estSpoken > 0 && Math.abs(estSpoken - scene.durationSec) > Math.max(8, scene.durationSec * 0.6)) {
      pacingWarnings += 1;
      issues.push({
        id: createVideoEntityId('qi'),
        severity: 'warning',
        category: 'timing',
        title: `Timing mismatch on Scene ${scene.order} ("${scene.title}")`,
        detail: `Allocated ${scene.durationSec}s, but spoken narration estimates ~${estSpoken}s.`,
        sceneId: scene.id,
        recommendation: `Adjust scene duration closer to ${estSpoken}s or tighten narration copy.`,
      });
    }
    if (scene.durationSec > 45 && (project.aspectRatio === '9:16' || project.videoType === 'Short-form Vertical' || project.videoType === 'TikTok' || project.videoType === 'Reels' || project.videoType === 'YouTube Shorts')) {
      issues.push({
        id: createVideoEntityId('qi'),
        severity: 'info',
        category: 'pacing',
        title: `Long single scene for short-form vertical format (Scene ${scene.order})`,
        detail: `Scene "${scene.title}" runs ${scene.durationSec}s without a scene cut.`,
        sceneId: scene.id,
        recommendation: 'Split into 2–3 shorter beats (4–12s each) for stronger short-form visual pacing.',
      });
    }
  }

  // 2. Incomplete scenes summary
  if (incompleteCount > 0) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'warning',
      category: 'incomplete-scenes',
      title: `${incompleteCount} scene${incompleteCount > 1 ? 's' : ''} below 60% completeness`,
      detail: 'Some storyboard scenes are missing core production metadata (visuals, captions, camera notes, or media).',
      recommendation: 'Inspect highlighted scenes in Storyboard and fill missing fields before filming.',
    });
  }

  // 3. Missing media assets
  const mediaAudit = computeVideoMediaAudit(project, allMediaAssets);
  if (mediaAudit.missingRequiredItems.length > 0) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'critical',
      category: 'missing-media',
      title: `${mediaAudit.missingRequiredItems.length} required media asset(s) still missing`,
      detail: `Unfulfilled items: ${mediaAudit.missingRequiredItems
        .slice(0, 3)
        .map((m) => m.label)
        .join(', ')}.`,
      recommendation: 'Upload or link existing Media Library assets in the Media Integration tab.',
    });
    dependencies.push(
      `Source ${mediaAudit.missingRequiredItems.length} missing required media assets before final edit.`
    );
  } else if (project.scenes.length > 0 && mediaAudit.scenesMissingMedia.length === project.scenes.length) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'info',
      category: 'missing-media',
      title: 'No media assets attached to storyboard scenes yet',
      detail: 'All scenes are currently text-only without linked Media Library assets.',
      recommendation: 'Attach reference images, B-roll, or audio clips in Media Integration when ready.',
    });
  }

  // 7. Incomplete tasks
  const incompleteTasks = project.checklistTasks.filter((t) => !t.completed);
  const urgentIncomplete = incompleteTasks.filter((t) => t.priority === 'urgent' || t.priority === 'high');
  if (incompleteTasks.length > 0) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: urgentIncomplete.length > 0 ? 'warning' : 'info',
      category: 'tasks',
      title: `${incompleteTasks.length} production checklist task(s) still open`,
      detail:
        urgentIncomplete.length > 0
          ? `${urgentIncomplete.length} high/urgent task(s) remain incomplete.`
          : 'Complete remaining production tasks before final delivery.',
      recommendation: 'Review Production Checklist and check off completed milestones.',
    });
    dependencies.push(`${incompleteTasks.length} open checklist tasks remaining.`);
  }

  // 8. Unclear transitions
  if (project.scenes.length > 1 && missingTransitionCount > 0) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'info',
      category: 'transitions',
      title: `${missingTransitionCount} scene(s) have no transition defined`,
      detail: 'Explicit transitions (Cut, J-Cut, L-Cut, Cross Dissolve) help editors keep pacing consistent.',
      recommendation: 'Assign transitions on each scene card or timeline track.',
    });
  }

  // 9. Missing on-screen text
  if (project.scenes.length > 0 && missingCaptionCount > 0) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'info',
      category: 'on-screen-text',
      title: `${missingCaptionCount} scene(s) have empty on-screen text / captions`,
      detail: 'On-screen text improves clarity for muted viewers and powers the FFmpeg storyboard animatic cards.',
      recommendation: 'Add concise 4–10 word headline captions on key scenes.',
    });
  }

  // 10. Overall pacing / duration vs target
  const totalSec = getTotalScenesDuration(project.scenes);
  if (project.estimatedDurationSec > 0 && totalSec > 0) {
    const deltaPct = Math.abs(totalSec - project.estimatedDurationSec) / project.estimatedDurationSec;
    if (deltaPct > 0.35) {
      issues.push({
        id: createVideoEntityId('qi'),
        severity: 'warning',
        category: 'pacing',
        title: 'Total storyboard duration diverges from target length',
        detail: `Storyboard totals ${formatVideoDuration(totalSec)} vs. target ${formatVideoDuration(project.estimatedDurationSec)}.`,
        recommendation: 'Rebalance scene durations in Timeline or update target duration in Project Setup.',
      });
    }
  }

  // 11. Production dependencies
  if (!project.scriptId && missingNarrationCount > 0) {
    dependencies.push('Link a Script Studio document or finish narration directly in scenes.');
  }
  if (project.shots.length === 0 && project.productionMethod !== 'Animation / Slides') {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'info',
      category: 'dependencies',
      title: 'No shot list defined yet',
      detail: 'Creating a shot list speeds up camera setup and lighting consistency during filming.',
      recommendation: 'Click "Derive Shots from Scenes" or "AI Generate Shot List" in the Shot List tab.',
    });
    dependencies.push('Create shot list before camera filming day.');
  }

  // 12. Export settings completeness
  if (!project.aspectRatio || !project.resolutionPreference || !project.frameRatePreference) {
    issues.push({
      id: createVideoEntityId('qi'),
      severity: 'critical',
      category: 'export-settings',
      title: 'Incomplete export specification',
      detail: 'Aspect ratio, resolution preference, or frame rate is unset.',
      recommendation: 'Confirm output settings in Project Setup before rendering or exporting.',
    });
  }

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const infoCount = issues.filter((i) => i.severity === 'info').length;
  const rawScore = 100 - criticalCount * 22 - warningCount * 7 - infoCount * 2;
  const overallReadinessScore = Math.max(0, Math.min(100, rawScore));

  if (criticalCount > 0) {
    recommendations.push('Resolve all critical blockers first (missing scenes, required media, or export settings).');
  }
  if (missingVisualCount > 0 || missingNarrationCount > 0) {
    recommendations.push('Complete missing visual directions and spoken narration so filming and editing stay aligned.');
  }
  if (pacingWarnings > 0) {
    recommendations.push('Align scene durations with estimated speaking durations in Timeline.');
  }
  if (recommendations.length === 0) {
    recommendations.push('Production plan looks thorough — run an FFmpeg storyboard animatic preview to verify timing.');
  }

  return {
    analyzedAt: new Date().toISOString(),
    source: 'deterministic',
    overallReadinessScore,
    summary:
      criticalCount === 0 && warningCount <= 2
        ? `Strong pre-production readiness (${overallReadinessScore}/100) across ${project.scenes.length} scene(s) and ${project.checklistTasks.length} checklist task(s).`
        : `Found ${criticalCount} critical issue(s), ${warningCount} warning(s), and ${infoCount} note(s) to address before final delivery.`,
    issues,
    productionDependencies:
      dependencies.length > 0
        ? dependencies
        : ['No major unlinked production dependencies detected.'],
    recommendations,
    disclaimer: VIDEO_QUALITY_HONEST_DISCLAIMER,
  };
}

export function filterAndSortVideoProjects(
  projects: VideoProductionProject[],
  filters: {
    tab: 'all' | 'recent' | VideoProjectStatus;
    search: string;
    platform: string;
    videoType: string;
    language: string;
    sortBy: 'updated' | 'created' | 'title' | 'duration';
  }
): VideoProductionProject[] {
  const q = filters.search.trim().toLowerCase();
  const filtered = projects.filter((vp) => {
    if (filters.tab === 'all') {
      if (vp.status === 'archived') return false;
    } else if (filters.tab === 'recent') {
      if (vp.status === 'archived') return false;
    } else if (vp.status !== filters.tab) {
      return false;
    }
    if (filters.platform !== 'all' && vp.platform !== filters.platform) return false;
    if (filters.videoType !== 'all' && vp.videoType !== filters.videoType) return false;
    if (filters.language !== 'all' && vp.language !== filters.language) return false;
    if (q) {
      const hay = [
        vp.title,
        vp.description,
        vp.platform,
        vp.videoType,
        vp.contentCategory,
        ...(vp.tags || []),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (filters.tab === 'recent') {
      return (b.lastOpenedAt || b.updatedAt).localeCompare(a.lastOpenedAt || a.updatedAt);
    }
    if (filters.sortBy === 'title') return a.title.localeCompare(b.title);
    if (filters.sortBy === 'created') return b.createdAt.localeCompare(a.createdAt);
    if (filters.sortBy === 'duration') {
      return getTotalScenesDuration(b.scenes) - getTotalScenesDuration(a.scenes);
    }
    return b.updatedAt.localeCompare(a.updatedAt);
  });

  return sorted;
}

export function syncVideoProjectToStudioProject(
  videoProject: VideoProductionProject,
  studioProject: Project
): Project {
  return {
    ...studioProject,
    aspectRatio: videoProject.aspectRatio,
    scenes: videoProject.scenes.map((s, idx) => ({ ...s, order: idx + 1 })),
    updatedAt: new Date().toISOString(),
  };
}

// ---------------- Stage 7: Export Builders (100% Honest Formats + HTML Escaping) ----------------

export interface VideoExportSelection {
  includeOverview: boolean;
  includeStoryboard: boolean;
  includeShotList: boolean;
  includeVisualPrompts: boolean;
  includeVoiceover: boolean;
  includeChecklist: boolean;
  includeMediaManifest: boolean;
  includeQualityReport: boolean;
}

export const DEFAULT_VIDEO_EXPORT_SELECTION: VideoExportSelection = {
  includeOverview: true,
  includeStoryboard: true,
  includeShotList: true,
  includeVisualPrompts: true,
  includeVoiceover: true,
  includeChecklist: true,
  includeMediaManifest: true,
  includeQualityReport: true,
};

function csvEscape(value: string | number | undefined | null): string {
  const raw = String(value ?? '');
  // Prevent spreadsheet CSV formula injection (=, +, -, @, tab, CR)
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildProductionBriefExport(
  project: VideoProductionProject,
  allMedia: MediaAsset[],
  selection: VideoExportSelection = DEFAULT_VIDEO_EXPORT_SELECTION
): string {
  const lines: string[] = [
    `CREATORFLOW VIDEO PRODUCTION BRIEF`,
    `==================================`,
    `Title: ${project.title}`,
    `Status: ${project.status} | Format: ${project.videoType} | Platform: ${project.platform}`,
    `Specs (Planning Metadata): ${project.aspectRatio} | ${project.resolutionPreference} | ${project.frameRatePreference} | Method: ${project.productionMethod}`,
    `Language: ${project.language} | Tone: ${project.tone || '—'} | Target Audience: ${project.targetAudience || '—'}`,
    `Total Storyboard Duration: ${formatVideoDuration(getTotalScenesDuration(project.scenes))} (Target: ${formatVideoDuration(project.estimatedDurationSec)})`,
    ``,
  ];

  if (selection.includeOverview) {
    lines.push(
      `1. OVERVIEW & CREATIVE DIRECTION`,
      `Description: ${project.description || '—'}`,
      `Objective: ${project.objective || '—'}`,
      `Visual Style: ${project.visualStyle || '—'}`,
      `Editing Style: ${project.editingStyle || '—'}`,
      project.editingNotes ? `Editing Notes:\n${project.editingNotes}` : '',
      project.potentialChallenges.length > 0
        ? `Potential Challenges:\n${project.potentialChallenges.map((c) => `- ${c}`).join('\n')}`
        : '',
      ``
    );
  }

  if (selection.includeStoryboard) {
    lines.push(`2. STORYBOARD SCENES (${project.scenes.length})`);
    for (const s of project.scenes) {
      lines.push(
        `  Scene ${s.order}: ${s.title} (${s.durationSec}s | ${s.shotType || 'Unspecified'} | Transition: ${s.transition || 'Cut'})`,
        `    Visuals: ${s.visualDescription || '—'}`,
        `    Narration: ${s.narration || '—'}`,
        `    On-Screen Text: ${s.captionText || '—'}`,
        s.cameraAngle || s.cameraMovement ? `    Camera: ${s.cameraAngle || '—'} / ${s.cameraMovement || '—'}` : '',
        s.lightingNotes ? `    Lighting: ${s.lightingNotes}` : '',
        s.audioNotes || s.musicCues || s.soundEffects
          ? `    Audio/Music/SFX: ${[s.audioNotes, s.musicCues, s.soundEffects].filter(Boolean).join(' | ')}`
          : '',
        ``
      );
    }
  }

  if (selection.includeShotList && project.shots.length > 0) {
    lines.push(`3. SHOT LIST (${project.shots.length})`);
    for (const sh of project.shots) {
      lines.push(
        `  Shot #${sh.shotNumber} [${sh.status.toUpperCase()}] (${sh.shotType} · ${sh.durationSec}s): ${sh.description}`,
        `    Angle/Move: ${sh.cameraAngle} / ${sh.cameraMovement} | Lighting: ${sh.lighting}`
      );
    }
    lines.push('');
  }

  if (selection.includeVisualPrompts && project.visualPrompts.length > 0) {
    lines.push(`4. VISUAL TEXT PROMPTS (${project.visualPrompts.length}) — Text prompts only`);
    for (const vp of project.visualPrompts) {
      lines.push(`  [${vp.promptKind.toUpperCase()}] ${vp.title}`, `    Prompt: ${vp.compiledPrompt}`, '');
    }
  }

  if (selection.includeVoiceover && project.voiceoverSegments.length > 0) {
    lines.push(`5. VOICEOVER SEGMENTS (${project.voiceoverSegments.length}) — Planning script only`);
    for (const vo of project.voiceoverSegments) {
      lines.push(`  #${vo.order} [${vo.speakerLabel} · ~${vo.estimatedSec}s · ${vo.status}]: ${vo.narrationText}`);
    }
    lines.push('');
  }

  if (selection.includeChecklist && project.checklistTasks.length > 0) {
    lines.push(`6. PRODUCTION CHECKLIST (${project.checklistTasks.filter((t) => t.completed).length}/${project.checklistTasks.length} completed)`);
    for (const t of project.checklistTasks) {
      lines.push(`  [${t.completed ? 'x' : ' '}] (${t.category} · ${t.priority}) ${t.title}`);
    }
    lines.push('');
  }

  if (selection.includeMediaManifest) {
    const audit = computeVideoMediaAudit(project, allMedia);
    const attached = allMedia.filter((m) => audit.attachedAssetIds.includes(m.id));
    lines.push(`7. MEDIA MANIFEST (${attached.length} linked assets, ${audit.missingRequiredItems.length} missing required)`);
    for (const a of attached) {
      lines.push(`  - ${a.name} (${a.category} · ${a.formatLabel} · ${a.sizeLabel})`);
    }
    lines.push('');
  }

  if (selection.includeQualityReport && project.lastQualityReport) {
    lines.push(
      `8. QUALITY CHECK SUMMARY (${project.lastQualityReport.overallReadinessScore}/100)`,
      `  ${project.lastQualityReport.summary}`,
      `  Note: ${project.lastQualityReport.disclaimer}`,
      ''
    );
  }

  return lines.filter((l) => l !== undefined).join('\n');
}

export function buildStoryboardJsonExport(project: VideoProductionProject): string {
  return JSON.stringify(
    {
      exportType: 'creatorflow-storyboard-v7',
      exportedAt: new Date().toISOString(),
      projectId: project.id,
      title: project.title,
      platform: project.platform,
      aspectRatio: project.aspectRatio,
      resolutionPreference: project.resolutionPreference,
      frameRatePreference: project.frameRatePreference,
      totalDurationSec: getTotalScenesDuration(project.scenes),
      scenes: project.scenes,
    },
    null,
    2
  );
}

export function buildShotListTxtExport(project: VideoProductionProject): string {
  const lines = [
    `SHOT LIST — ${project.title}`,
    `Platform: ${project.platform} | Aspect: ${project.aspectRatio} | Total Shots: ${project.shots.length}`,
    `------------------------------------------------------------`,
  ];
  for (const sh of project.shots) {
    lines.push(
      `Shot ${sh.shotNumber} [${sh.status.toUpperCase()}] — ${sh.shotType} (${sh.durationSec}s)`,
      `  Description: ${sh.description}`,
      `  Subject: ${sh.subject} | Environment: ${sh.environment}`,
      `  Camera: ${sh.cameraAngle} | Movement: ${sh.cameraMovement} | Framing: ${sh.framing}`,
      `  Lighting: ${sh.lighting}`,
      sh.requiredMedia ? `  Required Media: ${sh.requiredMedia}` : '',
      sh.productionNotes ? `  Notes: ${sh.productionNotes}` : '',
      ``
    );
  }
  return lines.filter(Boolean).join('\n');
}

export function buildShotListCsvExport(project: VideoProductionProject): string {
  const header = [
    'Shot #',
    'Status',
    'Shot Type',
    'Description',
    'Subject',
    'Environment',
    'Camera Angle',
    'Camera Movement',
    'Framing',
    'Lighting',
    'Duration (s)',
    'Required Media',
    'Production Notes',
  ];
  const rows = project.shots.map((sh) =>
    [
      sh.shotNumber,
      sh.status,
      sh.shotType,
      sh.description,
      sh.subject,
      sh.environment,
      sh.cameraAngle,
      sh.cameraMovement,
      sh.framing,
      sh.lighting,
      sh.durationSec,
      sh.requiredMedia,
      sh.productionNotes,
    ]
      .map(csvEscape)
      .join(',')
  );
  return [header.map(csvEscape).join(','), ...rows].join('\n');
}

export function buildSceneBreakdownExport(project: VideoProductionProject): string {
  let cursor = 0;
  const lines = [
    `SCENE-BY-SCENE BREAKDOWN — ${project.title}`,
    `Total Scenes: ${project.scenes.length} | Total Duration: ${formatVideoDuration(getTotalScenesDuration(project.scenes))}`,
    `============================================================`,
  ];
  for (const s of project.scenes) {
    const start = formatVideoDuration(cursor);
    cursor += s.durationSec;
    const end = formatVideoDuration(cursor);
    lines.push(
      `[${start}–${end}] Scene ${s.order}: ${s.title} (${s.durationSec}s · ${s.productionStatus || 'draft'})`,
      `  Visuals: ${s.visualDescription || '—'}`,
      `  Narration: ${s.narration || '—'}`,
      `  On-Screen Text: ${s.captionText || '—'}`,
      `  Transition: ${s.transition || 'Cut'} | Shot: ${s.shotType || '—'} | Angle: ${s.cameraAngle || '—'}`,
      `  Audio/SFX/Music: ${[s.audioNotes, s.soundEffects, s.musicCues].filter(Boolean).join(' | ') || '—'}`,
      ``
    );
  }
  return lines.join('\n');
}

export function buildNarrationDocumentExport(project: VideoProductionProject): string {
  const segments =
    project.voiceoverSegments.length > 0
      ? project.voiceoverSegments
      : generateVoiceoverSegmentsFromScenes(project.scenes, project.language);
  const totalEst = segments.reduce((sum, s) => sum + (s.estimatedSec || 0), 0);
  const lines = [
    `VOICEOVER & NARRATION SCRIPT — ${project.title}`,
    `Language: ${project.language} | Estimated Spoken Runtime: ${formatVideoDuration(totalEst)}`,
    `Notice: ${VOICEOVER_HONEST_NOTE}`,
    `============================================================`,
    ``,
  ];
  for (const seg of segments) {
    lines.push(
      `[Segment ${seg.order} · ${seg.speakerLabel} · ~${seg.estimatedSec}s · ${seg.status.toUpperCase()}]`,
      seg.narrationText || '(No narration text yet)',
      seg.audioNotes ? `  Delivery/Audio: ${seg.audioNotes}` : '',
      seg.musicNotes ? `  Music Cue: ${seg.musicNotes}` : '',
      seg.sfxNotes ? `  SFX Cue: ${seg.sfxNotes}` : '',
      ``
    );
  }
  return lines.filter((l) => l !== undefined).join('\n');
}

export function buildChecklistExport(project: VideoProductionProject): string {
  const completed = project.checklistTasks.filter((t) => t.completed).length;
  const lines = [
    `PRODUCTION CHECKLIST — ${project.title}`,
    `Progress: ${completed}/${project.checklistTasks.length} completed`,
    `============================================================`,
  ];
  for (const cat of CHECKLIST_CATEGORIES) {
    const items = project.checklistTasks.filter((t) => t.category === cat.id);
    if (items.length === 0) continue;
    lines.push('', `[${cat.label.toUpperCase()}]`);
    for (const item of items) {
      lines.push(
        `  [${item.completed ? 'x' : ' '}] (${item.priority}) ${item.title}${item.deadline ? ` — Due ${item.deadline}` : ''}`
      );
    }
  }
  return lines.join('\n');
}

export function buildMediaManifestExport(
  project: VideoProductionProject,
  allMedia: MediaAsset[]
): string {
  const audit = computeVideoMediaAudit(project, allMedia);
  const attached = allMedia.filter((m) => audit.attachedAssetIds.includes(m.id));
  return JSON.stringify(
    {
      exportType: 'creatorflow-media-manifest-v7',
      exportedAt: new Date().toISOString(),
      videoProjectId: project.id,
      projectTitle: project.title,
      attachedCount: attached.length,
      missingRequiredCount: audit.missingRequiredItems.length,
      scenesMissingMediaCount: audit.scenesMissingMedia.length,
      attachedAssets: attached.map((a) => ({
        id: a.id,
        name: a.name,
        category: a.category,
        formatLabel: a.formatLabel,
        sizeLabel: a.sizeLabel,
        durationOrDimensions: a.durationOrDimensions,
      })),
      requiredMediaChecklist: project.requiredMediaItems,
      sceneAssignments: project.scenes.map((s) => ({
        sceneOrder: s.order,
        sceneTitle: s.title,
        assignedAssetId: s.assignedAssetId || null,
        associatedImageId: s.associatedImageId || null,
        associatedVideoId: s.associatedVideoId || null,
        mediaAssetIds: s.mediaAssetIds || [],
      })),
    },
    null,
    2
  );
}

export function buildFullVideoProjectJsonExport(
  project: VideoProductionProject,
  allMedia: MediaAsset[]
): string {
  const audit = computeVideoMediaAudit(project, allMedia);
  return JSON.stringify(
    {
      exportType: 'creatorflow-video-project-full-v7',
      exportedAt: new Date().toISOString(),
      project,
      attachedMediaSummary: allMedia
        .filter((m) => audit.attachedAssetIds.includes(m.id))
        .map((m) => ({ id: m.id, name: m.name, category: m.category, formatLabel: m.formatLabel })),
    },
    null,
    2
  );
}

export function buildEscapedVideoPrintableHtml(
  project: VideoProductionProject,
  allMedia: MediaAsset[],
  selection: VideoExportSelection = DEFAULT_VIDEO_EXPORT_SELECTION
): string {
  const isRtl = project.language === 'Arabic';
  const totalSec = getTotalScenesDuration(project.scenes);
  const audit = computeVideoMediaAudit(project, allMedia);

  const scenesHtml = selection.includeStoryboard
    ? `<h2>Storyboard Scenes (${project.scenes.length})</h2>
      <table>
        <thead><tr><th>#</th><th>Scene</th><th>Duration</th><th>Visuals &amp; Camera</th><th>Narration &amp; On-Screen</th></tr></thead>
        <tbody>
          ${project.scenes
            .map(
              (s) => `<tr>
                <td>${s.order}</td>
                <td><strong>${escapeHtmlText(s.title)}</strong><br/><small>${escapeHtmlText(s.shotType || '')} · ${escapeHtmlText(s.transition || 'Cut')}</small></td>
                <td>${s.durationSec}s</td>
                <td>${escapeHtmlText(s.visualDescription || '—')}${s.lightingNotes ? `<br/><small>Light: ${escapeHtmlText(s.lightingNotes)}</small>` : ''}</td>
                <td>${escapeHtmlText(s.narration || '—')}${s.captionText ? `<br/><small>Text: ${escapeHtmlText(s.captionText)}</small>` : ''}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`
    : '';

  const shotsHtml =
    selection.includeShotList && project.shots.length > 0
      ? `<h2>Shot List (${project.shots.length})</h2>
        <table>
          <thead><tr><th>#</th><th>Type</th><th>Description</th><th>Camera &amp; Lighting</th><th>Dur.</th><th>Status</th></tr></thead>
          <tbody>
            ${project.shots
              .map(
                (sh) => `<tr>
                  <td>${sh.shotNumber}</td>
                  <td>${escapeHtmlText(sh.shotType)}</td>
                  <td>${escapeHtmlText(sh.description)}</td>
                  <td>${escapeHtmlText(sh.cameraAngle)} / ${escapeHtmlText(sh.cameraMovement)}<br/><small>${escapeHtmlText(sh.lighting)}</small></td>
                  <td>${sh.durationSec}s</td>
                  <td>${escapeHtmlText(sh.status)}</td>
                </tr>`
              )
              .join('')}
          </tbody>
        </table>`
      : '';

  const checklistHtml =
    selection.includeChecklist && project.checklistTasks.length > 0
      ? `<h2>Production Checklist</h2>
        <ul>
          ${project.checklistTasks
            .map(
              (t) =>
                `<li>[${t.completed ? 'x' : ' '}] <strong>${escapeHtmlText(t.category)}</strong> (${escapeHtmlText(t.priority)}): ${escapeHtmlText(t.title)}</li>`
            )
            .join('')}
        </ul>`
      : '';

  const mediaHtml = selection.includeMediaManifest
    ? `<h2>Media Summary</h2>
      <p>Linked assets: ${audit.attachedAssetIds.length} · Missing required items: ${audit.missingRequiredItems.length}</p>`
    : '';

  return `<!doctype html>
<html lang="${isRtl ? 'ar' : 'en'}" dir="${isRtl ? 'rtl' : 'ltr'}">
<head>
  <meta charset="utf-8" />
  <title>${escapeHtmlText(project.title)} — Video Production Pack</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #0f172a; margin: 28px; line-height: 1.5; }
    h1 { font-size: 22px; margin: 0 0 6px; }
    h2 { font-size: 16px; margin: 22px 0 8px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
    .meta { font-size: 12px; color: #475569; margin-bottom: 16px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 12px; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: start; vertical-align: top; }
    th { background: #f1f5f9; }
    ul { padding-inline-start: 20px; font-size: 12px; }
  </style>
</head>
<body>
  <h1>${escapeHtmlText(project.title)}</h1>
  <div class="meta">
    ${escapeHtmlText(project.platform)} · ${escapeHtmlText(project.videoType)} · ${escapeHtmlText(project.aspectRatio)} · ${escapeHtmlText(project.resolutionPreference)} · ${escapeHtmlText(project.frameRatePreference)} · Total ${escapeHtmlText(formatVideoDuration(totalSec))}
  </div>
  ${selection.includeOverview ? `<p>${escapeHtmlText(project.description || project.objective || '')}</p>` : ''}
  ${scenesHtml}
  ${shotsHtml}
  ${checklistHtml}
  ${mediaHtml}
</body>
</html>`;
}
