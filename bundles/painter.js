export default require => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __knownSymbol = (name, symbol) => (symbol = Symbol[name]) ? symbol : Symbol.for("Symbol." + name);
  var __typeError = msg => {
    throw TypeError(msg);
  };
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
  var __yieldStar = value => {
    var obj = value[__knownSymbol("asyncIterator")], isAwait = false, method, it = {};
    if (obj == null) {
      obj = value[__knownSymbol("iterator")]();
      method = k => it[k] = x => obj[k](x);
    } else {
      obj = obj.call(value);
      method = k => it[k] = v => {
        if (isAwait) {
          isAwait = false;
          if (k === "throw") throw v;
          return v;
        }
        isAwait = true;
        return {
          done: false,
          value: new __await(new Promise(resolve => {
            var x = obj[k](v);
            if (!(x instanceof Object)) __typeError("Object expected");
            resolve(x);
          }), 1)
        };
      };
    }
    return (it[__knownSymbol("iterator")] = () => it, method("next"), ("throw" in obj) ? method("throw") : it.throw = x => {
      throw x;
    }, ("return" in obj) && method("return"), it);
  };
  var index_exports = {};
  __export(index_exports, {
    default: () => PainterModulePlugin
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
  var s3 = class extends s2 {
    constructor(r2, e5, s5, t4, o4, a2) {
      super(`${r2} (expected ${e5}, got ${s5})`, t4, o4, a2);
      __publicField(this, "name", "EvaluatorTypeError");
      __publicField(this, "errorType", _.EVALUATOR_TYPE);
      __publicField(this, "rawMessage");
      __publicField(this, "expected");
      __publicField(this, "actual");
      (this.rawMessage = r2, this.expected = e5, this.actual = s5);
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
  function toPoint(evaluator, vector) {
    return __async(this, null, function* () {
      let coordinates = [];
      if (vector.type === E2.PAIR) {
        coordinates = [yield evaluator.pair_head(vector), yield evaluator.pair_tail(vector)];
      } else if (vector.type === E2.ARRAY) {
        const array = vector;
        if ((yield evaluator.array_length(array)) === 2) {
          coordinates = [yield evaluator.array_get(array, 0), yield evaluator.array_get(array, 1)];
        }
      }
      const [x, y] = coordinates;
      if ((x == null ? void 0 : x.type) !== E2.NUMBER || (y == null ? void 0 : y.type) !== E2.NUMBER) {
        throw new s3("draw_line expects a vector", "pair of numbers", E2[vector.type]);
      }
      return [x.value, y.value];
    });
  }
  function toPlot(segments) {
    return {
      type: "render",
      data: {
        type: "scatter",
        mode: "lines",
        x: segments.flatMap(([start, end]) => [start[0], end[0], null]),
        y: segments.flatMap(([start, end]) => [start[1], end[1], null])
      },
      layout: {
        xaxis: {
          visible: true
        },
        yaxis: {
          visible: true,
          scaleanchor: "x"
        }
      }
    };
  }
  var Canvas = class {
    constructor() {
      this.__segments = [];
    }
    draw(segment) {
      this.__segments.push(segment);
    }
    paint(evaluator, painter, frame) {
      return __asyncGenerator(this, null, function* () {
        const outer = this.__segments;
        this.__segments = [];
        try {
          yield* __yieldStar(evaluator.closure_call_unchecked(painter, [frame]));
          return toPlot(this.__segments);
        } finally {
          this.__segments = outer;
        }
      });
    }
  };
  var PAINTER_CHANNEL_ID = "sourceacademy-painter-channel";
  var PAINTER_RUNNER_ID = "painter";
  var PainterModulePlugin = class extends i {
    constructor(conduit, [painterChannel], evaluator, tabLoader) {
      if (!painterChannel) {
        throw new t("Painter channel is required but was not provided.");
      }
      super(conduit, [painterChannel], evaluator);
      this.id = PAINTER_RUNNER_ID;
      this.exportedNames = ["draw_line", "display_painter"];
      this.__canvas = new Canvas();
      this.__waiting = [];
      this.__tabLoaded = false;
      this.__painterChannel = painterChannel;
      this.__tabLoader = tabLoader;
      this.__painterChannel.subscribe(message => {
        if (message.type === "request") {
          this.__waiting.forEach(waiting => this.__painterChannel.send(waiting));
          this.__waiting = [];
        }
      });
    }
    __display(message) {
      return __async(this, null, function* () {
        var _a;
        const tabName = (_a = this.__tabLoader) == null ? void 0 : _a.tabs[0];
        if (this.__tabLoaded || tabName === void 0) {
          this.__painterChannel.send(message);
          return;
        }
        this.__waiting.push(message);
        yield this.__tabLoader.loadTab(tabName);
        this.__tabLoaded = true;
      });
    }
    draw_line(v_start, v_end) {
      return __asyncGenerator(this, null, function* () {
        this.__canvas.draw([yield new __await(toPoint(this.evaluator, v_start)), yield new __await(toPoint(this.evaluator, v_end))]);
        return {
          type: E2.VOID,
          value: void 0
        };
      });
    }
    display_painter(painter) {
      return __asyncGenerator(this, null, function* () {
        const {evaluator} = this;
        const canvas = this.__canvas;
        const display = this.__display.bind(this);
        return yield new __await(this.evaluator.closure_make({
          args: [E2.ANY],
          returnType: E2.VOID
        }, function (frame) {
          return __asyncGenerator(this, null, function* () {
            const plot = yield* __yieldStar(canvas.paint(evaluator, painter, frame));
            yield new __await(display(plot));
            return {
              type: E2.VOID,
              value: void 0
            };
          });
        }));
      });
    }
  };
  PainterModulePlugin.channelAttach = [PAINTER_CHANNEL_ID];
  attachModuleMethod(PainterModulePlugin, "draw_line", [E2.ANY, E2.ANY], E2.VOID);
  attachModuleMethod(PainterModulePlugin, "display_painter", [E2.CLOSURE], E2.CLOSURE);
  return __toCommonJS(index_exports);
};