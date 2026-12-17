/**
 * The `sound` module creates, combines, transforms, records and plays sounds.
 *
 * ### Play a note
 *
 * A Sound contains audio for a specified duration. Creating one does not play it.
 * Use {@link !play} to hear it immediately, or {@link !play_in_tab} to add a player
 * with its own play, pause and position controls.
 *
 * ```js
 * import { sine_sound, play } from 'sound';
 *
 * play(sine_sound(440, 0.5));
 * ```
 *
 * The frequency is in hertz and the duration is in seconds.
 * A frequency of 440 is the note A4. Sound durations must be finite and non-negative.
 * A zero-duration Sound is allowed; it contains no audio.
 *
 * ### Combine sounds
 *
 * {@link !consecutively} arranges its list of Sounds one after another.
 * {@link !simultaneously} combines them at the same time.
 * Both functions return a new Sound; pass it to a playback function to hear it.
 *
 * ```js
 * import { sine_sound, consecutively, simultaneously, play } from 'sound';
 *
 * const low = sine_sound(440, 0.25);
 * const high = sine_sound(660, 0.25);
 * play(consecutively(list(low, high, simultaneously(list(low, high)))));
 * ```
 *
 * Separate calls to `play` can overlap; a call does not wait for the previous Sound to finish.
 * Use `consecutively` when order matters. {@link !stop} stops current playback.
 *
 * ### Waves and stereo sound
 *
 * A Wave is a function that takes time in seconds and returns amplitude, normally between -1 and 1.
 * {@link !make_sound} takes a Wave and a duration, using the same Wave for both channels.
 * {@link !make_stereo_sound} takes separate left and right Waves.
 *
 * ```js
 * import { make_sound, play } from 'sound';
 *
 * const tone = make_sound(t => 0.3 * math_sin(2 * math_PI * 440 * t), 0.5);
 * play(tone);
 * ```
 *
 * Use {@link !get_left_wave}, {@link !get_right_wave} and {@link !get_duration} to inspect a Sound.
 * {@link !get_wave} is another name for `get_left_wave`; it does not combine stereo channels.
 * A Sound's channel waves return 0 at and after its duration.
 *
 * ### Instruments and transformations
 *
 * The instrument functions, such as {@link !piano} and {@link !violin}, take a MIDI note number
 * and a duration. MIDI note 69 is A4; use the `midi` module to convert note names.
 *
 * Transformations such as {@link !adsr}, {@link !pan} and {@link !phase_mod} return functions
 * that you then apply to a Sound. For `adsr`, attack, decay and release are fractions of the
 * Sound's duration. Each must be between 0 and 1, and their sum must not exceed 1.
 * The sustain level is an amplitude from 0 to 1.
 *
 * ### Record from a microphone
 *
 * Call {@link !init_record} first and respond to the permission prompt.
 * It returns `'permission granted'` or `'permission denied'`.
 * {@link !record_for} takes the recording duration and the delay before recording, both in seconds.
 * It returns a function that waits for processing and gives you the recorded Sound:
 *
 * ```js
 * import { init_record, record_for, play } from 'sound';
 *
 * if (init_record() === 'permission granted') {
 *   const get_recording = record_for(2, 0.5);
 *   play(get_recording());
 * }
 * ```
 *
 * For recording without a fixed duration, {@link !record} returns a stop function.
 * Calling stop returns a second function; call that to obtain the processed Sound.
 * A mono microphone produces the same audio in the left and right channels.
 *
 * @module sound
 * @author Koh Shang Hui
 * @author Samyukta Sounderraman
 */
import { EvaluatorParameterTypeError, EvaluatorRuntimeError } from '@sourceacademy/conductor/common';
import { makeRpc, type IChannel, type IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin, moduleMethod } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type IDataHandler, type TypedValue } from '@sourceacademy/conductor/types';

import { lookupSoundRecord, rememberSoundRecord, rememberSoundSampler, restoreSoundSampler } from './conductorAdapters';
import {
  adsr as adsr_func,
  bell as bell_func,
  cello as cello_func,
  consecutively as consecutively_func,
  get_duration as get_duration_func,
  get_left_wave as get_left_wave_func,
  get_right_wave as get_right_wave_func,
  get_wave as get_wave_func,
  init_record as init_record_func,
  is_sound as is_sound_func,
  make_sound as make_sound_func,
  make_stereo_sound as make_stereo_sound_func,
  noise_sound as noise_sound_func,
  noise_wave as noise_wave_func,
  pan as pan_func,
  pan_mod as pan_mod_func,
  phase_mod as phase_mod_func,
  piano as piano_func,
  play as play_func,
  play_in_tab as play_in_tab_func,
  play_wave as play_wave_func,
  play_waves as play_waves_func,
  record as record_func,
  record_for as record_for_func,
  sawtooth_sound as sawtooth_sound_func,
  sawtooth_wave as sawtooth_wave_func,
  setSoundIO,
  silence_sound as silence_sound_func,
  silence_wave as silence_wave_func,
  simultaneously as simultaneously_func,
  sine_sound as sine_sound_func,
  sine_wave as sine_wave_func,
  square_sound as square_sound_func,
  square_wave as square_wave_func,
  squash as squash_func,
  stop as stop_func,
  triangle_sound as triangle_sound_func,
  triangle_wave as triangle_wave_func,
  trombone as trombone_func,
  violin as violin_func
} from './functions';
import { SOUND_CHANNEL_ID, SOUND_TAB_NAME, type SoundTabRpc } from './protocol';
import type { Sound, SoundTransformer, Wave } from './types';

