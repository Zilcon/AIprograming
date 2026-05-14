/**
 * app.js
 * アプリ全体の初期化・状態管理・イベント配線
 * 全エディタとビューの Single Source of Truth を保持する
 */

import { DEFAULT_PROJECT } from "./defaultProject.js";
import { saveProject, loadProject, exportProject, importProject } from "./storage.js";
import { deepClone } from "./utils.js";
import { validateProject } from "./validator.js";
import { dispatch } from "./runtime/hub.js";

import { renderMainEditor } from "./editors/mainEditor.js";
import { renderRegisterEditor } from "./editors/registerEditor.js";
import { renderStateEditor } from "./editors/stateEditor.js";
import { renderProjectEditor } from "./editors/projectEditor.js";
import { renderRunPanel } from "./editors/runPanel.js";

import { initTabs, updateProjectNameDisplay, showToast } from "./views/layout.js";
import { renderStateView } from "./views/stateView.js";
import { renderLogView } from "./views/logView.js";
import { renderTraceView } from "./views/traceView.js";

// ── アプリ状態 ──
let currentProject = null;
let currentTab = "main";

// ── DOM 要素の取得 ──
const mainContainer     = document.getElementById("main-editor-container");
const registerContainer = document.getElementById("register-editor-container");
const stateContainer    = document.getElementById("state-editor-container");
const projectContainer  = document.getElementById("project-editor-container");
const runContainer      = document.getElementById("run-panel-container");
const stateViewEl       = document.getElementById("state-view-container");
const logViewEl         = document.getElementById("log-view-container");
const traceViewEl       = document.getElementById("trace-view-container");

// ── 初期化 ──
function init() {
  // ストレージからロード（なければデフォルト）
  const saved = loadProject();
  currentProject = saved ?? deepClone(DEFAULT_PROJECT);

  // タブ切替
  initTabs((tab) => {
    currentTab = tab;
    renderCurrentTab();
  });

  // ヘッダーボタン
  document.getElementById("btn-save").addEventListener("click", handleSave);
  document.getElementById("btn-new").addEventListener("click", handleNew);
  document.getElementById("btn-export").addEventListener("click", handleExport);
  document.getElementById("btn-reset").addEventListener("click", handleReset);
  document.getElementById("btn-clear-trace").addEventListener("click", handleClearTrace);

  // インポート
  const importInput = document.getElementById("import-file-input");
  importInput.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const imported = await importProject(file);
      currentProject = imported;
      renderAll();
      showToast("インポートしました", "success");
    } catch (err) {
      showToast(`インポート失敗: ${err.message}`, "error");
    } finally {
      importInput.value = "";
    }
  });

  // 追加ボタン
  document.getElementById("main-add-btn").addEventListener("click", handleAddMainFunc);
  document.getElementById("register-add-btn").addEventListener("click", handleAddAction);
  document.getElementById("state-add-btn").addEventListener("click", handleAddStateKey);

  // 全体を描画
  renderAll();
}

// ── 全体描画 ──
function renderAll() {
  updateProjectNameDisplay(currentProject.name);
  renderCurrentTab();
  renderSidebar();
}

// ── 現在タブの描画 ──
function renderCurrentTab() {
  switch (currentTab) {
    case "main":
      renderMainEditor(mainContainer, currentProject.main, (newMain) => {
        currentProject = { ...currentProject, main: newMain };
        renderSidebar();
        renderCurrentTab();
      });
      break;

    case "register":
      renderRegisterEditor(registerContainer, currentProject.register, currentProject.main, (newRegister) => {
        currentProject = { ...currentProject, register: newRegister };
        renderSidebar();
        renderCurrentTab();
      });
      break;

    case "state":
      renderStateEditor(stateContainer, currentProject.state, (newState) => {
        currentProject = { ...currentProject, state: newState };
        renderSidebar();
        renderCurrentTab();
      });
      break;

    case "project":
      renderProjectEditor(projectContainer, currentProject.main, currentProject.project, (newProject) => {
        currentProject = { ...currentProject, project: newProject };
        renderSidebar();
        renderCurrentTab();
      });
      break;

    case "run":
      renderRunPanel(runContainer, currentProject.register, handleRunAction);
      break;
  }
}

