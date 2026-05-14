/**
 * editors/runPanel.js
 * 実行パネル UI
 * action 選択 → 実行 → 結果概要表示
 */

/**
 * 実行パネルを描画する
 * @param {HTMLElement} container
 * @param {object} registerData  register 定義
 * @param {function} onRun       (actionName) => Promise<void>
 */
export function renderRunPanel(container, registerData, onRun) {
  container.innerHTML = "";

  const actionNames = Object.keys(registerData);

  // ── アクション選択 ──
  const selectSection = document.createElement("div");
  selectSection.className = "run-section";

  const selectTitle = document.createElement("div");
  selectTitle.className = "run-section-title";
  selectTitle.textContent = "実行するアクションを選択";
  selectSection.appendChild(selectTitle);

  const actionSelect = document.createElement("select");
  actionSelect.className = "run-select";

  if (actionNames.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "（register にアクションがありません）";
    actionSelect.appendChild(opt);
  } else {
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "アクションを選択…";
    actionSelect.appendChild(placeholder);
    for (const name of actionNames) {
      const opt = document.createElement("option");
      opt.value = name;
      opt.textContent = name;
      actionSelect.appendChild(opt);
    }
  }

  selectSection.appendChild(actionSelect);

  // ── 実行ボタン ──
  const runBtn = document.createElement("button");
  runBtn.className = "btn btn-primary run-btn-big";
  runBtn.textContent = "▶ 実行";
  runBtn.disabled = actionNames.length === 0;

  runBtn.addEventListener("click", async () => {
    const action = actionSelect.value;
    if (!action) {
      showResult({ ok: false, message: "アクションを選択してください" });
      return;
    }
    runBtn.disabled = true;
    runBtn.textContent = "⟳ 実行中…";
    try {
      await onRun(action);
    } finally {
      runBtn.disabled = false;
      runBtn.textContent = "▶ 実行";
    }
  });

  selectSection.appendChild(runBtn);
  container.appendChild(selectSection);

  // ── 実行結果概要 ──
  const resultSection = document.createElement("div");
  resultSection.className = "run-section";

  const resultTitle = document.createElement("div");
  resultTitle.className = "run-section-title";
  resultTitle.textContent = "実行結果";

  const resultBox = document.createElement("div");
  resultBox.className = "run-result-box";
  resultBox.innerHTML = `<span style="color:var(--text-muted);font-size:11px;font-family:var(--font-mono)">まだ実行されていません</span>`;

  resultSection.appendChild(resultTitle);
  resultSection.appendChild(resultBox);
  container.appendChild(resultSection);

  // ── アクション説明 ──
  if (actionNames.length > 0) {
    const infoSection = document.createElement("div");
    infoSection.className = "run-section";

    const infoTitle = document.createElement("div");
    infoTitle.className = "run-section-title";
    infoTitle.textContent = "アクション詳細";

    const infoBox = document.createElement("div");
    infoBox.style.fontFamily = "var(--font-mono)";
    infoBox.style.fontSize = "11px";
    infoBox.style.color = "var(--text-secondary)";
    infoBox.textContent = "アクションを選択すると詳細が表示されます";

    actionSelect.addEventListener("change", () => {
      const name = actionSelect.value;
      if (!name) {
        infoBox.textContent = "アクションを選択すると詳細が表示されます";
        return;
      }
      const funcIds = registerData[name] ?? [];
      infoBox.innerHTML = `
        <div style="color:var(--accent-amber);font-weight:700;margin-bottom:6px">${name}</div>
        <div style="color:var(--text-muted);margin-bottom:4px">実行順:</div>
        ${funcIds.map((id, i) => `<div style="padding:2px 0">${i + 1}. <span style="color:var(--accent-cyan)">${id}</span></div>`).join("")}
      `;
    });

    infoSection.appendChild(infoTitle);
    infoSection.appendChild(infoBox);
    container.appendChild(infoSection);
  }

  /**
   * 結果ボックスを更新する
   * @param {{ ok: boolean, message: string, steps?: number, errors?: number }} result
   */
  function showResult(result) {
    resultBox.className = `run-result-box ${result.ok ? "run-result-ok" : "run-result-err"}`;
    if (result.ok) {
      resultBox.innerHTML = `
        <div style="color:var(--accent-green);font-weight:700;margin-bottom:4px">✓ 実行完了</div>
        <div style="color:var(--text-secondary);font-size:11px;font-family:var(--font-mono)">${result.message}</div>
      `;
    } else {
      resultBox.innerHTML = `
        <div style="color:var(--accent-red);font-weight:700;margin-bottom:4px">✗ エラー</div>
        <div style="color:var(--text-secondary);font-size:11px;font-family:var(--font-mono)">${result.message}</div>
      `;
    }
  }

  // 外部から結果を更新できるように関数を返す
  container._showRunResult = showResult;
}
