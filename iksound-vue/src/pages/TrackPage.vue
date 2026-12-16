<script setup>
import {useRoute} from "vue-router";
import {computed, onMounted, ref} from "vue";
import {api} from "../api.js";
import WaveformPlayer from "../components/WaveformPlayer.vue";
import TrackListItem from "../components/TrackListItem.vue";
import {player, toggle} from "../player.js";
import {download, formatTime} from "../utils.js";

const route = useRoute();

const track = ref();
const failed = ref(false);
const similar = ref([]);
const allTags = ref(false);
const TAG_LIMIT = 6; // more would make the card taller than the cover

const shownTags = computed(() =>
    allTags.value ? track.value.metadataTags : track.value.metadataTags.slice(0, TAG_LIMIT)
);

// Epidemic has no open "similar" endpoint, so search on the same genre and mood
function fetchSimilar(source) {
  const genre = source.genres?.[0]?.slug;
  if (!genre) return;

  api.get(`json/search/${source.isSfx ? 'sfx' : 'tracks'}/`, {
    params: {genres: genre, moods: source.moods?.[0]?.slug, limit: 9, sort: 'relevance', order: 'desc'}
  }).then((response) => {
    similar.value = Object.values(response.data.entities.tracks)
        .filter((other) => other.id !== source.id)
        .slice(0, 8);
  }).catch((error) => {
    console.error("Error fetching similar tracks:", error);
  });
}

function fetchTrack(trackId) {
  api.get(`json/track/${trackId}`).then((response) => {
    track.value = response.data;
    fetchSimilar(response.data);
  }).catch((error) => {
    console.error("Error fetching track:", error);
    failed.value = true;
  });
}

const url = computed(() => {
  return track.value.isSfx ?
      `https://www.epidemicsound.com/sound-effects/tracks/${track.value.kosmosId}` :
      `https://www.epidemicsound.com/track/${track.value.publicSlug}`;
})

const playing = computed(() => player.playing && player.trackId === track.value.id);

const elapsed = computed(() =>
    player.trackId === track.value.id ? player.progress * track.value.durationMs / 1000 : 0
);

const capitalize = (text) => text.charAt(0).toUpperCase() + text.slice(1);

const names = (people) => (people ?? []).map((person) => person.name).join(', ');

// Only rows with a value are shown
const details = computed(() => {
  const t = track.value;
  return [
    ['Length', formatTime(t.length)],
    ['BPM', t.bpm || null],
    ['Energy', t.energyLevel && capitalize(t.energyLevel)],
    ['Vocals', t.isSfx ? null : (t.hasVocals ? 'Yes' : 'No')],
    ['Released', t.releaseDate && new Date(t.releaseDate).toLocaleDateString(undefined, {dateStyle: 'long'})],
    ['Composers', names(t.creatives.composers)],
    ['Producers', names(t.creatives.producers)],
    ['Featuring', names(t.creatives.featuredArtists)],
  ].filter(([, value]) => value);
});

const tagLists = computed(() => [
  {label: 'Genres', type: 'genre', tags: track.value.genres ?? []},
  {label: 'Moods', type: 'mood', tags: track.value.moods ?? []},
].filter((list) => list.tags.length > 0));

const copyLink = () => {
  navigator.clipboard.writeText(window.location.href);
};

onMounted(() => {
  const trackId = route.params.id;
  fetchTrack(trackId);
});
</script>

