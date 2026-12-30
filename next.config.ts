import path from 'node:path'
import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  serverExternalPackages: ['onnxruntime-node', 'sharp'],
  outputFileTracingIncludes: {
    '/api/ai/damage-assessment': [
      './node_modules/onnxruntime-node/bin/napi-v6/linux/x64/**',
      './node_modules/onnxruntime-node/bin/napi-v6/linux/arm64/**',
    ],
  },
  outputFileTracingExcludes: {
    '/api/ai/damage-assessment': [
      './node_modules/onnxruntime-node/bin/napi-v6/win32/**',
      './node_modules/onnxruntime-node/bin/napi-v6/darwin/**',
    ],
  },
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    root: path.resolve(__dirname),
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
