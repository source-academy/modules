export default require => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __defProps = Object.defineProperties;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropDescs = Object.getOwnPropertyDescriptors;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getOwnPropSymbols = Object.getOwnPropertySymbols;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __propIsEnum = Object.prototype.propertyIsEnumerable;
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
  var __spreadValues = (a3, b) => {
    for (var prop in b || (b = {})) if (__hasOwnProp.call(b, prop)) __defNormalProp(a3, prop, b[prop]);
    if (__getOwnPropSymbols) for (var prop of __getOwnPropSymbols(b)) {
      if (__propIsEnum.call(b, prop)) __defNormalProp(a3, prop, b[prop]);
    }
    return a3;
  };
  var __spreadProps = (a3, b) => __defProps(a3, __getOwnPropDescs(b));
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
    for (var i2 = 0, fns = array[flags >> 1], n3 = fns && fns.length; i2 < n3; i2++) flags & 1 ? fns[i2].call(self) : value = fns[i2].call(self, value);
    return value;
  };
  var __decorateElement = (array, flags, name, decorators, target, extra) => {
    var fn, it, done, ctx, access, k = flags & 7, s5 = !!(flags & 8), p2 = !!(flags & 16);
    var j = k > 3 ? array.length + 1 : k ? s5 ? 1 : 2 : 0, key = __decoratorStrings[k + 5];
    var initializers = k > 3 && (array[j - 1] = []), extraInitializers = array[j] || (array[j] = []);
    var desc = k && (!p2 && !s5 && (target = target.prototype), k < 5 && (k > 3 || !p2) && __getOwnPropDesc(k < 4 ? target : {
      get [name]() {
        return __privateGet(this, extra);
      },
      set [name](x) {
        return __privateSet(this, extra, x);
      }
    }, name));
    k ? p2 && k < 4 && __name(extra, (k > 2 ? "set " : k > 1 ? "get " : "") + name) : __name(target, name);
    for (var i2 = decorators.length - 1; i2 >= 0; i2--) {
      ctx = __decoratorContext(k, name, done = {}, array[3], extraInitializers);
      if (k) {
        (ctx.static = s5, ctx.private = p2, access = ctx.access = {
          has: p2 ? x => __privateIn(target, x) : x => (name in x)
        });
        if (k ^ 3) access.get = p2 ? x => (k ^ 1 ? __privateGet : __privateMethod)(x, target, k ^ 4 ? extra : desc.get) : x => x[name];
        if (k > 2) access.set = p2 ? (x, y) => __privateSet(x, target, y, k ^ 4 ? extra : desc.set) : (x, y) => x[name] = y;
      }
      (it = (0, decorators[i2])(k ? k < 4 ? p2 ? extra : desc[key] : k > 4 ? void 0 : {
        get: desc.get,
        set: desc.set
      } : target, ctx), done._ = 1);
      if (k ^ 4 || it === void 0) __expectFn(it) && (k > 4 ? initializers.unshift(it) : k ? p2 ? extra = it : desc[key] = it : target = it); else if (typeof it !== "object" || it === null) __typeError("Object expected"); else (__expectFn(fn = it.get) && (desc.get = fn), __expectFn(fn = it.set) && (desc.set = fn), __expectFn(fn = it.init) && initializers.unshift(fn));
    }
    return (k || __decoratorMetadata(array, target), desc && __defProp(target, name, desc), p2 ? k ^ 4 ? extra : desc : target);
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
    default: () => ReplModulePlugin
  });
  var _;
  !(function (_2) {
    (_2.UNKNOWN = "__unknown", _2.INTERNAL = "__internal", _2.EVALUATOR = "__evaluator", _2.EVALUATOR_SYNTAX = "__evaluator_syntax", _2.EVALUATOR_TYPE = "__evaluator_type", _2.EVALUATOR_RUNTIME = "__evaluator_runtime");
  })(_ || (_ = {}));
  var o = class extends Error {
    constructor(r4) {
      super(r4);
      __publicField(this, "name", "ConductorError");
      __publicField(this, "errorType", _.UNKNOWN);
    }
  };
  var s = class extends o {
    constructor(r4) {
      super(r4);
      __publicField(this, "name", "ConductorInternalError");
      __publicField(this, "errorType", _.INTERNAL);
    }
  };
  var s2 = class extends o {
    constructor(r4, o4, s5, e5) {
      super(`${void 0 !== o4 ? `${e5 ? e5 + ":" : ""}${o4}${void 0 !== s5 ? ":" + s5 : ""}: ` : ""}${r4}`);
      __publicField(this, "name", "EvaluatorError");
      __publicField(this, "errorType", _.EVALUATOR);
      __publicField(this, "rawMessage");
      __publicField(this, "line");
      __publicField(this, "column");
      __publicField(this, "fileName");
      (this.rawMessage = r4, this.line = o4, this.column = s5, this.fileName = e5);
    }
  };
  function e(r4) {
    const t6 = (function (r5) {
      var _a2;
      if ("string" == typeof r5) return JSON.stringify(r5);
      if ("number" == typeof r5 || "boolean" == typeof r5) return String(r5);
      if (null === r5) return "null";
      if (void 0 === r5) return "undefined";
      if ("bigint" == typeof r5) return `${r5}n`;
      if ("symbol" == typeof r5) return r5.toString();
      if ("function" == typeof r5) return r5.name ? `function ${r5.name}` : "anonymous function";
      try {
        return (_a2 = JSON.stringify(r5)) != null ? _a2 : Object.prototype.toString.call(r5);
      } catch (e5) {
        try {
          return String(r5);
        } catch (e6) {
          return Object.prototype.toString.call(r5);
        }
      }
    })(r4);
    return t6.length > 100 ? `${t6.slice(0, 100)}...` : t6;
  }
  var n = class extends s2 {
    constructor(r4, t6, n3, o4, u3, a3, i2) {
      super(`${r4}: Expected ${n3}${t6 ? ` for ${t6}` : ""}, got ${e(o4)}.`, u3, a3, i2);
      __publicField(this, "name", "EvaluatorParameterTypeError");
      __publicField(this, "errorType", _.EVALUATOR_TYPE);
      __publicField(this, "funcName");
      __publicField(this, "paramName");
      __publicField(this, "expected");
      __publicField(this, "actual");
      (this.funcName = r4, this.paramName = t6, this.expected = n3, this.actual = o4);
    }
  };
  var u = class extends n {
    constructor(r4, t6, e5, n3, o4, u3, a3) {
      super(e5, n3, (function (r5) {
        if ("string" == typeof r5) return r5;
        const {min: t7, max: e6, integer: n4 = true} = r5, o5 = n4 ? "integer" : "number";
        return void 0 !== t7 && void 0 !== e6 ? `${o5} \u2208 [${t7}, ${e6}]` : void 0 !== t7 ? `${o5} \u2265 ${t7}` : void 0 !== e6 ? `${o5} \u2264 ${e6}` : o5;
      })(t6), r4, o4, u3, a3);
      __publicField(this, "name", "EvaluatorNumberRangeError");
    }
  };
  var t = class extends s2 {
    constructor() {
      super(...arguments);
      __publicField(this, "name", "EvaluatorRuntimeError");
      __publicField(this, "errorType", _.EVALUATOR_RUNTIME);
    }
  };
  function p(r4, o4, t6, n3 = true) {
    return "number" == typeof r4 && !Number.isNaN(r4) && (!(n3 && !Number.isInteger(r4)) && (!(void 0 !== o4 && r4 < o4) && !(void 0 !== t6 && r4 > t6)));
  }
  function l(o4, t6, n3, e5, i2 = true, u3) {
    if (!p(o4, n3, e5, i2)) throw new u(o4, {
      min: n3,
      max: e5,
      integer: i2
    }, t6, u3);
  }
  function n2(n3, r4) {
    const t6 = {
      args: n3,
      returnType: r4
    };
    return function (n4, r5) {
      n4.signature = t6;
    };
  }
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
    constructor(t6, i2, s5) {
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
        for (const i2 of this.exportedNames) {
          const s5 = this[i2];
          if (!s5.signature || "function" != typeof s5 || "string" != typeof i2) throw new s(`'${String(i2)}' is not an exportable method`);
          const o4 = s5.bind(this);
          (o4.signature = s5.signature, s5.sync && (o4.sync = s5.sync.bind(this)));
          const r4 = yield this.evaluator.closure_make(s5.signature, o4);
          this.exports.push({
            symbol: i2,
            value: r4,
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
  var t4 = {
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
  function a2(t6) {
    return {
      type: E2.CONST_STRING,
      value: t6
    };
  }
  function f2(t6 = void 0) {
    return {
      type: E2.VOID,
      value: t6
    };
  }
  var COLOR_REPL_DISPLAY_DEFAULT = "cyan";
  var COLOR_RUN_CODE_RESULT = "white";
  var COLOR_ERROR_MESSAGE = "red";
  var REPL_CHANNEL_ID = "sourceacademy-repl-channel";
  var REPL_TAB_NAME = "Repl";
  var NO_EVALUATOR_SPACER = [{
    kind: "break"
  }];
  var NO_EVALUATOR_WARNING = [{
    kind: "text",
    text: "If you see this, please check whether you have called "
  }, {
    kind: "text",
    text: "set_evaluator",
    bold: true,
    italic: true
  }, {
    kind: "text",
    text: " function with the correct parameter before using the Programmable Repl Tab."
  }];
  var namedStyles = new Map([["bold", {
    flag: "bold"
  }], ["italic", {
    flag: "italic"
  }], ["small", {
    fontSizePx: 14
  }], ["medium", {
    fontSizePx: 20
  }], ["large", {
    fontSizePx: 25
  }], ["gigantic", {
    fontSizePx: 50
  }], ["underline", {
    flag: "underline"
  }]]);
  function xssStringCheck(str) {
    const tmp = str.toLowerCase();
    const forbiddenWords = ["\\", "<", ">", "script", "javascript", "eval", "document", "window", "console", "location"];
    for (const word of forbiddenWords) {
      if (tmp.indexOf(word) !== -1) {
        return word;
      }
    }
    return "safe";
  }
  function checkColorStringValidity(htmlColor) {
    return (/^#[0-9a-f]{6}$/u).test(htmlColor.toLowerCase());
  }
  var NAMED_ENTITIES = new Map([["lt", "<"], ["gt", ">"], ["amp", "&"], ["quot", '"'], ["apos", "'"], ["nbsp", "\xA0"]]);
  function decodeHtmlEntities(text) {
    return text.replace(/&(#[0-9]{1,7}|#[xX][0-9a-fA-F]{1,6}|[a-zA-Z]+);/gu, (reference, body) => {
      var _a2;
      if (body[0] !== "#") return (_a2 = NAMED_ENTITIES.get(body)) != null ? _a2 : reference;
      const codePoint = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return codePoint > 0 && codePoint <= 1114111 && !(codePoint >= 55296 && codePoint <= 57343) ? String.fromCodePoint(codePoint) : reference;
    });
  }
  function escapeHtml(text) {
    return text.replace(/&/gu, "&amp;").replace(/</gu, "&lt;").replace(/>/gu, "&gt;").replace(/"/gu, "&quot;").replace(/'/gu, "&#39;");
  }
  function segmentsToLegacyHtml(segments) {
    return segments.map(segment => {
      if (segment.kind === "break") return "<br>";
      let style = "";
      if (segment.bold) style += "font-weight:bold;";
      if (segment.italic) style += "font-style:italic;";
      if (segment.fontSizePx !== void 0) style += `font-size: ${segment.fontSizePx}px;`;
      if (segment.underline) style += "text-decoration: underline;";
      if (segment.color !== void 0) style += `color:${segment.color};`;
      if (segment.backgroundColor !== void 0) style += `background-color:${segment.backgroundColor};`;
      const text = escapeHtml(segment.text);
      return style === "" ? text : `<span style="${style}">${text}</span>`;
    }).join("");
  }
  var MAX_STYLE_DEPTH = 64;
  function processRichDisplayContent(evaluator, value, func_name, depth = 0) {
    return __async(this, null, function* () {
      if (depth > MAX_STYLE_DEPTH) {
        throw new t(`${func_name}: rich text nesting is too deep, or the value is cyclic.`);
      }
      if (value.type === E2.CONST_STRING) {
        const safeCheckResult = xssStringCheck(value.value);
        if (safeCheckResult !== "safe") {
          throw new t(`${func_name}: For safety, the character/word ${safeCheckResult} is not allowed in rich text output. Please remove it or use plain text output mode and try again.`);
        }
        return {
          kind: "text",
          text: decodeHtmlEntities(value.value)
        };
      }
      if (value.type !== E2.PAIR) {
        throw new n(func_name, void 0, "pair or string", E2[value.type]);
      }
      const pair = value;
      const head = yield evaluator.pair_head(pair);
      const tail = yield evaluator.pair_tail(pair);
      if (tail.type !== E2.CONST_STRING) {
        throw new t(`${func_name}: The tail in style pair should always be a string, but got ${E2[tail.type]}.`);
      }
      const config_str = tail.value;
      let apply;
      if (config_str.substring(0, 3) === "clr") {
        let property;
        switch (config_str[3]) {
          case "t":
            {
              property = "color";
              break;
            }
          case "b":
            {
              property = "backgroundColor";
              break;
            }
          default:
            throw new t(`${func_name}: Unknown colour type "${config_str.substring(0, 4)}".`);
        }
        const colorHex = config_str.substring(4);
        if (!checkColorStringValidity(colorHex)) {
          throw new t(`${func_name}: Invalid html colour string "${colorHex}". It should start with # and followed by 6 characters representing a hex number.`);
        }
        apply = span2 => {
          var _a2;
          (_a2 = span2[property]) != null ? _a2 : span2[property] = colorHex;
        };
      } else {
        const namedStyle = namedStyles.get(config_str);
        if (namedStyle === void 0) {
          throw new t(`${func_name}: Found undefined style "${config_str}" while processing rich text.`);
        }
        apply = ("flag" in namedStyle) ? span2 => {
          span2[namedStyle.flag] = true;
        } : span2 => {
          var _a2;
          (_a2 = span2.fontSizePx) != null ? _a2 : span2.fontSizePx = namedStyle.fontSizePx;
        };
      }
      const span = yield processRichDisplayContent(evaluator, head, func_name, depth + 1);
      apply(span);
      return span;
    });
  }
  var MAX_DEPTH = 64;
  var MAX_NODES = 1e4;
  function hasNothingToDisplay(value) {
    return value.type === E2.VOID || value.type === E2.EMPTY_LIST;
  }
  function stringifyReplValue(evaluator, value) {
    return __async(this, null, function* () {
      return stringifyReplValueDepth(evaluator, value, 0, {
        remaining: MAX_NODES
      });
    });
  }
  function stringifyReplValueDepth(evaluator, value, depth, budget) {
    return __async(this, null, function* () {
      if (depth > MAX_DEPTH || budget.remaining <= 0) return "...";
      budget.remaining -= 1;
      switch (value.type) {
        case E2.VOID:
          return "undefined";
        case E2.BOOLEAN:
        case E2.NUMBER:
        case E2.INTEGER:
          return String(value.value);
        case E2.CONST_STRING:
          return value.value;
        case E2.EMPTY_LIST:
          return "null";
        case E2.PAIR:
          {
            const pair = value;
            const head = yield evaluator.pair_head(pair);
            const tail = yield evaluator.pair_tail(pair);
            return `[${yield stringifyReplValueDepth(evaluator, head, depth + 1, budget)}, ${yield stringifyReplValueDepth(evaluator, tail, depth + 1, budget)}]`;
          }
        case E2.ARRAY:
          {
            const length = yield evaluator.array_length(value);
            const parts = [];
            for (let i2 = 0; i2 < length; i2 += 1) {
              parts.push(yield stringifyReplValueDepth(evaluator, yield evaluator.array_get(value, i2), depth + 1, budget));
            }
            return `[${parts.join(", ")}]`;
          }
        case E2.CLOSURE:
          return "<function>";
        case E2.OPAQUE:
          return "<value>";
        default:
          return String(value.value);
      }
    });
  }
  var _default_js_slang_dec, _set_program_text_dec, _set_font_size_dec, _set_background_image_dec, _rich_repl_display_dec, _repl_display_dec, _set_evaluator_dec, _a, _init;
  var ReplModulePlugin = class extends (_a = i, _set_evaluator_dec = [n2([E2.CLOSURE], E2.VOID)], _repl_display_dec = [n2([E2.ANY], E2.ANY)], _rich_repl_display_dec = [n2([E2.ANY], E2.ANY)], _set_background_image_dec = [n2([E2.CONST_STRING, E2.NUMBER], E2.VOID)], _set_font_size_dec = [n2([E2.NUMBER], E2.VOID)], _set_program_text_dec = [n2([E2.CONST_STRING], E2.VOID)], _default_js_slang_dec = [n2([E2.CONST_STRING], E2.VOID)], _a) {
    constructor(conduit, [replChannel], evaluator, tabLoader) {
      if (!replChannel) {
        throw new t("Repl channel is required but was not provided.");
      }
      super(conduit, [replChannel], evaluator);
      __runInitializers(_init, 5, this);
      this.id = "repl";
      this.exportedNames = ["default_js_slang", "repl_display", "rich_repl_display", "set_background_image", "set_evaluator", "set_font_size", "set_program_text"];
      this.__replChannel = void 0;
      this.__tabLoader = void 0;
      this.__outputHistory = [];
      this.__latestEditorProps = void 0;
      this.__latestProgramText = void 0;
      this.__evaluator = void 0;
      this.__tabLoaded = false;
      this.__tabRequested = false;
      this.__focusOnConnect = false;
      this.__running = false;
      this.__editorProps = {
        backgroundImageUrl: null,
        backgroundColorAlpha: 1,
        fontSize: 17
      };
      this.__replChannel = replChannel;
      this.__tabLoader = tabLoader;
      this.__replChannel.subscribe(message => {
        if (message.type === "request") {
          this.__tabRequested = true;
          this.__outputHistory.forEach(entry => this.__replChannel.send(entry));
          if (this.__latestEditorProps) this.__replChannel.send(this.__latestEditorProps);
          if (this.__latestProgramText) this.__replChannel.send(this.__latestProgramText);
          if (this.__focusOnConnect) {
            this.__focusOnConnect = false;
            this.__replChannel.send({
              type: "focus"
            });
          }
          return;
        }
        if (message.type === "run") {
          this.__runCode(message.code).catch(error => {
            console.error("repl: unexpected error while running code", error);
          });
        }
      });
    }
    set_evaluator(evalFunc) {
      return __asyncGenerator(this, null, function* () {
        yield new __await(this.evaluator.closure_arity_assert(evalFunc, 1));
        this.__evaluator = evalFunc;
        this.__loadReplTab();
        if (this.__tabRequested) {
          this.__replChannel.send({
            type: "focus"
          });
        } else {
          this.__focusOnConnect = true;
        }
        return f2();
      });
    }
    repl_display(content) {
      return __asyncGenerator(this, null, function* () {
        const stringified = content.type === E2.CONST_STRING ? content.value : yield new __await(stringifyReplValue(this.evaluator, content));
        this.__displayOutput({
          content: stringified,
          color: COLOR_REPL_DISPLAY_DEFAULT,
          outputMethod: "plaintext"
        });
        return content;
      });
    }
    rich_repl_display(content) {
      return __asyncGenerator(this, null, function* () {
        const span = yield new __await(processRichDisplayContent(this.evaluator, content, this.rich_repl_display.name));
        this.__displayOutput({
          segments: [span],
          color: "",
          outputMethod: "richtext"
        });
        return content;
      });
    }
    set_background_image(img_url, background_color_alpha) {
      return __asyncGenerator(this, null, function* () {
        l(background_color_alpha.value, this.set_background_image.name, 0, 1, false, "background_color_alpha");
        this.__editorProps.backgroundImageUrl = img_url.value;
        this.__editorProps.backgroundColorAlpha = background_color_alpha.value;
        this.__displayEditorProps();
        return f2();
      });
    }
    set_font_size(font_size_px) {
      return __asyncGenerator(this, null, function* () {
        l(font_size_px.value, this.set_font_size.name, 0);
        this.__editorProps.fontSize = font_size_px.value;
        this.__displayEditorProps();
        return f2();
      });
    }
    set_program_text(text) {
      return __asyncGenerator(this, null, function* () {
        const message = {
          type: "set_program_text",
          text: text.value
        };
        this.__latestProgramText = message;
        this.__loadReplTab();
        if (this.__tabRequested) {
          this.__replChannel.send(message);
        }
        return f2();
      });
    }
    default_js_slang(_program) {
      return __asyncGenerator(this, null, function* () {
        throw new t(`${this.default_js_slang.name}: running Repl input directly through the Source interpreter is not supported by this module. Write your own evaluator function and register it with set_evaluator instead.`);
      });
    }
    __loadReplTab() {
      if (this.__tabLoaded || this.__tabLoader === void 0) return;
      const tabName = this.__tabLoader.tabs.find(tab => tab === REPL_TAB_NAME);
      if (tabName === void 0) return;
      this.__tabLoader.loadTab(tabName);
      this.__tabLoaded = true;
    }
    __displayOutput(entry) {
      if (entry.outputMethod === "richtext") {
        entry = __spreadProps(__spreadValues({}, entry), {
          content: segmentsToLegacyHtml(entry.segments)
        });
      }
      const message = {
        type: "output",
        entry
      };
      this.__outputHistory.push(message);
      this.__loadReplTab();
      if (this.__tabRequested) {
        this.__replChannel.send(message);
      }
    }
    __displayEditorProps() {
      const message = __spreadValues({
        type: "editor_props"
      }, this.__editorProps);
      this.__latestEditorProps = message;
      this.__loadReplTab();
      if (this.__tabRequested) {
        this.__replChannel.send(message);
      }
    }
    __runCode(code) {
      return __async(this, null, function* () {
        if (!this.__evaluator) {
          this.__displayOutput({
            segments: NO_EVALUATOR_SPACER.map(segment => __spreadValues({}, segment)),
            color: "white",
            outputMethod: "richtext"
          });
          this.__displayOutput({
            segments: NO_EVALUATOR_WARNING.map(segment => __spreadValues({}, segment)),
            color: "yellow",
            outputMethod: "richtext"
          });
          return;
        }
        if (this.__running) return;
        this.__running = true;
        try {
          const generator = this.evaluator.closure_call_unchecked(this.__evaluator, [a2(code)]);
          let step = yield generator.next();
          while (!step.done) {
            step = yield generator.next();
          }
          const result = step.value;
          if (!hasNothingToDisplay(result)) {
            const content = result.type === E2.CONST_STRING ? result.value : yield stringifyReplValue(this.evaluator, result);
            this.__displayOutput({
              content,
              color: COLOR_RUN_CODE_RESULT,
              outputMethod: "plaintext"
            });
          }
        } catch (error) {
          const message = error instanceof Error ? error.message : String(error);
          this.__displayOutput({
            content: message,
            color: COLOR_ERROR_MESSAGE,
            outputMethod: "plaintext"
          });
        } finally {
          this.__running = false;
        }
      });
    }
  };
  _init = __decoratorStart(_a);
  __decorateElement(_init, 1, "set_evaluator", _set_evaluator_dec, ReplModulePlugin);
  __decorateElement(_init, 1, "repl_display", _repl_display_dec, ReplModulePlugin);
  __decorateElement(_init, 1, "rich_repl_display", _rich_repl_display_dec, ReplModulePlugin);
  __decorateElement(_init, 1, "set_background_image", _set_background_image_dec, ReplModulePlugin);
  __decorateElement(_init, 1, "set_font_size", _set_font_size_dec, ReplModulePlugin);
  __decorateElement(_init, 1, "set_program_text", _set_program_text_dec, ReplModulePlugin);
  __decorateElement(_init, 1, "default_js_slang", _default_js_slang_dec, ReplModulePlugin);
  __decoratorMetadata(_init, ReplModulePlugin);
  ReplModulePlugin.channelAttach = [REPL_CHANNEL_ID];
  return __toCommonJS(index_exports);
};