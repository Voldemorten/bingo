// All sounds are made in the browser, so there are no audio files to load.
let audio: AudioContext | undefined
let clickBuffer: AudioBuffer
let lastClick = 0

// Browsers only allow sound that starts from a click, so call this in the click handler
export const unlockSound = () => {
    const Context = window.AudioContext || (window as any).webkitAudioContext
    if (!Context) return
    if (!audio) {
        audio = new Context() as AudioContext
        clickBuffer = audio.createBuffer(1, audio.sampleRate * 0.04, audio.sampleRate)
        const data = clickBuffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) {
            const t = i / audio.sampleRate
            data[i] = (Math.sin(t * 2 * Math.PI * 2100) + Math.random() - 0.5) * Math.exp(-t * 160)
        }
    }
    audio.resume()
}

export const playClick = (volume: number) => {
    if (!audio || audio.currentTime - lastClick < 0.022) return
    lastClick = audio.currentTime
    const source = audio.createBufferSource(), gain = audio.createGain()
    source.buffer = clickBuffer
    source.playbackRate.value = 0.7 + Math.random() * 0.8
    gain.gain.value = Math.min(volume, 1) * 0.35
    source.connect(gain).connect(audio.destination)
    source.start()
}

export const playBell = () => {
    if (!audio) return
    const now = audio.currentTime;
    [[1047, 0], [1568, 0.13]].forEach(([frequency, delay]) => {
        const tone = audio!.createOscillator(), gain = audio!.createGain()
        tone.frequency.value = frequency
        gain.gain.setValueAtTime(0, now + delay)
        gain.gain.linearRampToValueAtTime(0.25, now + delay + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.9)
        tone.connect(gain).connect(audio!.destination)
        tone.start(now + delay)
        tone.stop(now + delay + 0.9)
    })
}
