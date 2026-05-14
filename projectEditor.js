/**
 * editors/projectEditor.js
 * project エディタ
 * functionId ごとのコード管理（テンプレート挿入・コンパイルチェック・enabled切替）
 */

import { compileCode } from "../runtime/compiler.js";
import { nowISO } from "../utils.js";

/**
 * project エディタを描画する
 * @param {HTMLElement} container
 * @param {object} mainData     main 定義
 * @param {object} projectData  project 定義
 * @param {function} onChange   (newProject) => void
 */
export function renderProjectEditor(container, mainData, projectData, onChange) {
  container.innerHTML = "";

  const mainIds = Object.keys(mainData);
  const projectIds = Object.keys(projectData);

  // main に存在する関数のカードを描画
  for (const funcId of mainIds) {
    const entry = projectData[funcId] ?? { code: "", lastCompiledAt: null, enabled: true };
    const card = buildProjectFuncCard(funcId, entry, mainData, projectData, onChange, false);
    container.appendChild(card);
  }

  // main に存在しない孤立関数
  const orphanIds = projectIds.filter(id => !mainData[id]);
  if (orphanIds.length > 0) {
    const orphanSection = document.createElement("div");
    orphanSection.className = "project-orphan-section";

    const title = document.createElement("div");
    title.className = "orphan-title";
    title.textContent = "⚠ 孤立した関数（main に存在しない）";
    orphanSection.appendChild(title);

    for (const funcId of orphanIds) {
      const entry = projectData[funcId];
      const card = buildProjectFuncCard(funcId, entry, mainData, projectData, onChange, true);
      orphanSection.appendChild(card);
    }

    container.appendChild(orphanSection);
  }
}

/**
 * 関数コードカードを生成する
 * @param {boolean} isOrphan  main に存在しない孤立関数かどうか
 */