type SoundTabLoader = {
  tabs: string[];
  loadTab: (tab: string) => void;
};

// stacking_adsr handles Conductor closures here; the pure implementation expects native functions.
//
// Cache conversions per evaluator to avoid rebuilding Wave wrappers and Conductor closures.
// This preserves identity only within the Conductor cache; language bridges may create new wrappers.
const waveDecodeCache = new WeakMap<IDataHandler, Map<number, Wave>>();
const closureEncodeCache = new WeakMap<IDataHandler, WeakMap<Wave, Promise<TypedValue<DataType.CLOSURE>>>>();

/**
 * Wraps a Conductor closure (a user-supplied Wave, called as `wave(t)`) as an internal
 * (generator-based) Wave. `yield*`s through the closure call rather than draining it, so
 * stepping/breakpoints inside a student's own wave function propagate up to whatever's driving
 * the top-level generator. This is also the module boundary where an untyped closure's return
 * value is validated to actually be a number, once, before it enters the rest of this file's
 * fully-typed pipeline - functions.ts's own `Wave` consumers (`play`, combinators, ...) trust that
 * contract and don't re-check it.
 */
function closureToWave(evaluator: IDataHandler, closure: TypedValue<DataType.CLOSURE>): Wave {
  let decoded = waveDecodeCache.get(evaluator);
  if (!decoded) {
    decoded = new Map();
    waveDecodeCache.set(evaluator, decoded);
  }
  const cachedWave = decoded.get(closure.value);
  if (cachedWave) return cachedWave;

  const wave = (async function* (t: number): AsyncGenerator<void, number, undefined> {
    // closure_call_unchecked's return type is generic over any DataType (Conductor's DataType.CLOSURE
    // argument type doesn't itself encode the closure's return type), so a student-supplied wave
    // isn't guaranteed to actually return a number - check at runtime rather than just asserting it.
    const result = yield* evaluator.closure_call_unchecked(closure, [{ type: DataType.NUMBER, value: t }]);
    if (result.type !== DataType.NUMBER) {
      throw new EvaluatorRuntimeError(`Expected a wave to return a number, got ${DataType[result.type]}`);
    }
    return result.value;
  }) as Wave;

  // Probe once because closure_call_sync can exist even when this closure cannot run synchronously.
  // A nested closure requiring a host round trip can throw during the probe; treat that as unsupported
  // and retain the generator path. Successful synchronous sampling avoids a microtask per sample.
  const syncCall = (
    evaluator as IDataHandler & {
      closure_call_sync?: (
        c: TypedValue<DataType.CLOSURE>,
        args: TypedValue<DataType>[],
      ) => TypedValue<DataType> | undefined;
    }
  ).closure_call_sync?.bind(evaluator);
  let probe: TypedValue<DataType> | undefined;
  try {
    probe = syncCall?.(closure, [{ type: DataType.NUMBER, value: 0 }]);
  } catch {
    probe = undefined;
  }
  if (probe !== undefined) {
    if (probe.type !== DataType.NUMBER) {
      throw new EvaluatorRuntimeError(`Expected a wave to return a number, got ${DataType[probe.type]}`);
    }
    const probedSample: [t: number, value: number] = [0, probe.value];
    Object.assign(wave, {
      sync: (t: number): number => {
        if (t === probedSample[0]) return probedSample[1];
        const result = syncCall!(closure, [{ type: DataType.NUMBER, value: t }]);
        // Already proven above that this closure has a working `.sync` twin - a later decline
        // would mean the closure's result type is inconsistent between calls, which is an actual
        // student-code bug (e.g. a wave that sometimes returns a string), not an engine gap.
        if (result === undefined) {
          throw new EvaluatorRuntimeError('Expected a wave to consistently return a number');
        }
        if (result.type !== DataType.NUMBER) {
          throw new EvaluatorRuntimeError(`Expected a wave to return a number, got ${DataType[result.type]}`);
        }
        return result.value;
      },
    });
  }

  decoded.set(closure.value, wave);
  return wave;
}

/** Wraps an internal (pure, evaluator-free) Wave as a Conductor closure. */
function waveToConductorClosure(evaluator: IDataHandler, wave: Wave): Promise<TypedValue<DataType.CLOSURE>> {
  let encoded = closureEncodeCache.get(evaluator);
  if (!encoded) {
    encoded = new WeakMap();
    closureEncodeCache.set(evaluator, encoded);
  }
  const cachedClosure = encoded.get(wave);
  if (cachedClosure) return cachedClosure;

  async function* conductorWave(t: TypedValue<DataType.NUMBER>) {
    return { type: DataType.NUMBER as const, value: yield* wave(t.value) };
  }
  // Mirrors closureToWave's fast path in the other direction: a Sound built entirely from
  // sync-capable waves (built-ins, or a py2js closure that got one via closure_call_sync) stays
  // sync-capable once it crosses back into Python (e.g. as make_sound's/consecutively's return
  // value) and back into a module again (e.g. play() on that same Sound) - without this, every
  // Sound handed back to a student loses its fast path the instant it's constructed, regardless
  // of how it was built.
  if (wave.sync) {
    const sync = wave.sync;
    Object.assign(conductorWave, {
      sync: (t: TypedValue<DataType.NUMBER>): TypedValue<DataType.NUMBER> => ({
        type: DataType.NUMBER as const,
        value: sync(t.value)
      })
    });
  }
  const closurePromise = evaluator.closure_make({ returnType: DataType.NUMBER, args: [DataType.NUMBER] }, conductorWave);
  encoded.set(wave, closurePromise);
  return closurePromise;
}

