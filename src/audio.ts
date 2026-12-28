let ctx: AudioContext, wind: GainNode;
export function audio(ambient: number) {
  if (!ctx) {
    ctx = new AudioContext();
    const noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    let v = 0;
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++)
      data[i] = v = v * 0.975 + (Math.random() - 0.5) * 0.045;
    const src = ctx.createBufferSource();
    src.buffer = noise;
    src.loop = true;
    wind = ctx.createGain();
    src.connect(wind).connect(ctx.destination);
    src.start();
  }
  wind.gain.value = ambient * 0.2;
  void ctx.resume();
}
export function sound(n: number, volume: number) {
  if (!ctx || !volume) return;
  const o = ctx.createOscillator(),
    gain = ctx.createGain(),
    t = ctx.currentTime;
  o.type = n < 3 ? "sawtooth" : "square";
  o.frequency.value = [260, 110, 170, 180, 560][n];
  o.frequency.exponentialRampToValueAtTime(n < 3 ? 30 : 870, t + 0.12);
  gain.gain.value = 0.065 * volume;
  gain.gain.exponentialRampToValueAtTime(0.0001, t + (n === 1 ? 0.4 : 0.14));
  o.connect(gain).connect(ctx.destination);
  o.start();
  o.stop(t + 0.42);
}
