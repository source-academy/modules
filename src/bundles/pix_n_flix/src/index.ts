/**
 * The `pix_n_flix` module processes still images and video in the Pix N Flix tab.
 *
 * ### Images and filters
 *
 * A Filter takes two image values: the source to read and the destination to fill.
 * Install it with {@link !install_filter}. The module calls it for each image or video frame
 * and displays the destination. Do not return a replacement image; write into the supplied destination.
 *
 * Use {@link !get_pixel_value} and {@link !set_pixel_value} to access a pixel's channels.
 * Images are not arrays that you index directly.
 *
 * | Channel number | Component | Range |
 * | --- | --- | --- |
 * | 0 | Red | 0 to 255 |
 * | 1 | Green | 0 to 255 |
 * | 2 | Blue | 0 to 255 |
 * | 3 | Alpha: 0 is transparent, 255 is opaque | 0 to 255 |
 *
 * Coordinates are whole numbers: `x` runs from 0 to `image_width() - 1` and `y` from
 * 0 to `image_height() - 1`. Pixel values must also be whole numbers in the allowed range.
 *
 * ### Install a filter
 *
 * This filter reverses the red, green and blue values while keeping the original transparency:
 *
 * ```js
 * import {
 *   image_width, image_height, get_pixel_value, set_pixel_value, install_filter
 * } from 'pix_n_flix';
 *
 * function invert_colors(src, dest) {
 *   for (let y = 0; y < image_height(); y = y + 1) {
 *     for (let x = 0; x < image_width(); x = x + 1) {
 *       for (let p = 0; p < 3; p = p + 1) {
 *         set_pixel_value(dest, x, y, p, 255 - get_pixel_value(src, x, y, p));
 *       }
 *       set_pixel_value(dest, x, y, 3, get_pixel_value(src, x, y, 3));
 *     }
 *   }
 * }
 *
 * install_filter(invert_colors);
 * ```
 *
 * Write every destination channel that your filter needs. {@link !copy_image} copies all channels
 * unchanged and can be useful before changing selected pixels.
 * The older `get_pixel`, color-selector and `set_rgba` functions provide another way to access pixels.
 *
 * ### Dimensions and input
 *
 * {@link !set_dimensions} sets the width and height for source, destination and displayed images.
 * Both dimensions must be whole numbers from 1 to 1024.
 * {@link !set_fps} takes a whole number from 1 to 60.
 * {@link !set_volume} uses a percentage from 0 to 100.
 *
 * Choose a file with {@link !use_local_file}, or provide an image or video URL with
 * {@link !use_image_url} or {@link !use_video_url}. The browser may ask for camera access
 * when using live video.
 *
 * ### Combine or stop filters
 *
 * {@link !compose_filter} makes a new filter that applies its first filter, then its second.
 * Pass that result to `install_filter`. {@link !reset_filter} restores the default filter.
 *
 * Installing a filter keeps the feed running after the setup code finishes.
 * Use {@link !stop}, the Stop button, or a new run to end it.
 * Video helpers also provide the current time, a pause time, aspect-ratio control and a loop count;
 * see their individual parameter descriptions before using them.
 *
 * @module pix_n_flix
 * @author Loh Xian Ze, Bryan
 * @author Tang Xin Kye, Marcus
 */
import { ConductorError, EvaluatorParameterTypeError, EvaluatorRuntimeError } from '@sourceacademy/conductor/common';
import { makeRpc, type IChannel, type IConduit } from '@sourceacademy/conductor/conduit';
import { BaseModulePlugin, moduleMethod } from '@sourceacademy/conductor/module';
import type { IInterfacableEvaluator } from '@sourceacademy/conductor/runner';
import { DataType, type IDataHandler, type TypedValue } from '@sourceacademy/conductor/types';

import {
  DEFAULT_HEIGHT,
  DEFAULT_WIDTH,
  MAX_FPS,
  MAX_HEIGHT,
  MAX_WIDTH,
  MIN_FPS,
  MIN_HEIGHT,
  MIN_WIDTH
} from './constants';
import { assertInRange, assertPixelCoordinates, copyImageBuffer, makeImageBuffer, readChannel, writeChannel } from './functions';
import {
  PIX_N_FLIX_CONTROL_CHANNEL_ID,
  PIX_N_FLIX_FRAME_CHANNEL_ID,
  type CapturedFrameMessage,
  type FrameChannelMessage,
  type PixNFlixTabRpc
} from './protocol';
import type { ImageBuffer } from './types';

