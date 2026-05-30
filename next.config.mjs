/** @type {import('next').NextConfig} */
const nextConfig = {
  turbopack: {},
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  productionBrowserSourceMaps: false,
  webpack: (config, { dev }) => {
    if (dev) {
      config.devtool = false; // Disable sourcemaps to drastically reduce CPU/RAM usage in dev
      config.watchOptions = {
        ignored: [
          '**/node_modules/**',
          '**/.next/**',
          '**/.git/**',
          '**/.v0/**',
          '**/*.log',
          '**/*.zip',
          '**/*.sql',
          '**/*.sh',
          '**/tsconfig.tsbuildinfo',
          '**/prebuild-next.pid',
          '**/prebuild-next.log',
          '**/.gemini/**'
        ],
        poll: false, // Use native OS events instead of high-CPU polling
        aggregateTimeout: 5000, // Debounce re-compiling to prevent rapid build loops
      };
    }
    return config;
  },
  experimental: {
    cpus: 1, // Restrict dev execution to a single CPU core for build processes
    workerThreads: false, // Do not spawn worker threads to keep memory footprint minimal
    webpackMemoryOptimizations: true, // Reduce Webpack build memory retention
    serverComponentsHmrCache: false, // Disable HMR cache for fetch in Server Components
    optimizePackageImports: [
      'lucide-react',
      'framer-motion',
      'recharts',
      '@react-three/drei',
      '@react-three/fiber',
      'three',
      'date-fns',
      '@radix-ui/react-accordion',
      '@radix-ui/react-alert-dialog',
      '@radix-ui/react-aspect-ratio',
      '@radix-ui/react-avatar',
      '@radix-ui/react-checkbox',
      '@radix-ui/react-collapsible',
      '@radix-ui/react-context-menu',
      '@radix-ui/react-dialog',
      '@radix-ui/react-dropdown-menu',
      '@radix-ui/react-hover-card',
      '@radix-ui/react-label',
      '@radix-ui/react-menubar',
      '@radix-ui/react-navigation-menu',
      '@radix-ui/react-popover',
      '@radix-ui/react-progress',
      '@radix-ui/react-radio-group',
      '@radix-ui/react-scroll-area',
      '@radix-ui/react-select',
      '@radix-ui/react-separator',
      '@radix-ui/react-slider',
      '@radix-ui/react-slot',
      '@radix-ui/react-switch',
      '@radix-ui/react-tabs',
      '@radix-ui/react-toast',
      '@radix-ui/react-toggle',
      '@radix-ui/react-toggle-group',
      '@radix-ui/react-tooltip'
    ]
  }
}

export default nextConfig

