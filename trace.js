/**
 * runtime/trace.js
 * アクション実行時のトレースレコード生成・整形
 */

import { stateDiff, deepClone } from "../utils.js";

/**
 * トレースセッションを開始する
 * @param {string} action
 * @returns {object} traceSession
 */
export function createTraceSession(action) {
  return {
    action,
    startedAt: new Date().toISOString(),
    steps: []
  };
}

/**
 * ステップレコードを生成する
 * @param {object} params
 * @returns {object} step
 */
export function createStepRecord({
  stepNum,
  action,
  functionId,
  kind,
  inputs,
  stateBefore,
  result,
  stateAfter,
  error
}) {
  const diffs = error
    ? []
    : stateDiff(stateBefore, stateAfter);

  return {
    stepNum,
    action,
    functionId,
    kind: kind ?? "logic",
    inputs: deepClone(inputs),
    result: result ? deepClone(result) : null,
    stateBefore: deepClone(stateBefore),
    stateAfter: deepClone(stateAfter),
    diffs,
    error: error ? String(error) : null,
    timestamp: new Date().toISOString()
  };
}
