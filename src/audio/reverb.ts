/** A generated stereo hall impulse: exponentially decaying noise with a soft pre-delay. */
export function makeImpulse(ctx: BaseAudioContext, seconds = 2.8, decay = 3.2): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  const pre = Math.floor(ctx.sampleRate * 0.02);
  let seed = 12345;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    for (let i = pre; i < len; i++) {
      const t = (i - pre) / len;
      d[i] = rnd() * (1 - t) ** decay;
    }
  }
  return buf;
}
