export default require => {
  var __create = Object.create;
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
  var __name = (target, value) => __defProp(target, "name", {
    value,
    configurable: true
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
  var __decoratorStart = base => {
    var _a2;
    return [, , , __create((_a2 = base == null ? void 0 : base[__knownSymbol("metadata")]) != null ? _a2 : null)];
  };
  var __decoratorStrings = ["class", "method", "getter", "setter", "accessor", "field", "value", "get", "set"];
  var __expectFn = fn => fn !== void 0 && typeof fn !== "function" ? __typeError("Function expected") : fn;
  var __decoratorContext = (kind, name, done, metadata, fns) => ({
    kind: __decoratorStrings[kind],
    name,
    metadata,
    addInitializer: fn => done._ ? __typeError("Already initialized") : fns.push(__expectFn(fn || null))
  });
  var __decoratorMetadata = (array, target) => __defNormalProp(target, __knownSymbol("metadata"), array[3]);
  var __runInitializers = (array, flags, self, value) => {
    for (var i3 = 0, fns = array[flags >> 1], n3 = fns && fns.length; i3 < n3; i3++) flags & 1 ? fns[i3].call(self) : value = fns[i3].call(self, value);
    return value;
  };
  var __decorateElement = (array, flags, name, decorators, target, extra) => {
    var fn, it, done, ctx, access, k = flags & 7, s5 = !!(flags & 8), p = !!(flags & 16);
    var j = k > 3 ? array.length + 1 : k ? s5 ? 1 : 2 : 0, key = __decoratorStrings[k + 5];
    var initializers = k > 3 && (array[j - 1] = []), extraInitializers = array[j] || (array[j] = []);
    var desc = k && (!p && !s5 && (target = target.prototype), k < 5 && (k > 3 || !p) && __getOwnPropDesc(k < 4 ? target : {
      get [name]() {
        return __privateGet(this, extra);
      },
      set [name](x) {
        return __privateSet(this, extra, x);
      }
    }, name));
    k ? p && k < 4 && __name(extra, (k > 2 ? "set " : k > 1 ? "get " : "") + name) : __name(target, name);
    for (var i3 = decorators.length - 1; i3 >= 0; i3--) {
      ctx = __decoratorContext(k, name, done = {}, array[3], extraInitializers);
      if (k) {
        (ctx.static = s5, ctx.private = p, access = ctx.access = {
          has: p ? x => __privateIn(target, x) : x => (name in x)
        });
        if (k ^ 3) access.get = p ? x => (k ^ 1 ? __privateGet : __privateMethod)(x, target, k ^ 4 ? extra : desc.get) : x => x[name];
        if (k > 2) access.set = p ? (x, y) => __privateSet(x, target, y, k ^ 4 ? extra : desc.set) : (x, y) => x[name] = y;
      }
      (it = (0, decorators[i3])(k ? k < 4 ? p ? extra : desc[key] : k > 4 ? void 0 : {
        get: desc.get,
        set: desc.set
      } : target, ctx), done._ = 1);
      if (k ^ 4 || it === void 0) __expectFn(it) && (k > 4 ? initializers.unshift(it) : k ? p ? extra = it : desc[key] = it : target = it); else if (typeof it !== "object" || it === null) __typeError("Object expected"); else (__expectFn(fn = it.get) && (desc.get = fn), __expectFn(fn = it.set) && (desc.set = fn), __expectFn(fn = it.init) && initializers.unshift(fn));
    }
    return (k || __decoratorMetadata(array, target), desc && __defProp(target, name, desc), p ? k ^ 4 ? extra : desc : target);
  };
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
  var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
  var __privateIn = (member, obj) => Object(obj) !== obj ? __typeError('Cannot use the "in" operator on this value') : member.has(obj);
  var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
  var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
  var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
  var __async = (__this, __arguments, generator) => {
    return new Promise((resolve, reject) => {
      var fulfilled = value => {
        try {
          step(generator.next(value));
        } catch (e2) {
          reject(e2);
        }
      };
      var rejected = value => {
        try {
          step(generator.throw(value));
        } catch (e2) {
          reject(e2);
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
        })).catch(e2 => resume("throw", e2, yes, no));
      } catch (e2) {
        no(e2);
      }
    }, method = (k, call, wait, clear) => it[k] = x => (call = new Promise((yes, no, run) => (run = () => resume(k, x, yes, no), q ? q.then(run) : run())), clear = () => q === wait && (q = 0), q = wait = call.then(clear, clear), call), q, it = {};
    return (generator = generator.apply(__this, __arguments), it[__knownSymbol("asyncIterator")] = () => it, method("next"), method("throw"), method("return"), it);
  };
  var index_exports = {};
  __export(index_exports, {
    default: () => MatrixModulePlugin
  });
  var R;
  !(function (R2) {
    (R2[R2.CALL = 0] = "CALL", R2[R2.RETURN = 1] = "RETURN", R2[R2.RETURN_ERR = 2] = "RETURN_ERR");
  })(R || (R = {}));
  var t = class {
    constructor(s5, t5, r4) {
      __publicField(this, "type", R.CALL);
      __publicField(this, "data");
      this.data = {
        fn: s5,
        args: t5,
        invokeId: r4
      };
    }
  };
  var r = class {
    constructor(s5, t5) {
      __publicField(this, "type", R.RETURN_ERR);
      __publicField(this, "data");
      this.data = {
        invokeId: s5,
        err: t5
      };
    }
  };
  var a = class {
    constructor(s5, t5) {
      __publicField(this, "type", R.RETURN);
      __publicField(this, "data");
      this.data = {
        invokeId: s5,
        res: t5
      };
    }
  };
  function s(s5, o3) {
    var _a2;
    const c2 = new Map();
    let a3;
    (_a2 = s5.onClose) == null ? void 0 : _a2.call(s5, e2 => {
      a3 = e2;
      for (const [, t5] of c2.values()) t5(e2);
      c2.clear();
    });
    let i3 = 0;
    return (s5.subscribe(n3 => __async(null, null, function* () {
      var _a3, _b;
      switch (n3.type) {
        case R.CALL:
          {
            const {fn: r4, args: c3, invokeId: i4} = n3.data;
            try {
              const t5 = yield o3[r4](...c3);
              i4 > 0 && !a3 && s5.send(new a(i4, t5));
            } catch (e2) {
              i4 > 0 && !a3 && s5.send(new r(i4, e2));
            }
            break;
          }
        case R.RETURN:
          {
            const {invokeId: e2, res: t5} = n3.data;
            ((_a3 = c2.get(e2)) == null ? void 0 : _a3[0](t5), c2.delete(e2));
            break;
          }
        case R.RETURN_ERR:
          {
            const {invokeId: e2, err: t5} = n3.data;
            ((_b = c2.get(e2)) == null ? void 0 : _b[1](t5), c2.delete(e2));
            break;
          }
      }
    })), new Proxy({}, {
      get(e2, t5, r4) {
        const o4 = Reflect.get(e2, t5, r4);
        if (o4) return o4;
        const f = "string" == typeof t5 && "$" === t5.charAt(0) ? (...e3) => {
          s5.send(new t(t5, e3, 0));
        } : (...e3) => {
          const r5 = ++i3;
          return new Promise((o5, i4) => {
            if (a3) i4(a3); else {
              c2.set(r5, [o5, i4]);
              try {
                s5.send(new t(t5, e3, r5));
              } catch (e4) {
                (c2.delete(r5), i4(e4));
              }
            }
          });
        };
        return (Reflect.set(e2, t5, f, r4), f);
      }
    }));
  }
  var _;
  !(function (_3) {
    (_3.UNKNOWN = "__unknown", _3.INTERNAL = "__internal", _3.EVALUATOR = "__evaluator", _3.EVALUATOR_SYNTAX = "__evaluator_syntax", _3.EVALUATOR_TYPE = "__evaluator_type", _3.EVALUATOR_RUNTIME = "__evaluator_runtime");
  })(_ || (_ = {}));
  var o = class extends Error {
    constructor(r4) {
      super(r4);
      __publicField(this, "name", "ConductorError");
      __publicField(this, "errorType", _.UNKNOWN);
    }
  };
  var s2 = class extends o {
    constructor(r4) {
      super(r4);
      __publicField(this, "name", "ConductorInternalError");
      __publicField(this, "errorType", _.INTERNAL);
    }
  };
  var O;
  var E;
  (!(function (O2) {
    (O2[O2.PROTOCOL_VERSION = 1] = "PROTOCOL_VERSION", O2[O2.PROTOCOL_MIN_VERSION = 1] = "PROTOCOL_MIN_VERSION", O2[O2.SETUP_MESSAGES_BUFFER_SIZE = 10] = "SETUP_MESSAGES_BUFFER_SIZE");
  })(O || (O = {})), (function (O2) {
    (O2[O2.HELLO = 0] = "HELLO", O2[O2.ABORT = 1] = "ABORT", O2[O2.ENTRY = 2] = "ENTRY");
  })(E || (E = {})));
  function n2(n3, r4) {
    const t5 = {
      args: n3,
      returnType: r4
    };
    return function (n4, r5) {
      n4.signature = t5;
    };
  }
  var i2 = class {
    constructor(t5, i3, s5) {
      __publicField(this, "exports", []);
      __publicField(this, "exportedNames", []);
      __publicField(this, "t");
      __publicField(this, "evaluator");
      this.evaluator = s5;
    }
    initialise() {
      var _a2;
      return ((_a2 = this.t) != null ? _a2 : this.t = this.i(), this.t);
    }
    i() {
      return __async(this, null, function* () {
        for (const i3 of this.exportedNames) {
          const s5 = this[i3];
          if (!s5.signature || "function" != typeof s5 || "string" != typeof i3) throw new s2(`'${String(i3)}' is not an exportable method`);
          const o3 = s5.bind(this);
          (o3.signature = s5.signature, s5.sync && (o3.sync = s5.sync.bind(this)));
          const r4 = yield this.evaluator.closure_make(s5.signature, o3);
          this.exports.push({
            symbol: i3,
            value: r4,
            signature: s5.signature
          });
        }
      });
    }
  };
  __publicField(i2, "channelAttach");
  var E2;
  !(function (E3) {
    (E3[E3.VOID = 0] = "VOID", E3[E3.BOOLEAN = 1] = "BOOLEAN", E3[E3.NUMBER = 2] = "NUMBER", E3[E3.CONST_STRING = 3] = "CONST_STRING", E3[E3.EMPTY_LIST = 4] = "EMPTY_LIST", E3[E3.PAIR = 5] = "PAIR", E3[E3.ARRAY = 6] = "ARRAY", E3[E3.CLOSURE = 7] = "CLOSURE", E3[E3.OPAQUE = 8] = "OPAQUE", E3[E3.LIST = 9] = "LIST", E3[E3.ANY = 10] = "ANY", E3[E3.INTEGER = 11] = "INTEGER");
  })(E2 || (E2 = {}));
  var N;
  !(function (N2) {
    (N2[N2.ONLINE = 0] = "ONLINE", N2[N2.EVAL_READY = 1] = "EVAL_READY", N2[N2.RUNNING = 2] = "RUNNING", N2[N2.WAITING = 3] = "WAITING", N2[N2.BREAKPOINT = 4] = "BREAKPOINT", N2[N2.STOPPED = 5] = "STOPPED", N2[N2.ERROR = 6] = "ERROR");
  })(N || (N = {}));
  var t3 = {
    [E2.VOID]: false,
    [E2.BOOLEAN]: false,
    [E2.NUMBER]: false,
    [E2.CONST_STRING]: false,
    [E2.EMPTY_LIST]: true,
    [E2.PAIR]: true,
    [E2.ARRAY]: true,
    [E2.CLOSURE]: true,
    [E2.OPAQUE]: true,
    [E2.LIST]: true,
    [E2.ANY]: false,
    [E2.INTEGER]: false
  };
  function t4(t5 = null) {
    return {
      type: E2.EMPTY_LIST,
      value: t5
    };
  }
  function matrixToConductorList(evaluator, matrix) {
    return __async(this, null, function* () {
      return rowsToConductorList(evaluator, matrix, matrix.length - 1);
    });
  }
  function rowsToConductorList(evaluator, matrix, index) {
    return __async(this, null, function* () {
      if (index < 0) return t4();
      const rowList = yield rowToConductorList(evaluator, matrix[index], 0);
      return evaluator.pair_make(rowList, yield rowsToConductorList(evaluator, matrix, index - 1));
    });
  }
  function rowToConductorList(evaluator, row, index) {
    return __async(this, null, function* () {
      if (index >= row.length) return t4();
      return evaluator.pair_make({
        type: E2.BOOLEAN,
        value: row[index]
      }, yield rowToConductorList(evaluator, row, index + 1));
    });
  }
  var MATRIX_CHANNEL_ID = "sourceacademy-matrix-channel";
  var MATRIX_TAB_NAME = "Matrix";
  var _clear_matrix_dec, _get_matrix_dec, _a, _init;
  var MatrixModulePlugin = class extends (_a = i2, _get_matrix_dec = [n2([], E2.LIST)], _clear_matrix_dec = [n2([], E2.VOID)], _a) {
    constructor(conduit, [channel], evaluator, tabLoader) {
      if (!channel) {
        throw new Error("Matrix channel is required but was not provided.");
      }
      super(conduit, [channel], evaluator);
      __runInitializers(_init, 5, this);
      this.id = "matrix";
      this.exportedNames = ["get_matrix", "clear_matrix"];
      this.__io = void 0;
      this.__tabLoader = void 0;
      this.__tabLoaded = false;
      this.__tabLoader = tabLoader;
      this.__io = s(channel, {});
    }
    __ensureTabLoaded() {
      if (this.__tabLoaded || this.__tabLoader === void 0) return;
      if (!this.__tabLoader.tabs.includes(MATRIX_TAB_NAME)) return;
      this.__tabLoader.loadTab(MATRIX_TAB_NAME);
      this.__tabLoaded = true;
    }
    get_matrix() {
      return __asyncGenerator(this, null, function* () {
        this.__ensureTabLoaded();
        const matrix = yield new __await(this.__io.getMatrix());
        return matrixToConductorList(this.evaluator, matrix);
      });
    }
    clear_matrix() {
      return __asyncGenerator(this, null, function* () {
        this.__ensureTabLoaded();
        yield new __await(this.__io.clearMatrix());
        return {
          type: E2.VOID,
          value: void 0
        };
      });
    }
  };
  _init = __decoratorStart(_a);
  __decorateElement(_init, 1, "get_matrix", _get_matrix_dec, MatrixModulePlugin);
  __decorateElement(_init, 1, "clear_matrix", _clear_matrix_dec, MatrixModulePlugin);
  __decoratorMetadata(_init, MatrixModulePlugin);
  MatrixModulePlugin.channelAttach = [MATRIX_CHANNEL_ID];
  return __toCommonJS(index_exports);
};