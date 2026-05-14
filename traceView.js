/**
 * views/traceView.js
 * データフロー可視化
 * アクション実行トレースをカード形式で表示する
 */

import { stringify } from "../utils.js";

/**
 * トレースセッションを描画する
 * @param {HTMLElement} container
 * @param {object} session  { action, steps: [...] }
 */
export function renderTraceView(container, session) {
  container.innerHTML = "";

  if (!session || !session.steps || session.steps.length === 0) {
    const empty = document.createElement("div");
    empty.className = "trace-empty";
    empty.textContent = "トレースデータがありません";
    container.appendChild(empty);
    return;
  }

  const block = document.createElement("div");
  block.className = "trace-action-block fade-in";

  // アクションヘッダー
  const actionHeader = document.createElement("div");
  actionHeader.className = "trace-action-header";
  actionHeader.textContent = `Action: ${session.action}`;
  block.appendChild(actionHeader);

  // 各ステップ
  for (let i = 0; i < session.steps.length; i++) {
    const step = session.steps[i];

    // 矢印
    const arrow = document.createElement("div");
    arrow.className = "trace-arrow";
    arrow.textContent = "↓";
    block.appendChild(arrow);

    const card = buildStepCard(step);
    block.appendChild(card);
  }

  container.appendChild(block);
}

/**
 * ステップカードを生成する
 */
function buildStepCard(step) {
  const card = document.createElement("div");
  card.className = `trace-step-card${step.error ? " error-step" : ""}`;

  // ステップ番号 + functionId
  const stepId = document.createElement("div");
  stepId.className = "trace-step-id";
  stepId.textContent = `[${step.stepNum}] ${step.functionId}`;
  card.appendChild(stepId);

  // kind バッジ
  const meta = document.createElement("div");
  meta.className = "trace-step-meta";
  const kindBadge = document.createElement("span");
  kindBadge.className = `trace-kind-badge kind-${step.kind}`;
  kindBadge.textContent = step.kind;
  meta.appendChild(kindBadge);

  if (step.action) {
    const actionLabel = document.createElement("span");
    actionLabel.style.cssText = "color:var(--text-muted);font-size:9px;margin-left:6px;font-family:var(--font-mono)";
    actionLabel.textContent = step.action;
    meta.appendChild(actionLabel);
  }
  card.appendChild(meta);

  if (step.error) {
    // エラー表示
    const errSection = document.createElement("div");
    errSection.className = "trace-section";
    const errLabel = document.createElement("div");
    errLabel.className = "trace-section-label";
    errLabel.textContent = "エラー";
    const errMsg = document.createElement("div");
    errMsg.className = "trace-error-msg";
    errMsg.textContent = step.error;
    errSection.appendChild(errLabel);
    errSection.appendChild(errMsg);
    card.appendChild(errSection);
    return card;
  }

  // inputs
  const inputsSection = createJsonSection("入力 inputs", step.inputs);
  card.appendChild(inputsSection);

  // result
  if (step.result !== null && step.result !== undefined) {
    const resultSection = createJsonSection("出力 result", step.result);
    card.appendChild(resultSection);
  }

  // display（view 関数の出力）
  if (step.result && step.result.display !== undefined) {
    const displaySection = document.createElement("div");
    displaySection.className = "trace-section";
    const displayLabel = document.createElement("div");
    displayLabel.className = "trace-section-label";
    displayLabel.textContent = "display";
    const displayVal = document.createElement("div");
    displayVal.style.cssText = "color:var(--accent-purple);font-family:var(--font-mono);font-size:11px;padding:3px 0;word-break:break-all";
    displayVal.textContent = stringify(step.result.display);
    displaySection.appendChild(displayLabel);
    displaySection.appendChild(displayVal);
    card.appendChild(displaySection);
  }

  // state 差分
  if (step.diffs && step.diffs.length > 0) {
    const diffSection = document.createElement("div");
    diffSection.className = "trace-section";

    const diffLabel = document.createElement("div");
    diffLabel.className = "trace-section-label";
    diffLabel.textContent = "state 差分";
    diffSection.appendChild(diffLabel);

    for (const diff of step.diffs) {
      const line = document.createElement("div");
      line.className = "trace-diff-line";
      line.innerHTML = `
        <span class="diff-key">${diff.key}</span>:
        <span class="diff-old">${stringify(diff.from)}</span>
        <span class="diff-arrow">→</span>
        <span class="diff-new">${stringify(diff.to)}</span>
      `;
      diffSection.appendChild(line);
    }

    card.appendChild(diffSection);
  } else if (step.stateBefore && step.stateAfter) {
    const noChange = document.createElement("div");
    noChange.className = "trace-section";
    const label = document.createElement("div");
    label.className = "trace-section-label";
    label.textContent = "state 差分";
    const msg = document.createElement("div");
    msg.style.cssText = "color:var(--text-muted);font-size:10px;font-family:var(--font-mono)";
    msg.textContent = "（変更なし）";
    noChange.appendChild(label);
    noChange.appendChild(msg);
    card.appendChild(noChange);
  }

  return card;
}

/**
 * JSON 表示セクションを生成する
 */
function createJsonSection(label, data) {
  const section = document.createElement("div");
  section.className = "trace-section";

  const sectionLabel = document.createElement("div");
  sectionLabel.className = "trace-section-label";
  sectionLabel.textContent = label;

  const json = document.createElement("pre");
  json.className = "trace-json";

  const text = data === null || data === undefined
    ? "null"
    : JSON.stringify(data, null, 2);

  json.textContent = text;

  section.appendChild(sectionLabel);
  section.appendChild(json);

  return section;
}
