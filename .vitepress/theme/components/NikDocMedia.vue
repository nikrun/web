<script setup lang="ts">
import { inBrowser, withBase } from 'vitepress'
import { computed, onMounted, onUnmounted, ref, watch, type ComponentPublicInstance } from 'vue'

export type DocMediaId =
  | 'isolation'
  | 'sdks'
  | 'builds'
  | 'packages'
  | 'vscode'
  | 'vscode-debugging'
  | 'vscode-testing'
  | 'vscode-continuous-run'
  | 'vscode-coverage'
  | 'vscode-sidebar'
  | 'vscode-profiles'
  | 'ci'

const props = defineProps<{
  id: DocMediaId
  alt?: string
  caption?: string
}>()

type VideoSources = {
  mp4: string
  webm: string
  poster: string
}

type DocMediaEntry =
  | { type: 'image'; light: string; dark: string; defaultAlt: string }
  | { type: 'video'; light: VideoSources; dark: VideoSources; defaultAlt: string }

const MEDIA_MAP: Record<DocMediaId, DocMediaEntry> = {
  isolation: {
    type: 'video',
    defaultAlt: 'Installing nik strictly in user scope (~/.nikrun) and initializing a Free Pascal project',
    light: {
      mp4: '/docs-shots/isolation-light.mp4',
      webm: '/docs-shots/isolation-light.webm',
      poster: '/docs-shots/isolation-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/isolation-dark.mp4',
      webm: '/docs-shots/isolation-dark.webm',
      poster: '/docs-shots/isolation-dark-poster.png'
    }
  },
  sdks: {
    type: 'video',
    defaultAlt: 'Installing a portable Free Pascal Compiler with nik sdk install 3.2.4',
    light: {
      mp4: '/docs-shots/sdks-light.mp4',
      webm: '/docs-shots/sdks-light.webm',
      poster: '/docs-shots/sdks-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/sdks-dark.mp4',
      webm: '/docs-shots/sdks-dark.webm',
      poster: '/docs-shots/sdks-dark-poster.png'
    }
  },
  builds: {
    type: 'image',
    defaultAlt: 'Declarative nik.yaml project manifest open in VS Code',
    light: '/docs-shots/builds-light.png',
    dark: '/docs-shots/builds-dark.png'
  },
  packages: {
    type: 'image',
    defaultAlt: 'Cryptographic nik.lock dependency lockfile open in VS Code',
    light: '/docs-shots/packages-light.png',
    dark: '/docs-shots/packages-dark.png'
  },
  vscode: {
    type: 'video',
    defaultAlt: 'Object Pascal syntax highlighting, hover, completion, signature help, Go to Definition, and inactive region dimming in VS Code',
    light: {
      mp4: '/docs-shots/vscode-light.mp4',
      webm: '/docs-shots/vscode-light.webm',
      poster: '/docs-shots/vscode-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/vscode-dark.mp4',
      webm: '/docs-shots/vscode-dark.webm',
      poster: '/docs-shots/vscode-dark-poster.png'
    }
  },
  'vscode-debugging': {
    type: 'video',
    defaultAlt: 'Zero-config F5 Free Pascal debugging in VS Code with breakpoints, stepping, call stack, and record variable expansion',
    light: {
      mp4: '/docs-shots/vscode-debugging-light.mp4',
      webm: '/docs-shots/vscode-debugging-light.webm',
      poster: '/docs-shots/vscode-debugging-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/vscode-debugging-dark.mp4',
      webm: '/docs-shots/vscode-debugging-dark.webm',
      poster: '/docs-shots/vscode-debugging-dark-poster.png'
    }
  },
  'vscode-testing': {
    type: 'video',
    defaultAlt: 'Native VS Code Test Explorer discovering and running Free Pascal fpcunit tests live via nik test',
    light: {
      mp4: '/docs-shots/vscode-testing-light.mp4',
      webm: '/docs-shots/vscode-testing-light.webm',
      poster: '/docs-shots/vscode-testing-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/vscode-testing-dark.mp4',
      webm: '/docs-shots/vscode-testing-dark.webm',
      poster: '/docs-shots/vscode-testing-dark-poster.png'
    }
  },
  'vscode-continuous-run': {
    type: 'video',
    defaultAlt: 'Continuous Run watch mode in VS Code automatically re-running Free Pascal tests on every save with inline Expected/Actual diffs',
    light: {
      mp4: '/docs-shots/vscode-continuous-run-light.mp4',
      webm: '/docs-shots/vscode-continuous-run-light.webm',
      poster: '/docs-shots/vscode-continuous-run-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/vscode-continuous-run-dark.mp4',
      webm: '/docs-shots/vscode-continuous-run-dark.webm',
      poster: '/docs-shots/vscode-continuous-run-dark-poster.png'
    }
  },
  'vscode-coverage': {
    type: 'video',
    defaultAlt: 'Native Free Pascal code coverage in VS Code showing statement, branch, and declaration percentages alongside inline execution counts',
    light: {
      mp4: '/docs-shots/vscode-coverage-light.mp4',
      webm: '/docs-shots/vscode-coverage-light.webm',
      poster: '/docs-shots/vscode-coverage-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/vscode-coverage-dark.mp4',
      webm: '/docs-shots/vscode-coverage-dark.webm',
      poster: '/docs-shots/vscode-coverage-dark-poster.png'
    }
  },
  'vscode-sidebar': {
    type: 'video',
    defaultAlt: 'Nikrun Sidebar in VS Code showing Projects, Dependencies, and installing a Free Pascal Compiler',
    light: {
      mp4: '/docs-shots/vscode-sidebar-light.mp4',
      webm: '/docs-shots/vscode-sidebar-light.webm',
      poster: '/docs-shots/vscode-sidebar-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/vscode-sidebar-dark.mp4',
      webm: '/docs-shots/vscode-sidebar-dark.webm',
      poster: '/docs-shots/vscode-sidebar-dark-poster.png'
    }
  },
  'vscode-profiles': {
    type: 'video',
    defaultAlt: 'Switching active nik.yaml profiles via VS Code Language Status with live inactive-region updates',
    light: {
      mp4: '/docs-shots/vscode-profiles-light.mp4',
      webm: '/docs-shots/vscode-profiles-light.webm',
      poster: '/docs-shots/vscode-profiles-light-poster.png'
    },
    dark: {
      mp4: '/docs-shots/vscode-profiles-dark.mp4',
      webm: '/docs-shots/vscode-profiles-dark.webm',
      poster: '/docs-shots/vscode-profiles-dark-poster.png'
    }
  },
  ci: {
    type: 'image',
    defaultAlt: 'Native nik build and nik test output in the terminal',
    light: '/docs-shots/ci-light.png',
    dark: '/docs-shots/ci-dark.png'
  }
}

