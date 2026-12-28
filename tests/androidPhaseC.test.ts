import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import capacitorConfig from '../capacitor.config';
import { ALL_PAGE_IDS } from '../src/config/navigation';

const ROOT = process.cwd();
const RES_DIR = path.join(ROOT, 'android/app/src/main/res');

function readText(relPath: string): string {
  return fs.readFileSync(path.join(ROOT, relPath), 'utf8');
}

function readPngDimensions(absPath: string): { width: number; height: number } {
  const buf = fs.readFileSync(absPath);
  // PNG signature: 89 50 4E 47 0D 0A 1A 0A, IHDR width/height at offsets 16..23
  expect(buf.subarray(0, 8)).toEqual(
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
  );
  return {
    width: buf.readUInt32BE(16),
    height: buf.readUInt32BE(20),
  };
}

describe('Android Phase C — Launcher Icons, Adaptive Layers & Splash Screen', () => {
  it('installs matching @capacitor/splash-screen and configures SplashScreen in capacitor.config.ts', () => {
    const pkg = JSON.parse(readText('package.json')) as {
      dependencies: Record<string, string>;
    };
    expect(pkg.dependencies['@capacitor/splash-screen']).toMatch(/^8\./);
    expect(capacitorConfig.appId).toBe('com.creatorflow.app');
    expect(capacitorConfig.appName).toBe('CreatorFlow');
    expect(capacitorConfig.server?.androidScheme).toBe('https');
    expect(capacitorConfig.plugins?.SplashScreen?.backgroundColor).toBe('#0F172A');
    expect(capacitorConfig.plugins?.SplashScreen?.androidSplashResourceName).toBe('splash');
    expect(capacitorConfig.plugins?.SplashScreen?.showSpinner).toBe(false);
  });

  it('generates all standard, round, and adaptive foreground launcher PNGs with exact Android dimensions', () => {
    const expectedMipmaps: Array<{
      density: string;
      iconPx: number;
      fgPx: number;
    }> = [
      { density: 'mdpi', iconPx: 48, fgPx: 108 },
      { density: 'hdpi', iconPx: 72, fgPx: 162 },
      { density: 'xhdpi', iconPx: 96, fgPx: 216 },
      { density: 'xxhdpi', iconPx: 144, fgPx: 324 },
      { density: 'xxxhdpi', iconPx: 192, fgPx: 432 },
    ];

    for (const { density, iconPx, fgPx } of expectedMipmaps) {
      const dir = path.join(RES_DIR, `mipmap-${density}`);
      const launcher = path.join(dir, 'ic_launcher.png');
      const round = path.join(dir, 'ic_launcher_round.png');
      const foreground = path.join(dir, 'ic_launcher_foreground.png');

      expect(fs.existsSync(launcher), `Missing ${launcher}`).toBe(true);
      expect(fs.existsSync(round), `Missing ${round}`).toBe(true);
      expect(fs.existsSync(foreground), `Missing ${foreground}`).toBe(true);

      expect(readPngDimensions(launcher)).toEqual({ width: iconPx, height: iconPx });
      expect(readPngDimensions(round)).toEqual({ width: iconPx, height: iconPx });
      expect(readPngDimensions(foreground)).toEqual({ width: fgPx, height: fgPx });
    }
  });

  it('generates portrait, landscape, and default splash PNGs across all densities', () => {
    const expectedSplashes: Array<[string, number, number]> = [
      ['drawable/splash.png', 480, 320],
      ['drawable-port-mdpi/splash.png', 320, 480],
      ['drawable-port-hdpi/splash.png', 480, 800],
      ['drawable-port-xhdpi/splash.png', 720, 1280],
      ['drawable-port-xxhdpi/splash.png', 960, 1600],
      ['drawable-port-xxxhdpi/splash.png', 1280, 1920],
      ['drawable-land-mdpi/splash.png', 480, 320],
      ['drawable-land-hdpi/splash.png', 800, 480],
      ['drawable-land-xhdpi/splash.png', 1280, 720],
      ['drawable-land-xxhdpi/splash.png', 1600, 960],
      ['drawable-land-xxxhdpi/splash.png', 1920, 1280],
    ];

    for (const [rel, width, height] of expectedSplashes) {
      const abs = path.join(RES_DIR, rel);
      expect(fs.existsSync(abs), `Missing splash asset: ${rel}`).toBe(true);
      expect(readPngDimensions(abs)).toEqual({ width, height });
    }
  });

  it('configures valid adaptive, monochrome, splash vector XMLs and resource references', () => {
    const manifest = readText('android/app/src/main/AndroidManifest.xml');
    expect(manifest).toContain('android:icon="@mipmap/ic_launcher"');
    expect(manifest).toContain('android:roundIcon="@mipmap/ic_launcher_round"');
    expect(manifest).toContain('android:theme="@style/AppTheme.NoActionBarLaunch"');
    expect(manifest).toContain('android:usesCleartextTraffic="false"');

    const colorsXml = readText('android/app/src/main/res/values/colors.xml');
    expect(colorsXml).toContain('#0F172A');
    expect(colorsXml).toContain('#6366F1');
    expect(colorsXml).toContain('#A5B4FC');

    const bgColorXml = readText('android/app/src/main/res/values/ic_launcher_background.xml');
    expect(bgColorXml).toContain('#0F172A');

    const stylesXml = readText('android/app/src/main/res/values/styles.xml');
    expect(stylesXml).toContain('parent="Theme.SplashScreen"');
    expect(stylesXml).toContain('@drawable/splash');
    expect(stylesXml).toContain('@color/splash_background');
    expect(stylesXml).toContain('@drawable/ic_splash_icon');
    expect(stylesXml).toContain('@style/AppTheme.NoActionBar');

    const v26 = readText('android/app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml');
    expect(v26).toContain('@drawable/ic_launcher_background');
    expect(v26).toContain('@mipmap/ic_launcher_foreground');

    const v33 = readText('android/app/src/main/res/mipmap-anydpi-v33/ic_launcher.xml');
    expect(v33).toContain('@drawable/ic_launcher_background');
    expect(v33).toContain('@mipmap/ic_launcher_foreground');
    expect(v33).toContain('<monochrome android:drawable="@drawable/ic_launcher_monochrome" />');

    const v33Round = readText('android/app/src/main/res/mipmap-anydpi-v33/ic_launcher_round.xml');
    expect(v33Round).toContain('<monochrome android:drawable="@drawable/ic_launcher_monochrome" />');

    expect(fs.existsSync(path.join(RES_DIR, 'drawable/ic_launcher_background.xml'))).toBe(true);
    expect(fs.existsSync(path.join(RES_DIR, 'drawable-v24/ic_launcher_foreground.xml'))).toBe(true);
    expect(fs.existsSync(path.join(RES_DIR, 'drawable/ic_launcher_monochrome.xml'))).toBe(true);
    expect(fs.existsSync(path.join(RES_DIR, 'drawable/ic_splash_icon.xml'))).toBe(true);
  });

  it('preserves 15 routes alongside Phase D workflow configuration', () => {
    expect(ALL_PAGE_IDS).toHaveLength(15);
    expect(fs.existsSync(path.join(ROOT, '.github/workflows/android-apk.yml'))).toBe(true);
  });
});