/** Wraps the internal (pure, evaluator-free) Sound representation as a Conductor PAIR. */
async function soundToConductor(evaluator: IDataHandler, sound: Sound): Promise<TypedValue<DataType.PAIR>> {
  const leftClosure = await waveToConductorClosure(evaluator, sound.leftWave);
  const rightClosure = sound.rightWave === sound.leftWave
    ? leftClosure
    : await waveToConductorClosure(evaluator, sound.rightWave);
  rememberSoundSampler(evaluator, sound, leftClosure, rightClosure);
  const wavesPair = await evaluator.pair_make(leftClosure, rightClosure);
  const outer = await evaluator.pair_make(wavesPair, { type: DataType.NUMBER, value: sound.duration });
  rememberSoundRecord(evaluator, outer.value, { leftClosure, rightClosure, duration: sound.duration });
  return outer;
}

/**
 * A pair is just an array of length 2 (no distinct "pair" representation, per
 * source-academy/py-slang#307) - a value built here via `pair_make` (e.g. `soundToConductor`'s own
 * output) is tagged `DataType.PAIR`, but the exact same value round-tripped back in through Python
 * (assigned to a variable and passed to another module call) arrives tagged `DataType.ARRAY`
 * instead, since `pythonToModule` now always builds a flat ARRAY for a Python list/pair of any
 * length. Both are equally valid; `pair_head`/`pair_tail` already read either shape identically
 * (py-slang's own `GenericDataHandler` bridge).
 */
function isPairLike(value: TypedValue<DataType>): value is TypedValue<DataType.PAIR> | TypedValue<DataType.ARRAY> {
  return value.type === DataType.PAIR || value.type === DataType.ARRAY;
}

/**
 * Reads a Conductor LIST's elements regardless of whether it's tagged as a genuine PAIR/EMPTY_LIST
 * chain or a flat DataType.ARRAY (see `isPairLike`'s doc comment - the same round-tripping applies
 * to a real Python list of any length, e.g. `consecutively`'s/`simultaneously`'s own list argument,
 * not just a 2-element pair).
 */
async function readListElements(evaluator: IDataHandler, value: TypedValue<DataType>): Promise<TypedValue<DataType>[]> {
  if (value.type === DataType.ARRAY) {
    const length = await evaluator.array_length(value);
    const elements: TypedValue<DataType>[] = [];
    for (let i = 0; i < length; i += 1) {
      elements.push(await evaluator.array_get(value, i));
    }
    return elements;
  }
  const elements: TypedValue<DataType>[] = [];
  let current: TypedValue<DataType> = value;
  while (current.type === DataType.PAIR) {
    elements.push(await evaluator.pair_head(current));
    current = await evaluator.pair_tail(current);
  }
  return elements;
}

/**
 * Unwraps a Conductor PAIR/ARRAY (or throws) into the internal Sound representation.
 * @internal
 */
export async function conductorToSound(evaluator: IDataHandler, value: TypedValue<DataType>): Promise<Sound> {
  const invalidMessage = 'Expected a Sound (a pair of (pair of left/right waves) and duration)';
  if (!value || !isPairLike(value)) {
    throw new EvaluatorRuntimeError(invalidMessage);
  }
  const wavesTv = await evaluator.pair_head(value as TypedValue<DataType.PAIR>);
  const durationTv = await evaluator.pair_tail(value as TypedValue<DataType.PAIR>);
  if (!isPairLike(wavesTv) || durationTv.type !== DataType.NUMBER) {
    throw new EvaluatorRuntimeError(invalidMessage);
  }
  const leftTv = await evaluator.pair_head(wavesTv as TypedValue<DataType.PAIR>);
  const rightTv = await evaluator.pair_tail(wavesTv as TypedValue<DataType.PAIR>);
  if (leftTv.type !== DataType.CLOSURE || rightTv.type !== DataType.CLOSURE) {
    throw new EvaluatorRuntimeError(invalidMessage);
  }
  const leftWave = closureToWave(evaluator, leftTv);
  // leftTv/rightTv are fresh TypedValue wrappers either way, but .value is just a numeric closure
  // id - if it's the same id, this is a mono Sound and should stay that way (same Wave reference)
  // rather than getting two distinct-but-identical wrappers around it.
  const rightWave = leftTv.value === rightTv.value ? leftWave : closureToWave(evaluator, rightTv);
  return restoreSoundSampler(
    evaluator,
    { leftWave, rightWave, duration: durationTv.value },
    leftTv,
    rightTv
  );
}

