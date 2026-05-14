/**
 * validator.js
 * プロジェクト全体の整合性検証
 */

/**
 * プロジェクトを検証し、エラー配列を返す
 * @param {object} project
 * @returns {Array<{level: 'error'|'warn', message: string}>}
 */
export function validateProject(project) {
  const errors = [];
  const { main = {}, register = {}, state = {}, project: proj = {} } = project;

  // ── main の検証 ──
  const mainIds = Object.keys(main);
  const mainIdSet = new Set();

  for (const id of mainIds) {
    if (!id.trim()) {
      errors.push({ level: "error", message: `main: 空の functionId があります` });
    }
    if (mainIdSet.has(id)) {
      errors.push({ level: "error", message: `main: functionId "${id}" が重複しています` });
    }
    mainIdSet.add(id);

    const def = main[id];
    if (!def.kind) {
      errors.push({ level: "error", message: `main "${id}": kind が未設定です` });
    }
    if (!["input", "logic", "view"].includes(def.kind)) {
      errors.push({ level: "error", message: `main "${id}": kind "${def.kind}" は無効です` });
    }
  }

  // ── state の検証 ──
  const stateKeys = Object.keys(state);
  const stateKeySet = new Set();
  for (const key of stateKeys) {
    if (stateKeySet.has(key)) {
      errors.push({ level: "error", message: `state: キー "${key}" が重複しています` });
    }
    stateKeySet.add(key);
  }

  // ── register の検証 ──
  const actionNames = Object.keys(register);
  const actionNameSet = new Set();

  for (const actionName of actionNames) {
    if (actionNameSet.has(actionName)) {
      errors.push({ level: "error", message: `register: action "${actionName}" が重複しています` });
    }
    actionNameSet.add(actionName);

    const funcIds = register[actionName] ?? [];
    for (const fid of funcIds) {
      if (!mainIdSet.has(fid)) {
        errors.push({
          level: "error",
          message: `register "${actionName}": functionId "${fid}" が main に存在しません`
        });
      }
    }
  }

  // ── project vs main の整合性 ──
  for (const id of mainIds) {
    if (!proj[id]) {
      errors.push({
        level: "warn",
        message: `project: "${id}" のコードがありません（main には存在します）`
      });
    } else if (!proj[id].code || !proj[id].code.trim()) {
      errors.push({
        level: "warn",
        message: `project: "${id}" のコードが空です`
      });
    }
  }

  for (const id of Object.keys(proj)) {
    if (!mainIdSet.has(id)) {
      errors.push({
        level: "warn",
        message: `project: "${id}" は main に存在しない孤立した関数です`
      });
    }
  }

  // ── writes の整合性（main.writes に含まれないキーへ書き込んでいないか静的チェックは困難のためスキップ）
  // （実行時に動的チェックする）

  return errors;
}
