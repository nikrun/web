<script setup lang="ts">
import { inBrowser, useData, withBase } from 'vitepress'
import { computed, onMounted, onUnmounted, ref, watch, type ComponentPublicInstance } from 'vue'
import { enhanceOsCodeInHtml } from '../../os-paths.mjs'

interface HomeFeature {
  title: string
  details?: string
  link?: string
  linkText?: string
  rel?: string
  target?: string
}

type FeatureKind =
  | 'isolation'
  | 'sdks'
  | 'builds'
  | 'packages'
  | 'vscode'
  | 'ci'

type VideoSources = {
  mp4: string
  webm: string
  poster: string
}

type CardMedia =
  | { type: 'image'; light: string; dark: string }
  | { type: 'video'; light: VideoSources; dark: VideoSources }

const FEATURE_KINDS: FeatureKind[] = [
  'isolation',
  'sdks',
  'builds',
  'packages',
  'vscode',
  'ci'
]

const MEDIA_BY_KIND: Record<FeatureKind, CardMedia> = {
  isolation: {
    type: 'video',
    light: {
      mp4: '/home-shots/isolation-light.mp4',
      webm: '/home-shots/isolation-light.webm',
      poster: '/home-shots/isolation-light-poster.png'
    },
    dark: {
      mp4: '/home-shots/isolation-dark.mp4',
      webm: '/home-shots/isolation-dark.webm',
      poster: '/home-shots/isolation-dark-poster.png'
    }
  },
  sdks: {
    type: 'video',
    light: {
      mp4: '/home-shots/sdks-light.mp4',
      webm: '/home-shots/sdks-light.webm',
      poster: '/home-shots/sdks-light-poster.png'
    },
    dark: {
      mp4: '/home-shots/sdks-dark.mp4',
      webm: '/home-shots/sdks-dark.webm',
      poster: '/home-shots/sdks-dark-poster.png'
    }
  },
  builds: {
    type: 'image',
    light: '/home-shots/builds-light.png',
    dark: '/home-shots/builds-dark.png'
  },
  packages: {
    type: 'image',
    light: '/home-shots/packages-light.png',
    dark: '/home-shots/packages-dark.png'
  },
  vscode: {
    type: 'video',
    light: {
      mp4: '/home-shots/vscode-light.mp4',
      webm: '/home-shots/vscode-light.webm',
      poster: '/home-shots/vscode-light-poster.png'
    },
    dark: {
      mp4: '/home-shots/vscode-dark.mp4',
      webm: '/home-shots/vscode-dark.webm',
      poster: '/home-shots/vscode-dark-poster.png'
    }
  },
  ci: {
    type: 'image',
    light: '/home-shots/ci-light.png',
    dark: '/home-shots/ci-dark.png'
  }
}

const { frontmatter } = useData()

const prefersReducedMotion = ref(false)
const videoEls = new Map<string, HTMLVideoElement>()

const features = computed<HomeFeature[]>(() =>
  Array.isArray(frontmatter.value.features) ? frontmatter.value.features : []
)

const grid = computed(() => {
  const length = features.value.length
  if (!length) {
    return undefined
  } else if (length === 2) {
    return 'grid-2'
  } else if (length === 3) {
    return 'grid-3'
  } else if (length % 3 === 0) {
    return 'grid-6'
  } else if (length > 3) {
    return 'grid-4'
  }
  return undefined
})

function mediaForIndex(index: number): CardMedia {
  const kind = FEATURE_KINDS[index % FEATURE_KINDS.length]
  return MEDIA_BY_KIND[kind]
}

function setVideoRef(key: string, el: Element | ComponentPublicInstance | null) {
  if (el instanceof HTMLVideoElement) {
    videoEls.set(key, el)
  } else {
    videoEls.delete(key)
  }
}

let motionQuery: MediaQueryList | null = null

function onMotionChange(e: MediaQueryListEvent) {
  prefersReducedMotion.value = e.matches
}

