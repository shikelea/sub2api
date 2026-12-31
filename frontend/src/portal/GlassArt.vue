<script setup lang="ts">
import { useId } from 'vue'
const uid = useId()
</script>
<template>
  <svg viewBox="0 0 440 420" aria-hidden="true" fill="none">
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
    <use :href="'#' + uid + '-glass-unit'" transform="translate(107 158) scale(1.33)" opacity=".7" />
    <use :href="'#' + uid + '-glass-unit'" transform="translate(115 12) scale(1.32)" opacity=".8" />
    <use :href="'#' + uid + '-glass-unit'" transform="translate(269 133) scale(.88)" />
    <use :href="'#' + uid + '-glass-unit'" transform="translate(37 105) scale(1.04)" />
    <use :href="'#' + uid + '-glass-unit'" transform="translate(199 239) scale(.69)" />
    <use :href="'#' + uid + '-glass-unit'" transform="translate(70 287) scale(.33)" />
    <use :href="'#' + uid + '-glass-unit'" transform="translate(346 65) scale(.28)" />
  </svg>
</template>
