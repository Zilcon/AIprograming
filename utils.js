/**
 * utils.js
 * 汎用ユーティリティ関数
 */

/**
 * ディープクローン（JSON経由）
 */
export function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * JSON 文字列を安全にパースする
 * @returns {{ ok: boolean, value?: any, error?: string }}
 */
export function safeJsonParse(str) {
  try {
    return { ok: true, value: JSON.parse(str) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * JSON ダウンロード（storage.js の exportProject を参照）
 */
export function downloadJson(data, filename) {
  const json = JSON.stringify(data, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * ユニークID生成
 */
export function uid() {
  return Math.random().toString(36).slice(2, 10);
}

/**
 * 値を表示用文字列に変換する
 */
export function stringify(val) {
  if (val === undefined) return "undefined";
  if (val === null) return "null";
  if (typeof val === "string") return val;
  return JSON.stringify(val, null, 2);
}

/**
 * 2つの state スナップショットの差分を計算する
 * @param {object} before
 * @param {object} after
 * @returns {Array<{key: string, from: any, to: any}>}
 */
export function stateDiff(before, after) {
  const diffs = [];
  const keys = new Set([...Object.keys(before), ...Object.keys(after)]);
  for (const key of keys) {
    const a = before[key];
    const b = after[key];
    if (JSON.stringify(a) !== JSON.stringify(b)) {
      diffs.push({ key, from: a, to: b });
    }
  }
  return diffs;
}

/**
 * state の raw 値から実際の JavaScript 値へ変換
 * @param {string} type
 * @param {*} value
 * @returns {{ ok: boolean, value?: any, error?: string }}
 */
export function parseStateValue(type, value) {
  try {
    if (type === "number") {
      const n = Number(value);
      if (isNaN(n)) throw new Error("数値に変換できません");
      return { ok: true, value: n };
    }
    if (type === "boolean") {
      if (value === "true" || value === true) return { ok: true, value: true };
      if (value === "false" || value === false) return { ok: true, value: false };
      throw new Error("boolean は true / false のみ");
    }
    if (type === "json") {
      const parsed = JSON.parse(value);
      return { ok: true, value: parsed };
    }
    // string
    return { ok: true, value: String(value) };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * state オブジェクト（key: {type, value}）を実行用フラット値に変換する
 * @param {object} stateDef  例: { counter: { type: "number", value: 0 } }
 * @returns {object}  例: { counter: 0 }
 */
export function flattenState(stateDef) {
  const result = {};
  for (const [key, entry] of Object.entries(stateDef)) {
    const parsed = parseStateValue(entry.type, entry.value);
    result[key] = parsed.ok ? parsed.value : entry.value;
  }
  return result;
}

/**
 * フラットな state 値を state 定義形式に書き戻す
 * @param {object} stateDef  既存定義（型情報を保持するため）
 * @param {object} writes    書き戻すキーと値
 * @returns {object}  更新済み stateDef
 */
export function applyWritesToStateDef(stateDef, writes) {
  const newDef = deepClone(stateDef);
  for (const [key, val] of Object.entries(writes)) {
    if (newDef[key]) {
      newDef[key].value = val;
    } else {
      // 新規キーは string として追加
      newDef[key] = { type: "string", value: String(val) };
    }
  }
  return newDef;
}

/**
 * now を ISO 文字列で返す
 */
export function nowISO() {
  return new Date().toISOString();
}
