import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {transformCssForAndroidWebView} from './scripts/cssCompat.mjs';

export default defineConfig(() => {
  // Security guard: if a Server API Key (>100 chars) was accidentally pasted into VITE_*
  // in the UI panel, clear or restore safe public defaults so Vite never bundles secrets
  // into client JavaScript.
  const viteKeys: Record<string, string> = {
    VITE_APPWRITE_ENDPOINT: 'https://fra.cloud.appwrite.io/v1',
    VITE_APPWRITE_PROJECT_ID: '6afc688a003b464d1a91',
    VITE_APPWRITE_DATABASE_ID: 'creatorflow_db',
    VITE_APPWRITE_BUCKET_ID: 'creatorflow_media',
    VITE_APPWRITE_RENDER_FUNCTION_ID: '',
    VITE_AUTH_REDIRECT_URL: '',
    VITE_API_BASE_URL: '',
  };
  for (const [k, safeDefault] of Object.entries(viteKeys)) {
    const val = (process.env[k] ?? '').trim();
    if (val.length > 100 && !val.startsWith('http')) {
      process.env[k] = safeDefault;
    }
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'android-webview-css-compat',
        apply: 'build',
        enforce: 'post',
        generateBundle(_options, bundle) {
          for (const [fileName, output] of Object.entries(bundle)) {
            if (
              output.type === 'asset' &&
              fileName.endsWith('.css') &&
              (typeof output.source === 'string' || output.source instanceof Uint8Array)
            ) {
              const rawCss =
                typeof output.source === 'string'
                  ? output.source
                  : Buffer.from(output.source).toString('utf8');
              output.source = transformCssForAndroidWebView(rawCss, {
                filename: fileName,
                minify: true,
                targetChromeMajor: 80,
              });
            }
          }
        },
      },
      {
        name: 'exclude-aistudio-dev-assets',
        apply: 'build',
        closeBundle(error?: Error) {
          if (error) return;
          const aiStudioDistAssets = path.resolve(__dirname, 'dist/assets/aistudio');
          if (fs.existsSync(aiStudioDistAssets)) {
            fs.rmSync(aiStudioDistAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    build: {
      target: ['es2019', 'chrome80'],
      cssTarget: 'chrome80',
      minify: 'esbuild',
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
