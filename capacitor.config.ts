/**
 * Capacitor Android packaging configuration for Daily Path.
 * NOTE: Install `@capacitor/core`, `@capacitor/cli`, and `@capacitor/android`
 * when ready to generate the native Android project (`npx cap add android`).
 * Never embed API keys, `.env.server`, or personal data inside `webDir` (`dist/`).
 */
const config = {
  appId: 'com.dailypath.app',
  appName: 'Daily Path',
  webDir: 'dist',
  bundledWebRuntime: false,
  backgroundColor: '#0b1021',
  plugins: {
    SplashScreen: {
      launchShowDuration: 1200,
      backgroundColor: '#0b1021',
      showSpinner: false,
      androidSplashResourceName: 'splash',
    },
    StatusBar: {
      style: 'DARK',
      backgroundColor: '#0b1021',
    },
  },
  android: {
    allowMixedContent: false,
    captureInput: false,
    webContentsDebuggingEnabled: false,
  },
};

export default config;
