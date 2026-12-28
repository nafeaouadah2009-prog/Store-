import fs from 'node:fs';
import path from 'node:path';
import postcss from 'postcss';

const targetDir = process.argv[2] ? path.resolve(process.argv[2]) : path.resolve(process.cwd(), 'dist');

function fail(msg) {
  console.error(`[WebView Compat FAIL] ${msg}`);
  process.exit(1);
}

if (!fs.existsSync(targetDir)) {
  fail(`Directory not found: ${targetDir}`);
}

const indexPath = path.join(targetDir, 'index.html');
const fallbackPath = path.join(targetDir, 'webview-unsupported.html');
if (!fs.existsSync(indexPath)) fail('Missing index.html in production bundle.');
if (!fs.existsSync(fallbackPath)) fail('Missing webview-unsupported.html fallback page.');

const indexHtml = fs.readFileSync(indexPath, 'utf8');
if (!indexHtml.includes('viewport-fit=cover')) {
  fail('index.html is missing viewport-fit=cover.');
}
if (!indexHtml.includes('__CF_WEBVIEW_COMPAT__')) {
  fail('index.html is missing pre-boot WebView compatibility guard.');
}

if (fs.existsSync(path.join(targetDir, 'assets/aistudio'))) {
  fail('Development screenshot directory assets/aistudio leaked into output.');
}

const assetsDir = path.join(targetDir, 'assets');
if (!fs.existsSync(assetsDir)) fail('Missing assets/ directory.');

const files = fs.readdirSync(assetsDir);
const cssFiles = files.filter((f) => f.endsWith('.css'));
const jsFiles = files.filter((f) => f.endsWith('.js'));
if (cssFiles.length === 0) fail('No CSS bundle found in assets/.');
if (jsFiles.length === 0) fail('No JS bundle found in assets/.');

for (const cssFile of cssFiles) {
  const css = fs.readFileSync(path.join(assetsDir, cssFile), 'utf8');
  const layerCount = css.split('@layer').length - 1;
  const oklchCount = css.split('oklch(').length - 1;
  const oklabCount = css.split('oklab(').length - 1;

  if (layerCount > 0) fail(`${cssFile} still contains ${layerCount} @layer block(s).`);
  if (oklchCount > 0) fail(`${cssFile} still contains ${oklchCount} oklch() expression(s).`);
  if (oklabCount > 0) fail(`${cssFile} still contains ${oklabCount} oklab() expression(s).`);

  // Verify every color-mix() rule inside @supports has a fallback outside @supports
  const root = postcss.parse(css);
  const outsideKeys = new Set();
  root.walkRules((rule) => {
    let p = rule.parent;
    let inCmSupports = false;
    while (p) {
      if (p.type === 'atrule' && p.name === 'supports' && p.params.includes('color-mix')) {
        inCmSupports = true;
        break;
      }
      p = p.parent;
    }
    if (!inCmSupports) {
      for (const sel of rule.selector.split(',')) {
        const cleanSel = sel.trim();
        rule.walkDecls((decl) => {
          outsideKeys.add(`${cleanSel}__${decl.prop}`);
        });
      }
    }
  });

  const missingFallbacks = [];
  root.walkAtRules('supports', (s) => {
    if (!s.params.includes('color-mix')) return;
    s.walkRules((rule) => {
      for (const sel of rule.selector.split(',')) {
        const cleanSel = sel.trim();
        rule.walkDecls((decl) => {
          const key = `${cleanSel}__${decl.prop}`;
          if (!outsideKeys.has(key)) {
            missingFallbacks.push(`${cleanSel} { ${decl.prop}: ${decl.value} }`);
          }
        });
      }
    });
  });

  if (missingFallbacks.length > 0) {
    fail(
      `${cssFile} has ${missingFallbacks.length} color-mix() rule(s) without pre-color-mix fallback:\n  ` +
        missingFallbacks.slice(0, 5).join('\n  ')
    );
  }

  console.log(
    `[CSS OK] ${cssFile} (${css.length} bytes): @layer=0, oklch=0, oklab=0, color-mix-without-fallback=0`
  );
}

for (const jsFile of jsFiles) {
  const js = fs.readFileSync(path.join(assetsDir, jsFile), 'utf8');
  const logicalAssignMatches =
    js.match(/[A-Za-z0-9_$\]\)]\s*(?:\?\?=|\|\|=|&&=)/g) || [];
  const jsxDevCount = js.split('jsxDEV').length - 1;

  if (jsxDevCount > 0) {
    fail(`${jsFile} contains ${jsxDevCount} jsxDEV call(s). Build must run with NODE_ENV=production.`);
  }
  if (logicalAssignMatches.length > 0) {
    fail(
      `${jsFile} contains ${logicalAssignMatches.length} ES2021 logical assignment operator(s) (??=/||=/&&=).`
    );
  }

  // Secret hygiene check: never bundle real Gemini/Appwrite server keys
  if (/AIza[0-9A-Za-z_-]{25,}/.test(js) || /standard_[0-9a-f]{40,}/i.test(js)) {
    fail(`${jsFile} appears to contain a hardcoded server secret key.`);
  }

  console.log(
    `[JS OK] ${jsFile} (${js.length} bytes): jsxDEV=0, logicalAssign=0, secretLeaks=0`
  );
}

console.log('[WebView Compat PASS] Output verified compatible with Android System WebView 80+.');
