/* ==========================================================================
   eslint.config.js — sözdizimi ve kapsam denetimi (ESLint 9, flat config)
   --------------------------------------------------------------------------
   Oyun bilinçli olarak ES5 tarzı IIFE dosyalarıdır (Capacitor WebView'de
   transpile yok). Bu yüzden üslup kuralları değil, GERÇEK hataları yakalayan
   kurallar açıktır: tanımsız değişken, kullanılmayan değişken, yinelenen
   anahtar, erişilemez kod.
   ========================================================================== */
'use strict';

const browserGlobals = {
  window: 'readonly', document: 'readonly', navigator: 'readonly',
  location: 'readonly', history: 'readonly', screen: 'readonly',
  localStorage: 'readonly', sessionStorage: 'readonly',
  console: 'readonly', setTimeout: 'readonly', clearTimeout: 'readonly',
  setInterval: 'readonly', clearInterval: 'readonly',
  requestAnimationFrame: 'readonly', cancelAnimationFrame: 'readonly',
  requestIdleCallback: 'readonly', devicePixelRatio: 'readonly',
  getComputedStyle: 'readonly', matchMedia: 'readonly',
  Image: 'readonly', Audio: 'readonly', AudioContext: 'readonly',
  webkitAudioContext: 'readonly', HTMLElement: 'readonly',
  CustomEvent: 'readonly', Event: 'readonly', DOMParser: 'readonly',
  XMLHttpRequest: 'readonly', fetch: 'readonly', URLSearchParams: 'readonly',
  Blob: 'readonly', URL: 'readonly', TextEncoder: 'readonly',
  TextDecoder: 'readonly', IntersectionObserver: 'readonly',
  ResizeObserver: 'readonly', MutationObserver: 'readonly',
  performance: 'readonly', crypto: 'readonly', WebSocket: 'readonly',
  btoa: 'readonly', atob: 'readonly',
  /* sayfa içi değerlendirilen (page.evaluate) test betiklerinde kullanılır */
  innerWidth: 'readonly', innerHeight: 'readonly', caches: 'readonly',
  PointerEvent: 'readonly', MouseEvent: 'readonly', KeyboardEvent: 'readonly',
  TouchEvent: 'readonly', EventTarget: 'readonly', AbortController: 'readonly',
  Response: 'readonly', Request: 'readonly', Headers: 'readonly',
  /* projeler arası köprüler */
  BaklavaData: 'readonly', BaklavaBoard: 'readonly', BaklavaFX: 'readonly',
  BaklavaMap: 'readonly', BaklavaMapProps: 'readonly',
  BaklavaMapLayout: 'readonly', BaklavaSave: 'readonly', BaklavaWorldMap: 'readonly',
  BaklavaUI: 'readonly', BaklavaMeta: 'readonly',
  BaklavaAds: 'readonly', BaklavaNative: 'readonly',
  BaklavaGameCenter: 'readonly', BaklavaApp: 'readonly',
  Capacitor: 'readonly', adsbygoogle: 'readonly', Swal: 'readonly'
};

module.exports = [
  {
    ignores: [
      'node_modules/**', 'www/**', 'ios/**', 'android/**',
      'assets/**', '.vercel/**'
    ]
  },
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2020,
      sourceType: 'script',
      globals: browserGlobals
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-duplicate-case': 'error',
      'no-unreachable': 'error',
      'no-cond-assign': ['error', 'except-parens'],
      'no-self-assign': 'error',
      'no-const-assign': 'error',
      'use-isnan': 'error',
      'valid-typeof': 'error',
      'no-fallthrough': 'error'
    }
  },
  {
    files: ['test/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...browserGlobals,
        process: 'readonly', Buffer: 'readonly',
        describe: 'readonly', it: 'readonly', expect: 'readonly',
        beforeAll: 'readonly', afterAll: 'readonly',
        beforeEach: 'readonly', afterEach: 'readonly'
      }
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-self-assign': 'error'
    }
  },
  {
    files: ['dev/**/*.js', '*.config.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'commonjs',
      globals: {
        ...browserGlobals,
        require: 'readonly', module: 'writable', exports: 'writable',
        __dirname: 'readonly', __filename: 'readonly',
        process: 'readonly', Buffer: 'readonly',
        describe: 'readonly', it: 'readonly', expect: 'readonly',
        beforeAll: 'readonly', afterAll: 'readonly',
        beforeEach: 'readonly', afterEach: 'readonly'
      }
    },
    rules: {
      'no-undef': 'error',
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      'no-dupe-keys': 'error',
      'no-unreachable': 'error',
      'no-self-assign': 'error'
    }
  }
];
