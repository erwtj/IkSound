import corsProxy from "./corsSetting.js";

export const formatTime = (seconds) => {
    const whole = Math.floor(seconds);
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

export const download = (track) => {
    fetch(corsProxy.value + track.stems.full.lqMp3Url)
        .then(response => response.blob())
        .then(blob => {
            const url = window.URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = track.isSfx ? track.title : track.title + ' - ' + track.creatives.mainArtists[0].name;
            a.click();
            window.URL.revokeObjectURL(url);
            a.remove();
        });
};
