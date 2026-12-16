<script setup>
import {ref} from "vue";
import Waveform from "./Waveform.vue";
import {player, playAt} from "../player.js";

const props = defineProps({
  track: Object
});

const hover = ref(null); // 0 to 1, null when the mouse is elsewhere

const positionOf = (e) => {
  const box = e.currentTarget.getBoundingClientRect();
  return Math.min(Math.max((e.clientX - box.left) / box.width, 0), 1);
};

const seek = (e) => playAt(props.track, positionOf(e));
</script>

<template>
  <div class="relative cursor-pointer" @click="seek" @mousemove="hover = positionOf($event)" @mouseleave="hover = null">
    <span v-if="hover !== null" class="h-full absolute z-10 w-px bg-white/40 top-0 pointer-events-none" :style="`left: ${hover * 100}%;`"></span>
    <span v-if="player.trackId === track.id" class="h-full absolute z-10 w-px bg-white top-0" :style="`left: ${player.progress * 100}%;`"></span>
    <Waveform :waveform-url="track.stems.full.waveformUrl"/>
  </div>
</template>
