/**
 * editors/registerEditor.js
 * register の GUI エディタ
 * action ごとのカードで、関数実行順を管理する
 */

/**
 * register エディタを描画する
 * @param {HTMLElement} container
 * @param {object} registerData  { [actionName]: string[] }
 * @param {object} mainData      main 定義（関数選択肢の生成に使用）
 * @param {function} onChange    (newRegister) => void
 */
export function renderRegisterEditor(container, registerData, mainData, onChange) {
  container.innerHTML = "";

  const entries = Object.entries(registerData);

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "log-empty";
    empty.style.padding = "20px";
    empty.textContent = "アクションがありません。「＋ アクション追加」から追加してください。";
    container.appendChild(empty);
  }

  for (const [actionName, funcIds] of entries) {
    const card = buildActionCard(actionName, funcIds, registerData, mainData, onChange);
    container.appendChild(card);
  }
}

/**
 * アクションカードを生成する
 */
function buildActionCard(actionName, funcIds, registerData, mainData, onChange) {
  // funcIds をローカルコピーとして持つ（直接操作用）
  let localFuncIds = [...funcIds];

  const card = document.createElement("div");
  card.className = "action-card fade-in";

  // ── ヘッダー ──
  const header = document.createElement("div");
  header.className = "action-card-header";

  const nameInput = document.createElement("input");
  nameInput.className = "action-name-input";
  nameInput.type = "text";
  nameInput.placeholder = "ACTION_NAME";
  nameInput.value = actionName;

  const errorMsg = document.createElement("div");
  errorMsg.className = "error-text";
  errorMsg.style.display = "none";

  nameInput.addEventListener("change", () => {
    const newName = nameInput.value.trim();
    if (!newName) {
      errorMsg.textContent = "action 名は必須です";
      errorMsg.style.display = "block";
      return;
    }
    if (newName !== actionName && registerData[newName] !== undefined) {
      errorMsg.textContent = `"${newName}" は既に存在します`;
      errorMsg.style.display = "block";
      return;
    }
    errorMsg.style.display = "none";

    const newReg = {};
    for (const [k, v] of Object.entries(registerData)) {
      newReg[k === actionName ? newName : k] = v;
    }
    onChange(newReg);
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.className = "btn btn-sm btn-danger-ghost";
  deleteBtn.textContent = "削除";
  deleteBtn.addEventListener("click", () => {
    if (!confirm(`"${actionName}" を削除しますか？`)) return;
    const newReg = { ...registerData };
    delete newReg[actionName];
    onChange(newReg);
  });

  header.appendChild(nameInput);
  header.appendChild(errorMsg);
  header.appendChild(deleteBtn);
  card.appendChild(header);

  // ── 関数順リスト ──
  const listContainer = document.createElement("div");
  listContainer.className = "func-order-list";
  card.appendChild(listContainer);

  function renderList() {
    listContainer.innerHTML = "";
    localFuncIds.forEach((fid, i) => {
      const item = document.createElement("div");
      item.className = "func-order-item";

      const num = document.createElement("span");
      num.className = "func-order-num";
      num.textContent = i + 1;

      const idSpan = document.createElement("span");
      idSpan.className = "func-order-id";
      idSpan.textContent = fid;

      // main に存在しない場合は警告表示
      if (!mainData[fid]) {
        idSpan.style.color = "var(--accent-red)";
        idSpan.title = "main に存在しない functionId です";
      }

      const btns = document.createElement("div");
      btns.className = "func-order-btns";

      const upBtn = document.createElement("button");
      upBtn.className = "btn-icon";
      upBtn.textContent = "↑";
      upBtn.title = "上へ";
      upBtn.disabled = i === 0;
      upBtn.addEventListener("click", () => {
        [localFuncIds[i - 1], localFuncIds[i]] = [localFuncIds[i], localFuncIds[i - 1]];
        commitChange();
        renderList();
      });

      const downBtn = document.createElement("button");
      downBtn.className = "btn-icon";
      downBtn.textContent = "↓";
      downBtn.title = "下へ";
      downBtn.disabled = i === localFuncIds.length - 1;
      downBtn.addEventListener("click", () => {
        [localFuncIds[i], localFuncIds[i + 1]] = [localFuncIds[i + 1], localFuncIds[i]];
        commitChange();
        renderList();
      });

      const removeBtn = document.createElement("button");
      removeBtn.className = "btn-icon";
      removeBtn.textContent = "×";
      removeBtn.title = "削除";
      removeBtn.addEventListener("click", () => {
        localFuncIds.splice(i, 1);
        commitChange();
        renderList();
      });

      btns.appendChild(upBtn);
      btns.appendChild(downBtn);
      btns.appendChild(removeBtn);

      item.appendChild(num);
      item.appendChild(idSpan);
      item.appendChild(btns);
      listContainer.appendChild(item);
    });
  }

  renderList();

  // ── 関数追加行 ──
  const addRow = document.createElement("div");
  addRow.className = "add-func-row";

  const funcSelect = document.createElement("select");
  funcSelect.className = "func-id-select";

  // main の functionId を選択肢に
  const mainIds = Object.keys(mainData);
  if (mainIds.length === 0) {
    const opt = document.createElement("option");
    opt.value = "";
    opt.textContent = "（main に関数がありません）";
    funcSelect.appendChild(opt);
  } else {
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "functionId を選択…";
    funcSelect.appendChild(placeholder);
    for (const id of mainIds) {
      const opt = document.createElement("option");
      opt.value = id;
      opt.textContent = id;
      funcSelect.appendChild(opt);
    }
  }

  // テキスト入力（手動入力も可能にする）
  const manualInput = document.createElement("input");
  manualInput.className = "func-id-select";
  manualInput.type = "text";
  manualInput.placeholder = "または手動入力…";
  manualInput.style.flex = "1";

  const addBtn = document.createElement("button");
  addBtn.className = "btn btn-sm btn-primary";
  addBtn.textContent = "追加";
  addBtn.addEventListener("click", () => {
    const val = (manualInput.value.trim() || funcSelect.value).trim();
    if (!val) return;
    localFuncIds.push(val);
    commitChange();
    renderList();
    manualInput.value = "";
    funcSelect.value = "";
  });

  addRow.appendChild(funcSelect);
  addRow.appendChild(manualInput);
  addRow.appendChild(addBtn);
  card.appendChild(addRow);

  function commitChange() {
    const newReg = { ...registerData, [actionName]: [...localFuncIds] };
    onChange(newReg);
  }

  return card;
}
