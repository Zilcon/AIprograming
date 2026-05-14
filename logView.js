/**
 * views/logView.js
 * 右サイドバーの検証エラー・ログ表示
 */

/**
 * 検証エラーを右サイドバーに表示する
 * @param {HTMLElement} container
 * @param {Array<{level: string, message: string}>} errors
 */
export function renderLogView(container, errors) {
  container.innerHTML = "";

  // バッジを更新
  const badge = document.getElementById("error-count-badge");
  const errorCount = errors.filter(e => e.level === "error").length;
  if (badge) {
    if (errorCount > 0) {
      badge.textContent = errorCount;
      badge.style.display = "inline-block";
    } else {
      badge.style.display = "none";
    }
  }

  if (errors.length === 0) {
    const empty = document.createElement("div");
    empty.className = "log-empty";
    empty.textContent = "問題はありません ✓";
    container.appendChild(empty);
    return;
  }

  for (const err of errors) {
    const item = document.createElement("div");
    item.className = `log-item log-${err.level}`;
    item.textContent = err.message;
    container.appendChild(item);
  }
}

/**
 * 実行ログを表示する（run ログとは別に使える）
 * @param {HTMLElement} container
 * @param {string[]} logs
 */
export function renderRunLogs(container, logs) {
  for (const log of logs) {
    const item = document.createElement("div");
    item.className = "log-item log-info";
    item.textContent = log;
    container.insertBefore(item, container.firstChild);
  }
}
