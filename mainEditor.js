/**
 * editors/mainEditor.js
 * main の GUI エディタ
 * 関数定義カード形式で編集できる
 */

/**
 * main エディタを描画する
 * @param {HTMLElement} container
 * @param {object} mainData  { [functionId]: { kind, needs, writes, description } }
 * @param {function} onChange  (newMain) => void
 */
export function renderMainEditor(container, mainData, onChange) {
  container.innerHTML = "";

  const entries = Object.entries(mainData);

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "log-empty";
    empty.style.padding = "20px";
    empty.textContent = "関数定義がありません。「＋ 関数追加」から追加してください。";
    container.appendChild(empty);
  }

  for (const [funcId, def] of entries) {
    const card = buildFuncCard(funcId, def, mainData, onChange);
    container.appendChild(card);
  }
}

/**
 * 関数定義カードを生成する
 */
function buildFuncCard(funcId, def, mainData, onChange) {
  const card = document.createElement("div");
  card.className = "func-card fade-in";
  card.dataset.funcId = funcId;

  // ── ヘッダー: functionId 入力 ──
  const header = document.createElement("div");
  header.className = "func-card-header";

  const idInput = document.createElement("input");
  idInput.className = "func-id-input";
  idInput.type = "text";
  idInput.placeholder = "functionId（例: calc.add）";
  idInput.value = funcId;

  const errorMsg = document.createElement("div");
  errorMsg.className = "error-text";
  errorMsg.style.display = "none";

  idInput.addEventListener("change", () => {
    const newId = idInput.value.trim();
    if (!newId) {
      errorMsg.textContent = "functionId は必須です";
      errorMsg.style.display = "block";
      return;
    }
    if (newId !== funcId && mainData[newId]) {
      errorMsg.textContent = `"${newId}" は既に存在します`;
      errorMsg.style.display = "block";
      return;
    }
    errorMsg.style.display = "none";

    // キー名を変更: 古いキーを削除して新しいキーで追加
    const newMain = {};
    for (const [k, v] of Object.entries(mainData)) {
      if (k === funcId) {
        newMain[newId] = v;
      } else {
        newMain[k] = v;
      }
    }
    onChange(newMain);
  });

  // 削除ボタン
  const removeBtn = document.createElement("button");
  removeBtn.className = "btn-remove-card";
  removeBtn.title = "この関数定義を削除";
  removeBtn.textContent = "×";
  removeBtn.addEventListener("click", () => {
    if (!confirm(`"${funcId}" を削除しますか？`)) return;
    const newMain = { ...mainData };
    delete newMain[funcId];
    onChange(newMain);
  });

  header.appendChild(idInput);
  header.appendChild(errorMsg);
  card.appendChild(header);
  card.appendChild(removeBtn);

  // ── ボディ: kind / needs / writes ──
  const body = document.createElement("div");
  body.className = "func-card-body";

  // kind
  const kindField = document.createElement("div");
  kindField.className = "func-field";
  kindField.innerHTML = `<label>kind</label>`;
  const kindSelect = document.createElement("select");
  kindSelect.className = "kind-select";
  ["input", "logic", "view"].forEach(k => {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = k;
    if (k === def.kind) opt.selected = true;
    kindSelect.appendChild(opt);
  });
  kindSelect.addEventListener("change", () => {
    const newMain = { ...mainData, [funcId]: { ...def, kind: kindSelect.value } };
    onChange(newMain);
  });
  kindField.appendChild(kindSelect);
  body.appendChild(kindField);

  // needs
  const needsField = buildTagField("needs", def.needs ?? [], (newTags) => {
    const newMain = { ...mainData, [funcId]: { ...def, needs: newTags } };
    onChange(newMain);
  });
  body.appendChild(needsField);

  // writes
  const writesField = buildTagField("writes", def.writes ?? [], (newTags) => {
    const newMain = { ...mainData, [funcId]: { ...def, writes: newTags } };
    onChange(newMain);
  });
  body.appendChild(writesField);

  card.appendChild(body);

  // description
  const descInput = document.createElement("input");
  descInput.className = "desc-input";
  descInput.type = "text";
  descInput.placeholder = "説明（任意）";
  descInput.value = def.description ?? "";
  descInput.addEventListener("change", () => {
    const newMain = { ...mainData, [funcId]: { ...def, description: descInput.value } };
    onChange(newMain);
  });
  card.appendChild(descInput);

  return card;
}

/**
 * タグ入力フィールド（needs / writes）を生成する
 */
function buildTagField(label, tags, onUpdate) {
  const field = document.createElement("div");
  field.className = "func-field";

  const lbl = document.createElement("label");
  lbl.textContent = label;
  field.appendChild(lbl);

  const tagList = document.createElement("div");
  tagList.className = "tag-list";
  field.appendChild(tagList);

  function renderTags() {
    tagList.innerHTML = "";
    tags.forEach((tag, i) => {
      const span = document.createElement("span");
      span.className = "tag";
      span.textContent = tag;

      const removeBtn = document.createElement("button");
      removeBtn.className = "tag-remove";
      removeBtn.title = "削除";
      removeBtn.textContent = "×";
      removeBtn.addEventListener("click", () => {
        tags.splice(i, 1);
        renderTags();
        onUpdate([...tags]);
      });
      span.appendChild(removeBtn);
      tagList.appendChild(span);
    });
  }

  renderTags();

  // 追加入力
  const row = document.createElement("div");
  row.className = "tag-input-row";

  const input = document.createElement("input");
  input.className = "tag-input";
  input.type = "text";
  input.placeholder = "キー名…";

  const addBtn = document.createElement("button");
  addBtn.className = "btn btn-sm btn-ghost";
  addBtn.textContent = "追加";

  const doAdd = () => {
    const val = input.value.trim();
    if (!val) return;
    if (!tags.includes(val)) {
      tags.push(val);
      renderTags();
      onUpdate([...tags]);
    }
    input.value = "";
  };

  addBtn.addEventListener("click", doAdd);
  input.addEventListener("keydown", (e) => { if (e.key === "Enter") doAdd(); });

  row.appendChild(input);
  row.appendChild(addBtn);
  field.appendChild(row);

  return field;
}
