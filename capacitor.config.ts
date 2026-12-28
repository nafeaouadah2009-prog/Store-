import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.creatorflow.app',
  appName: 'CreatorFlow',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: false,
    errorPath: 'webview-unsupported.html',
  },
  android: {
    allowMixedContent: false,
    webContentsDebuggingEnabled: false,
    minWebViewVersion: 80,
  },
  plugins: {
    SystemBars: {
      insetsHandling: 'css',
      initialViewportFitValueHint: 'cover',
    },
    SplashScreen: {
      launchShowDuration: 600,
      launchAutoHide: true,
      launchFadeOutDuration: 220,
      backgroundColor: '#0F172A',
      androidSplashResourceName: 'splash',
      androidScaleType: 'CENTER_CROP',
      showSpinner: false,
    },
  },
};

export default config;