type PixNFlixTabLoader = {
  tabs: string[];
  loadTab: (tab: string) => void;
};

/**
 * Invokes a filter synchronously when its closure supports it, otherwise drains its generator.
 * The filter's invocation mode also determines whether its pixel-access calls use their synchronous
 * versions. The presence of `closure_call_sync` alone does not guarantee that a closure supports it.
 */
async function callFilterClosure(
  evaluator: IDataHandler,
  filter: TypedValue<DataType.CLOSURE>,
  src: TypedValue<DataType.OPAQUE>,
  dest: TypedValue<DataType.OPAQUE>
): Promise<void> {
  const syncCall = (
    evaluator as IDataHandler & {
      closure_call_sync?: (
        c: TypedValue<DataType.CLOSURE>,
        args: TypedValue<DataType>[]
      ) => TypedValue<DataType> | undefined;
    }
  ).closure_call_sync?.bind(evaluator);
  if (syncCall?.(filter, [src, dest]) !== undefined) return;

  const gen = evaluator.closure_call_unchecked(filter, [src, dest]);
  let step = await gen.next();
  while (!step.done) step = await gen.next();
}

// Pixel references pack an image handle and coordinates into one opaque number. Avoiding async
// opaque_make/opaque_get calls lets the legacy pixel accessors expose synchronous versions.
// Encoding is bijective within MAX_WIDTH/MAX_HEIGHT; coordinate checks enforce those bounds.
// Validate the decoded imageId against live buffers, since forged or stale references still decode.
const PIXEL_REF_CELL = MAX_WIDTH * MAX_HEIGHT;

function packPixelRef(imageId: number, x: number, y: number): number {
  return imageId * PIXEL_REF_CELL + y * MAX_WIDTH + x;
}

function unpackPixelRef(packed: number): { imageId: number, x: number, y: number } {
  const imageId = Math.floor(packed / PIXEL_REF_CELL);
  const rest = packed % PIXEL_REF_CELL;
  return { imageId, x: rest % MAX_WIDTH, y: Math.floor(rest / MAX_WIDTH) };
}

export default class PixNFlixModulePlugin extends BaseModulePlugin {
  id = 'pix_n_flix';
  override exportedNames = [
    'get_pixel_value',
    'set_pixel_value',
    'get_pixel',
    'red_of',
    'green_of',
    'blue_of',
    'alpha_of',
    'set_rgba',
    'image_height',
    'image_width',
    'copy_image',
    'install_filter',
    'reset_filter',
    'compose_filter',
    'pause_at',
    'set_dimensions',
    'set_fps',
    'set_volume',
    'use_local_file',
    'use_image_url',
    'use_video_url',
    'get_video_time',
    'keep_aspect_ratio',
    'set_loop_count',
    'stop'
  ] as const;
  static override channelAttach = [PIX_N_FLIX_CONTROL_CHANNEL_ID, PIX_N_FLIX_FRAME_CHANNEL_ID];

  private readonly __tabRpc: PixNFlixTabRpc;
  private readonly __frameChannel: IChannel<FrameChannelMessage>;

  private readonly __tabLoader: PixNFlixTabLoader | undefined;
  private __tabLoaded = false;

  // Registered per-frame via opaque_make/`__registerBuffer`, keyed by the same
  // TypedValue<DataType.OPAQUE>.value identifier - a synchronously-readable shadow of
  // GenericDataHandler's own (async-only) opaque bookkeeping, since get_pixel_value/
  // set_pixel_value's `.sync` twin can never `await evaluator.opaque_get`.
  private readonly __buffers = new Map<number, ImageBuffer>();

  // undefined means "use the built-in copy filter" - the common case, applied via a direct
  // buffer copy with no Conductor closure call at all, rather than round-tripping install_filter's
  // own default through a closure_call_unchecked for every single frame.
  private __filter: TypedValue<DataType.CLOSURE> | undefined;

  private __width = DEFAULT_WIDTH;
  private __height = DEFAULT_HEIGHT;

  // Whether this module has told the evaluator it has ongoing work (the video feed), deferring
  // RunnerStatus.STOPPED - see __beginStreaming's doc comment.
  private __streaming = false;

