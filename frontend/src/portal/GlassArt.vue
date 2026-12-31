<script setup lang="ts">
import { useId } from 'vue'
defineProps<{ animated?: boolean }>()
const uid = useId()
</script>
<template>
  <svg :class="{ floating: animated }" viewBox="0 0 440 420" aria-hidden="true" fill="none">
    <defs>
      <linearGradient :id="uid + '-ice'" x2=".75" y2="1">
        <stop stop-color="#fff" />
        <stop offset=".38" stop-color="#9cf0ff" />
        <stop offset=".75" stop-color="#6585ff" />
        <stop offset="1" stop-color="#272abb" />
      </linearGradient>
      <linearGradient :id="uid + '-film'" x2="1" y2=".4">
        <stop stop-color="#4d57ff" />
        <stop offset=".49" stop-color="#aecaff" />
        <stop offset="1" stop-color="#f4ffff" />
      </linearGradient>
      <linearGradient :id="uid + '-lid'" x2="1" y2="1">
        <stop stop-color="#54e4ff" />
        <stop offset=".55" stop-color="#eefaff" />
        <stop offset="1" stop-color="#ffb9ed" />
      </linearGradient>
      <g :id="uid + '-glass-unit'" stroke="white" stroke-width="1.4" stroke-opacity=".8">
        <path d="M0 31 80 0 162 28 82 62Z" :fill="'url(#' + uid + '-lid)'" />
        <path d="M0 31 82 62V158L0 123Z" :fill="'url(#' + uid + '-ice)'" />
        <path d="M82 62 162 28V124L82 158Z" :fill="'url(#' + uid + '-film)'" />
        <path d="M0 123 80 94 162 124 82 158Z" fill="#243fff" opacity=".25" />
        <path d="M80 0V94" opacity=".5" />
      </g>
    </defs>
    <ellipse cx="215" cy="377" rx="124" ry="14" fill="#5257f5" opacity=".23" style="filter: blur(14px)" />
    <g><use :href="'#' + uid + '-glass-unit'" transform="translate(107 158) scale(1.33)" opacity=".7" /></g>
    <g><use :href="'#' + uid + '-glass-unit'" transform="translate(115 12) scale(1.32)" opacity=".8" /></g>
    <g><use :href="'#' + uid + '-glass-unit'" transform="translate(269 133) scale(.88)" /></g>
    <g><use :href="'#' + uid + '-glass-unit'" transform="translate(37 105) scale(1.04)" /></g>
    <g><use :href="'#' + uid + '-glass-unit'" transform="translate(199 239) scale(.69)" /></g>
    <g><use :href="'#' + uid + '-glass-unit'" transform="translate(70 287) scale(.33)" /></g>
    <g><use :href="'#' + uid + '-glass-unit'" transform="translate(346 65) scale(.28)" /></g>
  </svg>
</template>

<style scoped>
@media (prefers-reduced-motion: no-preference) {
  .floating > g {
    animation: drift 6s ease-in-out infinite;
    transform-box: fill-box;
    transform-origin: center;
  }
  .floating > g:nth-of-type(2n) {
    animation-delay: -2.6s;
    animation-duration: 7.6s;
  }
  .floating > g:nth-of-type(3n) {
    animation-delay: -4.2s;
    animation-duration: 5.5s;
  }
  .floating > g:nth-of-type(n + 6) {
    animation-duration: 4.2s;
  }
  .floating ellipse {
    transform-origin: center;
    transform-box: fill-box;
    animation: shade 6s ease-in-out infinite;
  }
  @keyframes drift {
    0%,
    100% {
      transform: translateY(6px);
    }
    50% {
      transform: translateY(-11px) rotate(1.8deg);
    }
  }
  @keyframes shade {
    50% {
      opacity: 0.13;
      transform: scaleX(0.78);
    }
  }
}
</style>
