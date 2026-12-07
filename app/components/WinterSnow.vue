<script setup lang="ts">
// 冬季主题的飘雪层：确定性随机（SSR 与 hydration 一致），纯 CSS 动画，不占主线程。
const rand = (i: number) => ((i * 9301 + 49297) % 233280) / 233280

const flakes = Array.from({ length: 44 }, (_, i) => {
  const a = rand(i + 1)
  const b = rand(i + 7)
  const c = rand(i + 13)
  const size = 2 + Math.round(a * 4)
  return {
    id: i,
    left: `${Math.round(a * 980) / 10}%`,
    size,
    delay: -Math.round(b * 240) / 10,
    duration: 10 + Math.round(c * 130) / 10,
    drift: Math.round((b - 0.5) * 130),
    opacity: 0.55 + c * 0.4,
    blur: size <= 3 ? 0.2 : size <= 4 ? 0.6 : 1.1,
  }
})
</script>

<template>
  <div class="snow-layer" aria-hidden="true">
    <span
      v-for="f in flakes"
      :key="f.id"
      class="snow-flake"
      :style="{
        left: f.left,
        width: `${f.size}px`,
        height: `${f.size}px`,
        opacity: f.opacity,
        filter: `blur(${f.blur}px)`,
        animationDelay: `${f.delay}s`,
        animationDuration: `${f.duration}s`,
        '--drift': `${f.drift}px`,
      }"
    />
  </div>
</template>

<style scoped>
.snow-layer{position:fixed;inset:0;z-index:5;overflow:hidden;pointer-events:none;contain:strict}
.snow-flake{
  position:absolute;top:-9vh;border-radius:50%;
  background:radial-gradient(circle at 38% 32%,#ffffff 0%,#d3e6f8 48%,#a9c9e8 100%);
  box-shadow:0 0 7px rgba(108,158,208,.65),0 0 2px rgba(255,255,255,.95);
  animation-name:snow-fall;animation-timing-function:linear;animation-iteration-count:infinite;
  will-change:transform;
}
@keyframes snow-fall{
  0%{transform:translate3d(0,-10vh,0) rotate(0deg)}
  50%{transform:translate3d(var(--drift),52vh,0) rotate(180deg)}
  100%{transform:translate3d(0,112vh,0) rotate(360deg)}
}
@media(max-width:650px){
  .snow-flake{box-shadow:0 0 4px rgba(150,195,235,.4)}
}
@media(prefers-reduced-motion:reduce){
  .snow-flake{animation:none;opacity:.3!important;transform:translate3d(0,30vh,0)!important}
}
</style>
