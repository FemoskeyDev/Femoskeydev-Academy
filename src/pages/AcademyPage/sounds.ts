/** The page's touch sounds, made by the browser itself, so there are no files to load. They only ever follow a tap or
 *  click. Each mascot has its own note, and the five sound good together in any order. */
const notes = { green: 392, blue: 440, lilac: 523.25, peach: 587.33, yellow: 659.25 }
type Voice = keyof typeof notes

/** A round, wooden "bop": a soft note that slides up into place, with a short tick of brightness on top. */
function bop(context: BaseAudioContext, pitch: number, start: number, volume: number) {
  const layer = (frequency: number, level: number, length: number) => {
    const tone = context.createOscillator(), loudness = context.createGain()
    tone.frequency.setValueAtTime(frequency * .72, start)
    tone.frequency.exponentialRampToValueAtTime(frequency, start + .045)
    loudness.gain.setValueAtTime(.0001, start)
    loudness.gain.exponentialRampToValueAtTime(level, start + .008)
    loudness.gain.exponentialRampToValueAtTime(.0001, start + length)
    tone.connect(loudness).connect(context.destination)
    tone.start(start)
    tone.stop(start + length)
  }
  layer(pitch, volume, .26)
  layer(pitch * 3.9, volume * .16, .07)
}

let context: AudioContext | undefined
function play(sound: (context: AudioContext, now: number) => void) {
  if (typeof AudioContext === 'undefined') return
  try {
    if (!context) {
      // Mixes with the visitor's music instead of stopping it, and stays quiet when an iPhone is on silent.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      if (session) session.type = 'ambient'
      context = new AudioContext()
    }
    const ready = context
    void ready.resume().then(() => sound(ready, ready.currentTime + .01), () => undefined)
  } catch { /* No sound is fine. */ }
}

const voiceOf = (picture = ''): Voice => (Object.keys(notes) as Voice[]).find(name => picture.includes(name)) ?? 'green'

/** A mascot being touched. Takes its picture's address (or its id), which says what colour it is. */
export const playTouch = (picture?: string) => play((audio, now) => bop(audio, notes[voiceOf(picture)], now, .16))
/** A path's pop-up growing out of its card, and going back in. */
export const playOpen = (picture?: string) => play((audio, now) => { const note = notes[voiceOf(picture)]; bop(audio, note, now, .12); bop(audio, note * 1.5, now + .09, .1) })
export const playClose = (picture?: string) => play((audio, now) => { const note = notes[voiceOf(picture)]; bop(audio, note * 1.5, now, .08); bop(audio, note, now + .08, .09) })
