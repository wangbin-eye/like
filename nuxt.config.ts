// https://nuxt.com/docs/api/configuration/nuxt-config
import packageJson from './package.json'

// GitHub Pages 子路径部署时可以注入 NUXT_APP_BASE_URL=/仓库名/
const appBase = (process.env.NUXT_APP_BASE_URL || '/').replace(/\/+$/, '')

export default defineNuxtConfig({
  // GitHub Pages 只能托管静态文件：关掉服务端渲染，整站作为 SPA 跑在浏览器里
  ssr: false,
  app: {
    // 仓库型地址（用户名.github.io/仓库名）由构建时注入 NUXT_APP_BASE_URL；
    // 自定义域名或 用户名.github.io 根站点时留空即为 '/'
    baseURL: process.env.NUXT_APP_BASE_URL || '/',
    buildAssetsDir: 'assets',
    head: {
      viewport: 'width=device-width, initial-scale=1, viewport-fit=cover',
      title: '常景琪的专属时光',
      meta: [
        { name: 'theme-color', content: '#f7edf9' },
        { name: 'mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-capable', content: 'yes' },
        { name: 'apple-mobile-web-app-status-bar-style', content: 'default' },
        { name: 'apple-mobile-web-app-title', content: '常景琪的专属时光' },
      ],
      link: [
        { rel: 'manifest', href: `${appBase}/manifest.webmanifest` },
        { rel: 'icon', href: `${appBase}/favicon-v2.ico` },
        { rel: 'apple-touch-icon', sizes: '180x180', href: `${appBase}/apple-touch-icon-v2.png` },
      ],
    },
  },
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  vite: {
    resolve: {
      dedupe: ['vue'],
    },
    optimizeDeps: {
      include: [
        '@capacitor/core',
        '@capacitor/geolocation',
        '@capacitor/local-notifications',
        '@capacitor/push-notifications',
        '@capacitor/splash-screen',
        '@capacitor/status-bar',
          '@lucide/vue',
        'gsap',
        'gsap/ScrollTrigger',
        'gsap/Flip',
        'gsap/Observer',
        'gsap/ScrollToPlugin',
        'gsap/SplitText',
        '@supabase/supabase-js',
        '@uppy/core',
        '@uppy/golden-retriever',
        'tus-js-client',
        'zego-express-engine-webrtc',
        '@vue/devtools-core',
        '@vue/devtools-kit',
      ],
    },
  },
  runtimeConfig: {
    public: {
      supabaseUrl: process.env.NUXT_PUBLIC_SUPABASE_URL || '',
      supabaseAnonKey: process.env.NUXT_PUBLIC_SUPABASE_ANON_KEY || '',
      zegoAppId: process.env.NUXT_PUBLIC_ZEGO_APP_ID || '1477734707',
      // Let ZEGO SDK 3.7+ discover the current access server from the AppID
      // when no console-provided URL is configured.
      zegoServer: process.env.NUXT_PUBLIC_ZEGO_SERVER || '',
      amapKey: process.env.NUXT_PUBLIC_AMAP_KEY || '',
      amapSecurityCode: process.env.NUXT_PUBLIC_AMAP_SECURITY_CODE || '',
      appVersion: process.env.NUXT_PUBLIC_APP_VERSION || packageJson.version,
      appBuild: process.env.NUXT_PUBLIC_APP_BUILD || 'local',
      updateManifestUrl: process.env.NUXT_PUBLIC_UPDATE_MANIFEST_URL || 'https://love-home.pages.dev/app-update.json',
      // Capacitor PushNotifications requires Firebase initialization on Android.
      // Keep it opt-in so a build without google-services.json cannot crash
      // after login when PushNotifications.register() is invoked.
      pushNotificationsEnabled: process.env.NUXT_PUBLIC_PUSH_NOTIFICATIONS_ENABLED === 'true',
    },
  },
  nitro: {
    prerender: {
      failOnError: false,
    },
  },
  routeRules: {
    '/**': { headers: { 'cache-control': 'no-store, max-age=0' } },
  },
})
