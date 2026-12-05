import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import NikDocMedia from './components/NikDocMedia.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  enhanceApp({ app }) {
    app.component('NikDocMedia', NikDocMedia)
  }
} satisfies Theme
