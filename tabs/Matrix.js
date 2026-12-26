export default require => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => (key in obj) ? __defProp(obj, key, {
    enumerable: true,
    configurable: true,
    writable: true,
    value
  }) : obj[key] = value;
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
    MATRIX_TAB_ID: () => MATRIX_TAB_ID,
    default: () => MatrixTabPlugin
  });
  var import_core = __require("@blueprintjs/core");
  var MATRIX_CHANNEL_ID = "sourceacademy-matrix-channel";
  var MATRIX_WEB_ID = "matrix-web";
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
  var MATRIX_TAB_ID = "matrix";
  var GRID_SIZE = 16;
  var SQUARE_SIDE_LENGTH = 18;
  var DISTANCE_BETWEEN_SQUARES = 6;
  var MARGIN_LENGTH = 20;
  var CANVAS_SIZE = 420;
  var COLOR_ON = "#cccccc";
  var COLOR_OFF = "#333333";
  function rowToY(row) {
    return MARGIN_LENGTH + row * (SQUARE_SIDE_LENGTH + DISTANCE_BETWEEN_SQUARES);
  }
  function columnToX(column) {
    return MARGIN_LENGTH + column * (SQUARE_SIDE_LENGTH + DISTANCE_BETWEEN_SQUARES);
  }
  function xyToRowColumn(x, y) {
    const row = Math.floor((y - MARGIN_LENGTH) / (SQUARE_SIDE_LENGTH + DISTANCE_BETWEEN_SQUARES));
    const column = Math.floor((x - MARGIN_LENGTH) / (SQUARE_SIDE_LENGTH + DISTANCE_BETWEEN_SQUARES));
    return [row, column];
  }
  var GLOBAL_MATRIX_KEY = Symbol.for("sourceacademy.matrix.sharedMatrix");
  var globalScope = globalThis;
  function createEmptyMatrix() {
    return Array.from({
      length: GRID_SIZE
    }, () => new Array(GRID_SIZE).fill(false));
  }
  function getSharedMatrix() {
    var _a;
    return (_a = globalScope[GLOBAL_MATRIX_KEY]) != null ? _a : globalScope[GLOBAL_MATRIX_KEY] = createEmptyMatrix();
  }
  function setSharedMatrix(matrix) {
    globalScope[GLOBAL_MATRIX_KEY] = matrix;
  }
  function MatrixView({canvasRef, onClear, onRandomise}) {
    return (0, import_react.createElement)("div", {
      className: "sa-tone-matrix"
    }, (0, import_react.createElement)("div", {
      className: "row"
    }, (0, import_react.createElement)("div", {
      className: `controls col-xs-12 ${import_core.Classes.DARK} ${import_core.Classes.BUTTON_GROUP}`
    }, (0, import_react.createElement)(import_core.Button, {
      id: "clear-matrix",
      onClick: onClear
    }, "Clear"), (0, import_react.createElement)(import_core.Button, {
      id: "randomise-matrix",
      onClick: onRandomise
    }, "Randomise"))), (0, import_react.createElement)("div", {
      className: "row"
    }, (0, import_react.createElement)("div", {
      className: "col-xs-12",
      ref: canvasRef
    })));
  }
  var MatrixTabPlugin = class {
    constructor(_conduit, [channel], tabService) {
      this.id = MATRIX_WEB_ID;
      this.__listeners = new Set();
      this.__handleClick = event => {
        if (!this.__canvas) return;
        const rect = this.__canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        const [row, column] = xyToRowColumn(x, y);
        if (row < 0 || row >= GRID_SIZE || column < 0 || column >= GRID_SIZE) {
          return;
        }
        const matrix = getSharedMatrix().map(r2 => [...r2]);
        matrix[row][column] = !matrix[row][column];
        setSharedMatrix(matrix);
        this.__setColor(row, column, matrix[row][column] ? COLOR_ON : COLOR_OFF);
        this.__emit();
      };
      this.__attachCanvas = container => {
        if (!container) return;
        if (!this.__canvas) {
          this.__canvas = document.createElement("canvas");
          this.__canvas.width = CANVAS_SIZE;
          this.__canvas.height = CANVAS_SIZE;
          this.__canvas.addEventListener("click", this.__handleClick, false);
          this.__redraw();
        }
        container.appendChild(this.__canvas);
      };
      if (!channel) {
        throw new Error("Matrix channel is required but was not provided.");
      }
      this.__tabService = tabService;
      s(channel, this);
      const subscribe = listener => this.subscribe(listener);
      const MatrixPluginTab = () => {
        (0, import_react.useSyncExternalStore)(subscribe, getSharedMatrix);
        return (0, import_react.createElement)(MatrixView, {
          canvasRef: this.__attachCanvas,
          onClear: () => this.__clearMatrix(),
          onRandomise: () => this.__randomiseMatrix()
        });
      };
      const tab = {
        id: MATRIX_TAB_ID,
        iconName: "grid-view",
        body: (0, import_react.createElement)(MatrixPluginTab),
        label: "Matrix",
        disabled: false
      };
      this.__tabService.registerTab(tab);
      this.__tabService.showTab(MATRIX_TAB_ID);
    }
    subscribe(listener) {
      this.__listeners.add(listener);
      return () => this.__listeners.delete(listener);
    }
    destroy() {}
    getMatrix() {
      return __async(this, null, function* () {
        return getSharedMatrix().map(row => [...row]);
      });
    }
    clearMatrix() {
      return __async(this, null, function* () {
        this.__clearMatrix();
      });
    }
    __clearMatrix() {
      setSharedMatrix(createEmptyMatrix());
      this.__redraw();
      this.__emit();
    }
    __randomiseMatrix() {
      setSharedMatrix(Array.from({
        length: GRID_SIZE
      }, () => Array.from({
        length: GRID_SIZE
      }, () => Math.random() > 0.9)));
      this.__redraw();
      this.__emit();
    }
    __setColor(row, column, color) {
      if (row < 0 || row >= GRID_SIZE || column < 0 || column >= GRID_SIZE || !this.__canvas) {
        return;
      }
      const ctx = this.__canvas.getContext("2d");
      if (!ctx) return;
      ctx.fillStyle = color;
      ctx.fillRect(columnToX(column), rowToY(row), SQUARE_SIDE_LENGTH, SQUARE_SIDE_LENGTH);
    }
    __redraw() {
      const matrix = getSharedMatrix();
      for (let i2 = 0; i2 < GRID_SIZE; i2 += 1) {
        for (let j = 0; j < GRID_SIZE; j += 1) {
          this.__setColor(i2, j, matrix[i2][j] ? COLOR_ON : COLOR_OFF);
        }
      }
    }
    __emit() {
      this.__listeners.forEach(listener => listener());
    }
  };
  MatrixTabPlugin.channelAttach = [MATRIX_CHANNEL_ID];
  n(MatrixTabPlugin);
  return __toCommonJS(index_exports);
};