/**
 * runtime/compiler.js
 * project コードの禁止語チェックと AsyncFunction 化
 */

// 禁止するパターン（完全防御ではなく簡易ガード）
const FORBIDDEN_PATTERNS = [
  { pattern: /\bdocument\b/,        label: "document" },
  { pattern: /\bwindow\b/,          label: "window" },
  { pattern: /\blocalStorage\b/,    label: "localStorage" },
  { pattern: /\bsessionStorage\b/,  label: "sessionStorage" },
  { pattern: /\bfetch\b/,           label: "fetch" },
  { pattern: /\bXMLHttpRequest\b/,  label: "XMLHttpRequest" },
  { pattern: /\bWebSocket\b/,       label: "WebSocket" },
  { pattern: /Function\s*\(/,       label: "Function(" },
  { pattern: /\beval\s*\(/,         label: "eval(" },
  { pattern: /\bimport\s*\(/,       label: "import(" },
  { pattern: /\blocation\b/,        label: "location" },
  { pattern: /\bhistory\b/,         label: "history" },
  { pattern: /\balert\s*\(/,        label: "alert(" },
  { pattern: /\bconfirm\s*\(/,      label: "confirm(" },
  { pattern: /\bprompt\s*\(/,       label: "prompt(" },
  { pattern: /\bsetTimeout\b/,      label: "setTimeout" },
  { pattern: /\bsetInterval\b/,     label: "setInterval" },
  { pattern: /\bprocess\b/,         label: "process" },
  { pattern: /\brequire\s*\(/,      label: "require(" },
];

/**
 * コードの禁止パターンチェック
 * @param {string} code
 * @returns {{ ok: boolean, forbidden: string[] }}
 */
export function checkForbiddenPatterns(code) {
  const found = [];
  for (const { pattern, label } of FORBIDDEN_PATTERNS) {
    if (pattern.test(code)) {
      found.push(label);
    }
  }
  return { ok: found.length === 0, forbidden: found };
}

/**
 * コードを AsyncFunction にコンパイルする（構文チェック含む）
 * 関数は ctx を受け取り、inputs を展開して実行する
 *
 * 関数コードは「return { ... }」形式（方式B）で記述する。
 * ctx からの展開: inputs, stateSnapshot, runtime, functionId, kind, helpers
 *
 * @param {string} code
 * @returns {{ ok: boolean, fn?: AsyncFunction, error?: string }}
 */
export function compileCode(code) {
  // 禁止語チェック
  const check = checkForbiddenPatterns(code);
  if (!check.ok) {
    return {
      ok: false,
      error: `禁止語が含まれています: ${check.forbidden.join(", ")}`
    };
  }

  // AsyncFunction 化を試みる
  // ctx から inputs などを展開するラッパーを付ける
  const wrappedCode = `
    const { inputs, stateSnapshot, runtime, functionId, kind, helpers } = ctx;
    ${code}
  `;

  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function("ctx", `return (async (ctx) => { ${wrappedCode} })(ctx)`);
    // 構文エラーがなければ成功
    return { ok: true, fn };
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

/**
 * project 内の全関数を事前コンパイルし、キャッシュする
 * @param {object} projectFuncs  project オブジェクト
 * @returns {Map<string, { ok: boolean, fn?: Function, error?: string }>}
 */
export function compileAll(projectFuncs) {
  const cache = new Map();
  for (const [id, entry] of Object.entries(projectFuncs)) {
    if (!entry.enabled) {
      cache.set(id, { ok: false, error: "無効化されています" });
      continue;
    }
    if (!entry.code || !entry.code.trim()) {
      cache.set(id, { ok: false, error: "コードが空です" });
      continue;
    }
    cache.set(id, compileCode(entry.code));
  }
  return cache;
}
