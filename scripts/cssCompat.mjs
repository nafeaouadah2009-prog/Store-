import { transform as lightningTransform } from 'lightningcss';
import postcss from 'postcss';

/**
 * Exact CreatorFlow semantic token sRGB values used solely to synthesize
 * pre-color-mix() fallbacks for Android System WebView 80–110.
 * Modern WebViews (111+) continue to apply the native color-mix() rule.
 */
const CF_LIGHT_RGB = {
  '--cf-bg-canvas': [248, 250, 252],
  '--cf-bg-sidebar': [255, 255, 255],
  '--cf-bg-elevated': [255, 255, 255],
  '--cf-bg-surface': [241, 245, 249],
  '--cf-bg-interactive': [226, 232, 240],
  '--cf-bg-hover': [226, 232, 240],
  '--cf-bg-inset': [248, 250, 252],
  '--cf-border-subtle': [226, 232, 240],
  '--cf-border-default': [203, 213, 225],
  '--cf-border-strong': [148, 163, 184],
  '--cf-primary': [79, 70, 229],
  '--cf-primary-soft': [79, 70, 229],
  '--cf-primary-border': [79, 70, 229],
  '--cf-accent': [8, 145, 178],
  '--cf-success': [5, 150, 105],
  '--cf-warning': [217, 119, 6],
  '--cf-danger': [225, 29, 72],
  '--cf-info': [2, 132, 199],
  '--cf-text-primary': [15, 23, 42],
  '--cf-text-secondary': [51, 65, 85],
  '--cf-text-muted': [100, 116, 139],
};

const CF_DARK_RGB = {
  '--cf-bg-canvas': [11, 17, 32],
  '--cf-bg-sidebar': [9, 14, 27],
  '--cf-bg-elevated': [17, 24, 39],
  '--cf-bg-surface': [22, 32, 51],
  '--cf-bg-interactive': [30, 41, 59],
  '--cf-bg-hover': [30, 41, 59],
  '--cf-bg-inset': [8, 13, 26],
  '--cf-border-subtle': [148, 163, 184],
  '--cf-border-default': [148, 163, 184],
  '--cf-border-strong': [148, 163, 184],
  '--cf-primary': [99, 102, 241],
  '--cf-primary-soft': [99, 102, 241],
  '--cf-primary-border': [129, 140, 248],
  '--cf-accent': [34, 211, 238],
  '--cf-success': [16, 185, 129],
  '--cf-warning': [245, 158, 11],
  '--cf-danger': [225, 29, 72],
  '--cf-info': [56, 189, 248],
  '--cf-text-primary': [241, 245, 249],
  '--cf-text-secondary': [203, 213, 225],
  '--cf-text-muted': [148, 163, 184],
};

const CF_BASE_ALPHA = {
  '--cf-border-subtle': { light: 1, dark: 0.14 },
  '--cf-border-default': { light: 1, dark: 0.22 },
  '--cf-border-strong': { light: 1, dark: 0.34 },
  '--cf-primary-soft': { light: 0.09, dark: 0.16 },
  '--cf-primary-border': { light: 0.28, dark: 0.36 },
};

const LAYER_ORDER = ['properties', 'theme', 'base', 'components', 'utilities'];

