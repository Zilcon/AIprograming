/**
 * editors/stateEditor.js
 * state の GUI エディタ
 * key / type / value を行単位で編集できる
 */

import { parseStateValue } from "../utils.js";

/**
 * state エディタを描画する
 * @param {HTMLElement} container
 * @param {object} stateData  { [key]: { type: string, value: any } }
 * @param {function} onChange  (newState) => void
 */
export function renderStateEditor(container, stateData, onChange) {
  container.innerHTML = "";

  // ヘッダー行
  const headerRow = document.createElement("div");
  headerRow.className = "state-row";
  headerRow.style.marginBottom = "4px";
  headerRow.innerHTML = `
    <div style="color:var(--text-muted);font-size:10px;font-family:var(--font-mono);text-transform:uppercase;letter-spacing:0.08em">キー</div>
    <div style="color:var(--text-muted);font-size:10px;font-family:var(--font-mono);text-transform:uppercase;letter-spacing:0.08em">型</div>
    <div style="color:var(--text-muted);font-size:10px;font-family:var(--font-mono);text-transform:uppercase;letter-spacing:0.08em">値</div>
    <div></div>
  `;
  container.appendChild(headerRow);

  const entries = Object.entries(stateData);

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "log-empty";
    empty.style.padding = "20px";
    empty.textContent = "state キーがありません。「＋ キー追加」から追加してください。";
    container.appendChild(empty);
    return;
  }

  for (const [key, entry] of entries) {
    const row = buildStateRow(key, entry, stateData, onChange);
    container.appendChild(row);
  }
}

/**
 * state 行を生成する
 */
function buildStateRow(key, entry, stateData, onChange) {
  const row = document.createElement("div");
  row.className = "state-row fade-in";

  // キー入力
  const keyInput = document.createElement("input");
  keyInput.className = "state-input";
  keyInput.type = "text";
  keyInput.value = key;
  keyInput.placeholder = "key";

  const keyError = document.createElement("div");
  keyError.className = "error-text";
  keyError.style.fontSize = "10px";

  keyInput.addEventListener("change", () => {
    const newKey = keyInput.value.trim();
    if (!newKey) { keyError.textContent = "キーは必須"; return; }
    if (newKey !== key && stateData[newKey] !== undefined) {
      keyError.textContent = "重複しています";
      return;
    }
    keyError.textContent = "";
    const newState = {};
    for (const [k, v] of Object.entries(stateData)) {
      newState[k === key ? newKey : k] = v;
    }
    onChange(newState);
  });

  // 型選択
  const typeSelect = document.createElement("select");
  typeSelect.className = "state-type-select";
  ["string", "number", "boolean", "json"].forEach(t => {
    const opt = document.createElement("option");
    opt.value = t;
    opt.textContent = t;
    if (t === entry.type) opt.selected = true;
    typeSelect.appendChild(opt);
  });

  typeSelect.addEventListener("change", () => {
    const newState = {
      ...stateData,
      [key]: { ...entry, type: typeSelect.value }
    };
    onChange(newState);
    // 再描画（値入力 UI を type に合わせて切り替え）
    rebuildValueInput();
  });

  // 値入力エリア（wrapper で差し替えられるようにする）
  const valueWrapper = document.createElement("div");
  valueWrapper.style.display = "flex";
  valueWrapper.style.flexDirection = "column";
  valueWrapper.style.gap = "2px";

  const valueError = document.createElement("div");
  valueError.className = "error-text";
  valueError.style.fontSize = "10px";

  function rebuildValueInput() {
    // 既存の input 要素を削除
    while (valueWrapper.firstChild) valueWrapper.removeChild(valueWrapper.firstChild);

    const currentType = typeSelect.value;
    const currentEntry = stateData[key] ?? entry;

    if (currentType === "json") {
      const ta = document.createElement("textarea");
      ta.className = "state-value-json";
      ta.rows = 3;
      ta.value = typeof currentEntry.value === "string"
        ? currentEntry.value
        : JSON.stringify(currentEntry.value, null, 2);

      ta.addEventListener("input", () => {
        const parsed = parseStateValue("json", ta.value);
        if (!parsed.ok) {
          ta.classList.add("json-error");
          valueError.textContent = parsed.error;
        } else {
          ta.classList.remove("json-error");
          valueError.textContent = "";
          const newState = {
            ...stateData,
            [key]: { ...currentEntry, type: "json", value: ta.value }
          };
          onChange(newState);
        }
      });

      valueWrapper.appendChild(ta);

    } else if (currentType === "boolean") {
      const sel = document.createElement("select");
      sel.className = "state-type-select";
      ["true", "false"].forEach(v => {
        const opt = document.createElement("option");
        opt.value = v;
        opt.textContent = v;
        if (String(currentEntry.value) === v) opt.selected = true;
        sel.appendChild(opt);
      });
      sel.addEventListener("change", () => {
        const newState = {
          ...stateData,
          [key]: { ...currentEntry, type: "boolean", value: sel.value === "true" }
        };
        onChange(newState);
      });
      valueWrapper.appendChild(sel);

    } else {
      const inp = document.createElement("input");
      inp.className = "state-input";
      inp.type = currentType === "number" ? "number" : "text";
      inp.value = currentEntry.value ?? "";
      inp.placeholder = "値";

      inp.addEventListener("input", () => {
        const parsed = parseStateValue(currentType, inp.value);
        if (!parsed.ok) {
          valueError.textContent = parsed.error;
        } else {
          valueError.textContent = "";
          const newState = {
            ...stateData,
            [key]: { ...currentEntry, type: currentType, value: parsed.value }
          };
          onChange(newState);
        }
      });

      valueWrapper.appendChild(inp);
    }

    valueWrapper.appendChild(valueError);
  }

  rebuildValueInput();

  // 削除ボタン
  const deleteBtn = document.createElement("button");
  deleteBtn.className = "btn btn-sm btn-danger-ghost";
  deleteBtn.textContent = "削除";
  deleteBtn.addEventListener("click", () => {
    const newState = { ...stateData };
    delete newState[key];
    onChange(newState);
  });

  const keyCol = document.createElement("div");
  keyCol.style.display = "flex";
  keyCol.style.flexDirection = "column";
  keyCol.style.gap = "2px";
  keyCol.appendChild(keyInput);
  keyCol.appendChild(keyError);

  row.appendChild(keyCol);
  row.appendChild(typeSelect);
  row.appendChild(valueWrapper);
  row.appendChild(deleteBtn);

  return row;
}