function buildProjectFuncCard(funcId, entry, mainData, projectData, onChange, isOrphan) {
  const card = document.createElement("div");
  card.className = "project-func-card fade-in";

  // ── ヘッダー ──
  const cardHeader = document.createElement("div");
  cardHeader.className = "project-func-header";

  const idLabel = document.createElement("div");
  idLabel.className = "project-func-id";
  idLabel.textContent = funcId;

  // kind バッジ（main に存在する場合）
  if (mainData[funcId]) {
    const kind = mainData[funcId].kind ?? "";
    const kindBadge = document.createElement("span");
    kindBadge.className = `trace-kind-badge kind-${kind}`;
    kindBadge.textContent = kind;
    idLabel.appendChild(document.createTextNode(" "));
    idLabel.appendChild(kindBadge);
  }

  // ステータスバッジ
  const statusBadge = document.createElement("span");
  statusBadge.className = "project-status";
  if (isOrphan) {
    statusBadge.className += " status-orphan";
    statusBadge.textContent = "孤立";
  } else if (!entry.code || !entry.code.trim()) {
    statusBadge.className += " status-missing";
    statusBadge.textContent = "コードなし";
  } else {
    statusBadge.className += " status-ok";
    statusBadge.textContent = "OK";
  }

  // enabled トグル
  const toggleLabel = document.createElement("label");
  toggleLabel.className = "toggle-switch";
  toggleLabel.title = "有効 / 無効";

  const toggleInput = document.createElement("input");
  toggleInput.type = "checkbox";
  toggleInput.checked = entry.enabled !== false;
  toggleInput.addEventListener("change", () => {
    const newProject = {
      ...projectData,
      [funcId]: { ...entry, enabled: toggleInput.checked }
    };
    onChange(newProject);
  });

  const toggleSlider = document.createElement("span");
  toggleSlider.className = "toggle-slider";

  toggleLabel.appendChild(toggleInput);
  toggleLabel.appendChild(toggleSlider);

  cardHeader.appendChild(idLabel);
  cardHeader.appendChild(statusBadge);
  cardHeader.appendChild(toggleLabel);

  // 孤立関数は削除ボタンを表示
  if (isOrphan) {
    const delBtn = document.createElement("button");
    delBtn.className = "btn btn-sm btn-danger-ghost";
    delBtn.textContent = "削除";
    delBtn.addEventListener("click", () => {
      if (!confirm(`孤立関数 "${funcId}" を削除しますか？`)) return;
      const newProject = { ...projectData };
      delete newProject[funcId];
      onChange(newProject);
    });
    cardHeader.appendChild(delBtn);
  }

  card.appendChild(cardHeader);

  // ── ボディ: コード ──
  const body = document.createElement("div");
  body.className = "project-func-body";

  const codeLabel = document.createElement("div");
  codeLabel.className = "code-label";
  codeLabel.textContent = "コード（ctx.inputs に読み取り権限あり、return で結果を返す）";
  body.appendChild(codeLabel);

  const codeTextarea = document.createElement("textarea");
  codeTextarea.className = "code-textarea";
  codeTextarea.value = entry.code ?? "";
  codeTextarea.placeholder = `// 例:\nreturn {\n  writes: { counter: inputs.counter + 1 },\n  log: "完了"\n};`;
  codeTextarea.spellcheck = false;

  // Tab キーでインデント
  codeTextarea.addEventListener("keydown", (e) => {
    if (e.key === "Tab") {
      e.preventDefault();
      const start = codeTextarea.selectionStart;
      const end = codeTextarea.selectionEnd;
      codeTextarea.value = codeTextarea.value.substring(0, start) + "  " + codeTextarea.value.substring(end);
      codeTextarea.selectionStart = codeTextarea.selectionEnd = start + 2;
    }
  });

  codeTextarea.addEventListener("input", () => {
    const newProject = {
      ...projectData,
      [funcId]: { ...entry, code: codeTextarea.value }
    };
    onChange(newProject);
    compileResult.textContent = "";
    compileResult.className = "compile-result";
    codeTextarea.classList.remove("compile-error");
    // ステータスバッジ更新
    if (!codeTextarea.value.trim()) {
      statusBadge.className = "project-status status-missing";
      statusBadge.textContent = "コードなし";
    } else {
      statusBadge.className = "project-status status-ok";
      statusBadge.textContent = "OK";
    }
  });

  body.appendChild(codeTextarea);

  // ── フッター: ツールバー ──
  const footer = document.createElement("div");
  footer.className = "project-func-footer";

  const compileResult = document.createElement("div");
  compileResult.className = "compile-result";

  // テンプレート挿入ボタン
  const templateBtn = document.createElement("button");
  templateBtn.className = "btn btn-sm btn-ghost";
  templateBtn.textContent = "テンプレート";
  templateBtn.addEventListener("click", () => {
    const template = generateTemplate(funcId, mainData[funcId]);
    codeTextarea.value = template;
    const newProject = {
      ...projectData,
      [funcId]: { ...entry, code: template }
    };
    onChange(newProject);
    compileResult.textContent = "テンプレートを挿入しました";
    compileResult.className = "compile-result compile-ok";
  });

  // コンパイルチェックボタン
  const compileBtn = document.createElement("button");
  compileBtn.className = "btn btn-sm btn-warning";
  compileBtn.textContent = "コンパイル確認";
  compileBtn.addEventListener("click", () => {
    const code = codeTextarea.value;
    if (!code.trim()) {
      compileResult.textContent = "コードが空です";
      compileResult.className = "compile-result compile-err";
      return;
    }
    const result = compileCode(code);
    if (result.ok) {
      compileResult.textContent = "✓ コンパイル成功";
      compileResult.className = "compile-result compile-ok";
      codeTextarea.classList.remove("compile-error");
      // lastCompiledAt を更新
      const newProject = {
        ...projectData,
        [funcId]: { ...entry, code: codeTextarea.value, lastCompiledAt: nowISO() }
      };
      onChange(newProject);
    } else {
      compileResult.textContent = `✗ ${result.error}`;
      compileResult.className = "compile-result compile-err";
      codeTextarea.classList.add("compile-error");
      statusBadge.className = "project-status status-error";
      statusBadge.textContent = "エラー";
    }
  });

  footer.appendChild(compileResult);
  footer.appendChild(templateBtn);
  footer.appendChild(compileBtn);

  body.appendChild(footer);
  card.appendChild(body);

  return card;
}

/**
 * 関数の main 定義からテンプレートコードを生成する
 */
function generateTemplate(funcId, mainDef) {
  if (!mainDef) {
    return `// ${funcId}\nreturn {\n  display: "hello"\n};`;
  }

  const needs = mainDef.needs ?? [];
  const writes = mainDef.writes ?? [];
  const kind = mainDef.kind ?? "logic";

  const inputsComment = needs.length > 0
    ? `// 利用可能: ${needs.map(k => `inputs.${k}`).join(", ")}`
    : "// inputs に利用可能なキーはありません";

  let returnBody = "";

  if (kind === "view") {
    const displayVal = needs.length > 0
      ? `\`${needs.map(k => `\${inputs.${k}}`).join(", ")}\``
      : `"表示内容"`;
    returnBody = `  display: ${displayVal}`;
  } else if (kind === "logic" && writes.length > 0) {
    const writesObj = writes.map(k => `    ${k}: inputs.${k}`).join(",\n");
    returnBody = `  writes: {\n${writesObj}\n  },\n  log: "${funcId} を実行しました"`;
  } else {
    returnBody = `  log: "${funcId} を実行しました"`;
  }

  return `${inputsComment}\n${writes.length > 0 ? `// 書き戻し先: ${writes.join(", ")}` : ""}\nreturn {\n${returnBody}\n};`;
}
