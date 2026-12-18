<script lang="ts" setup>
import { ref } from 'vue'

const svg = ref<SVGSVGElement | null>(null)
const playing = ref(false)

function play() {
  if (playing.value) return
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  playing.value = true
  svg.value?.querySelector<SVGAnimateElement>('animate')?.beginElement()
}

function onEnd(event: AnimationEvent) {
  if (event.animationName === 'nik-logo-turn') playing.value = false
}

defineExpose({ play })
</script>

<template>
  <svg
    ref="svg"
    class="nik-logo"
    :class="{ playing }"
    viewBox="0 0 256 256"
    role="img"
    aria-label="Nikrun"
    @animationend="onEnd"
  >
    <g class="face">
      <rect class="eye wink" x="32" y="64" width="32" height="32" />
      <rect class="eye cheek" x="32" y="160" width="32" height="32" />
      <path
        class="mouth"
        d="M96 68L149 68L224 128L149 188L96 188L96 164L140.58 164L185.58 128L140.58 92L96 92Z"
      >
        <animate
          attributeName="d"
          begin="indefinite"
          dur="4.5s"
          calcMode="spline"
          keyTimes="0;0.46;0.53;0.58;0.66;0.76;1"
          keySplines="0 0 1 1;0.2 0.6 0.4 1;0.4 0 0.6 1;0.4 0 0.6 1;0.4 0 0.2 1;0 0 1 1"
          values="M96 68L149 68L224 128L149 188L96 188L96 164L140.58 164L185.58 128L140.58 92L96 92Z;
                  M96 68L149 68L224 128L149 188L96 188L96 164L140.58 164L185.58 128L140.58 92L96 92Z;
                  M78.4 68L140.2 68L237.2 128L140.2 188L78.4 188L78.4 164L135.54 164L190.44 128L135.54 92L78.4 92Z;
                  M80 68L141 68L236 128L141 188L80 188L80 164L136 164L190 128L136 92L80 92Z;
                  M80 68L141 68L236 128L141 188L80 188L80 164L136 164L190 128L136 92L80 92Z;
                  M96 68L149 68L224 128L149 188L96 188L96 164L140.58 164L185.58 128L140.58 92L96 92Z;
                  M96 68L149 68L224 128L149 188L96 188L96 164L140.58 164L185.58 128L140.58 92L96 92Z"
        />
      </path>
    </g>
  </svg>
</template>

<style scoped>
.nik-logo {
  --logo-eye: #e5a000;
  --logo-mouth: #111111;
  margin-right: 8px;
  height: var(--vp-nav-logo-height);
  width: var(--vp-nav-logo-height);
  flex-shrink: 0;
}

.eye {
  fill: var(--logo-eye);
  transform-box: fill-box;
  transform-origin: center;
}

.mouth {
  fill: var(--logo-mouth);
  transform-box: fill-box;
  transform-origin: center;
}

.face {
  transform-origin: 128px 128px;
}

.playing .face { animation: nik-logo-turn 4.5s forwards; }
.playing .wink { animation: nik-logo-wink 4.5s forwards; }
.playing .cheek { animation: nik-logo-squint 4.5s forwards; }
.playing .mouth { animation: nik-logo-lift 4.5s forwards; }

@keyframes nik-logo-turn {
  0%, 8%  { transform: rotate(0deg) scale(1, 1); animation-timing-function: cubic-bezier(.4,0,.6,1); }
  13%     { transform: rotate(-9deg) scale(1.03, .97); animation-timing-function: cubic-bezier(.3,0,.2,1); }
  24%     { transform: rotate(98deg) scale(.97, 1.03); animation-timing-function: ease-in-out; }
  29%     { transform: rotate(88deg) scale(1.01, .99); animation-timing-function: ease-in-out; }
  33%, 52% { transform: rotate(90deg) scale(1, 1); animation-timing-function: ease-in-out; }
  62%     { transform: rotate(83deg) scale(1.02, 1.02); animation-timing-function: ease-in-out; }
  72%     { transform: rotate(90deg) scale(1, 1); animation-timing-function: cubic-bezier(.4,0,.6,1); }
  78%     { transform: rotate(94deg) scale(1.02, .98); animation-timing-function: cubic-bezier(.3,0,.2,1); }
  90%     { transform: rotate(-7deg) scale(.98, 1.02); animation-timing-function: ease-in-out; }
  94%, 100% { transform: rotate(0deg) scale(1, 1); }
}

@keyframes nik-logo-wink {
  0%, 36% { transform: scaleX(1); animation-timing-function: cubic-bezier(.5,0,1,.6); }
  40%     { transform: scaleX(.08); animation-timing-function: linear; }
  45%     { transform: scaleX(.08); animation-timing-function: cubic-bezier(.3,1.5,.6,1); }
  50%, 100% { transform: scaleX(1); }
}

@keyframes nik-logo-squint {
  0%, 54% { transform: scaleX(1); animation-timing-function: ease-in-out; }
  60%, 66% { transform: scaleX(.8); animation-timing-function: ease-in-out; }
  74%, 100% { transform: scaleX(1); }
}

@keyframes nik-logo-lift {
  0%, 46% { transform: translateX(0); animation-timing-function: cubic-bezier(.34,1.56,.64,1); }
  58%, 66% { transform: translateX(10px); animation-timing-function: ease-in-out; }
  76%, 100% { transform: translateX(0); }
}
</style>

<style>
html.dark .nik-logo {
  --logo-eye: #facc15;
  --logo-mouth: #f1f5f9;
}
</style>