/** Walks a Conductor LIST of Sounds (either shape - see `readListElements`) into a plain array. */
async function conductorListToSounds(evaluator: IDataHandler, value: TypedValue<DataType>): Promise<Sound[]> {
  const elements = await readListElements(evaluator, value);
  const sounds: Sound[] = [];
  for (const element of elements) {
    sounds.push(await conductorToSound(evaluator, element));
  }
  return sounds;
}

/**
 * Wraps an internal SoundTransformer (Sound -> Sound) as a Conductor closure (PAIR -> PAIR).
 * `transformer` itself never touches user closures directly (adsr/phase_mod/pan/pan_mod are pure
 * math over the Sound's waves), so no yield*-threading is needed at this specific boundary - the
 * transformer's body runs synchronously up to the point where it constructs new generator-based
 * Waves, which are only actually driven (and potentially yield) once those Waves get sampled later.
 */
async function transformerToConductor(
  evaluator: IDataHandler,
  transformer: SoundTransformer
): Promise<TypedValue<DataType.CLOSURE>> {
  return evaluator.closure_make(
    { returnType: DataType.PAIR, args: [DataType.PAIR] },
    async function* (soundTv: TypedValue<DataType.PAIR>) {
      const sound = await conductorToSound(evaluator, soundTv);
      return soundToConductor(evaluator, transformer(sound));
    }
  );
}

/**
 * Wraps a nullary `() => Promise<Sound>` "sound promise" as a Conductor closure - calling it from
 * Source genuinely waits for the recording to finish processing before returning, rather than
 * needing to be called again later.
 */
async function soundPromiseToConductor(evaluator: IDataHandler, promise: () => Promise<Sound>): Promise<TypedValue<DataType.CLOSURE>> {
  return evaluator.closure_make({ returnType: DataType.PAIR, args: [] }, async function* () {
    return soundToConductor(evaluator, await promise());
  });
}

export default class SoundModulePlugin extends BaseModulePlugin {
  id = 'sound';
  override exportedNames = [
    'adsr',
    'bell',
    'cello',
    'consecutively',
    'get_duration',
    'get_left_wave',
    'get_right_wave',
    'get_wave',
    'init_record',
    'is_sound',
    'make_sound',
    'make_stereo_sound',
    'noise_sound',
    'noise_wave',
    'pan',
    'pan_mod',
    'phase_mod',
    'piano',
    'play',
    'play_in_tab',
    'play_wave',
    'play_waves',
    'record',
    'record_for',
    'sawtooth_sound',
    'sawtooth_wave',
    'silence_sound',
    'silence_wave',
    'simultaneously',
    'sine_sound',
    'sine_wave',
    'square_sound',
    'square_wave',
    'squash',
    'stacking_adsr',
    'stop',
    'triangle_sound',
    'triangle_wave',
    'trombone',
    'violin'
  ] as const;
  static override channelAttach = [SOUND_CHANNEL_ID];

  private readonly __tabLoader: SoundTabLoader | undefined;
  private __tabLoaded = false;

  constructor(
    conduit: IConduit,
    [soundChannel]: IChannel<any>[],
    evaluator: IInterfacableEvaluator,
    tabLoader?: SoundTabLoader
  ) {
    if (!soundChannel) {
      // An internal wiring precondition (Conductor's host failed to provide the channel this
      // plugin declared via channelAttach) - never reachable from student code, so a plain Error
      // rather than a student-facing RuntimeSourceError is correct here.
      throw new Error('Sound channel is required but was not provided.');
    }
    super(conduit, [soundChannel], evaluator);
    this.__tabLoader = tabLoader;
    // The tab is the web plugin for playback/recording: it does the actual AudioContext/
    // MediaRecorder work (only available on the browser main thread, not inside this runner's
    // Worker) and replies over the same channel via Conductor's RPC helper.
    setSoundIO(makeRpc<Record<string, never>, SoundTabRpc>(soundChannel, {}));
  }

  /**
   * Loads the host-side tab, lazily - only the first time a host-bridged function (play/record/
   * etc.) is actually called, so purely computational uses of this module (building/combining
   * Sounds without ever playing or recording one) never spawn a tab.
   */
  private __ensureTabLoaded(): void {
    if (this.__tabLoaded || this.__tabLoader === undefined) return;

    const tabName = this.__tabLoader.tabs.find(tab => tab === SOUND_TAB_NAME);
    if (tabName === undefined) {
      // Same class of internal wiring precondition as the constructor's channel check above -
      // never reachable from student code, so a plain Error rather than a student-facing
      // RuntimeSourceError is correct here. Failing loudly, rather than silently returning and
      // leaving __tabLoaded false, is the whole point of looking the tab up by name instead of
      // by position: a caller like play()/init_record() should never proceed as if the tab were
      // loaded when it wasn't.
      throw new Error('Sound tab is required but was not provided.');
    }

    this.__tabLoader.loadTab(tabName);
    this.__tabLoaded = true;
  }

