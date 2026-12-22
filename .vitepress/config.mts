import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vitepress'
import { generateLlmsArtifacts } from '../scripts/generate-llms.mjs'
import { dropIconsStylesheet, fontPreloadTags } from './head.mjs'
import { enhanceMarkdownTables } from './markdown-tables.mts'
import { type OsIconKey, renderOsIcon } from './os-icons.mts'

const siteTitle = 'Nikrun — Modern Toolchain for Free Pascal'
const siteDescription =
  'Modern, zero-config toolchain for Free Pascal — portable multi-arch SDK, declarative nik.yaml builds, packages, testing, LSP, DAP, MCP, and VS Code support in one tool.'
const siteUrl = 'https://nikrun.dev'

const TAB_ICONS: Record<OsIconKey, string> = {
  windows: renderOsIcon('windows', 'tab-icon'),
  linux: renderOsIcon('linux', 'tab-icon'),
  macos: renderOsIcon('macos', 'tab-icon')
}

export default defineConfig({
  title: 'Nikrun',
  description: siteDescription,
  srcDir: 'src',
  cleanUrls: true,
  appearance: true,

  head: [
    [
      'script',
      {},
      `(function(){try{var v=['windows','linux','macos'],q=new URLSearchParams(location.search).get('os');q=q&&q.trim().toLowerCase();var o=v.indexOf(q)>=0?q:null;if(!o){var s=localStorage.getItem('nikrun-os');s=s&&s.trim().toLowerCase();if(v.indexOf(s)>=0)o=s;}if(!o){var p=((navigator.userAgentData&&navigator.userAgentData.platform)||navigator.platform||'').toLowerCase(),u=(navigator.userAgent||'').toLowerCase();o=(p.indexOf('win')>=0||u.indexOf('windows')>=0)?'windows':(!/iphone|ipad|ipod/.test(u)&&(p.indexOf('mac')>=0||/macintosh|mac os x/.test(u)))?'macos':'linux';}document.documentElement.dataset.os=o;}catch(e){}})();`
    ],
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    ['link', { rel: 'icon', type: 'image/x-icon', sizes: 'any', href: '/favicon.ico' }],
    ['link', { rel: 'apple-touch-icon', sizes: '180x180', href: '/apple-touch-icon.png' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: light)', content: '#ffffff' }],
    ['meta', { name: 'theme-color', media: '(prefers-color-scheme: dark)', content: '#0b0e14' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'Nikrun' }],
    ['meta', { property: 'og:title', content: siteTitle }],
    ['meta', { property: 'og:description', content: siteDescription }],
    ['meta', { property: 'og:url', content: `${siteUrl}/` }],
    ['meta', { property: 'og:image', content: `${siteUrl}/og-image.png` }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: siteTitle }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: siteTitle }],
    ['meta', { name: 'twitter:description', content: siteDescription }],
    ['meta', { name: 'twitter:image', content: `${siteUrl}/og-image.png` }]
  ],

  markdown: {
    theme: {
      light: 'github-light',
      dark: 'github-dark'
    },
    config(md) {
      enhanceMarkdownTables(md)
      const origCodeGroupOpen = md.renderer.rules['container_code-group_open']
      if (origCodeGroupOpen) {
        md.renderer.rules['container_code-group_open'] = (tokens, idx, options, env, self) =>
          origCodeGroupOpen(tokens, idx, options, env, self).replace(
            /<label data-title="([^"]*?)" for="([^"]*?)">([\s\S]*?)<\/label>/g,
            (_m, _dt, forId, raw) => {
              const title = raw.trim()
              const lower = title.toLowerCase()
              const icon = TAB_ICONS[lower]
              const esc = md.utils.escapeHtml(title)
              if (icon) {
                const tipReason = md.utils.escapeHtml(
                  `Show ${title} commands and sync OS-specific paths across the site.`
                )
                return `<label data-title="${esc}" data-nik-tip-title="${esc}" data-nik-tip="${tipReason}" aria-label="${esc}" for="${forId}">${icon}</label>`
              }
              return `<label data-title="${esc}" aria-label="${esc}" for="${forId}">${esc}</label>`
            }
          )
      }
    }
  },

  vite: {
    resolve: {
      alias: [
        {
          find: /^.*\/VPNavBar\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/NikNavBar.vue', import.meta.url)
          )
        },
        {
          find: /^.*\/VPFooter\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/NikFooter.vue', import.meta.url)
          )
        },
        {
          find: /^.*\/VPHomeFeatures\.vue$/,
          replacement: fileURLToPath(
            new URL('./theme/components/NikHomeFeatures.vue', import.meta.url)
          )
        }
      ]
    }
  },

  themeConfig: {
    siteTitle: 'Nikrun',
    nav: [
      { text: 'Home', link: '/' },
      { text: 'Docs', link: '/docs/', activeMatch: '^/docs/' },
      { text: 'GitHub', link: 'https://github.com/nikrun' }
    ],
    sidebar: {
      '/docs/': [
        {
          text: 'Getting Started',
          items: [
            { text: 'Overview', link: '/docs/' },
            { text: 'Installation', link: '/docs/installation' },
            { text: 'Quickstart', link: '/docs/quickstart' }
          ]
        },
        {
          text: 'Guides',
          items: [
            { text: 'Project', link: '/docs/projects' },
            { text: 'Packages', link: '/docs/packages' },
            { text: 'Building', link: '/docs/builds' },
            { text: 'Running', link: '/docs/running' },
            { text: 'Testing', link: '/docs/testing' },
            { text: 'Cross-Compiling', link: '/docs/cross-compiling' },
            { text: 'SDK', link: '/docs/sdks' }
          ]
        },
        {
          text: 'Integrations',
          items: [
            { text: 'VS Code', link: '/docs/vscode' },
            { text: 'CI/CD', link: '/docs/ci' },
            { text: 'AI Agents', link: '/docs/ai-agents' }
          ]
        },
        {
          text: 'Reference',
          items: [
            { text: 'CLI', link: '/docs/reference/cli' },
            { text: 'Manifest & Lockfile', link: '/docs/reference/manifest' },
            { text: 'Paths & Environment', link: '/docs/reference/environment' },
            { text: 'Glossary', link: '/docs/reference/glossary' },
            { text: 'Changelog', link: '/docs/reference/changelog' },
            { text: 'FAQ & Licensing', link: '/docs/reference/faq' },
            { text: 'Online Presences', link: '/docs/reference/online-presences' },
            { text: 'Privacy Policy', link: '/docs/reference/privacy' }
          ]
        }
      ]
    },
    footer: {
      message:
        'Released under the GNU General Public License v3.0 or later (GPL-3.0-or-later) · <a href="/docs/reference/privacy">Privacy Policy</a>.',
      copyright: 'Copyright © 2026 The Nikrun Contributors'
    },
    search: {
      provider: 'local'
    }
  },

  transformHead({ assets }) {
    return fontPreloadTags(assets)
  },

  transformHtml(html, _id, { siteConfig }) {
    return dropIconsStylesheet(html, {
      base: siteConfig.site.base,
      socialLinks: siteConfig.site.themeConfig.socialLinks
    })
  },

  buildEnd(siteConfig) {
    const sidebarConfig = siteConfig.userConfig.themeConfig?.sidebar
    const docsSidebar =
      sidebarConfig && !Array.isArray(sidebarConfig) ? sidebarConfig['/docs/'] : []
    generateLlmsArtifacts({
      srcDir: siteConfig.srcDir,
      outDir: siteConfig.outDir,
      siteUrl,
      sidebar: Array.isArray(docsSidebar) ? docsSidebar : []
    })
  }
})
