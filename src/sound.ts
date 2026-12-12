let ctx: AudioContext | undefined;
export function unlock() {
  if (!window.AudioContext) return;
  ctx ??= new AudioContext();
  if (ctx.state === 'suspended') void ctx.resume();
}
export function chime(score: number[], length = 0.1, type: OscillatorType = 'sine', volume = 0.065) {
  const c = ctx;
  if (!c || c.state !== 'running' || document.hidden) return;
  score.forEach((freq, i) => {
    if (!freq) return;
    const t = c.currentTime + i * length;
    const osc = c.createOscillator(),
      gain = c.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(volume, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length * 2);
    osc.connect(gain).connect(c.destination);
    osc.start(t);
    osc.stop(t + length * 2);
  });
}
export function battleSound(cue: 'power' | 'rush' | 'block' | 'hit' | 'heavy' | 'reflect' | 'fall') {
  const c = ctx;
  if (!c || c.state !== 'running' || document.hidden) return;
  if (cue === 'power') return chime([330, 494, 659, 988], 0.088, 'triangle', 0.11);
  if (cue === 'reflect') return chime([880, 1320, 1760, 2349], 0.058, 'sine', 0.095);
  if (cue === 'block') return chime([1568, 1047, 2093], 0.042, 'triangle', 0.105);
  const [pitch, end, duration, volume] = {
    rush: [140, 820, 0.15, 0.038],
    hit: [320, 47, 0.17, 0.16],
    heavy: [430, 32, 0.32, 0.21],
    fall: [126, 38, 0.2, 0.12],
  }[cue];
  const t = c.currentTime;
  const osc = c.createOscillator(),
    amp = c.createGain();
  osc.type = cue === 'rush' ? 'sawtooth' : 'triangle';
  osc.frequency.setValueAtTime(pitch, t);
  osc.frequency.exponentialRampToValueAtTime(end, t + duration);
  amp.gain.setValueAtTime(0, t);
  amp.gain.linearRampToValueAtTime(volume, t + 0.008);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(amp).connect(c.destination);
  osc.start(t);
  osc.stop(t + duration);
  if (cue === 'heavy') chime([185, 98, 55], 0.064, 'sawtooth', 0.045);
}
export const tracks = {
  title: '汽笛は青空へ　／　タイトル',
  map: '海沿いの旅　／　路線図',
  shop: '駅前商店街　／　買い物',
  wild: '踏切のいたずら　／　魔物戦',
  pvp: '最後の一枚　／　決闘',
  boss: '黒煙の王　／　駅奪還戦',
  results: '春の配当　／　決算',
  victory: '一番星の凱旋　／　表彰式',
};
export type Track = keyof typeof tracks;
const buffers = new Map<Track, Promise<AudioBuffer>>();
let resumeMap = 0;
export function music(track: Track, volume: number) {
  const c = ctx;
  if (!c) return;
  let cancelled = false,
    source: AudioBufferSourceNode | undefined,
    start = 0;
  const gain = c.createGain();
  gain.connect(c.destination);
  let data = buffers.get(track);
  if (!data) {
    data = fetch(process.env.PUBLIC_URL + '/music/' + track + '.mp3')
      .then((r) => r.arrayBuffer())
      .then((raw) => c.decodeAudioData(raw));
    buffers.set(track, data);
    if (buffers.size > 3) buffers.delete(buffers.keys().next().value);
  }
  const visibility = () => {
    if (document.hidden) void c.suspend();
    else void c.resume();
  };
  document.addEventListener('visibilitychange', visibility);
  data
    .then((buffer) => {
      if (cancelled) return;
      start = c.currentTime;
      source = c.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.connect(gain);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(volume * 0.007, start + 0.24);
      source.start(start, track === 'map' ? resumeMap : 0);
    })
    .catch(() => {
      buffers.delete(track);
    });
  return () => {
    document.removeEventListener('visibilitychange', visibility);
    cancelled = true;
    if (source) {
      const t = c.currentTime;
      if (track === 'map') resumeMap = (resumeMap + t - start) % source.buffer!.duration;
      gain.gain.cancelScheduledValues(t);
      gain.gain.setTargetAtTime(0, t, 0.045);
      source.stop(t + 0.25);
      source.onended = () => gain.disconnect();
    } else gain.disconnect();
  };
}