  /**
   * Makes a Sound with given wave function and duration, using the same wave for both channels.
   * The wave function is a function: number -> number that takes in a non-negative input time and
   * returns an amplitude between -1 and 1.
   * @example make_sound(t => math_sin(2 * math_PI * 440 * t), 5);
   */
  @moduleMethod([DataType.CLOSURE, DataType.NUMBER], DataType.PAIR)
  async* make_sound(
    wave: TypedValue<DataType.CLOSURE>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, make_sound_func(closureToWave(this.evaluator, wave), duration.value));
  }

  /**
   * Makes a stereo Sound with given left/right wave functions and duration. Each wave function is
   * a function: number -> number that takes in a non-negative input time and returns an amplitude
   * between -1 and 1.
   * @example make_stereo_sound(t => math_sin(2 * math_PI * 440 * t), t => math_sin(2 * math_PI * 300 * t), 5);
   */
  @moduleMethod([DataType.CLOSURE, DataType.CLOSURE, DataType.NUMBER], DataType.PAIR)
  async* make_stereo_sound(
    left_wave: TypedValue<DataType.CLOSURE>,
    right_wave: TypedValue<DataType.CLOSURE>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(
      this.evaluator,
      make_stereo_sound_func(closureToWave(this.evaluator, left_wave), closureToWave(this.evaluator, right_wave), duration.value)
    );
  }

  /**
   * Accesses the wave function of a given Sound. Meaningful for any Sound built via `make_sound`
   * (where the left and right wave functions have the same behavior) - for a Sound built via
   * `make_stereo_sound` with channels that don't, this returns the left channel; use
   * `get_left_wave`/`get_right_wave` to be explicit about which channel you mean.
   */
  @moduleMethod([DataType.PAIR], DataType.CLOSURE)
  async* get_wave(sound: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const internal = await conductorToSound(this.evaluator, sound);
    return waveToConductorClosure(this.evaluator, get_wave_func(internal));
  }

  /** Accesses the left channel's wave function of a given Sound. */
  @moduleMethod([DataType.PAIR], DataType.CLOSURE)
  async* get_left_wave(sound: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const internal = await conductorToSound(this.evaluator, sound);
    return waveToConductorClosure(this.evaluator, get_left_wave_func(internal));
  }

  /** Accesses the right channel's wave function of a given Sound. */
  @moduleMethod([DataType.PAIR], DataType.CLOSURE)
  async* get_right_wave(sound: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const internal = await conductorToSound(this.evaluator, sound);
    return waveToConductorClosure(this.evaluator, get_right_wave_func(internal));
  }

  /** Accesses the duration of a given Sound. */
  @moduleMethod([DataType.PAIR], DataType.NUMBER)
  async* get_duration(sound: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    const internal = await conductorToSound(this.evaluator, sound);
    return { type: DataType.NUMBER, value: get_duration_func(internal) };
  }

  // DataType.ANY, not a fixed type: is_sound is a predicate that must accept a value of any
  // Conductor DataType (not just PAIR/ARRAY) and answer false rather than throw.
  /** Checks if the argument is a Sound. */
  @moduleMethod([DataType.ANY], DataType.BOOLEAN)
  async* is_sound(value?: TypedValue<DataType>): AsyncGenerator<void, TypedValue<DataType.BOOLEAN>, undefined> {
    if (!value || !isPairLike(value)) {
      return { type: DataType.BOOLEAN, value: false };
    }
    try {
      const internal = await conductorToSound(this.evaluator, value);
      return { type: DataType.BOOLEAN, value: is_sound_func(internal) };
    } catch {
      return { type: DataType.BOOLEAN, value: false };
    }
  }

  /**
   * Requests permission to use the microphone and waits for the response.
   * @returns string describing the outcome: "permission granted" or "permission denied"
   */
  @moduleMethod([], DataType.CONST_STRING)
  async* init_record(): AsyncGenerator<void, TypedValue<DataType.CONST_STRING>, undefined> {
    this.__ensureTabLoaded();
    return { type: DataType.CONST_STRING, value: await init_record_func() };
  }

  /**
   * Records audio after a buffer delay and returns a stop function.
   * Calling stop returns a Sound promise: call it to wait for processing and retrieve the recording.
   * A mono microphone produces identical left and right channels.
   * @example
   * ```
   * init_record();
   * const stop = record(0.5); // record after 0.5 seconds.
   * const promise = stop();   // stop recording and get sound promise
   * const sound = promise();  // waits for processing to finish, then retrieves the recorded Sound
   * play(sound);
   * ```
   * @param buffer pause before recording, in seconds
   * @returns a stop function that returns a Sound promise
   */
  @moduleMethod([DataType.NUMBER], DataType.CLOSURE)
  async* record(buffer: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    this.__ensureTabLoaded();
    const evaluator = this.evaluator;
    const stopFn = record_func(buffer.value);
    return evaluator.closure_make({ returnType: DataType.CLOSURE, args: [] }, async function* () {
      const soundPromise = stopFn();
      return soundPromiseToConductor(evaluator, soundPromise);
    });
  }

  /**
   * Records audio for the given duration using the microphone's available channels.
   * Waits for the buffer delay, plays a start signal, records, then plays an end signal.
   * @example
   * ```
   * init_record();
   * const promise = record_for(2, 0.5); // begin recording after 0.5s for 2s
   * const sound = promise();            // waits for it to finish, then retrieves the recorded Sound
   * play(sound);
   * ```
   * @param duration duration in seconds
   * @param buffer pause before recording, in seconds
   * @returns a Sound promise
   */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.CLOSURE)
  async* record_for(
    duration: TypedValue<DataType.NUMBER>,
    buffer: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    this.__ensureTabLoaded();
    const soundPromise = record_for_func(duration.value, buffer.value);
    return soundPromiseToConductor(this.evaluator, soundPromise);
  }

  /**
   * Plays the given Wave using the computer's sound device, for the duration given in seconds, on
   * both channels.
   * @example play_wave(t => math_sin(t * 3000), 5);
   */
  @moduleMethod([DataType.CLOSURE, DataType.NUMBER], DataType.PAIR)
  async* play_wave(
    wave: TypedValue<DataType.CLOSURE>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    this.__ensureTabLoaded();
    const result = yield* play_wave_func(closureToWave(this.evaluator, wave), duration.value);
    return soundToConductor(this.evaluator, result);
  }

  /**
   * Plays the given left/right Waves using the computer's sound device, for the duration given in
   * seconds.
   * @example play_waves(t => math_sin(t * 3000), t => math_sin(t * 6000), 5);
   */
  @moduleMethod([DataType.CLOSURE, DataType.CLOSURE, DataType.NUMBER], DataType.PAIR)
  async* play_waves(
    left_wave: TypedValue<DataType.CLOSURE>,
    right_wave: TypedValue<DataType.CLOSURE>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    this.__ensureTabLoaded();
    const result = yield* play_waves_func(closureToWave(this.evaluator, left_wave), closureToWave(this.evaluator, right_wave), duration.value);
    return soundToConductor(this.evaluator, result);
  }

  /**
   * Plays the given Sound using the computer's sound device, as soon as it has finished sampling -
   * concurrently with any Sound(s) already playing, so repeated/looped play() calls overlap and
   * are mixed together rather than erroring or queueing behind each other.
   * @example play(sine_sound(440, 5));
   * @returns the given Sound, without waiting for playback to finish - once the sound has been
   * dispatched
   */
  @moduleMethod([DataType.PAIR], DataType.PAIR)
  async* play(sound: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    this.__ensureTabLoaded();
    const internal = await conductorToSound(this.evaluator, sound);
    const result = yield* play_func(internal);
    return soundToConductor(this.evaluator, result);
  }

  /**
   * Adds the given Sound to the sound tab as a play bar with its own start/pause/scrub controls,
   * rather than playing it immediately - unlike play(), nothing is heard until you press play in
   * the tab. Each call adds a new bar (stacked below any earlier ones), so playing several Sounds
   * this way lets you compare/replay each one independently, on its own schedule.
   * @example play_in_tab(sine_sound(440, 5));
   * @returns the given Sound, without waiting for you to interact with the bar - once it has been
   * added
   */
  @moduleMethod([DataType.PAIR], DataType.PAIR)
  async* play_in_tab(sound: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    this.__ensureTabLoaded();
    const internal = await conductorToSound(this.evaluator, sound);
    const result = yield* play_in_tab_func(internal);
    return soundToConductor(this.evaluator, result);
  }

  /** Stops all currently playing sounds, and cancels any that were queued behind them. */
  @moduleMethod([], DataType.VOID)
  async* stop(): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    stop_func();
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Creates a wave function that returns a random amplitude for each audio sample.
   */
  @moduleMethod([], DataType.CLOSURE)
  async* noise_wave(): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    return waveToConductorClosure(this.evaluator, noise_wave_func());
  }

  /** Makes noise: a random wave sampled 44100 times per second, for the given duration. */
  @moduleMethod([DataType.NUMBER], DataType.PAIR)
  async* noise_sound(duration: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, noise_sound_func(duration.value));
  }

  /**
   * Creates a wave function that returns 0 for every time.
   */
  @moduleMethod([], DataType.CLOSURE)
  async* silence_wave(): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    return waveToConductorClosure(this.evaluator, silence_wave_func());
  }

  /** Makes a silence Sound with given duration. */
  @moduleMethod([DataType.NUMBER], DataType.PAIR)
  async* silence_sound(duration: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, silence_sound_func(duration.value));
  }

  /**
   * Creates a sine wave of the given frequency.
   * @param freq the frequency in hertz
   * @returns the generated wave
   */
  @moduleMethod([DataType.NUMBER], DataType.CLOSURE)
  async* sine_wave(freq: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    return waveToConductorClosure(this.evaluator, sine_wave_func(freq.value));
  }

  /** Makes a sine wave Sound with given frequency and duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* sine_sound(
    freq: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, sine_sound_func(freq.value, duration.value));
  }

  /**
   * Creates a square wave of the given frequency using a Fourier approximation.
   * @param freq the frequency in hertz
   * @returns the generated wave
   */
  @moduleMethod([DataType.NUMBER], DataType.CLOSURE)
  async* square_wave(freq: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    return waveToConductorClosure(this.evaluator, square_wave_func(freq.value));
  }

  /** Makes a square wave Sound with given frequency and duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* square_sound(
    freq: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, square_sound_func(freq.value, duration.value));
  }

  /**
   * Creates a triangle wave of the given frequency using a Fourier approximation.
   * @param freq the frequency in hertz
   * @returns the generated wave
   */
  @moduleMethod([DataType.NUMBER], DataType.CLOSURE)
  async* triangle_wave(freq: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    return waveToConductorClosure(this.evaluator, triangle_wave_func(freq.value));
  }

  /** Makes a triangle wave Sound with given frequency and duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* triangle_sound(
    freq: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, triangle_sound_func(freq.value, duration.value));
  }

  /**
   * Creates a sawtooth wave of the given frequency using a Fourier approximation.
   * @param freq the frequency in hertz
   * @returns the generated wave
   */
  @moduleMethod([DataType.NUMBER], DataType.CLOSURE)
  async* sawtooth_wave(freq: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    return waveToConductorClosure(this.evaluator, sawtooth_wave_func(freq.value));
  }

  /** Makes a sawtooth wave Sound with given frequency and duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* sawtooth_sound(
    freq: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, sawtooth_sound_func(freq.value, duration.value));
  }

  /**
   * Makes a new Sound by combining the sounds in a given list where the second Sound is appended
   * to the end of the first Sound, the third Sound is appended to the end of the second Sound, and
   * so on. The effect is that the Sounds in the list are joined end-to-end.
   * @example consecutively(list(sine_sound(200, 2), sine_sound(400, 3)));
   */
  @moduleMethod([DataType.LIST], DataType.PAIR)
  async* consecutively(sounds: TypedValue<DataType.LIST>): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    const internalSounds = await conductorListToSounds(this.evaluator, sounds);
    return soundToConductor(this.evaluator, consecutively_func(internalSounds));
  }

  /**
   * Makes a new Sound by combining the Sounds in a given list. In the result sound, the component
   * sounds overlap such that they start at the beginning of the result sound. To achieve this, the
   * amplitudes of the component sounds are added together and then divided by the length of the
   * list.
   * @example simultaneously(list(sine_sound(200, 2), sine_sound(400, 3)));
   */
  @moduleMethod([DataType.LIST], DataType.PAIR)
  async* simultaneously(sounds: TypedValue<DataType.LIST>): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    const internalSounds = await conductorListToSounds(this.evaluator, sounds);
    return soundToConductor(this.evaluator, simultaneously_func(internalSounds));
  }

  /**
   * Applies an ADSR envelope to a Sound, modifying its amplitude according to parameters, applied
   * to each channel independently. The relative amplitude increases from 0 to 1 linearly over the
   * attack proportion, then decreases from 1 to sustain level over the decay proportion, and
   * remains at that level until the release proportion when it decays back to 0.
   * @param attack_ratio proportion of Sound in attack phase
   * @param decay_ratio proportion of Sound decay phase
   * @param sustain_level sustain level between 0 and 1
   * @param release_ratio proportion of Sound in release phase
   * @example adsr(0.2, 0.3, 0.3, 0.1)(sound);
   * @returns an envelope: a function from Sound to Sound
   */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.CLOSURE)
  async* adsr(
    attack_ratio: TypedValue<DataType.NUMBER>,
    decay_ratio: TypedValue<DataType.NUMBER>,
    sustain_level: TypedValue<DataType.NUMBER>,
    release_ratio: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const transformer = adsr_func(attack_ratio.value, decay_ratio.value, sustain_level.value, release_ratio.value);
    return transformerToConductor(this.evaluator, transformer);
  }

  /**
   * Combines harmonics shaped by the given envelopes.
   * The waveform generates a Sound from a frequency and duration. Envelope n shapes the harmonic
   * at n times the base frequency; the shaped harmonics are mixed together.
   * @param waveform function from (frequency, duration) to Sound
   * @param base_frequency frequency of the first harmonic
   * @param duration duration of the produced Sound, in seconds
   * @param envelopes list of envelopes, which are functions from Sound to Sound
   * @example stacking_adsr(sine_sound, 300, 5, list(adsr(0.1, 0.3, 0.2, 0.5), adsr(0.2, 0.5, 0.6, 0.1), adsr(0.3, 0.1, 0.7, 0.3)));
   * @returns the resulting Sound
   */
  @moduleMethod([DataType.CLOSURE, DataType.NUMBER, DataType.NUMBER, DataType.LIST], DataType.PAIR)
  async* stacking_adsr(
    waveform: TypedValue<DataType.CLOSURE>,
    base_frequency: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>,
    envelopes: TypedValue<DataType.LIST>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    const evaluator = this.evaluator;

    const envelopeElements = await readListElements(evaluator, envelopes);
    const envelopeClosures: TypedValue<DataType.CLOSURE>[] = [];
    for (const envelope of envelopeElements) {
      if (envelope.type !== DataType.CLOSURE) {
        throw new EvaluatorParameterTypeError('stacking_adsr', 'envelopes', 'a list of functions', envelope.value);
      }
      envelopeClosures.push(envelope);
    }

    const harmonics: Sound[] = [];
    for (let i = 0; i < envelopeClosures.length; i += 1) {
      const harmonicTv = yield* evaluator.closure_call_unchecked(waveform, [
        { type: DataType.NUMBER, value: base_frequency.value * (i + 1) },
        { type: DataType.NUMBER, value: duration.value }
      ]);
      const harmonic = await conductorToSound(evaluator, harmonicTv);
      const harmonicSoundTv = await soundToConductor(evaluator, harmonic);
      const shapedTv = yield* evaluator.closure_call_unchecked(envelopeClosures[i], [harmonicSoundTv]);
      harmonics.push(await conductorToSound(evaluator, shapedTv));
    }

    return soundToConductor(evaluator, simultaneously_func(harmonics));
  }

  /**
   * Creates a transformer that phase-modulates a sine wave independently in each channel.
   * Low-frequency modulation produces vibrato; frequencies near the carrier produce complex waveforms.
   * @param freq the frequency of the sine wave to be modulated
   * @param duration the duration of the output Sound
   * @param amount the amount of modulation to apply to the carrier sine wave
   * @example phase_mod(440, 5, 1)(sine_sound(220, 5));
   * @returns a Sound transformer that applies the phase modulation to a given Sound
   */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.CLOSURE)
  async* phase_mod(
    freq: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>,
    amount: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const transformer = phase_mod_func(freq.value, duration.value, amount.value);
    return transformerToConductor(this.evaluator, transformer);
  }

  /**
   * Centers a Sound by averaging its left and right channels, resulting in an effectively mono
   * Sound (both channels are the same, averaged, wave).
   * @param sound the sound to be squashed
   * @returns a new Sound with the left and right channels averaged
   */
  @moduleMethod([DataType.PAIR], DataType.PAIR)
  async* squash(sound: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    const internal = await conductorToSound(this.evaluator, sound);
    return soundToConductor(this.evaluator, squash_func(internal));
  }

  /**
   * Builds a Sound Transformer that pans a sound based on the pan amount. The input sound is
   * first squashed to mono. An amount of `-1` is a hard left pan, `0` is balanced, `1` is hard
   * right pan.
   * @param amount the pan amount, from -1 to 1
   * @returns a Sound Transformer that pans a Sound
   */
  @moduleMethod([DataType.NUMBER], DataType.CLOSURE)
  async* pan(amount: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    return transformerToConductor(this.evaluator, pan_func(amount.value));
  }

  /**
   * Builds a Sound Transformer that uses a Sound to pan another Sound. The modulator's two
   * channels are summed and clamped to `[-1, 1]` to compute the pan amount at each point in time.
   * `-1` is a hard left pan, `0` is balanced, `1` is hard right pan.
   * @param modulator the Sound used to modulate the pan of another sound
   * @returns a Sound Transformer that pans a Sound
   */
  @moduleMethod([DataType.PAIR], DataType.CLOSURE)
  async* pan_mod(modulator: TypedValue<DataType.PAIR>): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const internal = await conductorToSound(this.evaluator, modulator);
    return transformerToConductor(this.evaluator, pan_mod_func(internal));
  }

  /** Makes a Sound reminiscent of a bell, playing a given note for a given duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* bell(
    note: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, bell_func(note.value, duration.value));
  }

  /** Makes a Sound reminiscent of a cello, playing a given note for a given duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* cello(
    note: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, cello_func(note.value, duration.value));
  }

  /** Makes a Sound reminiscent of a piano, playing a given note for a given duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* piano(
    note: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, piano_func(note.value, duration.value));
  }

  /** Makes a Sound reminiscent of a trombone, playing a given note for a given duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* trombone(
    note: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, trombone_func(note.value, duration.value));
  }

  /** Makes a Sound reminiscent of a violin, playing a given note for a given duration. */
  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.PAIR)
  async* violin(
    note: TypedValue<DataType.NUMBER>,
    duration: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.PAIR>, undefined> {
    return soundToConductor(this.evaluator, violin_func(note.value, duration.value));
  }

  static {
    // get_wave/get_left_wave/get_right_wave/get_duration's `.sync` twins, mirroring pix_n_flix's
    // get_pixel_value/image_width/etc. - see conductorAdapters.ts's soundRecordCache doc comment
    // for what this is keyed by and why it's needed. Declining (returning undefined) for a Sound
    // the cache has no record of - e.g. one hand-assembled from bare pairs rather than built via
    // this module's own constructors/combinators - falls back to the always-correct async body.
    Object.assign(SoundModulePlugin.prototype.get_wave, {
      sync(this: SoundModulePlugin, sound: TypedValue<DataType.PAIR>): TypedValue<DataType.CLOSURE> | undefined {
        if (!isPairLike(sound)) return undefined;
        return lookupSoundRecord(this.evaluator, sound.value)?.leftClosure;
      }
    });
    Object.assign(SoundModulePlugin.prototype.get_left_wave, {
      sync(this: SoundModulePlugin, sound: TypedValue<DataType.PAIR>): TypedValue<DataType.CLOSURE> | undefined {
        if (!isPairLike(sound)) return undefined;
        return lookupSoundRecord(this.evaluator, sound.value)?.leftClosure;
      }
    });
    Object.assign(SoundModulePlugin.prototype.get_right_wave, {
      sync(this: SoundModulePlugin, sound: TypedValue<DataType.PAIR>): TypedValue<DataType.CLOSURE> | undefined {
        if (!isPairLike(sound)) return undefined;
        return lookupSoundRecord(this.evaluator, sound.value)?.rightClosure;
      }
    });
    Object.assign(SoundModulePlugin.prototype.get_duration, {
      sync(this: SoundModulePlugin, sound: TypedValue<DataType.PAIR>): TypedValue<DataType.NUMBER> | undefined {
        if (!isPairLike(sound)) return undefined;
        const record = lookupSoundRecord(this.evaluator, sound.value);
        return record ? { type: DataType.NUMBER, value: record.duration } : undefined;
      }
    });
  }
}
