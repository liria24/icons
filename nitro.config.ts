import { defineConfig } from 'nitro'

export default defineConfig({
    serverDir: './',

    compressPublicAssets: true,

    experimental: {
        asyncContext: true,
    },
})
