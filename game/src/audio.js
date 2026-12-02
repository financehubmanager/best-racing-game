// Sound, synthesised with WebAudio — no audio files. A low engine hum that follows the
// speed, a filtered noise burst for a drift, and a short beep for each countdown light.
// Everything is guarded: with no user gesture yet (or in a screenshot) it stays silent.
export function createAudio() {
  let ctx = null;
  let engineOsc = null;
  let engineGain = null;
  let noise = null;
  let noiseGain = null;
  let enabled = false;

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      engineOsc = ctx.createOscillator();
      engineOsc.type = 'sawtooth';
      engineOsc.frequency.value = 60;
      engineGain = ctx.createGain();
      engineGain.gain.value = 0;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 900;
      engineOsc.connect(filter).connect(engineGain).connect(ctx.destination);
      engineOsc.start();
      const buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      noise = ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;
      const noiseFilter = ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 1200;
      noiseGain = ctx.createGain();
      noiseGain.gain.value = 0;
      noise.connect(noiseFilter).connect(noiseGain).connect(ctx.destination);
      noise.start();
      return true;
    } catch {
      return false;
    }
  }

  return {
    /** Call from the first user gesture; unlocks the context. */
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
      enabled = true;
    },
    /** Engine hum follows speed 0..1; drift opens the skid noise. */
    engine(speed01, drifting) {
      if (!enabled || !ctx) return;
      const t = ctx.currentTime;
      engineOsc.frequency.setTargetAtTime(55 + speed01 * 165, t, 0.05);
      engineGain.gain.setTargetAtTime(0.02 + speed01 * 0.05, t, 0.05);
      noiseGain.gain.setTargetAtTime(drifting ? 0.09 : 0, t, 0.05);
    },
    /** One countdown beep; the GO beep is higher. */
    beep(go) {
      if (!enabled || !ensure()) return;
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.frequency.value = go ? 880 : 440;
        gain.gain.setValueAtTime(0.12, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
        osc.connect(gain).connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.3);
      } catch { /* silent */ }
    },
    silence() {
      if (!ctx) return;
      engineGain.gain.value = 0;
      noiseGain.gain.value = 0;
    },
  };
}
