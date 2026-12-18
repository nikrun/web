<script setup lang="ts">
import { useData, withBase } from 'vitepress'
import { computed, onMounted, ref } from 'vue'
import { DOC_MEDIA, DOC_SHOTS, mediaFiles } from '../../media.mjs'
import { vLazyPlay } from '../composables/useLazyVideo'

const props = defineProps<{
  id: string
  alt?: string
  caption?: string
}>()

const { isDark } = useData()

// The server cannot know the visitor's theme, so it renders both posters
// (lazy, the hidden one is never fetched). After mounting, a single video
// for the current theme replaces them; its poster loads only near the viewport.
const mounted = ref(false)
onMounted(() => {
  mounted.value = true
})

const entry = computed(() => DOC_MEDIA[props.id as keyof typeof DOC_MEDIA])
const resolvedAlt = computed(() => props.alt || entry.value.alt)
const lightFiles = computed(() => mediaFiles(DOC_SHOTS, props.id, entry.value.type, 'light'))
const darkFiles = computed(() => mediaFiles(DOC_SHOTS, props.id, entry.value.type, 'dark'))
const currentFiles = computed(() => (isDark.value ? darkFiles.value : lightFiles.value))

function still(files: { image?: string; poster?: string }) {
  return withBase((files.image ?? files.poster)!)
}
</script>

<template>
  <figure class="nik-doc-media">
    <div class="nik-doc-frame">
      <video
        v-if="entry.type === 'video' && mounted"
        :key="currentFiles.video"
        v-lazy-play
        class="nik-doc-asset"
        :src="withBase(currentFiles.video!)"
        :data-poster="withBase(currentFiles.poster!)"
        :width="DOC_SHOTS.width"
        :height="DOC_SHOTS.height"
        :aria-label="resolvedAlt"
        controls
        loop
        muted
        playsinline
        preload="none"
      />
      <template v-else>
        <img
          class="nik-doc-asset is-light"
          :src="still(lightFiles)"
          :alt="resolvedAlt"
          :width="DOC_SHOTS.width"
          :height="DOC_SHOTS.height"
          loading="lazy"
          decoding="async"
        />
        <img
          class="nik-doc-asset is-dark"
          :src="still(darkFiles)"
          :alt="resolvedAlt"
          :width="DOC_SHOTS.width"
          :height="DOC_SHOTS.height"
          loading="lazy"
          decoding="async"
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
