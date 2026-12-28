import { useEffect, useRef, useState } from 'react';

export interface AnimationHookContext {
  /**
   * Stop the animation
   */
  stop: () => void;

  /**
   * Start the animation
   */
  start: () => void;

  /**
   * Resets the animation to the beginning, but doesn't
   * start it or stop it
   */
  reset: () => void;

  /**
   * Boolean value indicating if the animation is currently playing
   */
  readonly isPlaying: boolean;

  /**
   * Current timestamp of the animation
   */
  readonly timestamp: number;

  readonly canvas: HTMLCanvasElement;
}

export interface AnimationOptions {
  /**
   * The minimum duration of time between each frame in milliseconds. Because of how
   * `requestAnimationFrame` works, this value isn't respected exactly, but will be
   * around an accurate ballpark
   *
   * Specify `undefined` to execute the callback on every animation frame.
   */
  frameDuration?: number;

  /**
   * Total duration of the animation in milliseconds. Specify `undefined` to have the
   * animation run indefinitely.
   */
  animationDuration?: number;

  /**
   * Automatically go back to the start of the animation when its duration has elapsed.
   * Has no effect if the animation duration is `undefined`.
   */
  autoLoop?: boolean;

  /**
   * Callback that's called to draw each frame
   */
  callback: (ctx: AnimationHookContext) => void;

  /**
   * Whether the animation should start playing automatically
   */
  autoStart?: boolean;

  /**
   * Value from which to begin the animation
   */
  startTimestamp?: number;
}

export interface AnimationHookResult {
  /**
   * Stop the animation
   */
  stop: () => void;

  /**
   * Start the animation
   */
  start: () => void;

  /**
   * Resets the animation to the beginning, but doesn't
   * start it or stop it
   */
  reset: () => void;

  /**
   * Change current timestamp that the animation is at.
   * @param newTime New timestamp to set the animation to in milliseconds
   */
  changeTimestamp: (newTime: number) => void;

  /**
   * Boolean value indicating if the animation is currently playing
   */
  readonly isPlaying: boolean;

  /**
   * Current timestamp of the animation
   */
  readonly timestamp: number;

  /**
   * Use this to set the canvas element that will be passed into the callback
   */
  setCanvas: (canvas: HTMLCanvasElement) => void;

  /**
   * Callback for manually drawing a frame to the canvas
   * @param timestamp The timestamp to draw. Specify `undefined` to draw
   * the current frame.
   */
  drawFrame: (timestamp?: number) => void;

  /**
   * `null` if no error has occurred. Otherwise, this will be set to
   * the value of the error that the callback threw.
   */
  errored: Error | null;
}

/** Returns a function that causes React to rerender when called. */
function useRerender() {
  const [, setRenderer] = useState(true);
  return () => setRenderer(prev => !prev);
}

/**
 * Hook for animations based around the `requestAnimationFrame` function. Calls the provided callback periodically.
 * @category Hooks
 * @returns Animation Hook utilities
 */
export function useAnimation({
  animationDuration,
  autoLoop,
  autoStart,
  callback,
  frameDuration,
  startTimestamp = 0
}: AnimationOptions): AnimationHookResult {
  /*
   * The same animCallback instance is always passed to requestAnimationFrame, so values from useState would be stale
   * in it. State is therefore kept in refs, and `rerender` is called when a change must trigger a rerender.
   */
  const rerender = useRerender();

  // The requestAnimationFrame request id, for cancelling.
  const requestIdRef = useRef<number | null>(null);
  const elapsedRef = useRef(startTimestamp);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // The time when the last frame was drawn.
  const lastFrameTimestamp = useRef<number | null>(null);
  const isPlayingRef = useRef<boolean>(false);
  const [errored, setErrored] = useState<Error | null>(null);

  function setElapsed(newVal: number) {
    elapsedRef.current = newVal;
    rerender();
  }

  function setIsPlaying(newVal: boolean) {
    isPlayingRef.current = newVal;
    rerender();
  }

  // Requests a call of `animCallback`, unless one is already scheduled.
  function requestFrame() {
    if (requestIdRef.current === null) {
      requestIdRef.current = requestAnimationFrame(animCallback);
    }
  }

  function stop() {
    if (!isPlayingRef.current) return;

    setIsPlaying(false);
    if (requestIdRef.current !== null) {
      cancelAnimationFrame(requestIdRef.current);
      requestIdRef.current = null;
    }
    lastFrameTimestamp.current = null;
  }

  // Goes back to the start without changing `isPlaying`: draws frame 0, and reschedules the frame if playing.
  function reset() {
    setElapsed(0);
    callbackWrapper(0);
    lastFrameTimestamp.current = null;
    if (requestIdRef.current !== null) {
      cancelAnimationFrame(requestIdRef.current);
      requestIdRef.current = null;
    }

    if (isPlayingRef.current) {
      requestFrame();
    }
  }

  function start() {
    if (isPlayingRef.current) return;

    setIsPlaying(true);
    if (canvasRef.current) requestFrame();
  }

  // Calls the callback with `time` only if there is a canvas.
  function callbackWrapper(time: number) {
    if (canvasRef.current) {
      try {
        callback({
          timestamp: time,
          isPlaying: isPlayingRef.current,
          canvas: canvasRef.current,
          stop,
          start,
          reset
        });
      } catch (error) {
        setErrored(error as Error);
        stop();
      }
    }
  }

  function animCallback(timeInMs: number) {
    requestIdRef.current = null;

    if (lastFrameTimestamp.current === null) {
      lastFrameTimestamp.current = timeInMs;
      requestFrame();
    } else {
      const diff = timeInMs - lastFrameTimestamp.current;
      const newElapsed = elapsedRef.current + diff;

      if (animationDuration === undefined || newElapsed < animationDuration) {
        requestFrame();
        // Draw only if enough time has elapsed since the last frame.
        if (frameDuration === undefined || diff >= frameDuration) {
          setElapsed(newElapsed);
          callbackWrapper(newElapsed);
          lastFrameTimestamp.current = timeInMs;
        };
      } else {
        // Past the animation duration: clamp to it and finish.
        setElapsed(animationDuration);
        callbackWrapper(animationDuration);
        finishCallbackRef.current!();
        return;
      }
    }
  }

  // As with animCallback, the finish callback must be renewed whenever autoLoop changes, or it would keep the old value.
  const finishCallbackRef = useRef<null | (() => void)>(null);
  useEffect(() => {
    finishCallbackRef.current = () => {
      if (autoLoop) {
        reset();
      } else {
        stop();
      }
    };
  }, [autoLoop]);

  useEffect(() => {
    if (autoStart) start();
    return stop;
  }, []);

  return {
    start,
    stop,
    reset,
    changeTimestamp: newTime => {
      if (newTime < 0 || (animationDuration !== undefined && newTime > animationDuration)) {
        throw new Error(`Invalid timestamp: ${newTime}`);
      }
      setElapsed(newTime);
      callbackWrapper(newTime);
    },
    drawFrame: timestamp => callbackWrapper(timestamp ?? elapsedRef.current),
    isPlaying: isPlayingRef.current,
    timestamp: elapsedRef.current,
    setCanvas: canvas => {
      // The same canvas as the stored one needs nothing.
      if (canvasRef.current !== null && Object.is(canvasRef.current, canvas)) {
        return;
      }

      canvasRef.current = canvas;
      // Draw the current frame, so the new canvas is not blank.
      callbackWrapper(elapsedRef.current);
      if (isPlayingRef.current) {
        requestFrame();
      }
    },
    errored,
  };
}