  constructor(
    conduit: IConduit,
    [controlChannel, frameChannel]: IChannel<any>[],
    evaluator: IInterfacableEvaluator,
    tabLoader?: PixNFlixTabLoader
  ) {
    super(conduit, [controlChannel, frameChannel], evaluator);
    if (!controlChannel || !frameChannel) {
      // An internal wiring precondition (Conductor's host failed to provide the channels this
      // plugin declared via channelAttach) - never reachable from student code.
      throw new Error('Pix n Flix control/frame channels are required but were not provided.');
    }
    this.__tabLoader = tabLoader;
    this.__tabRpc = makeRpc<Record<string, never>, PixNFlixTabRpc>(controlChannel, {});
    this.__frameChannel = frameChannel as IChannel<FrameChannelMessage>;
    this.__frameChannel.subscribe(message => {
      if (message.kind === 'captured-frame') {
        // __handleCapturedFrame already catches and recovers from every failure it can attribute
        // to the installed filter (see its own try/catch), but this guards the residual case of
        // something failing outside that (e.g. the final frameChannel.send itself) - without a
        // reply ever going out, the tab's pending-frame gate would stall the capture loop forever
        // on nothing more than a console warning otherwise.
        this.__handleCapturedFrame(message).catch(e => {
          console.error('pix_n_flix: frame handling failed:', e);
        });
      }
    });
  }

  /** Loads the host-side tab lazily, only once the module is actually used (matches sound's
   *     `__ensureTabLoaded`).
   */
  private __ensureTabLoaded(): void {
    if (this.__tabLoaded || this.__tabLoader === undefined) return;
    const tabName = this.__tabLoader.tabs[0];
    if (tabName === undefined) return;
    this.__tabLoader.loadTab(tabName);
    this.__tabLoaded = true;
  }

  /**
   * Keeps the run active while video streaming continues after install_filter returns.
   * Pending-work hooks belong to BasicEvaluator, outside the IDataHandler contract, so they are optional.
   * Stopping the feed ends pending work; a hard Stop or a new run terminates the worker directly.
   */
  private __beginStreaming(): void {
    if (this.__streaming) return;
    this.__streaming = true;
    (this.evaluator as IDataHandler & { beginPendingWork?: () => void }).beginPendingWork?.();
  }

  /** Matches a prior __beginStreaming() call - see its doc comment. */
  private __endStreaming(): void {
    if (!this.__streaming) return;
    this.__streaming = false;
    (this.evaluator as IDataHandler & { endPendingWork?: () => void }).endPendingWork?.();
  }

  /**
   * Reports an error to the student through Conductor's own error channel - the same path a
   * thrown EvaluatorRuntimeError from a normal moduleMethod call already goes through - rather
   * than console.error alone. A filter error happens asynchronously, off the frame-channel
   * subscription (not inside any single exported call the evaluator could attribute to student
   * code and surface by simply throwing), so it needs this explicit push instead. Like
   * beginPendingWork/endPendingWork, `conductor` isn't part of IDataHandler's contract - it's
   * BasicEvaluator's own public property - reached the same type-cast way.
   */
  private __reportFilterError(e: unknown): void {
    const detail = e instanceof Error ? `${e.name}: ${e.message}` : String(e);
    (
      this.evaluator as IDataHandler & {
        conductor?: { sendError?: (error: ConductorError) => void };
      }
    ).conductor?.sendError?.(
      new EvaluatorRuntimeError(
        `Your installed filter threw an error and has been reset to the default (copy) filter: ${detail}`
      )
    );
  }

  private __registerBuffer(buffer: ImageBuffer): Promise<TypedValue<DataType.OPAQUE>> {
    return this.evaluator.opaque_make(buffer).then(typed => {
      this.__buffers.set(typed.value, buffer);
      return typed;
    });
  }

  private __unregisterBuffer(typed: TypedValue<DataType.OPAQUE>): void {
    this.__buffers.delete(typed.value);
  }

  private async __getBuffer(handle: TypedValue<DataType.OPAQUE>, funcName: string): Promise<ImageBuffer> {
    const value = await this.evaluator.opaque_get(handle);
    if (!value || typeof value !== 'object' || !('view' in value)) {

      throw new EvaluatorParameterTypeError(funcName, undefined, 'an image', value);
    }
    return value as ImageBuffer;
  }

