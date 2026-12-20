<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, onMounted, ref } from 'vue'
import { HOME_MEDIA, HOME_SHOTS, mediaFiles } from '../../media.mjs'
import { enhanceOsCodeInHtml } from '../../os-paths.mjs'
import { vLazyPlay } from '../composables/useLazyVideo'

interface HomeFeature {
  title: string
  details?: string
  link?: string
  linkText?: string
  rel?: string
  target?: string
}

type MediaFiles = { video?: string; poster?: string; image?: string }

interface CardMedia {
  type: 'video' | 'image'
  light: MediaFiles
  dark: MediaFiles
}

const { frontmatter, isDark } = useData()

// The server cannot know the visitor's theme, so it renders both stills
// (lazy, the hidden one is never fetched). After mounting, a single video
// for the shown theme replaces them; its poster loads only near the viewport.
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const cardMedia: CardMedia[] = HOME_MEDIA.map(({ name, type }) => ({
  type: type as CardMedia['type'],
  light: mediaFiles(HOME_SHOTS, name, type, 'light'),
  dark: mediaFiles(HOME_SHOTS, name, type, 'dark')
}))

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
  return cardMedia[index % cardMedia.length]
}

// The cards show the opposite theme's shot for contrast: dark shots on the light page.
function shownFiles(media: CardMedia): MediaFiles {
  return isDark.value ? media.light : media.dark
}

function still(files: MediaFiles) {
  return withBase((files.image ?? files.poster)!)
}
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
              <video
                v-if="mediaForIndex(index).type === 'video' && mounted"
                :key="shownFiles(mediaForIndex(index)).video"
                v-lazy-play
                class="nik-card-shot"
                :src="withBase(shownFiles(mediaForIndex(index)).video!)"
                :data-poster="withBase(shownFiles(mediaForIndex(index)).poster!)"
                :width="HOME_SHOTS.width"
                :height="HOME_SHOTS.height"
                loop
                muted
                playsinline
                preload="none"
              />
              <template v-else>
                <img
                  class="nik-card-shot is-light"
                  :src="still(mediaForIndex(index).light)"
                  alt=""
                  :width="HOME_SHOTS.width"
                  :height="HOME_SHOTS.height"
                  loading="lazy"
                  decoding="async"
                />
                <img
                  class="nik-card-shot is-dark"
                  :src="still(mediaForIndex(index).dark)"
                  alt=""
                  :width="HOME_SHOTS.width"
                  :height="HOME_SHOTS.height"
                  loading="lazy"
                  decoding="async"
                />
              </template>
            </div>

            <article class="box">
              <h2 class="title" v-html="feature.title"></h2>
              <p v-if="feature.details" class="details" v-html="enhanceOsCodeInHtml(feature.details)"></p>

              <div v-if="feature.linkText" class="link-text">
                <p class="link-text-value">
                  <span class="link-text-label">{{ feature.linkText }}</span>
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
  color: var(--vp-c-text-1);
}

.link-text-label {
  text-decoration-line: underline;
  text-decoration-style: solid;
  text-decoration-color: var(--nik-accent);
  text-underline-offset: 3px;
  text-decoration-thickness: var(--nik-line-size);
  transition:
    text-decoration-color 0.15s ease,
    background-color 0.15s ease;
}

.VPFeature.link:hover .link-text-label {
  background-color: var(--vp-c-brand-soft);
  text-decoration-color: var(--nik-accent-hover);
}

.link-text-icon {
  margin-left: 6px;
}
</style>
