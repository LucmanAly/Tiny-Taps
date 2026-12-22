// The app's one sound module. Import it as `audio` and call audio.pop() etc.

export {
  setMuted, isMuted, isRunning, tryResume, unlock, load, play, loadBlob,
  hasBuffer, dropBuffer, playVoice, setVolume, stopPlayback, duration,
} from './audio/core.js';
export * from './audio/effects.js';
export * from './audio/weather.js';
export { sing } from './audio/voice.js';
export { stream } from './audio/stream.js';
