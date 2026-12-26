/** A wave sampled directly, with no generator/Promise indirection at all - see `Wave.sync`. */
export type SyncWave = (t: number) => number;

/**
 * Maps time in seconds to amplitude in [-1, 1].
 * Generators preserve debugger stepping through student wave functions via `yield*`.
 * The optional `sync` function performs the same computation without per-sample Promise overhead;
 * combinators use it only when all contributing waves support synchronous sampling.
 */
export type Wave = {
  (t: number): AsyncGenerator<void, number, undefined>;
  readonly sync?: SyncWave;
};

export interface StereoSamples {
  left: Float32Array<ArrayBuffer>;
  right: Float32Array<ArrayBuffer>;
}

export type SoundSampler = (duration: number) => AsyncGenerator<void, StereoSamples, undefined>;

/**
 * A stereo sound with left and right waves and a duration in seconds.
 * Mono sounds use waves with identical behavior. The plugin converts this object to the
 * Conductor pair representation `[[left_wave, right_wave], duration]` at the module boundary.
 */
export interface Sound {
  leftWave: Wave;
  rightWave: Wave;
  duration: number;
  sampleChannels?: SoundSampler;
}

export type SoundProducer = (freq: number, duration: number) => Sound;
export type SoundTransformer = (s: Sound) => Sound;
