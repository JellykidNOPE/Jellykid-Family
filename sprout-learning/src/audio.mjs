import { recordings, cue as cueId } from './audio-manifest.mjs';
const tones = {
  hover: [[720, 0.026, 0.012]],
  tap: [[560, 0.045, 0.026]],
  switch: [[420, 0.04, 0.022], [620, 0.055, 0.024]],
  complete: [[523.25, 0.055, 0.026], [659.25, 0.06, 0.028], [783.99, 0.075, 0.026], [1046.5, 0.09, 0.02]],
  encourage: [[460, 0.055, 0.015], [550, 0.07, 0.013]]
};

export function createAudio({ settings, clips = recordings, onUnavailable = () => {} }) {
  let audioContext;
  let clip;
  let player;
  let effectVolume;
  let active;
  let lastCue;
  const queue = [];
  const events = new EventTarget();

  function volume() { return settings.volume ?? 0.92; }

  function notify(kind, cue) {
    events.dispatchEvent(new CustomEvent(kind, { detail: { id: cue.id, text: cue.text } }));
  }

  function interrupt() {
    const interrupted = active;
    active = undefined;
    queue.length = 0;
    if (clip) clip.pause();
    clip = undefined;
    if (interrupted) {
      globalThis.speechSynthesis?.cancel();
      interrupted.onEnd?.();
      notify('voicecancel', interrupted);
    }
  }

  function stopVoice() {
    lastCue = undefined;
    interrupt();
  }

  function clearResponse(group) {
    const matches = (cue) => cue?.background && (!group || cue.background === group);
    const pending = queue.findIndex(matches);
    if (pending !== -1) queue.splice(pending, 1);
    if (matches(active)) interrupt();
  }

  function playNext() {
    const cue = queue.shift();
    if (!cue) return;
    active = cue;
    let started = false;
    function start() {
      if (active !== cue || started) return;
      started = true;
      cue.onStart?.();
      notify('voicestart', cue);
    }
    function finish(kind = 'voiceend') {
      if (active !== cue) return;
      clip = undefined;
      active = undefined;
      cue.onEnd?.();
      notify(kind, cue);
      playNext();
    }
    function synthesize() {
      if (active !== cue) return;
      clip = undefined;
      if (!cue.text) {
        finish('voiceerror');
        return;
      }
      const synthesis = globalThis.speechSynthesis;
      if (!synthesis || !globalThis.SpeechSynthesisUtterance) {
        if (!cue.automatic) onUnavailable();
        finish('voiceerror');
        return;
      }
      const utterance = new SpeechSynthesisUtterance(cue.text);
      const voices = synthesis.getVoices().filter((voice) => voice.lang.toLowerCase().startsWith('en'));
      const friendly = /jenny|aria|zira|samantha|susan|female|google us english/i;
      utterance.lang = 'en-US';
      utterance.voice = voices.find((voice) => friendly.test(voice.name)) || voices[0] || null;
      utterance.pitch = cue.pitch;
      utterance.rate = cue.rate;
      utterance.volume = volume();
      utterance.onstart = start;
      utterance.onend = () => finish();
      utterance.onerror = () => {
        if (active !== cue) return;
        if (!cue.automatic) onUnavailable();
        finish('voiceerror');
      };
      synthesis.speak(utterance);
    }
    if (!Object.hasOwn(clips, cue.id) || !globalThis.Audio) {
      synthesize();
      return;
    }
    const recording = player ||= new Audio();
    recording.src = clips[cue.id];
    clip = recording;
    recording.volume = volume();
    const fallback = (error) => {
      if (active !== cue || clip !== recording) return;
      recording.pause();
      if (error?.name === 'NotAllowedError' && cue.automatic) {
        finish('voiceblocked');
        return;
      }
      synthesize();
    };
    recording.onplaying = start;
    recording.onended = () => { if (clip === recording && recording.ended) finish(); };
    recording.onerror = fallback;
    recording.play()?.catch(fallback);
  }

  function say(id, text, { pitch = 1.45, rate = 0.9, enqueue = false, remember = true, automatic = false, background = false, onStart, onEnd } = {}) {
    if (!settings.voice || volume() === 0) return false;
    if (background && (active?.background || queue.some((cue) => cue.background))) return false;
    if (!enqueue || (!background && (active?.background || (!automatic && active?.automatic)))) interrupt();
    else if (!background) clearResponse();
    const cue = { id, text, pitch, rate, automatic, background, onStart, onEnd };
    if (remember) lastCue = { id, text, pitch, rate };
    queue.push(cue);
    if (!active) playNext();
    return true;
  }

  return {
    events,
    stopVoice,
    clearResponse,
    say,
    replay() {
      if (!lastCue || !settings.voice || volume() === 0) return false;
      const { id, text, pitch, rate } = lastCue;
      say(id, text, { pitch, rate });
      return true;
    },
    applySettings() {
      if (!settings.voice || volume() === 0) stopVoice();
      if (clip) clip.volume = volume();
      if (effectVolume) effectVolume.gain.value = settings.effects ? volume() : 0;
    },
    count(number, element) {
      say(cueId.number(number), String(number), {
        pitch: 1.48, rate: 0.78, enqueue: true, remember: false,
        onStart: () => element?.classList.add('audio-highlight'),
        onEnd: () => element?.classList.remove('audio-highlight')
      });
    },
    effect(kind) {
      const AudioContext = globalThis.AudioContext || globalThis.webkitAudioContext;
      if (!settings.effects || volume() === 0 || !AudioContext || !tones[kind]) return;
      // Browsers require a gesture before the first sound.
      if (kind === 'hover' && audioContext?.state !== 'running') return;
      try {
        audioContext ||= new AudioContext();
        if (!effectVolume) {
          effectVolume = audioContext.createGain();
          effectVolume.connect(audioContext.destination);
        }
        effectVolume.gain.value = volume();
        if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
        let at = audioContext.currentTime;
        for (const [frequency, duration, volume] of tones[kind]) {
          const oscillator = audioContext.createOscillator();
          const gain = audioContext.createGain();
          oscillator.frequency.value = frequency;
          gain.gain.setValueAtTime(0.0001, at);
          gain.gain.exponentialRampToValueAtTime(volume, at + 0.012);
          gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
          oscillator.connect(gain).connect(effectVolume);
          oscillator.start(at);
          oscillator.stop(at + duration);
          at += duration;
        }
      } catch { /* Audio is optional during practice. */ }
    }
  };
}