function formatRgba(rgb, alpha) {
  const clamped = Math.max(0, Math.min(1, Number(alpha.toFixed(4))));
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${clamped})`;
}

/**
 * Computes light/dark rgba fallback strings for simple
 * `color-mix(in oklab, var(--cf-token) N%, transparent)` expressions.
 */
function resolveColorMixFallback(value) {
  const match = value.match(
    /^color-mix\(\s*in\s+(?:oklab|srgb|lab)\s*,\s*var\((--cf-[a-z0-9-]+)\)\s+([0-9.]+)%\s*,\s*transparent\s*\)$/i
  );
  if (!match) return null;

  const token = match[1];
  const pct = parseFloat(match[2]) / 100;
  const lightRgb = CF_LIGHT_RGB[token];
  const darkRgb = CF_DARK_RGB[token];
  if (!lightRgb || !darkRgb || Number.isNaN(pct)) return null;

  const baseAlpha = CF_BASE_ALPHA[token] || { light: 1, dark: 1 };
  return {
    light: formatRgba(lightRgb, baseAlpha.light * pct),
    dark: formatRgba(darkRgb, baseAlpha.dark * pct),
  };
}

/**
 * Scopes a utility selector under `.dark ` for dark-mode fallback rules
 * without clobbering `:where(.dark, .dark *)` selectors.
 */
function toDarkSelector(selector) {
  return selector
    .split(',')
    .map((part) => {
      const trimmed = part.trim();
      if (trimmed.includes('.dark')) return trimmed;
      return `.dark ${trimmed}`;
    })
    .join(', ');
}

/**
 * Transforms compiled Tailwind v4 CSS into universally compatible CSS
 * for Android System WebView 80+:
 *  1. Unwraps `@layer` cascade blocks in deterministic specificity order
 *     (`properties` -> `theme` -> `base` -> `components` -> `utilities` -> unlayered).
 *  2. Unwraps Tailwind's `@supports` fallback gate inside `@layer properties`
 *     so `--tw-*` custom property defaults exist when `@property` is absent.
 *  3. Synthesizes `rgba(...)` light/dark fallbacks before `@supports (color: color-mix(...))`
 *     for any `var(--cf-*)` opacity utilities lacking a static fallback.
 *  4. Downlevels `oklch()` / `oklab()`, range media queries (`width >=`),
 *     and logical properties via LightningCSS targeting Chrome 80.
 */
export function transformCssForAndroidWebView(rawCss, options = {}) {
  const targetChromeMajor = options.targetChromeMajor ?? 80;
  const root = postcss.parse(rawCss);

  // Collect ordered layer contents
  const layerBuckets = new Map();
  for (const name of LAYER_ORDER) {
    layerBuckets.set(name, []);
  }
  const extraLayerBuckets = [];
  const unlayeredNodes = [];

  for (const node of root.nodes.slice()) {
    if (node.type === 'atrule' && node.name === 'layer') {
      const params = node.params.trim();
      // Skip pure `@layer foo, bar;` ordering declarations once unwrapped
      if (!node.nodes) {
        node.remove();
        continue;
      }
      const bucket = layerBuckets.get(params);
      if (bucket) {
        bucket.push(...node.nodes);
      } else {
        extraLayerBuckets.push(...node.nodes);
      }
      node.remove();
    } else {
      unlayeredNodes.push(node);
      node.remove();
    }
  }

  // Unwrap `@supports` inside `properties` layer so `--tw-*` initializers always apply
  const propertiesNodes = layerBuckets.get('properties') || [];
  const unwrappedProperties = [];
  for (const node of propertiesNodes) {
    if (node.type === 'atrule' && node.name === 'supports' && node.nodes) {
      unwrappedProperties.push(...node.nodes);
    } else {
      unlayeredNodes.length >= 0 && unwrappedProperties.push(node);
    }
  }

  const orderedNodes = [
    ...unwrappedProperties,
    ...(layerBuckets.get('theme') || []),
    ...(layerBuckets.get('base') || []),
    ...(layerBuckets.get('components') || []),
    ...(layerBuckets.get('utilities') || []),
    ...extraLayerBuckets,
    ...unlayeredNodes,
  ];
  root.append(orderedNodes);

  // Track which selector+prop pairs already have a fallback outside color-mix @supports
  const existingFallbackKeys = new Set();
  root.walkRules((rule) => {
    let p = rule.parent;
    let insideColorMixSupports = false;
    while (p) {
      if (p.type === 'atrule' && p.name === 'supports' && p.params.includes('color-mix')) {
        insideColorMixSupports = true;
        break;
      }
      p = p.parent;
    }
    if (!insideColorMixSupports) {
      rule.walkDecls((decl) => {
        existingFallbackKeys.add(`${rule.selector}__${decl.prop}`);
      });
    }
  });

  // Synthesize rgba() fallbacks right before `@supports (color: color-mix(...))`
  const synthesizedFallbacks = [];
  const deferredModernInserts = [];
  root.walkAtRules('supports', (supportsRule) => {
    if (!supportsRule.params.includes('color-mix')) return;
    supportsRule.walkRules((rule) => {
      rule.walkDecls((decl) => {
        const key = `${rule.selector}__${decl.prop}`;
        if (existingFallbackKeys.has(key)) return;
        const resolved = resolveColorMixFallback(decl.value.trim());
        if (!resolved) return;

        // Place light fallback first, then dark override
        const lightRule = postcss.rule({ selector: rule.selector });
        lightRule.append(postcss.decl({ prop: decl.prop, value: resolved.light }));
        synthesizedFallbacks.push({ target: supportsRule, node: lightRule });

        if (resolved.dark !== resolved.light) {
          const darkSelector = toDarkSelector(rule.selector);
          const darkRule = postcss.rule({ selector: darkSelector });
          darkRule.append(postcss.decl({ prop: decl.prop, value: resolved.dark }));
          synthesizedFallbacks.push({ target: supportsRule, node: darkRule });

          const darkModernRule = postcss.rule({ selector: darkSelector });
          darkModernRule.append(postcss.decl({ prop: decl.prop, value: decl.value }));
          deferredModernInserts.push({ target: rule, node: darkModernRule });
        }
        existingFallbackKeys.add(key);
      });
    });
  });

  for (const { target, node } of deferredModernInserts) {
    target.after(node);
  }
  for (const { target, node } of synthesizedFallbacks) {
    target.before(node);
  }

  // Ensure `:root` and `.dark` remain cleanly intact and run LightningCSS
  // to downlevel oklch/oklab, media range syntax, and logical properties.
  const intermediateCss = root.toString();
  const transformed = lightningTransform({
    filename: options.filename || 'bundle.css',
    code: Buffer.from(intermediateCss),
    minify: options.minify ?? true,
    targets: {
      chrome: targetChromeMajor << 16,
    },
  });

  return transformed.code.toString('utf8');
}
