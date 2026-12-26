export default require => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
  var __defNormalProp = (obj, key, value) => (key in obj) ? __defProp(obj, key, {
    enumerable: true,
    configurable: true,
    writable: true,
    value
  }) : obj[key] = value;
  var __spreadValues = (a3, b) => {
    for (var prop in b || (b = {})) if (__hasOwnProp.call(b, prop)) __defNormalProp(a3, prop, b[prop]);
    if (__getOwnPropSymbols) for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop)) __defNormalProp(a3, prop, b[prop]);
    }
    return a3;
  };
  var __require = (x => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a3, b) => (typeof require !== "undefined" ? require : a3)[b]
  }) : x)(function (x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __export = (target, all) => {
    for (var name in all) __defProp(target, name, {
      get: all[name],
      enumerable: true
    });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from)) if (!__hasOwnProp.call(to, key) && key !== except) __defProp(to, key, {
        get: () => from[key],
        enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable
      });
    }
    return to;
  };
  var __toCommonJS = mod => __copyProps(__defProp({}, "__esModule", {
    value: true
  }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = value => {
        try {
          step(generator.next(value));
        } catch (e) {
          reject(e);
        }
      };
      var rejected = value => {
        try {
          step(generator.throw(value));
        } catch (e) {
          reject(e);
        }
      };
      var step = x => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };
  var index_exports = {};
  __export(index_exports, {
    PIX_N_FLIX_TAB_ID: () => PIX_N_FLIX_TAB_ID,
    default: () => PixNFlixTabPlugin
  });
  var import_core = __require("@blueprintjs/core");
  var DEFAULT_WIDTH = 400;
  var DEFAULT_HEIGHT = 300;
  var DEFAULT_FPS = 10;
  var DEFAULT_VOLUME = 0.5;
  var MAX_HEIGHT = 1024;
  var MIN_HEIGHT = 1;
  var MAX_WIDTH = 1024;
  var MIN_WIDTH = 1;
  var MAX_FPS = 60;
  var MIN_FPS = 1;
  var PIX_N_FLIX_CONTROL_CHANNEL_ID = "sourceacademy-pix-n-flix-control-channel";
  var PIX_N_FLIX_FRAME_CHANNEL_ID = "sourceacademy-pix-n-flix-frame-channel";
  var PIX_N_FLIX_WEB_ID = "pix-n-flix-web";
  var R;
  !(function (R2) {
    (R2[R2.CALL = 0] = "CALL", R2[R2.RETURN = 1] = "RETURN", R2[R2.RETURN_ERR = 2] = "RETURN_ERR");
  })(R || (R = {}));
  var t = class {
    constructor(s5, t3, r2) {
      __publicField(this, "type", R.CALL);
      __publicField(this, "data");
      this.data = {
        fn: s5,
        args: t3,
        invokeId: r2
      };
    }
  };
  var r = class {
    constructor(s5, t3) {
      __publicField(this, "type", R.RETURN_ERR);
      __publicField(this, "data");
      this.data = {
        invokeId: s5,
        err: t3
      };
    }
  };
  var a = class {
    constructor(s5, t3) {
      __publicField(this, "type", R.RETURN);
      __publicField(this, "data");
      this.data = {
        invokeId: s5,
        res: t3
      };
    }
  };
  function s(s5, o3) {
    var _a;
    const c2 = new Map();
    let a3;
    (_a = s5.onClose) == null ? void 0 : _a.call(s5, e => {
      a3 = e;
      for (const [, t3] of c2.values()) t3(e);
      c2.clear();
    });
    let i2 = 0;
    return (s5.subscribe(n2 => __async(null, null, function* () {
      var _a2, _b;
      switch (n2.type) {
        case R.CALL:
          {
            const {fn: r2, args: c3, invokeId: i3} = n2.data;
            try {
              const t3 = yield o3[r2](...c3);
              i3 > 0 && !a3 && s5.send(new a(i3, t3));
            } catch (e) {
              i3 > 0 && !a3 && s5.send(new r(i3, e));
            }
            break;
          }
        case R.RETURN:
          {
            const {invokeId: e, res: t3} = n2.data;
            ((_a2 = c2.get(e)) == null ? void 0 : _a2[0](t3), c2.delete(e));
            break;
          }
        case R.RETURN_ERR:
          {
            const {invokeId: e, err: t3} = n2.data;
            ((_b = c2.get(e)) == null ? void 0 : _b[1](t3), c2.delete(e));
            break;
          }
      }
    })), new Proxy({}, {
      get(e, t3, r2) {
        const o4 = Reflect.get(e, t3, r2);
        if (o4) return o4;
        const f = "string" == typeof t3 && "$" === t3.charAt(0) ? (...e2) => {
          s5.send(new t(t3, e2, 0));
        } : (...e2) => {
          const r3 = ++i2;
          return new Promise((o5, i3) => {
            if (a3) i3(a3); else {
              c2.set(r3, [o5, i3]);
              try {
                s5.send(new t(t3, e2, r3));
              } catch (e3) {
                (c2.delete(r3), i3(e3));
              }
            }
          });
        };
        return (Reflect.set(e, t3, f, r2), f);
      }
    }));
  }
  function n(n2) {}
  var _;
  !(function (_3) {
    (_3.UNKNOWN = "__unknown", _3.INTERNAL = "__internal", _3.EVALUATOR = "__evaluator", _3.EVALUATOR_SYNTAX = "__evaluator_syntax", _3.EVALUATOR_TYPE = "__evaluator_type", _3.EVALUATOR_RUNTIME = "__evaluator_runtime");
  })(_ || (_ = {}));
  var O;
  var E;
  (!(function (O2) {
    (O2[O2.PROTOCOL_VERSION = 1] = "PROTOCOL_VERSION", O2[O2.PROTOCOL_MIN_VERSION = 1] = "PROTOCOL_MIN_VERSION", O2[O2.SETUP_MESSAGES_BUFFER_SIZE = 10] = "SETUP_MESSAGES_BUFFER_SIZE");
  })(O || (O = {})), (function (O2) {
    (O2[O2.HELLO = 0] = "HELLO", O2[O2.ABORT = 1] = "ABORT", O2[O2.ENTRY = 2] = "ENTRY");
  })(E || (E = {})));
  var import_react = __require("react");
  var import_jsx_runtime = __require("react/jsx-runtime");
  var PIX_N_FLIX_TAB_ID = "pix_n_flix";
  var PixNFlixTabPlugin = class {
    constructor(_conduit, [controlChannel, frameChannel], tabService) {
      this.id = PIX_N_FLIX_WEB_ID;
      this.__listeners = new Set();
      this.__video = null;
      this.__image = null;
      this.__canvas = null;
      this.__canvasContext = null;
      this.__captureCanvas = document.createElement("canvas");
      this.__captureContext = this.__captureCanvas.getContext("2d");
      this.__state = {
        width: DEFAULT_WIDTH,
        height: DEFAULT_HEIGHT,
        fps: DEFAULT_FPS,
        volume: DEFAULT_VOLUME,
        hasAudio: false,
        mode: 0
      };
      this.__keepAspectRatio = true;
      this.__intrinsicWidth = DEFAULT_WIDTH;
      this.__intrinsicHeight = DEFAULT_HEIGHT;
      this.__displayWidth = DEFAULT_WIDTH;
      this.__displayHeight = DEFAULT_HEIGHT;
      this.__loopCount = -1;
      this.__loopsPlayed = 0;
      this.__usingCamera = true;
      this.__prevTimestamp = null;
      this.__totalElapsedMs = 0;
      this.__videoIsPlaying = false;
      this.__destroyed = false;
      this.__tick = timestamp => {
        this.__requestId = window.requestAnimationFrame(this.__tick);
        if (this.__prevTimestamp === null) this.__prevTimestamp = timestamp;
        const elapsed = timestamp - this.__prevTimestamp;
        if (elapsed < 1e3 / this.__state.fps || !this.__videoIsPlaying || this.__pendingFrame) return;
        this.__prevTimestamp = timestamp;
        this.__totalElapsedMs += elapsed;
        this.__captureAndSendFrame().catch(() => {});
      };
      this.__handleVideoEnded = () => {
        var _a;
        this.__loopsPlayed += 1;
        if (this.__loopCount >= 0 && this.__loopsPlayed > this.__loopCount) {
          this.__loopsPlayed = 0;
          this.__pause();
        } else {
          void ((_a = this.__video) == null ? void 0 : _a.play());
        }
      };
      if (!controlChannel || !frameChannel) {
        throw new Error("Pix n Flix control/frame channels are required but were not provided.");
      }
      this.__tabService = tabService;
      this.__frameChannel = frameChannel;
      s(controlChannel, this);
      this.__frameChannel.subscribe(message => {
        if (message.kind === "filtered-frame" && this.__pendingFrame) {
          this.__pendingFrame.resolve(message.buffer);
          this.__pendingFrame = void 0;
        }
      });
      const subscribe = listener => this.__subscribe(listener);
      const getState = () => this.__state;
      const plugin = this;
      function PixNFlixView() {
        const state = (0, import_react.useSyncExternalStore)(subscribe, getState);
        const videoRef = (0, import_react.useRef)(null);
        const imageRef = (0, import_react.useRef)(null);
        const canvasRef = (0, import_react.useRef)(null);
        (0, import_react.useEffect)(() => {
          plugin.__attachElements(videoRef.current, imageRef.current, canvasRef.current);
          return () => plugin.__detachElements();
        }, []);
        return (0, import_react.createElement)(PixNFlixView_, {
          plugin,
          state,
          videoRef,
          imageRef,
          canvasRef
        });
      }
      const tab = {
        id: PIX_N_FLIX_TAB_ID,
        iconName: "mobile-video",
        body: (0, import_react.createElement)(PixNFlixView),
        label: "PixNFlix Live Feed",
        disabled: false
      };
      this.__tabService.registerTab(tab);
      this.__tabService.showTab(PIX_N_FLIX_TAB_ID);
    }
    destroy() {
      this.__destroyed = true;
      this.__stopCapture();
      this.__releaseCamera();
    }
    __subscribe(listener) {
      this.__listeners.add(listener);
      return () => this.__listeners.delete(listener);
    }
    __emit() {
      this.__listeners.forEach(listener => listener());
    }
    __setState(patch) {
      this.__state = __spreadValues(__spreadValues({}, this.__state), patch);
      this.__emit();
    }
    __attachElements(video, image, canvas) {
      var _a;
      this.__video = video;
      this.__image = image;
      this.__canvas = canvas;
      this.__canvasContext = (_a = canvas == null ? void 0 : canvas.getContext("2d")) != null ? _a : null;
      if (this.__pendingInputSource) {
        const pending = this.__pendingInputSource;
        this.__pendingInputSource = void 0;
        pending();
      } else {
        this.__requestCamera();
      }
      this.__startCapture();
    }
    __detachElements() {
      this.__stopCapture();
      this.__releaseCamera();
      this.__video = null;
      this.__image = null;
      this.__canvas = null;
      this.__canvasContext = null;
    }
    __requestCamera() {
      var _a;
      if (!this.__video || !((_a = navigator.mediaDevices) == null ? void 0 : _a.getUserMedia)) return;
      if (this.__video.srcObject) return;
      navigator.mediaDevices.getUserMedia({
        video: true
      }).then(stream => {
        if (!this.__video) return;
        this.__video.srcObject = stream;
        this.__video.onloadedmetadata = () => this.__setAspectRatioDimensions(this.__video.videoWidth, this.__video.videoHeight);
        this.__videoIsPlaying = true;
      }).catch(error => console.warn("pix_n_flix: getUserMedia failed:", error));
    }
    __releaseCamera() {
      var _a;
      const stream = (_a = this.__video) == null ? void 0 : _a.srcObject;
      stream == null ? void 0 : stream.getTracks().forEach(track => track.stop());
      if (this.__video) this.__video.srcObject = null;
    }
    __setAspectRatioDimensions(w, h) {
      this.__intrinsicWidth = w;
      this.__intrinsicHeight = h;
      const scale = Math.min(this.__state.width / w, this.__state.height / h);
      this.__displayWidth = scale * w;
      this.__displayHeight = scale * h;
    }
    __startCapture() {
      if (this.__requestId !== void 0) return;
      this.__requestId = window.requestAnimationFrame(this.__tick);
    }
    __stopCapture() {
      var _a;
      if (this.__requestId === void 0) return;
      window.cancelAnimationFrame(this.__requestId);
      this.__requestId = void 0;
      this.__prevTimestamp = null;
      (_a = this.__pendingFrame) == null ? void 0 : _a.reject(new Error("pix_n_flix: capture stopped"));
      this.__pendingFrame = void 0;
    }
    __captureAndSendFrame() {
      return __async(this, null, function* () {
        const source = this.__state.mode === 3 ? this.__image : this.__video;
        if (!source) return;
        const {width, height} = this.__state;
        const ctx = this.__captureContext;
        if (this.__captureCanvas.width !== width) this.__captureCanvas.width = width;
        if (this.__captureCanvas.height !== height) this.__captureCanvas.height = height;
        ctx.save();
        if (this.__usingCamera) {
          ctx.translate(width, 0);
          ctx.scale(-1, 1);
        }
        if (this.__keepAspectRatio) {
          ctx.beginPath();
          ctx.rect(0, 0, width, height);
          ctx.fill();
          ctx.drawImage(source, 0, 0, this.__intrinsicWidth, this.__intrinsicHeight, (width - this.__displayWidth) / 2, (height - this.__displayHeight) / 2, this.__displayWidth, this.__displayHeight);
        } else {
          ctx.drawImage(source, 0, 0, width, height);
        }
        ctx.restore();
        const captured = ctx.getImageData(0, 0, width, height);
        const capturedBuffer = captured.data.buffer;
        const resultBuffer = yield new Promise((resolve, reject) => {
          this.__pendingFrame = {
            resolve,
            reject
          };
          this.__frameChannel.send({
            kind: "captured-frame",
            buffer: capturedBuffer,
            width,
            height
          }, [capturedBuffer]);
        });
        if (this.__destroyed || !this.__canvasContext) return;
        const resultData = new ImageData(new Uint8ClampedArray(resultBuffer), width, height);
        this.__canvasContext.putImageData(resultData, 0, 0);
      });
    }
    __pause() {
      this.__videoIsPlaying = false;
      this.__setState({
        mode: 1
      });
    }
    __resume() {
      this.__videoIsPlaying = true;
      this.__setState({
        mode: 0
      });
    }
    updateDimensions(width, height) {
      return __async(this, null, function* () {
        if (this.__video) {
          this.__video.width = width;
          this.__video.height = height;
        }
        if (this.__image) {
          this.__image.width = width;
          this.__image.height = height;
        }
        if (this.__canvas) {
          this.__canvas.width = width;
          this.__canvas.height = height;
        }
        this.__setState({
          width,
          height
        });
      });
    }
    $updateFPS(fps) {
      this.__setState({
        fps
      });
    }
    $updateVolume(volume) {
      if (this.__video) this.__video.volume = volume;
      this.__setState({
        volume: volume * 100
      });
    }
    useLocalFile() {
      return __async(this, null, function* () {
        this.__releaseCamera();
        this.__usingCamera = false;
        this.__videoIsPlaying = false;
        this.__setState({
          mode: 2
        });
      });
    }
    useImageUrl(url) {
      return __async(this, null, function* () {
        this.__usingCamera = false;
        if (!this.__image) {
          this.__pendingInputSource = () => void this.useImageUrl(url);
          return;
        }
        this.__releaseCamera();
        this.__image.crossOrigin = "anonymous";
        this.__image.onload = () => {
          this.__setAspectRatioDimensions(this.__image.naturalWidth, this.__image.naturalHeight);
          this.__videoIsPlaying = true;
        };
        this.__image.onerror = () => console.warn("pix_n_flix: failed to load image URL:", url);
        this.__image.src = url;
        this.__setState({
          mode: 3
        });
      });
    }
    useVideoUrl(url) {
      return __async(this, null, function* () {
        this.__usingCamera = false;
        if (!this.__video) {
          this.__pendingInputSource = () => void this.useVideoUrl(url);
          return;
        }
        this.__releaseCamera();
        this.__video.crossOrigin = "anonymous";
        this.__video.onended = this.__handleVideoEnded;
        this.__video.onloadedmetadata = () => this.__setAspectRatioDimensions(this.__video.videoWidth, this.__video.videoHeight);
        this.__video.src = url;
        this.__setState({
          mode: 0,
          hasAudio: true
        });
        this.__videoIsPlaying = true;
        void this.__video.play();
      });
    }
    $keepAspectRatio(keep) {
      this.__keepAspectRatio = keep;
    }
    $setLoopCount(n2) {
      this.__loopCount = n2;
    }
    $pauseAt(pauseTimeMs) {
      setTimeout(() => this.__pause(), pauseTimeMs);
    }
    getVideoTime() {
      return __async(this, null, function* () {
        return this.__totalElapsedMs;
      });
    }
    $stopStreaming() {
      this.__stopCapture();
      this.__releaseCamera();
    }
    __handlePlay() {
      this.__resume();
    }
    __handleStill() {
      this.__pause();
    }
    __handleFileDrop(file) {
      if (this.__state.mode !== 2) return;
      if (file.type.match("video.*") && this.__video) {
        this.__video.src = URL.createObjectURL(file);
        this.__video.onended = this.__handleVideoEnded;
        this.__setState({
          mode: 0,
          hasAudio: true
        });
        this.__videoIsPlaying = true;
        void this.__video.play();
      } else if (file.type.match("image.*") && this.__image) {
        this.__image.src = URL.createObjectURL(file);
        this.__setState({
          mode: 3
        });
        this.__videoIsPlaying = true;
      }
    }
  };
  PixNFlixTabPlugin.channelAttach = [PIX_N_FLIX_CONTROL_CHANNEL_ID, PIX_N_FLIX_FRAME_CHANNEL_ID];
  n(PixNFlixTabPlugin);
  function PixNFlixView_({plugin, state, videoRef, imageRef, canvasRef}) {
    const {mode, width, height, fps, volume, hasAudio} = state;
    const displayOptions = mode === 1 || mode === 0;
    const videoIsActive = mode === 0;
    const isAccepting = mode === 2;
    const handleDrop = e => {
      e.preventDefault();
      const file = e.dataTransfer.files[0];
      if (file) plugin.__handleFileDrop(file);
    };
    const handleDragOver = e => e.preventDefault();
    const handleFileUpload = e => {
      var _a;
      e.preventDefault();
      const file = (_a = e.target.files) == null ? void 0 : _a[0];
      if (file) plugin.__handleFileDrop(file);
    };
    const handleVolumeChange = e => {
      e.preventDefault();
      plugin.$updateVolume(parseFloat(e.target.value));
    };
    return (0, import_jsx_runtime.jsxs)("div", {
      className: "sa-video",
      onDragOver: handleDragOver,
      onDrop: handleDrop,
      children: [(0, import_jsx_runtime.jsxs)("div", {
        className: "sa-video-header",
        children: [(0, import_jsx_runtime.jsx)("div", {
          className: "sa-video-header-element",
          style: {
            display: displayOptions ? "inherit" : "none"
          },
          children: (0, import_jsx_runtime.jsxs)(import_core.ButtonGroup, {
            children: [(0, import_jsx_runtime.jsx)(import_core.Button, {
              className: "sa-live-video-button",
              icon: "video",
              active: videoIsActive,
              onClick: () => plugin.__handlePlay(),
              text: "Play Video"
            }), (0, import_jsx_runtime.jsx)(import_core.Button, {
              className: "sa-still-image-button",
              icon: "camera",
              active: !videoIsActive,
              onClick: () => plugin.__handleStill(),
              text: "Pause Video"
            })]
          })
        }), (0, import_jsx_runtime.jsx)(import_core.Divider, {}), (0, import_jsx_runtime.jsxs)("div", {
          className: "sa-video-header-element",
          style: {
            display: displayOptions ? "inherit" : "none"
          },
          children: [(0, import_jsx_runtime.jsx)("div", {
            className: "sa-video-header-numeric-input",
            children: (0, import_jsx_runtime.jsx)(import_core.NumericInput, {
              disabled: true,
              leftIcon: "horizontal-distribution",
              style: {
                width: 70
              },
              value: width,
              minorStepSize: 1,
              stepSize: 10,
              majorStepSize: 100,
              max: MAX_WIDTH,
              min: MIN_WIDTH
            })
          }), (0, import_jsx_runtime.jsx)("div", {
            className: "sa-video-header-numeric-input",
            children: (0, import_jsx_runtime.jsx)(import_core.NumericInput, {
              disabled: true,
              leftIcon: "vertical-distribution",
              style: {
                width: 70
              },
              value: height,
              minorStepSize: 1,
              stepSize: 10,
              majorStepSize: 100,
              max: MAX_HEIGHT,
              min: MIN_HEIGHT
            })
          }), (0, import_jsx_runtime.jsx)("div", {
            className: "sa-video-header-numeric-input",
            children: (0, import_jsx_runtime.jsx)(import_core.NumericInput, {
              leftIcon: "stopwatch",
              style: {
                width: 60
              },
              value: fps,
              onValueChange: value => plugin.$updateFPS(value),
              minorStepSize: null,
              stepSize: 1,
              majorStepSize: null,
              max: MAX_FPS,
              min: MIN_FPS
            })
          })]
        })]
      }), (0, import_jsx_runtime.jsxs)("div", {
        className: "sa-video-element",
        children: [(0, import_jsx_runtime.jsx)("img", {
          ref: imageRef,
          width: DEFAULT_WIDTH,
          height: DEFAULT_HEIGHT,
          style: {
            display: "none"
          }
        }), (0, import_jsx_runtime.jsx)("video", {
          ref: videoRef,
          autoPlay: true,
          width: DEFAULT_WIDTH,
          height: DEFAULT_HEIGHT,
          style: {
            display: "none"
          }
        }), (0, import_jsx_runtime.jsx)("canvas", {
          ref: canvasRef,
          width: DEFAULT_WIDTH,
          height: DEFAULT_HEIGHT,
          style: {
            display: !isAccepting ? "initial" : "none"
          }
        }), (0, import_jsx_runtime.jsx)("br", {}), (0, import_jsx_runtime.jsxs)("div", {
          style: {
            display: isAccepting ? "inherit" : "none"
          },
          children: [(0, import_jsx_runtime.jsx)("div", {
            style: {
              fontSize: 40
            },
            children: "Drag file here"
          }), (0, import_jsx_runtime.jsx)("br", {}), (0, import_jsx_runtime.jsx)("input", {
            type: "file",
            onChange: handleFileUpload
          })]
        }), (0, import_jsx_runtime.jsx)("br", {}), (0, import_jsx_runtime.jsxs)("div", {
          style: {
            display: hasAudio && !isAccepting ? "inherit" : "none"
          },
          children: ["Volume:", (0, import_jsx_runtime.jsx)("input", {
            type: "range",
            onChange: handleVolumeChange,
            min: 0,
            max: 1,
            value: volume / 100,
            step: 0.01
          })]
        }), (0, import_jsx_runtime.jsx)("p", {
          style: {
            display: displayOptions ? "inherit" : "none",
            fontFamily: "arial"
          },
          children: "Note: Is video lagging? Switch to 'still image' or adjust FPS rate!"
        })]
      })]
    });
  }
  return __toCommonJS(index_exports);
};