const entry = computed(() => MEDIA_MAP[props.id])
const resolvedAlt = computed(() => props.alt || entry.value.defaultAlt)

const prefersReducedMotion = ref(false)
const lightVideo = ref<HTMLVideoElement | null>(null)
const darkVideo = ref<HTMLVideoElement | null>(null)

function bindVideoRef(target: 'light' | 'dark', el: Element | ComponentPublicInstance | null) {
  const video = el instanceof HTMLVideoElement ? el : null
  if (target === 'light') {
    lightVideo.value = video
  } else {
    darkVideo.value = video
  }
}

let motionQuery: MediaQueryList | null = null

function onMotionChange(e: MediaQueryListEvent) {
  prefersReducedMotion.value = e.matches
}

watch(prefersReducedMotion, (reduced) => {
  if (!inBrowser) return
  for (const video of [lightVideo.value, darkVideo.value]) {
    if (!video) continue
    if (reduced) {
      video.pause()
    } else {
      video.play().catch(() => {})
    }
  }
})

onMounted(() => {
  if (!inBrowser || typeof window.matchMedia !== 'function') return
  motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  prefersReducedMotion.value = motionQuery.matches
  motionQuery.addEventListener('change', onMotionChange)
})

onUnmounted(() => {
  motionQuery?.removeEventListener('change', onMotionChange)
})
</script>

<template>
  <figure class="nik-doc-media">
    <div class="nik-doc-frame">
      <template v-if="entry.type === 'video'">
        <video
          :ref="(el) => bindVideoRef('light', el)"
          class="nik-doc-asset is-light"
          :poster="withBase(entry.light.poster)"
          :aria-label="resolvedAlt"
          :autoplay="!prefersReducedMotion"
          controls
          loop
          muted
          playsinline
          preload="metadata"
        >
          <source :src="withBase(entry.light.webm)" type="video/webm" />
          <source :src="withBase(entry.light.mp4)" type="video/mp4" />
        </video>
        <video
          :ref="(el) => bindVideoRef('dark', el)"
          class="nik-doc-asset is-dark"
          :poster="withBase(entry.dark.poster)"
          :aria-label="resolvedAlt"
          :autoplay="!prefersReducedMotion"
          controls
          loop
          muted
          playsinline
          preload="metadata"
        >
          <source :src="withBase(entry.dark.webm)" type="video/webm" />
          <source :src="withBase(entry.dark.mp4)" type="video/mp4" />
        </video>
      </template>
      <template v-else>
        <img
          class="nik-doc-asset is-light"
          :src="withBase(entry.light)"
          :alt="resolvedAlt"
          loading="lazy"
        />
        <img
          class="nik-doc-asset is-dark"
          :src="withBase(entry.dark)"
          :alt="resolvedAlt"
          loading="lazy"
        />
      </template>
    </div>
    <figcaption v-if="caption" class="nik-doc-caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.nik-doc-media {
  margin: 20px 0 24px;
  max-width: 960px;
}

.nik-doc-frame {
  border: 1px solid var(--vp-c-divider);
  border-radius: 0;
  overflow: hidden;
  background-color: var(--vp-c-bg-alt);
}

.nik-doc-asset {
  display: block;
  width: 100%;
  height: auto;
}

.nik-doc-asset.is-dark {
  display: none;
}

.dark .nik-doc-asset.is-light {
  display: none;
}

.dark .nik-doc-asset.is-dark {
  display: block;
}

.nik-doc-caption {
  margin-top: 8px;
  font-size: 13px;
  color: var(--vp-c-text-3);
}
</style>