// ── サイドバー描画 ──
function renderSidebar() {
  // state ビュー
  renderStateView(stateViewEl, currentProject.state);

  // 検証エラー
  const errors = validateProject(currentProject);
  renderLogView(logViewEl, errors);
}

// ── アクション実行 ──
async function handleRunAction(actionName) {
  try {
    const { session, newProject, logs } = await dispatch(
      actionName,
      currentProject,
      {}
    );

    // state を更新
    currentProject = newProject;

    // トレース表示
    renderTraceView(traceViewEl, session);

    // サイドバー更新
    renderSidebar();

    // 実行タブの結果を更新
    const runBox = runContainer._showRunResult;
    if (runBox) {
      const errorSteps = session.steps.filter(s => s.error);
      if (errorSteps.length > 0) {
        runBox({
          ok: false,
          message: `${errorSteps.length} 件のエラーが発生しました。トレースを確認してください。`
        });
      } else {
        runBox({
          ok: true,
          message: `${session.steps.length} 関数を実行しました。${logs.length > 0 ? " | " + logs.join(" | ") : ""}`
        });
      }
    }

    // 自動保存（実行後は state が更新されるので保存する）
    saveProject(currentProject);

    showToast(`${actionName} を実行しました`, "success");
  } catch (err) {
    showToast(`実行エラー: ${err.message}`, "error");
    const runBox = runContainer._showRunResult;
    if (runBox) runBox({ ok: false, message: err.message });
  }
}

// ── 保存 ──
function handleSave() {
  const ok = saveProject(currentProject);
  if (ok) {
    showToast("保存しました", "success");
  } else {
    showToast("保存に失敗しました", "error");
  }
}

// ── 新規作成 ──
function handleNew() {
  if (!confirm("新規プロジェクトを作成しますか？（現在の変更は失われます）")) return;
  currentProject = {
    version: 1,
    name: "新規プロジェクト",
    main: {},
    register: {},
    state: {},
    project: {}
  };
  renderAll();
  showToast("新規プロジェクトを作成しました", "info");
}

// ── エクスポート ──
function handleExport() {
  exportProject(currentProject);
  showToast("エクスポートしました", "success");
}

// ── サンプルに戻す ──
function handleReset() {
  if (!confirm("サンプルプロジェクトに戻しますか？（現在の変更は失われます）")) return;
  currentProject = deepClone(DEFAULT_PROJECT);
  renderAll();
  showToast("サンプルプロジェクトに戻しました", "info");
}

// ── トレースクリア ──
function handleClearTrace() {
  traceViewEl.innerHTML = `<div class="trace-empty">アクションを実行するとここにトレースが表示されます</div>`;
}

// ── main 関数追加 ──
function handleAddMainFunc() {
  const id = prompt("新しい functionId を入力してください（例: calc.add）");
  if (!id) return;
  const trimmed = id.trim();
  if (!trimmed) return;
  if (currentProject.main[trimmed]) {
    showToast(`"${trimmed}" は既に存在します`, "error");
    return;
  }
  currentProject = {
    ...currentProject,
    main: {
      ...currentProject.main,
      [trimmed]: { kind: "logic", needs: [], writes: [], description: "" }
    }
  };
  renderAll();
}

// ── register アクション追加 ──
function handleAddAction() {
  const name = prompt("新しい action 名を入力してください（例: CLICK_SUBMIT）");
  if (!name) return;
  const trimmed = name.trim();
  if (!trimmed) return;
  if (currentProject.register[trimmed] !== undefined) {
    showToast(`"${trimmed}" は既に存在します`, "error");
    return;
  }
  currentProject = {
    ...currentProject,
    register: { ...currentProject.register, [trimmed]: [] }
  };
  renderAll();
}

// ── state キー追加 ──
function handleAddStateKey() {
  const key = prompt("新しい state キーを入力してください（例: counter）");
  if (!key) return;
  const trimmed = key.trim();
  if (!trimmed) return;
  if (currentProject.state[trimmed] !== undefined) {
    showToast(`"${trimmed}" は既に存在します`, "error");
    return;
  }
  currentProject = {
    ...currentProject,
    state: {
      ...currentProject.state,
      [trimmed]: { type: "string", value: "" }
    }
  };
  renderAll();
}

// ── 起動 ──
document.addEventListener("DOMContentLoaded", init);
