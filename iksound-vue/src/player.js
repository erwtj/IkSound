// One audio element for the whole app, so only one thing can play at a time.
import {reactive} from "vue";

const audio = new Audio();
let animationFrameId;

export const player = reactive({
    trackId: null,
    playing: false,
    progress: 0, // 0 to 1
});

const updateProgress = () => {
    cancelAnimationFrame(animationFrameId);
    if (audio.paused) return;

    if (audio.duration)
        player.progress = audio.currentTime / audio.duration;

    animationFrameId = requestAnimationFrame(updateProgress);
};

audio.addEventListener('play', () => {
    player.playing = true;
    updateProgress();
});
audio.addEventListener('pause', () => player.playing = false);

const load = (track) => {
    if (player.trackId === track.id) return;

    audio.src = track.stems.full.lqMp3Url;
    player.trackId = track.id;
    player.progress = 0;
};

const start = () => {
    player.playing = true;
    // Rejects when another track takes over before this one has loaded
    audio.play().catch(() => player.playing = !audio.paused);
};

export const toggle = (track) => {
    if (player.trackId === track.id && player.playing) {
        player.playing = false;
        audio.pause();
        return;
    }

    load(track);
    start();
};

export const playAt = (track, at) => {
    load(track);
    audio.currentTime = at * track.durationMs / 1000;
    player.progress = at;
    start();
};

export const stop = () => {
    audio.pause();
    audio.removeAttribute('src');
    player.trackId = null;
    player.playing = false;
    player.progress = 0;
};
