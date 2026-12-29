export default require => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __knownSymbol = (name, symbol) => (symbol = Symbol[name]) ? symbol : Symbol.for("Symbol." + name);
  var __defNormalProp = (obj, key, value) => (key in obj) ? __defProp(obj, key, {
    enumerable: true,
    configurable: true,
    writable: true,
    value
  }) : obj[key] = value;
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
        } catch (e5) {
          reject(e5);
        }
      };
      var rejected = value => {
        try {
          step(generator.throw(value));
        } catch (e5) {
          reject(e5);
        }
      };
      var step = x => x.done ? resolve(x.value) : Promise.resolve(x.value).then(fulfilled, rejected);
      step((generator = generator.apply(__this, __arguments)).next());
    });
  };
  var __await = function (promise, isYieldStar) {
    this[0] = promise;
    this[1] = isYieldStar;
  };
  var __asyncGenerator = (__this, __arguments, generator) => {
    var resume = (k, v, yes, no) => {
      try {
        var x = generator[k](v), isAwait = (v = x.value) instanceof __await, done = x.done;
        Promise.resolve(isAwait ? v[0] : v).then(y => isAwait ? resume(k === "return" ? k : "next", v[1] ? {
          done: y.done,
          value: y.value
        } : y, yes, no) : yes({
          value: y,
          done
        })).catch(e5 => resume("throw", e5, yes, no));
      } catch (e5) {
        no(e5);
      }
    }, method = (k, call, wait, clear) => it[k] = x => (call = new Promise((yes, no, run) => (run = () => resume(k, x, yes, no), q ? q.then(run) : run())), clear = () => q === wait && (q = 0), q = wait = call.then(clear, clear), call), q, it = {};
    return (generator = generator.apply(__this, __arguments), it[__knownSymbol("asyncIterator")] = () => it, method("next"), method("throw"), method("return"), it);
  };
  var index_exports = {};
  __export(index_exports, {
    default: () => GameModulePlugin
  });
  var _;
  !(function (_2) {
    (_2.UNKNOWN = "__unknown", _2.INTERNAL = "__internal", _2.EVALUATOR = "__evaluator", _2.EVALUATOR_SYNTAX = "__evaluator_syntax", _2.EVALUATOR_TYPE = "__evaluator_type", _2.EVALUATOR_RUNTIME = "__evaluator_runtime");
  })(_ || (_ = {}));
  var o = class extends Error {
    constructor(r2) {
      super(r2);
      __publicField(this, "name", "ConductorError");
      __publicField(this, "errorType", _.UNKNOWN);
    }
  };
  var s = class extends o {
    constructor(r2) {
      super(r2);
      __publicField(this, "name", "ConductorInternalError");
      __publicField(this, "errorType", _.INTERNAL);
    }
  };
  var s2 = class extends o {
    constructor(r2, o4, s5, e5) {
      super(`${void 0 !== o4 ? `${e5 ? e5 + ":" : ""}${o4}${void 0 !== s5 ? ":" + s5 : ""}: ` : ""}${r2}`);
      __publicField(this, "name", "EvaluatorError");
      __publicField(this, "errorType", _.EVALUATOR);
      __publicField(this, "rawMessage");
      __publicField(this, "line");
      __publicField(this, "column");
      __publicField(this, "fileName");
      (this.rawMessage = r2, this.line = o4, this.column = s5, this.fileName = e5);
    }
  };
  var t = class extends s2 {
    constructor() {
      super(...arguments);
      __publicField(this, "name", "EvaluatorRuntimeError");
      __publicField(this, "errorType", _.EVALUATOR_RUNTIME);
    }
  };
  var R;
  !(function (R2) {
    (R2[R2.CALL = 0] = "CALL", R2[R2.RETURN = 1] = "RETURN", R2[R2.RETURN_ERR = 2] = "RETURN_ERR");
  })(R || (R = {}));
  var O;
  var E;
  (!(function (O2) {
    (O2[O2.PROTOCOL_VERSION = 1] = "PROTOCOL_VERSION", O2[O2.PROTOCOL_MIN_VERSION = 1] = "PROTOCOL_MIN_VERSION", O2[O2.SETUP_MESSAGES_BUFFER_SIZE = 10] = "SETUP_MESSAGES_BUFFER_SIZE");
  })(O || (O = {})), (function (O2) {
    (O2[O2.HELLO = 0] = "HELLO", O2[O2.ABORT = 1] = "ABORT", O2[O2.ENTRY = 2] = "ENTRY");
  })(E || (E = {})));
  var i = class {
    constructor(t4, i2, s5) {
      __publicField(this, "exports", []);
      __publicField(this, "exportedNames", []);
      __publicField(this, "t");
      __publicField(this, "evaluator");
      this.evaluator = s5;
    }
    initialise() {
      var _a;
      return ((_a = this.t) != null ? _a : this.t = this.i(), this.t);
    }
    i() {
      return __async(this, null, function* () {
        for (const i2 of this.exportedNames) {
          const s5 = this[i2];
          if (!s5.signature || "function" != typeof s5 || "string" != typeof i2) throw new s(`'${String(i2)}' is not an exportable method`);
          const o4 = s5.bind(this);
          (o4.signature = s5.signature, s5.sync && (o4.sync = s5.sync.bind(this)));
          const r2 = yield this.evaluator.closure_make(s5.signature, o4);
          this.exports.push({
            symbol: i2,
            value: r2,
            signature: s5.signature
          });
        }
      });
    }
  };
  __publicField(i, "channelAttach");
  var E2;
  !(function (E3) {
    (E3[E3.VOID = 0] = "VOID", E3[E3.BOOLEAN = 1] = "BOOLEAN", E3[E3.NUMBER = 2] = "NUMBER", E3[E3.CONST_STRING = 3] = "CONST_STRING", E3[E3.EMPTY_LIST = 4] = "EMPTY_LIST", E3[E3.PAIR = 5] = "PAIR", E3[E3.ARRAY = 6] = "ARRAY", E3[E3.CLOSURE = 7] = "CLOSURE", E3[E3.OPAQUE = 8] = "OPAQUE", E3[E3.LIST = 9] = "LIST", E3[E3.ANY = 10] = "ANY", E3[E3.INTEGER = 11] = "INTEGER");
  })(E2 || (E2 = {}));
  var N;
  !(function (N2) {
    (N2[N2.ONLINE = 0] = "ONLINE", N2[N2.EVAL_READY = 1] = "EVAL_READY", N2[N2.RUNNING = 2] = "RUNNING", N2[N2.WAITING = 3] = "WAITING", N2[N2.BREAKPOINT = 4] = "BREAKPOINT", N2[N2.STOPPED = 5] = "STOPPED", N2[N2.ERROR = 6] = "ERROR");
  })(N || (N = {}));
  function attachModuleMethod(clss, methodName, args, returnType) {
    const method = clss.prototype[methodName];
    if (method === void 0) {
      throw new Error(`Rune module method "${String(methodName)}" does not exist.`);
    }
    method.signature = {
      args,
      returnType
    };
  }
  var GAME_CHANNEL_ID = "sourceacademy-game-channel";
  function voidValue() {
    return {
      type: E2.VOID,
      value: void 0
    };
  }
  function lineOfError(error) {
    var _a;
    const {line, location} = error != null ? error : {};
    const found = line != null ? line : (_a = location == null ? void 0 : location.start) == null ? void 0 : _a.line;
    return found !== void 0 && found > 0 ? found : void 0;
  }
  var GameModulePlugin = class extends i {
    constructor(conduit, [channel], evaluator) {
      if (!channel) {
        throw new t("The game channel is required but was not provided.");
      }
      super(conduit, [channel], evaluator);
      this.id = "game";
      this.exportedNames = ["add", "add_keyboard_listener", "add_listener", "add_to_container", "add_tween", "create_anim", "create_anim_config", "create_anim_frame_config", "create_anim_spritesheet_frame_configs", "create_award", "create_config", "create_container", "create_ellipse", "create_image", "create_interactive_config", "create_rect", "create_sound_config", "create_spritesheet_config", "create_text", "create_text_config", "create_tween_config", "destroy_obj", "get_screen_display_height", "get_screen_display_width", "get_screen_height", "get_screen_width", "load_image", "load_sound", "load_spritesheet", "play_anim_on_image", "play_sound", "prepend_remote_url", "register_room_script", "remove_listener", "set_alpha", "set_display_size", "set_flip", "set_interactive", "set_origin", "set_position", "set_rotation", "set_scale"];
      this.__queue = [];
      this.__images = new Set();
      this.__sounds = new Set();
      this.__spritesheets = new Set();
      this.__scripts = new Map();
      this.__listeners = new Map();
      this.__nextObjectId = 0;
      this.__nextListenerId = 0;
      this.__channel = channel;
      let resolveInit;
      this.__init = new Promise(resolve => {
        resolveInit = resolve;
      });
      this.__channel.subscribe(message => {
        switch (message.type) {
          case "init":
            resolveInit(message);
            break;
          case "flush":
            this.__flush();
            break;
          case "event":
            void this.__runClosure(this.__listeners.get(message.listenerId));
            break;
          case "call":
            void this.__runClosure(this.__scripts.get(message.name));
            break;
          case "commands":
          case "error":
          case "ready":
            break;
        }
      });
      this.__channel.send({
        type: "ready"
      });
    }
    __emit(command) {
      this.__queue.push(command);
    }
    __flush() {
      const commands = this.__queue.splice(0);
      this.__channel.send({
        type: "commands",
        commands
      });
    }
    __runClosure(callback) {
      return __async(this, null, function* () {
        if (callback === void 0) {
          this.__flush();
          return;
        }
        const call = this.evaluator.closure_call_unchecked(callback, []);
        try {
          while (!(yield call.next()).done) {}
        } catch (error) {
          this.__channel.send({
            type: "error",
            message: error instanceof Error ? error.message : String(error),
            line: lineOfError(error)
          });
        } finally {
          this.__flush();
        }
      });
    }
    __pairParts(pair) {
      return __async(this, null, function* () {
        if (pair.type === E2.ARRAY) {
          const array = pair;
          return [yield this.evaluator.array_get(array, 0), yield this.evaluator.array_get(array, 1)];
        }
        const p2 = pair;
        return [yield this.evaluator.pair_head(p2), yield this.evaluator.pair_tail(p2)];
      });
    }
    __getObject(obj, funcName, kinds) {
      return __async(this, null, function* () {
        const value = yield this.evaluator.opaque_get(obj);
        if ((value == null ? void 0 : value.kind) !== "game_object") {
          throw new t(`${funcName}: expected a game object.`);
        }
        if (kinds !== void 0 && !kinds.includes(value.objectKind)) {
          throw new t(`${funcName}: expected a game object of type ${kinds.join(" or ")}.`);
        }
        return value;
      });
    }
    __makeConfig(value) {
      return __async(this, null, function* () {
        const handle = {
          kind: "config",
          value
        };
        return this.evaluator.opaque_make(handle, true);
      });
    }
    __getConfig(config, funcName) {
      return __async(this, null, function* () {
        const value = yield this.evaluator.opaque_get(config);
        if ((value == null ? void 0 : value.kind) !== "config") {
          throw new t(`${funcName}: expected a config.`);
        }
        return value.value;
      });
    }
    __toConfigValue(value, funcName) {
      return __async(this, null, function* () {
        switch (value.type) {
          case E2.NUMBER:
          case E2.BOOLEAN:
          case E2.CONST_STRING:
            return value.value;
          case E2.VOID:
          case E2.EMPTY_LIST:
            return null;
          case E2.CLOSURE:
            {
              const listenerId = this.__nextListenerId++;
              this.__listeners.set(listenerId, value);
              return {
                $callback: listenerId
              };
            }
          case E2.OPAQUE:
            return this.__getConfig(value, funcName);
          case E2.PAIR:
          case E2.ARRAY:
          case E2.INTEGER:
          default:
            throw new t(`${funcName}: a config cannot contain a value of this type.`);
        }
      });
    }
    __listToArray(list, funcName) {
      return __async(this, null, function* () {
        const elements = [];
        let current = list;
        while (current.type !== E2.EMPTY_LIST) {
          if (current.type === E2.PAIR) {
            const pair = current;
            elements.push(yield this.evaluator.pair_head(pair));
            current = yield this.evaluator.pair_tail(pair);
          } else if (current.type === E2.ARRAY) {
            const array = current;
            const length = yield this.evaluator.array_length(array);
            for (let i2 = 0; i2 < length; i2++) {
              elements.push(yield this.evaluator.array_get(array, i2));
            }
            break;
          } else {
            throw new t(`${funcName}: expected a list.`);
          }
        }
        return elements;
      });
    }
    __makeObject(objectKind) {
      return __async(this, null, function* () {
        const handle = {
          kind: "game_object",
          id: this.__nextObjectId++,
          objectKind
        };
        return [handle, yield this.evaluator.opaque_make(handle, true)];
      });
    }
    __makeListener(callback) {
      return __async(this, null, function* () {
        const handle = {
          kind: "listener",
          listenerId: this.__nextListenerId++
        };
        this.__listeners.set(handle.listenerId, callback);
        return [handle, yield this.evaluator.opaque_make(handle, true)];
      });
    }
    register_room_script(name, callback) {
      return __asyncGenerator(this, null, function* () {
        const scriptName = name.value;
        if (scriptName !== "preload" && scriptName !== "create" && scriptName !== "update") {
          throw new t(`register_room_script: unknown function ${name.value}.`);
        }
        this.__scripts.set(scriptName, callback);
        return voidValue();
      });
    }
    get_screen_width() {
      return __asyncGenerator(this, null, function* () {
        return {
          type: E2.NUMBER,
          value: (yield new __await(this.__init)).screenSize.x
        };
      });
    }
    get_screen_height() {
      return __asyncGenerator(this, null, function* () {
        return {
          type: E2.NUMBER,
          value: (yield new __await(this.__init)).screenSize.y
        };
      });
    }
    get_screen_display_width() {
      return __asyncGenerator(this, null, function* () {
        return {
          type: E2.NUMBER,
          value: (yield new __await(this.__init)).screenDisplaySize.x
        };
      });
    }
    get_screen_display_height() {
      return __asyncGenerator(this, null, function* () {
        return {
          type: E2.NUMBER,
          value: (yield new __await(this.__init)).screenDisplaySize.y
        };
      });
    }
    prepend_remote_url(asset_key) {
      return __asyncGenerator(this, null, function* () {
        const {remotePathPrefix} = yield new __await(this.__init);
        const key = asset_key.value.startsWith("/") ? asset_key.value.slice(1) : asset_key.value;
        return {
          type: E2.CONST_STRING,
          value: remotePathPrefix + key
        };
      });
    }
    load_image(key, url) {
      return __asyncGenerator(this, null, function* () {
        this.__images.add(key.value);
        this.__emit({
          type: "load_image",
          key: key.value,
          url: url.value
        });
        return voidValue();
      });
    }
    load_sound(key, url) {
      return __asyncGenerator(this, null, function* () {
        this.__sounds.add(key.value);
        this.__emit({
          type: "load_sound",
          key: key.value,
          url: url.value
        });
        return voidValue();
      });
    }
    play_sound(key, config) {
      return __asyncGenerator(this, null, function* () {
        if (!this.__sounds.has(key.value)) {
          throw new t(`play_sound: ${key.value} is not associated with any sound`);
        }
        this.__emit({
          type: "play_sound",
          key: key.value,
          config: yield new __await(this.__getConfig(config, "play_sound"))
        });
        return voidValue();
      });
    }
    create_image(x, y, asset_key) {
      return __asyncGenerator(this, null, function* () {
        if (!this.__images.has(asset_key.value) && !this.__spritesheets.has(asset_key.value)) {
          throw new t(`create_image: ${asset_key.value} is not associated with any image`);
        }
        const [handle, value] = yield new __await(this.__makeObject("image"));
        this.__emit({
          type: "create_image",
          id: handle.id,
          x: x.value,
          y: y.value,
          assetKey: asset_key.value
        });
        return value;
      });
    }
    create_text(x, y, text, config) {
      return __asyncGenerator(this, null, function* () {
        const [handle, value] = yield new __await(this.__makeObject("text"));
        this.__emit({
          type: "create_text",
          id: handle.id,
          x: x.value,
          y: y.value,
          text: text.value,
          config: yield new __await(this.__getConfig(config, "create_text"))
        });
        return value;
      });
    }
    add(obj) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "add"));
        this.__emit({
          type: "add",
          id
        });
        return obj;
      });
    }
    destroy_obj(obj) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "destroy_obj"));
        this.__emit({
          type: "destroy",
          id
        });
        return voidValue();
      });
    }
    set_position(obj, x, y) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_position"));
        this.__emit({
          type: "set_position",
          id,
          x: x.value,
          y: y.value
        });
        return obj;
      });
    }
    set_alpha(obj, alpha) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_alpha"));
        this.__emit({
          type: "set_alpha",
          id,
          alpha: alpha.value
        });
        return obj;
      });
    }
    load_spritesheet(key, url, spritesheet_config) {
      return __asyncGenerator(this, null, function* () {
        this.__spritesheets.add(key.value);
        this.__emit({
          type: "load_spritesheet",
          key: key.value,
          url: url.value,
          config: yield new __await(this.__getConfig(spritesheet_config, "load_spritesheet"))
        });
        return voidValue();
      });
    }
    create_config(lst) {
      return __asyncGenerator(this, null, function* () {
        const config = {};
        for (const element of yield new __await(this.__listToArray(lst, "create_config"))) {
          if (element.type !== E2.PAIR && element.type !== E2.ARRAY) {
            throw new t("create_config: config element is not a pair!");
          }
          const [name, value] = yield new __await(this.__pairParts(element));
          if (name.type !== E2.CONST_STRING) {
            throw new t("create_config: the name of a config element must be a string.");
          }
          config[name.value] = yield new __await(this.__toConfigValue(value, "create_config"));
        }
        return this.__makeConfig(config);
      });
    }
    create_text_config(font_family, font_size, color, stroke, stroke_thickness, align) {
      return __asyncGenerator(this, null, function* () {
        return this.__makeConfig({
          fontFamily: font_family.value,
          fontSize: font_size.value,
          color: color.value,
          stroke: stroke.value,
          strokeThickness: stroke_thickness.value,
          align: align.value
        });
      });
    }
    create_interactive_config(draggable, use_hand_cursor, pixel_perfect, alpha_tolerance) {
      return __asyncGenerator(this, null, function* () {
        return this.__makeConfig({
          draggable: draggable.value,
          useHandCursor: use_hand_cursor.value,
          pixelPerfect: pixel_perfect.value,
          alphaTolerance: alpha_tolerance.value
        });
      });
    }
    create_sound_config(mute, volume, rate, detune, seek, loop, delay) {
      return __asyncGenerator(this, null, function* () {
        return this.__makeConfig({
          mute: mute.value,
          volume: volume.value,
          rate: rate.value,
          detune: detune.value,
          seek: seek.value,
          loop: loop.value,
          delay: delay.value
        });
      });
    }
    create_tween_config(target_prop, target_value, delay, duration, ease, on_complete, yoyo, loop, loop_delay, on_loop) {
      return __asyncGenerator(this, null, function* () {
        return this.__makeConfig({
          [target_prop.value]: yield new __await(this.__toConfigValue(target_value, "create_tween_config")),
          delay: delay.value,
          duration: duration.value,
          ease: yield new __await(this.__toConfigValue(ease, "create_tween_config")),
          onComplete: yield new __await(this.__toConfigValue(on_complete, "create_tween_config")),
          yoyo: yoyo.value,
          loop: loop.value,
          loopDelay: loop_delay.value,
          onLoop: yield new __await(this.__toConfigValue(on_loop, "create_tween_config"))
        });
      });
    }
    create_anim_config(anims_key, anim_frames, frame_rate, duration, repeat, yoyo, show_on_start, hide_on_complete) {
      return __asyncGenerator(this, null, function* () {
        const frames = yield new __await(Promise.all((yield new __await(this.__listToArray(anim_frames, "create_anim_config"))).map(frame => __async(this, null, function* () {
          if (frame.type !== E2.OPAQUE) {
            throw new t("create_anim_config: the frames must be frame configs.");
          }
          return this.__getConfig(frame, "create_anim_config");
        }))));
        return this.__makeConfig({
          key: anims_key.value,
          frames,
          frameRate: frame_rate.value,
          duration: duration.value > 0 ? duration.value : null,
          repeat: repeat.value,
          yoyo: yoyo.value,
          showOnStart: show_on_start.value,
          hideOnComplete: hide_on_complete.value
        });
      });
    }
    create_anim_frame_config(key, duration, visible) {
      return __asyncGenerator(this, null, function* () {
        return this.__makeConfig({
          key: key.value,
          duration: duration.value,
          visible: visible.value
        });
      });
    }
    create_anim_spritesheet_frame_configs(key) {
      return __asyncGenerator(this, null, function* () {
        if (!this.__spritesheets.has(key.value)) {
          throw new t(`create_anim_spritesheet_frame_configs: ${key.value} is not associated with any spritesheet`);
        }
        const marker = yield new __await(this.__makeConfig({
          $spritesheetFrames: key.value
        }));
        return this.evaluator.pair_make(marker, {
          type: E2.EMPTY_LIST,
          value: null
        });
      });
    }
    create_spritesheet_config(frame_width, frame_height, start_frame, margin, spacing) {
      return __asyncGenerator(this, null, function* () {
        return this.__makeConfig({
          frameWidth: frame_width.value,
          frameHeight: frame_height.value,
          startFrame: start_frame.value,
          margin: margin.value,
          spacing: spacing.value
        });
      });
    }
    create_anim(anim_config) {
      return __asyncGenerator(this, null, function* () {
        this.__emit({
          type: "create_anim",
          config: yield new __await(this.__getConfig(anim_config, "create_anim"))
        });
        return {
          type: E2.BOOLEAN,
          value: true
        };
      });
    }
    play_anim_on_image(image, anims_key) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(image, "play_anim_on_image", ["image"]));
        this.__emit({
          type: "play_anim",
          id,
          key: anims_key.value
        });
        return image;
      });
    }
    create_award(x, y, award_key) {
      return __asyncGenerator(this, null, function* () {
        const [handle, value] = yield new __await(this.__makeObject("award"));
        this.__emit({
          type: "create_award",
          id: handle.id,
          x: x.value,
          y: y.value,
          awardKey: award_key.value
        });
        return value;
      });
    }
    create_rect(x, y, width, height, fill, alpha) {
      return __asyncGenerator(this, null, function* () {
        const [handle, value] = yield new __await(this.__makeObject("rect"));
        this.__emit({
          type: "create_rect",
          id: handle.id,
          x: x.value,
          y: y.value,
          width: width.value,
          height: height.value,
          fill: fill.value,
          alpha: alpha.value
        });
        return value;
      });
    }
    create_ellipse(x, y, width, height, fill, alpha) {
      return __asyncGenerator(this, null, function* () {
        const [handle, value] = yield new __await(this.__makeObject("ellipse"));
        this.__emit({
          type: "create_ellipse",
          id: handle.id,
          x: x.value,
          y: y.value,
          width: width.value,
          height: height.value,
          fill: fill.value,
          alpha: alpha.value
        });
        return value;
      });
    }
    create_container(x, y) {
      return __asyncGenerator(this, null, function* () {
        const [handle, value] = yield new __await(this.__makeObject("container"));
        this.__emit({
          type: "create_container",
          id: handle.id,
          x: x.value,
          y: y.value
        });
        return value;
      });
    }
    add_to_container(container, obj) {
      return __asyncGenerator(this, null, function* () {
        const parent = yield new __await(this.__getObject(container, "add_to_container", ["container"]));
        const child = yield new __await(this.__getObject(obj, "add_to_container"));
        this.__emit({
          type: "add_to_container",
          container: parent.id,
          id: child.id
        });
        return container;
      });
    }
    set_display_size(obj, x, y) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_display_size"));
        this.__emit({
          type: "set_display_size",
          id,
          x: x.value,
          y: y.value
        });
        return obj;
      });
    }
    set_origin(obj, x, y) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_origin"));
        this.__emit({
          type: "set_origin",
          id,
          x: x.value,
          y: y.value
        });
        return obj;
      });
    }
    set_scale(obj, x, y) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_scale"));
        this.__emit({
          type: "set_scale",
          id,
          x: x.value,
          y: y.value
        });
        return obj;
      });
    }
    set_rotation(obj, rad) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_rotation"));
        this.__emit({
          type: "set_rotation",
          id,
          rad: rad.value
        });
        return obj;
      });
    }
    set_flip(obj, x, y) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_flip", ["image", "text"]));
        this.__emit({
          type: "set_flip",
          id,
          x: x.value,
          y: y.value
        });
        return obj;
      });
    }
    set_interactive(obj, config) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "set_interactive"));
        this.__emit({
          type: "set_interactive",
          id,
          config: yield new __await(this.__getConfig(config, "set_interactive"))
        });
        return obj;
      });
    }
    add_tween(obj, config) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "add_tween"));
        this.__emit({
          type: "add_tween",
          id,
          config: yield new __await(this.__getConfig(config, "add_tween"))
        });
        return obj;
      });
    }
    add_listener(obj, event, callback) {
      return __asyncGenerator(this, null, function* () {
        const {id} = yield new __await(this.__getObject(obj, "add_listener"));
        const [handle, value] = yield new __await(this.__makeListener(callback));
        this.__emit({
          type: "add_listener",
          listenerId: handle.listenerId,
          id,
          event: event.value
        });
        return value;
      });
    }
    add_keyboard_listener(key, event, callback) {
      return __asyncGenerator(this, null, function* () {
        const [handle, value] = yield new __await(this.__makeListener(callback));
        this.__emit({
          type: "add_keyboard_listener",
          listenerId: handle.listenerId,
          key: key.value,
          event: event.value
        });
        return value;
      });
    }
    remove_listener(listener) {
      return __asyncGenerator(this, null, function* () {
        const value = yield new __await(this.evaluator.opaque_get(listener));
        if ((value == null ? void 0 : value.kind) !== "listener") {
          throw new t("remove_listener: expected a listener.");
        }
        const removed = this.__listeners.delete(value.listenerId);
        this.__emit({
          type: "remove_listener",
          listenerId: value.listenerId
        });
        return {
          type: E2.BOOLEAN,
          value: removed
        };
      });
    }
  };
  GameModulePlugin.channelAttach = [GAME_CHANNEL_ID];
  attachModuleMethod(GameModulePlugin, "get_screen_width", [], E2.NUMBER);
  attachModuleMethod(GameModulePlugin, "get_screen_height", [], E2.NUMBER);
  attachModuleMethod(GameModulePlugin, "get_screen_display_width", [], E2.NUMBER);
  attachModuleMethod(GameModulePlugin, "get_screen_display_height", [], E2.NUMBER);
  attachModuleMethod(GameModulePlugin, "prepend_remote_url", [E2.CONST_STRING], E2.CONST_STRING);
  attachModuleMethod(GameModulePlugin, "load_image", [E2.CONST_STRING, E2.CONST_STRING], E2.VOID);
  attachModuleMethod(GameModulePlugin, "load_sound", [E2.CONST_STRING, E2.CONST_STRING], E2.VOID);
  attachModuleMethod(GameModulePlugin, "play_sound", [E2.CONST_STRING, E2.OPAQUE], E2.VOID);
  attachModuleMethod(GameModulePlugin, "create_image", [E2.NUMBER, E2.NUMBER, E2.CONST_STRING], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_text", [E2.NUMBER, E2.NUMBER, E2.CONST_STRING, E2.OPAQUE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "add", [E2.OPAQUE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "destroy_obj", [E2.OPAQUE], E2.VOID);
  attachModuleMethod(GameModulePlugin, "set_position", [E2.OPAQUE, E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "set_alpha", [E2.OPAQUE, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "add_listener", [E2.OPAQUE, E2.CONST_STRING, E2.CLOSURE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "add_keyboard_listener", [E2.CONST_STRING, E2.CONST_STRING, E2.CLOSURE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "load_spritesheet", [E2.CONST_STRING, E2.CONST_STRING, E2.OPAQUE], E2.VOID);
  attachModuleMethod(GameModulePlugin, "create_config", [E2.LIST], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_text_config", [E2.CONST_STRING, E2.CONST_STRING, E2.CONST_STRING, E2.CONST_STRING, E2.NUMBER, E2.CONST_STRING], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_interactive_config", [E2.BOOLEAN, E2.BOOLEAN, E2.BOOLEAN, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_sound_config", [E2.BOOLEAN, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.BOOLEAN, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_tween_config", [E2.CONST_STRING, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.CONST_STRING, E2.CLOSURE, E2.BOOLEAN, E2.NUMBER, E2.NUMBER, E2.CLOSURE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_anim_config", [E2.CONST_STRING, E2.LIST, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.BOOLEAN, E2.BOOLEAN, E2.BOOLEAN], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_anim_frame_config", [E2.CONST_STRING, E2.NUMBER, E2.BOOLEAN], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_anim_spritesheet_frame_configs", [E2.CONST_STRING], E2.LIST);
  attachModuleMethod(GameModulePlugin, "create_spritesheet_config", [E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_anim", [E2.OPAQUE], E2.BOOLEAN);
  attachModuleMethod(GameModulePlugin, "play_anim_on_image", [E2.OPAQUE, E2.CONST_STRING], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_award", [E2.NUMBER, E2.NUMBER, E2.CONST_STRING], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_rect", [E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_ellipse", [E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "create_container", [E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "add_to_container", [E2.OPAQUE, E2.OPAQUE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "set_display_size", [E2.OPAQUE, E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "set_origin", [E2.OPAQUE, E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "set_scale", [E2.OPAQUE, E2.NUMBER, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "set_rotation", [E2.OPAQUE, E2.NUMBER], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "set_flip", [E2.OPAQUE, E2.BOOLEAN, E2.BOOLEAN], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "set_interactive", [E2.OPAQUE, E2.OPAQUE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "add_tween", [E2.OPAQUE, E2.OPAQUE], E2.OPAQUE);
  attachModuleMethod(GameModulePlugin, "register_room_script", [E2.CONST_STRING, E2.CLOSURE], E2.VOID);
  attachModuleMethod(GameModulePlugin, "remove_listener", [E2.OPAQUE], E2.BOOLEAN);
  return __toCommonJS(index_exports);
};