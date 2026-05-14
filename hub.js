/**
 * runtime/hub.js
 * 実行中核（固定コア）
 * dispatch(action) -> 関数を順に実行 -> state 更新 -> trace 生成
 */

import { compileAll } from "./compiler.js";
import { createTraceSession, createStepRecord } from "./trace.js";
import { flattenState, applyWritesToStateDef, deepClone } from "../utils.js";

const MAX_STEPS = 20; // 無限ループ防止

/**
 * アクションを実行する
 *
 * @param {string} actionName
 * @param {object} project  プロジェクト全体
 * @param {object} meta     追加メタデータ（任意）
 * @returns {{ session: object, newProject: object, logs: string[] }}
 */
export async function dispatch(actionName, project, meta = {}) {
  const { main, register, state, project: projFuncs } = project;

  const session = createTraceSession(actionName);
  const logs = [];

  // 関数コードをコンパイル
  const compiled = compileAll(projFuncs);

  // 現在の state を可変コピーとして持つ
  let currentStateDef = deepClone(state);

  // 実行する action 配列（nextAction による連鎖を含む）
  const actionQueue = [actionName];
  let totalSteps = 0;

  while (actionQueue.length > 0 && totalSteps < MAX_STEPS) {
    const currentAction = actionQueue.shift();
    const funcIds = register[currentAction];

    if (!funcIds || funcIds.length === 0) {
      logs.push(`[warn] action "${currentAction}" に関数が登録されていません`);
      continue;
    }

    for (const functionId of funcIds) {
      if (totalSteps >= MAX_STEPS) {
        logs.push(`[warn] 最大ステップ数(${MAX_STEPS})に達したため停止しました`);
        break;
      }

      totalSteps++;
      const stepNum = session.steps.length + 1;
      const mainDef = main[functionId];

      if (!mainDef) {
        session.steps.push(createStepRecord({
          stepNum,
          action: currentAction,
          functionId,
          kind: "logic",
          inputs: {},
          stateBefore: flattenState(currentStateDef),
          result: null,
          stateAfter: flattenState(currentStateDef),
          error: `main に "${functionId}" が存在しません`
        }));
        continue;
      }

      const compiledFn = compiled.get(functionId);
      if (!compiledFn || !compiledFn.ok) {
        session.steps.push(createStepRecord({
          stepNum,
          action: currentAction,
          functionId,
          kind: mainDef.kind,
          inputs: {},
          stateBefore: flattenState(currentStateDef),
          result: null,
          stateAfter: flattenState(currentStateDef),
          error: compiledFn?.error ?? "コンパイルエラー"
        }));
        continue;
      }

      // needs に基づいて inputs を取得
      const flatState = flattenState(currentStateDef);
      const inputs = {};
      for (const key of (mainDef.needs ?? [])) {
        inputs[key] = flatState[key];
      }

      const stateBefore = deepClone(flatState);

      // ctx を構築して関数実行
      const ctx = {
        functionId,
        kind: mainDef.kind,
        inputs,
        runtime: { action: currentAction, meta },
        stateSnapshot: deepClone(flatState),
        helpers: {}
      };

      let result = null;
      let error = null;

      try {
        result = await compiledFn.fn(ctx);
      } catch (e) {
        error = e.message ?? String(e);
      }

      // state を更新
      if (!error && result && result.writes) {
        // writes に main.writes で許可されているキーのみ反映
        const allowedWrites = mainDef.writes ?? [];
        const filteredWrites = {};

        for (const [key, val] of Object.entries(result.writes)) {
          if (allowedWrites.includes(key)) {
            filteredWrites[key] = val;
          } else {
            logs.push(`[warn] "${functionId}": "${key}" は writes に許可されていません（スキップ）`);
          }
        }

        currentStateDef = applyWritesToStateDef(currentStateDef, filteredWrites);
      }

      // nextAction を queue に追加
      if (!error && result && result.nextAction) {
        actionQueue.push(result.nextAction);
      }

      // ログ
      if (!error && result && result.log) {
        logs.push(`[${functionId}] ${result.log}`);
      }

      const stateAfter = flattenState(currentStateDef);

      session.steps.push(createStepRecord({
        stepNum,
        action: currentAction,
        functionId,
        kind: mainDef.kind,
        inputs,
        stateBefore,
        result,
        stateAfter,
        error
      }));
    }
  }

  // 更新された state を持つ新しいプロジェクトを返す
  const newProject = { ...project, state: currentStateDef };
  return { session, newProject, logs };
}