  /**
   * Decodes a pixel reference (get_pixel's return value) and resolves it to the live buffer it
   * points into - unlike __getBuffer, never touches evaluator.opaque_get at all, since a pixel
   * reference is never registered there in the first place (see packPixelRef's doc comment).
   * Throws if the decoded imageId isn't currently a registered buffer - covers both a genuinely
   * forged/garbage OPAQUE value and a stale reference outliving the frame it was created in.
   */
  private __resolvePixelRef(pixel: TypedValue<DataType.OPAQUE>, funcName: string): { buffer: ImageBuffer, x: number, y: number } {
    const { imageId, x, y } = unpackPixelRef(pixel.value);
    const buffer = this.__buffers.get(imageId);
    if (!buffer) {
      throw new EvaluatorParameterTypeError(funcName, 'pixel', 'a pixel obtained via get_pixel', pixel.value);
    }
    return { buffer, x, y };
  }

  private async __handleCapturedFrame(message: CapturedFrameMessage): Promise<void> {
    const srcBuffer: ImageBuffer = { view: new Uint8ClampedArray(message.buffer), width: message.width, height: message.height };
    const destBuffer = makeImageBuffer(message.width, message.height);
    // Registered inside the try, not before it: opaque_make is a real (if practically
    // never-failing) async call, and the tab only sends its *next* captured frame once this
    // one's filtered-frame reply arrives (see PixNFlixTabPlugin.__tick's own pending-frame gate)
    // - any unhandled rejection here, with no reply ever sent, would wedge the capture loop
    // permanently, silently, since this whole handler runs fire-and-forget off the frame channel
    // subscription below.
    let srcHandle: TypedValue<DataType.OPAQUE> | undefined;
    let destHandle: TypedValue<DataType.OPAQUE> | undefined;

    try {
      srcHandle = await this.__registerBuffer(srcBuffer);
      destHandle = await this.__registerBuffer(destBuffer);
      if (this.__filter === undefined) {
        copyImageBuffer(srcBuffer, destBuffer);
      } else {
        await callFilterClosure(this.evaluator, this.__filter, srcHandle, destHandle);
      }
    } catch (e) {
      // A filter error here happens outside any single exported call the evaluator can attribute
      // to student code (this runs once per frame, off the draw loop, not in response to a
      // direct Source-level call) - matches the pre-migration drawImage's behaviour of falling
      // back to the default filter and continuing to render, rather than killing the video feed
      // over one bad frame. copyImageBuffer works directly on the plain JS buffers, not through
      // the (possibly never-registered) opaque handles, so this fallback is safe even when
      // registration itself is what failed.
      console.error('pix_n_flix filter error, resetting to the default filter:', e);
      this.__reportFilterError(e);
      this.__filter = undefined;
      copyImageBuffer(srcBuffer, destBuffer);
    } finally {
      if (srcHandle) this.__unregisterBuffer(srcHandle);
      if (destHandle) this.__unregisterBuffer(destHandle);
    }

    // destBuffer is always freshly allocated by makeImageBuffer via `new Uint8ClampedArray(n)`,
    // so its `.buffer` is always a plain ArrayBuffer - `.buffer`'s declared type (ArrayBufferLike)
    // is only wider because a Uint8ClampedArray could in general wrap a SharedArrayBuffer instead.
    // Always reached (outside the try/catch above), so the tab's pending frame always resolves.
    const outBuffer = destBuffer.view.buffer as ArrayBuffer;
    this.__frameChannel.send({ kind: 'filtered-frame', buffer: outBuffer }, [outBuffer]);
  }

