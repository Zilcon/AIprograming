/**
 * storage.js
 * localStorage への保存・読み込み・エクスポート・インポート
 */

const STORAGE_KEY = "ai-function-editor-project";

/**
 * プロジェクトを localStorage に保存する
 * @param {object} project
 */
export function saveProject(project) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    return true;
  } catch (e) {
    console.error("保存失敗:", e);
    return false;
  }
}

/**
 * localStorage からプロジェクトを読み込む
 * @returns {object|null}
 */
export function loadProject() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.error("読み込み失敗:", e);
    return null;
  }
}

/**
 * localStorage のプロジェクトを削除する
 */
export function clearProject() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * プロジェクトを JSON ファイルとしてダウンロードする
 * @param {object} project
 */
export function exportProject(project) {
  const json = JSON.stringify(project, null, 2);
  const blob = new Blob([json], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${project.name ?? "project"}_${Date.now()}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

/**
 * File オブジェクトから JSON を読み込み、プロジェクトオブジェクトを返す
 * @param {File} file
 * @returns {Promise<object>}
 */
export function importProject(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const project = JSON.parse(e.target.result);
        resolve(project);
      } catch (err) {
        reject(new Error("JSONのパースに失敗しました: " + err.message));
      }
    };
    reader.onerror = () => reject(new Error("ファイルの読み込みに失敗しました"));
    reader.readAsText(file);
  });
}
