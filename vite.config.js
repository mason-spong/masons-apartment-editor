import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Establish the CDN connection before the parser reaches the entry module.
// The portable build stays relative and the offline file never contacts a host.
function deliveryHints() {
  let base
  return {
    name: 'delivery-hints',
    configResolved(config) {
      base = config.base
    },
    transformIndexHtml(html, { bundle }) {
      if (!bundle) return html
      const tags = []
      const link = (attrs) =>
        tags.push({ tag: 'link', attrs: { ...attrs, crossorigin: '' }, injectTo: 'head-prepend' })
      if (base.startsWith('https://')) link({ rel: 'preconnect', href: new URL(base).origin })
      const latin = Object.keys(bundle).find(
        (f) => f.includes('/manrope-latin-wght-normal-') && f.endsWith('.woff2'),
      )
      if (latin) link({ rel: 'preload', as: 'font', type: 'font/woff2', href: base + latin })
      return tags
    },
  }
}

export default defineConfig(({ mode }) => {
  const offline = mode === 'offline'
  return {
    base: './',
    plugins: offline ? [viteSingleFile()] : [deliveryHints()],
    define: { __BUILD_TAG__: JSON.stringify('aster-row-1.0.7-' + mode) },
    build: {
      target: 'es2022',
      outDir: offline ? 'dist/offline' : 'dist/site',
      ...(offline ? {} : { assetsInlineLimit: 1024, modulePreload: false }),
    },
  }
})