watch(prefersReducedMotion, (reduced) => {
  if (!inBrowser) return
  for (const video of videoEls.values()) {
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
  <div v-if="features.length" class="VPFeatures VPHomeFeatures">
    <div class="container">
      <div class="items">
        <div
          v-for="(feature, index) in features"
          :key="feature.title"
          class="item"
          :class="[grid]"
        >
          <component
            :is="feature.link ? 'a' : 'div'"
            class="VPFeature"
            :class="{ link: Boolean(feature.link) }"
            :href="feature.link ? withBase(feature.link) : undefined"
            :rel="feature.rel"
            :target="feature.target"
          >
            <div class="nik-card-media" aria-hidden="true">
              <template v-if="mediaForIndex(index).type === 'video'">
                <video
                  :ref="(el) => setVideoRef(`${index}-light`, el)"
                  class="nik-card-shot is-light"
                  :poster="withBase((mediaForIndex(index) as { light: VideoSources }).light.poster)"
                  :autoplay="!prefersReducedMotion"
                  loop
                  muted
                  playsinline
                  preload="metadata"
                >
                  <source
                    :src="withBase((mediaForIndex(index) as { light: VideoSources }).light.webm)"
                    type="video/webm"
                  />
                  <source
                    :src="withBase((mediaForIndex(index) as { light: VideoSources }).light.mp4)"
                    type="video/mp4"
                  />
                </video>
                <video
                  :ref="(el) => setVideoRef(`${index}-dark`, el)"
                  class="nik-card-shot is-dark"
                  :poster="withBase((mediaForIndex(index) as { dark: VideoSources }).dark.poster)"
                  :autoplay="!prefersReducedMotion"
                  loop
                  muted
                  playsinline
                  preload="metadata"
                >
                  <source
                    :src="withBase((mediaForIndex(index) as { dark: VideoSources }).dark.webm)"
                    type="video/webm"
                  />
                  <source
                    :src="withBase((mediaForIndex(index) as { dark: VideoSources }).dark.mp4)"
                    type="video/mp4"
                  />
                </video>
              </template>
              <template v-else>
                <img
                  class="nik-card-shot is-light"
                  :src="withBase((mediaForIndex(index) as { light: string }).light)"
                  alt=""
                  loading="lazy"
                />
                <img
                  class="nik-card-shot is-dark"
                  :src="withBase((mediaForIndex(index) as { dark: string }).dark)"
                  alt=""
                  loading="lazy"
                />
              </template>
            </div>

            <article class="box">
              <h2 class="title" v-html="feature.title"></h2>
              <p v-if="feature.details" class="details" v-html="enhanceOsCodeInHtml(feature.details)"></p>

              <div v-if="feature.linkText" class="link-text">
                <p class="link-text-value">
                  {{ feature.linkText }}
                  <span class="vpi-arrow-right link-text-icon" />
                </p>
              </div>
            </article>
          </component>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.VPFeatures {
  position: relative;
  padding: 0 24px;
}

@media (min-width: 640px) {
  .VPFeatures {
    padding: 0 48px;
  }
}

@media (min-width: 960px) {
  .VPFeatures {
    padding: 0 64px;
  }
}

.container {
  margin: 0 auto;
  max-width: 1152px;
}

.items {
  display: flex;
  flex-wrap: wrap;
  margin: -8px;
}

.item {
  padding: 8px;
  width: 100%;
}

@media (min-width: 640px) {
  .item.grid-2,
  .item.grid-4,
  .item.grid-6 {
    width: calc(100% / 2);
  }
}

@media (min-width: 768px) {
  .item.grid-2,
  .item.grid-4 {
    width: calc(100% / 2);
  }

  .item.grid-3,
  .item.grid-6 {
    width: calc(100% / 3);
  }
}

@media (min-width: 960px) {
  .item.grid-4 {
    width: calc(100% / 4);
  }
}

.VPFeature {
  display: flex;
  flex-direction: column;
  border: 1px solid var(--vp-c-divider);
  border-radius: 0;
  height: 100%;
  overflow: hidden;
  background-color: var(--vp-c-bg-alt);
  transition: border-color 0.25s, background-color 0.25s;
}

.VPFeature.link:hover {
  border-color: var(--nik-accent);
}

.nik-card-media {
  position: relative;
  width: 100%;
  height: 156px;
  overflow: hidden;
  flex-shrink: 0;
}

.nik-card-shot {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  object-position: top left;
  transition: transform 0.35s ease;
}

.VPFeature.link:hover .nik-card-shot {
  transform: scale(1.02);
}

.nik-card-shot.is-light {
  display: none;
}

.dark .nik-card-shot.is-dark {
  display: none;
}

.dark .nik-card-shot.is-light {
  display: block;
}

.box {
  display: flex;
  flex-direction: column;
  flex: 1;
  padding: 18px 24px 24px;
}

.title {
  line-height: 24px;
  font-size: 16px;
  font-weight: 600;
}

.details {
  flex-grow: 1;
  padding-top: 8px;
  line-height: 24px;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-text-2);
}

.link-text {
  padding-top: 8px;
}

.link-text-value {
  display: inline-flex;
  align-items: center;
  font-size: 14px;
  font-weight: 500;
  color: var(--vp-c-brand-1);
  text-decoration-line: underline;
  text-decoration-style: dotted;
  text-decoration-color: var(--nik-accent);
  text-underline-offset: 3px;
  text-decoration-thickness: 1px;
}

.VPFeature.link:hover .link-text-value {
  text-decoration-style: solid;
}

.link-text-icon {
  margin-left: 6px;
}
</style>
