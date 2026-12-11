import '@fontsource-variable/geist'
import '@fontsource-variable/geist-mono'
import type { Theme } from 'vitepress'
import DefaultTheme from 'vitepress/theme-without-fonts'
import NikDocMedia from './components/NikDocMedia.vue'
import NikLayout from './components/NikLayout.vue'
import NikOs from './components/NikOs.vue'
import './custom.css'

export default {
  extends: DefaultTheme,
  Layout: NikLayout,
  enhanceApp({ app }) {
    app.component('NikDocMedia', NikDocMedia)
    app.component('NikOs', NikOs)
  }
} satisfies Theme
