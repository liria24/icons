import { defineConfig } from 'nitro'

export default defineConfig({
    serverDir: './',

    preset: 'vercel',

    compressPublicAssets: true,

    experimental: {
        asyncContext: true,
    },
})