<template>
  <div v-if="failed" class="fade-in w-full text-center">
    <strong>Could not load this track...</strong>
    <p class="text-secondary">Check the link or try again later</p>
  </div>

  <div v-else-if="track" class="fade-in flex flex-col gap-4 pe-4 lg:pe-0">
    <div class="bg-gradient flex flex-col lg:flex-row p-6 gap-6">
      <div class="flex flex-row flex-wrap content-start gap-6 lg:w-1/2">
        <img :src="track.coverArt.baseUrl + track.coverArt.sizes.M" :alt="track.title" class="size-40 xl:size-52"/>

        <div class="flex flex-col gap-1 flex-1 min-w-44">
          <h4 class="text-secondary">{{ track.isSfx ? "Sound Effect" : "Track" }}</h4>
          <h1 class="text-2xl leading-tight break-words line-clamp-3" :title="track.title">{{ track.title }}</h1>
          <p v-if="track.creatives.mainArtists.length > 0">
            <span class="text-secondary">By </span>
            <template v-for="(artist, index) in track.creatives.mainArtists" :key="artist.slug">
              <span v-if="index > 0">, </span>
              <a class="clickable-link" target="_blank" :href="`https://www.epidemicsound.com/artists/${artist.slug}`">{{ artist.name }}</a>
            </template>
          </p>

          <div class="flex flex-row text-secondary mt-auto">
            <a class="empty-btn" :href="url" target="_blank" title="Open on Epidemic Sound">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
              </svg>
            </a>
            <a class="empty-btn" :href="track.stems.full.lqMp3Url" :download="track.title" @click.prevent="download(track)" title="Download preview">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor"
                   class="size-6">
                <path stroke-linecap="round" stroke-linejoin="round"
                      d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3"/>
              </svg>
            </a>
            <button class="empty-btn" type="button" @click="copyLink" title="Copy link">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-6">
                <path stroke-linecap="round" stroke-linejoin="round" d="M13.19 8.688a4.5 4.5 0 0 1 1.242 7.244l-4.5 4.5a4.5 4.5 0 0 1-6.364-6.364l1.757-1.757m13.35-.622 1.757-1.757a4.5 4.5 0 0 0-6.364-6.364l-4.5 4.5a4.5 4.5 0 0 0 1.242 7.244" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-3 lg:w-1/2 min-w-0 text-sm border-white/10 border-t pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6">
        <div class="grid grid-cols-[auto_1fr] items-baseline gap-x-4 gap-y-1.5">
          <template v-for="list in tagLists" :key="list.type">
            <h2 class="text-secondary">{{ list.label }}</h2>
            <div class="flex flex-row flex-wrap gap-1.5">
              <RouterLink v-for="tag in list.tags" :key="tag.slug" class="chip clickable-link"
                          :to="{path: '/search', query: {[list.type]: tag.slug, sfx: String(track.isSfx)}}">
                {{ tag.displayTag }}
              </RouterLink>
            </div>
          </template>

          <template v-if="track.metadataTags?.length">
            <h2 class="text-secondary">Tags</h2>
            <div class="flex flex-row flex-wrap gap-1.5">
              <span v-for="tag in shownTags" :key="tag" class="chip text-secondary">{{ tag }}</span>
              <button v-if="track.metadataTags.length > TAG_LIMIT" type="button" class="chip clickable-link" @click="allTags = !allTags">
                {{ allTags ? 'Less' : `+${track.metadataTags.length - TAG_LIMIT} more` }}
              </button>
            </div>
          </template>
        </div>

        <dl class="grid grid-cols-1 xl:grid-cols-2 gap-x-6 mt-auto">
          <div v-for="[label, value] in details" :key="label" class="flex flex-row gap-2 min-w-0">
            <dt class="text-secondary">{{ label }}</dt>
            <dd class="truncate" :title="value">{{ value }}</dd>
          </div>
        </dl>
      </div>
    </div>

    <div class="bg-gradient flex flex-row items-center h-20 gap-4 pe-4">
      <button class="empty-btn h-full" type="button" @click="toggle(track)" :aria-label="playing ? 'Pause' : 'Play'">
        <svg v-if="!playing" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-8">
          <path stroke-linecap="round" stroke-linejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z"/>
        </svg>
        <svg v-else xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" class="size-8">
          <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5"/>
        </svg>
      </button>

      <WaveformPlayer :track="track" class="flex-1 h-14"/>

      <span class="text-secondary text-sm tabular-nums">{{ formatTime(elapsed) }} / {{ formatTime(track.length) }}</span>
    </div>

    <template v-if="similar.length">
      <hr class="border-white/10 my-2"/>
      <h2 class="text-xl">Similar {{ track.isSfx ? 'sound effects' : 'tracks' }}</h2>
      <ul class="flex flex-col gap-2">
        <li v-for="other in similar" :key="other.id">
          <TrackListItem :track="other"/>
        </li>
      </ul>
    </template>
  </div>
</template>

<style scoped>
@property --gradient-end {
  syntax: '<color>';
  initial-value: #212529;
  inherits: false;
}

.chip {
  @apply rounded-full px-2.5 py-0.5 bg-white bg-opacity-5;
}

.empty-btn {
  border: none;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
  outline: inherit;
  align-content: center;
  text-align-last: center;
  place-items: center;
  aspect-ratio: 1;

  padding: 0.75rem;
}

.empty-btn:hover {
  background-color: #282828;
}

.empty-btn:active {
  background-color: #3b3b3b;
}
</style>