  @moduleMethod([DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.NUMBER)
  async* get_pixel_value(
    source: TypedValue<DataType.OPAQUE>,
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>,
    p: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    const buffer = await this.__getBuffer(source, 'get_pixel_value');
    assertPixelCoordinates(buffer, x.value, y.value, p.value, 'get_pixel_value');
    return { type: DataType.NUMBER, value: readChannel(buffer, x.value, y.value, p.value) };
  }

  @moduleMethod([DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.VOID)
  async* set_pixel_value(
    dest: TypedValue<DataType.OPAQUE>,
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>,
    p: TypedValue<DataType.NUMBER>,
    v: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const buffer = await this.__getBuffer(dest, 'set_pixel_value');
    assertPixelCoordinates(buffer, x.value, y.value, p.value, 'set_pixel_value');
    writeChannel(buffer, x.value, y.value, p.value, v.value, 'set_pixel_value', 'v');
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Returns a reference to the pixel at position (x, y) of the given image - the legacy
   * Pixel-accessor API's entry point, kept alongside get_pixel_value/set_pixel_value. Read its
   * components with red_of/green_of/blue_of/alpha_of, or write to it with set_rgba (only
   * meaningful when image is a destination image, e.g. a filter's dest parameter).
   * @param image The image to get a pixel of.
   * @param x The x coordinate of the pixel (0 is the leftmost column).
   * @param y The y coordinate of the pixel (0 is the topmost row).
   * @returns A reference to the pixel at (x, y) of image.
   */
  @moduleMethod([DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER], DataType.OPAQUE)
  async* get_pixel(
    image: TypedValue<DataType.OPAQUE>,
    x: TypedValue<DataType.NUMBER>,
    y: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.OPAQUE>, undefined> {
    const buffer = await this.__getBuffer(image, 'get_pixel');
    assertPixelCoordinates(buffer, x.value, y.value, 0, 'get_pixel');
    return { type: DataType.OPAQUE, value: packPixelRef(image.value, x.value, y.value) } as TypedValue<DataType.OPAQUE>;
  }

  /**
   * Returns the red component of the given pixel.
   * @param pixel The given pixel.
   * @returns The red component as a number between 0 and 255.
   */
  @moduleMethod([DataType.OPAQUE], DataType.NUMBER)
  async* red_of(pixel: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    const { buffer, x, y } = this.__resolvePixelRef(pixel, 'red_of');
    return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 0) };
  }

  /**
   * Returns the green component of the given pixel.
   * @param pixel The given pixel.
   * @returns The green component as a number between 0 and 255.
   */
  @moduleMethod([DataType.OPAQUE], DataType.NUMBER)
  async* green_of(pixel: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    const { buffer, x, y } = this.__resolvePixelRef(pixel, 'green_of');
    return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 1) };
  }

  /**
   * Returns the blue component of the given pixel.
   * @param pixel The given pixel.
   * @returns The blue component as a number between 0 and 255.
   */
  @moduleMethod([DataType.OPAQUE], DataType.NUMBER)
  async* blue_of(pixel: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    const { buffer, x, y } = this.__resolvePixelRef(pixel, 'blue_of');
    return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 2) };
  }

  /**
   * Returns the alpha component of the given pixel.
   * @param pixel The given pixel.
   * @returns The alpha component as a number between 0 and 255.
   */
  @moduleMethod([DataType.OPAQUE], DataType.NUMBER)
  async* alpha_of(pixel: TypedValue<DataType.OPAQUE>): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    const { buffer, x, y } = this.__resolvePixelRef(pixel, 'alpha_of');
    return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 3) };
  }

  /**
   * Assigns the given red, green, blue and alpha component values to the given pixel.
   * @param pixel The given pixel.
   * @param r The red component as a number between 0 and 255.
   * @param g The green component as a number between 0 and 255.
   * @param b The blue component as a number between 0 and 255.
   * @param a The alpha component as a number between 0 and 255.
   */
  @moduleMethod([DataType.OPAQUE, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER, DataType.NUMBER], DataType.VOID)
  async* set_rgba(
    pixel: TypedValue<DataType.OPAQUE>,
    r: TypedValue<DataType.NUMBER>,
    g: TypedValue<DataType.NUMBER>,
    b: TypedValue<DataType.NUMBER>,
    a: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const { buffer, x, y } = this.__resolvePixelRef(pixel, 'set_rgba');
    writeChannel(buffer, x, y, 0, r.value, 'set_rgba', 'r');
    writeChannel(buffer, x, y, 1, g.value, 'set_rgba', 'g');
    writeChannel(buffer, x, y, 2, b.value, 'set_rgba', 'b');
    writeChannel(buffer, x, y, 3, a.value, 'set_rgba', 'a');
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([], DataType.NUMBER)
  async* image_width(): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: this.__width };
  }

  @moduleMethod([], DataType.NUMBER)
  async* image_height(): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    return { type: DataType.NUMBER, value: this.__height };
  }

  @moduleMethod([DataType.OPAQUE, DataType.OPAQUE], DataType.VOID)
  async* copy_image(
    src: TypedValue<DataType.OPAQUE>,
    dest: TypedValue<DataType.OPAQUE>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    const srcBuffer = await this.__getBuffer(src, 'copy_image');
    const destBuffer = await this.__getBuffer(dest, 'copy_image');
    copyImageBuffer(srcBuffer, destBuffer);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.CLOSURE], DataType.VOID)
  async* install_filter(filter: TypedValue<DataType.CLOSURE>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    // install_filter is the realistic "first call" for most programs - unlike sound's play()/
    // record(), it doesn't otherwise touch the tab, so without this the tab would never load and
    // the video feed would never appear even though install_filter itself succeeds silently.
    this.__ensureTabLoaded();
    this.__filter = filter;
    this.__beginStreaming();
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([], DataType.VOID)
  async* reset_filter(): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    this.__filter = undefined;
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.CLOSURE, DataType.CLOSURE], DataType.CLOSURE)
  async* compose_filter(
    filter1: TypedValue<DataType.CLOSURE>,
    filter2: TypedValue<DataType.CLOSURE>
  ): AsyncGenerator<void, TypedValue<DataType.CLOSURE>, undefined> {
    const evaluator = this.evaluator;
    const registerBuffer = this.__registerBuffer.bind(this);
    const unregisterBuffer = this.__unregisterBuffer.bind(this);
    const getBuffer = this.__getBuffer.bind(this);

    return evaluator.closure_make(
      { returnType: DataType.VOID, args: [DataType.OPAQUE, DataType.OPAQUE] },
      async function* (src: TypedValue<DataType.OPAQUE>, dest: TypedValue<DataType.OPAQUE>) {
        const srcBuffer = await getBuffer(src, 'compose_filter');
        const tempBuffer = makeImageBuffer(srcBuffer.width, srcBuffer.height);
        const tempHandle = await registerBuffer(tempBuffer);
        try {
          await callFilterClosure(evaluator, filter1, src, tempHandle);
          await callFilterClosure(evaluator, filter2, tempHandle, dest);
        } finally {
          unregisterBuffer(tempHandle);
        }
        return { type: DataType.VOID, value: undefined };
      }
    );
  }

  @moduleMethod([DataType.NUMBER], DataType.VOID)
  async* pause_at(pause_time: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    if (pause_time.value < 0) {

      throw new EvaluatorRuntimeError('pause_at: pause_time must be non-negative.');
    }
    this.__tabRpc.$pauseAt(pause_time.value);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.NUMBER, DataType.NUMBER], DataType.VOID)
  async* set_dimensions(
    width: TypedValue<DataType.NUMBER>,
    height: TypedValue<DataType.NUMBER>
  ): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    assertInRange(width.value, MIN_WIDTH, MAX_WIDTH, 'set_dimensions', 'width');
    assertInRange(height.value, MIN_HEIGHT, MAX_HEIGHT, 'set_dimensions', 'height');
    this.__width = width.value;
    this.__height = height.value;
    await this.__tabRpc.updateDimensions(width.value, height.value);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.NUMBER], DataType.VOID)
  async* set_fps(fps: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    assertInRange(fps.value, MIN_FPS, MAX_FPS, 'set_fps', 'fps');
    this.__tabRpc.$updateFPS(fps.value);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.NUMBER], DataType.VOID)
  async* set_volume(volume: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    const clamped = Math.max(0, Math.min(100, volume.value)) / 100;
    this.__tabRpc.$updateVolume(clamped);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([], DataType.VOID)
  async* use_local_file(): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    await this.__tabRpc.useLocalFile();
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.CONST_STRING], DataType.VOID)
  async* use_image_url(url: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    await this.__tabRpc.useImageUrl(url.value);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.CONST_STRING], DataType.VOID)
  async* use_video_url(url: TypedValue<DataType.CONST_STRING>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    await this.__tabRpc.useVideoUrl(url.value);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([], DataType.NUMBER)
  async* get_video_time(): AsyncGenerator<void, TypedValue<DataType.NUMBER>, undefined> {
    this.__ensureTabLoaded();
    const value = await this.__tabRpc.getVideoTime();
    return { type: DataType.NUMBER, value };
  }

  @moduleMethod([DataType.BOOLEAN], DataType.VOID)
  async* keep_aspect_ratio(keep: TypedValue<DataType.BOOLEAN>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    this.__tabRpc.$keepAspectRatio(keep.value);
    return { type: DataType.VOID, value: undefined };
  }

  @moduleMethod([DataType.NUMBER], DataType.VOID)
  async* set_loop_count(n: TypedValue<DataType.NUMBER>): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__ensureTabLoaded();
    if (n.value !== Infinity && !Number.isInteger(n.value)) {
      throw new EvaluatorParameterTypeError('set_loop_count', 'n', 'an integer, or Infinity to loop forever', n.value);
    }
    this.__tabRpc.$setLoopCount(n.value === Infinity ? -1 : n.value);
    return { type: DataType.VOID, value: undefined };
  }

  /**
   * Stops the video feed and releases the camera. After `install_filter`, the feed continues
   * until you call `stop`, click Stop or start another run. Calling this function lets the run
   * finish when it has no other pending work.
   */
  @moduleMethod([], DataType.VOID)
  async* stop(): AsyncGenerator<void, TypedValue<DataType.VOID>, undefined> {
    this.__tabRpc.$stopStreaming();
    this.__endStreaming();
    return { type: DataType.VOID, value: undefined };
  }

  static {
    // get_pixel_value/set_pixel_value's `.sync` twin: a plain synchronous in-memory buffer
    // read/write against __buffers (never GenericDataHandler.opaque_get, which is async - see
    // ImageBuffer's doc comment). Attached here (a static block, part of the class body, so
    // TypeScript's private-member access rules still apply to __buffers) rather than inside the
    // methods themselves, mirroring how @moduleMethod itself only ever sets `.signature` once at
    // class-definition time - BaseModulePlugin.initialise() re-binds both `.signature` and
    // `.sync` to each instance afterward (see conductor's BaseModulePlugin.ts).
    Object.assign(PixNFlixModulePlugin.prototype.get_pixel_value, {
      sync(
        this: PixNFlixModulePlugin,
        source: TypedValue<DataType.OPAQUE>,
        x: TypedValue<DataType.NUMBER>,
        y: TypedValue<DataType.NUMBER>,
        p: TypedValue<DataType.NUMBER>
      ): TypedValue<DataType.NUMBER> | undefined {
        const buffer = this.__buffers.get(source.value);
        if (!buffer) return undefined;
        assertPixelCoordinates(buffer, x.value, y.value, p.value, 'get_pixel_value');
        return { type: DataType.NUMBER, value: readChannel(buffer, x.value, y.value, p.value) };
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.set_pixel_value, {
      sync(
        this: PixNFlixModulePlugin,
        dest: TypedValue<DataType.OPAQUE>,
        x: TypedValue<DataType.NUMBER>,
        y: TypedValue<DataType.NUMBER>,
        p: TypedValue<DataType.NUMBER>,
        v: TypedValue<DataType.NUMBER>
      ): TypedValue<DataType.VOID> | undefined {
        const buffer = this.__buffers.get(dest.value);
        if (!buffer) return undefined;
        assertPixelCoordinates(buffer, x.value, y.value, p.value, 'set_pixel_value');
        writeChannel(buffer, x.value, y.value, p.value, v.value, 'set_pixel_value', 'v');
        return { type: DataType.VOID, value: undefined };
      }
    });
    // image_width/image_height/copy_image are just as trivially sync-safe as get/set_pixel_value
    // (a plain field read or buffer copy, never any real async work) - once a filter runs via its
    // own .sync twin (see callFilterClosure), any *other* module function it calls needs one too,
    // or the call throws outright: a call already running on the synchronous trampoline
    // (rt.callSync/__py.call) has no way to "escalate" mid-call to the async spine if the callee
    // turns out to need it - see moduleInterop.ts's "needs a frontend round-trip" error, which is
    // exactly what image_width()/image_height() hit before these were added.
    Object.assign(PixNFlixModulePlugin.prototype.image_width, {
      sync(this: PixNFlixModulePlugin): TypedValue<DataType.NUMBER> {
        return { type: DataType.NUMBER, value: this.__width };
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.image_height, {
      sync(this: PixNFlixModulePlugin): TypedValue<DataType.NUMBER> {
        return { type: DataType.NUMBER, value: this.__height };
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.copy_image, {
      sync(
        this: PixNFlixModulePlugin,
        src: TypedValue<DataType.OPAQUE>,
        dest: TypedValue<DataType.OPAQUE>
      ): TypedValue<DataType.VOID> | undefined {
        const srcBuffer = this.__buffers.get(src.value);
        const destBuffer = this.__buffers.get(dest.value);
        if (!srcBuffer || !destBuffer) return undefined;
        copyImageBuffer(srcBuffer, destBuffer);
        return { type: DataType.VOID, value: undefined };
      }
    });
    // get_pixel/red_of/green_of/blue_of/alpha_of/set_rgba's `.sync` twins: unlike the buffer
    // handles above, a pixel reference is never registered anywhere (see packPixelRef's doc
    // comment), so there's nothing to await even in the async body - both just decode + look up
    // __buffers directly. Returning undefined (rather than throwing) on an unresolvable
    // reference matches the other twins' convention here, falling back to the async body's
    // identical check, which is the one that actually throws.
    Object.assign(PixNFlixModulePlugin.prototype.get_pixel, {
      sync(
        this: PixNFlixModulePlugin,
        image: TypedValue<DataType.OPAQUE>,
        x: TypedValue<DataType.NUMBER>,
        y: TypedValue<DataType.NUMBER>
      ): TypedValue<DataType.OPAQUE> | undefined {
        const buffer = this.__buffers.get(image.value);
        if (!buffer) return undefined;
        assertPixelCoordinates(buffer, x.value, y.value, 0, 'get_pixel');
        return { type: DataType.OPAQUE, value: packPixelRef(image.value, x.value, y.value) } as TypedValue<DataType.OPAQUE>;
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.red_of, {
      sync(this: PixNFlixModulePlugin, pixel: TypedValue<DataType.OPAQUE>): TypedValue<DataType.NUMBER> | undefined {
        const { imageId, x, y } = unpackPixelRef(pixel.value);
        const buffer = this.__buffers.get(imageId);
        if (!buffer) return undefined;
        return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 0) };
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.green_of, {
      sync(this: PixNFlixModulePlugin, pixel: TypedValue<DataType.OPAQUE>): TypedValue<DataType.NUMBER> | undefined {
        const { imageId, x, y } = unpackPixelRef(pixel.value);
        const buffer = this.__buffers.get(imageId);
        if (!buffer) return undefined;
        return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 1) };
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.blue_of, {
      sync(this: PixNFlixModulePlugin, pixel: TypedValue<DataType.OPAQUE>): TypedValue<DataType.NUMBER> | undefined {
        const { imageId, x, y } = unpackPixelRef(pixel.value);
        const buffer = this.__buffers.get(imageId);
        if (!buffer) return undefined;
        return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 2) };
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.alpha_of, {
      sync(this: PixNFlixModulePlugin, pixel: TypedValue<DataType.OPAQUE>): TypedValue<DataType.NUMBER> | undefined {
        const { imageId, x, y } = unpackPixelRef(pixel.value);
        const buffer = this.__buffers.get(imageId);
        if (!buffer) return undefined;
        return { type: DataType.NUMBER, value: readChannel(buffer, x, y, 3) };
      }
    });
    Object.assign(PixNFlixModulePlugin.prototype.set_rgba, {
      sync(
        this: PixNFlixModulePlugin,
        pixel: TypedValue<DataType.OPAQUE>,
        r: TypedValue<DataType.NUMBER>,
        g: TypedValue<DataType.NUMBER>,
        b: TypedValue<DataType.NUMBER>,
        a: TypedValue<DataType.NUMBER>
      ): TypedValue<DataType.VOID> | undefined {
        const { imageId, x, y } = unpackPixelRef(pixel.value);
        const buffer = this.__buffers.get(imageId);
        if (!buffer) return undefined;
        writeChannel(buffer, x, y, 0, r.value, 'set_rgba', 'r');
        writeChannel(buffer, x, y, 1, g.value, 'set_rgba', 'g');
        writeChannel(buffer, x, y, 2, b.value, 'set_rgba', 'b');
        writeChannel(buffer, x, y, 3, a.value, 'set_rgba', 'a');
        return { type: DataType.VOID, value: undefined };
      }
    });
  }
}
