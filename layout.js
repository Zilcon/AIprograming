/**
 * views/layout.js
 * レイアウトヘルパー
 * タブ切替などの DOM 操作補助
 */

/**
 * タブ切替を初期化する
 * @param {function} onTabChange  (tabName) => void
 */
export function initTabs(onTabChange) {
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      switchTab(tab);
      onTabChange(tab);
    });
  });
}

/**
 * 指定タブに切り替える
 * @param {string} tabName
 */
export function switchTab(tabName) {
  const tabBtns = document.querySelectorAll(".tab-btn");
  const tabPanels = document.querySelectorAll(".tab-panel");

  tabBtns.forEach(btn => {
    btn.classList.toggle("active", btn.dataset.tab === tabName);
  });

  tabPanels.forEach(panel => {
    panel.classList.toggle("active", panel.id === `tab-${tabName}`);
  });
}

/**
 * プロジェクト名をヘッダーに表示する
 * @param {string} name
 */
export function updateProjectNameDisplay(name) {
  const el = document.getElementById("project-name-display");
  if (el) el.textContent = name || "（無題）";
}

/**
 * 軽量な通知トースト表示
 * @param {string} message
 * @param {'info'|'error'|'success'} type
 */
export function showToast(message, type = "info") {
  const toast = document.createElement("div");
  toast.textContent = message;
  toast.style.cssText = `
    position: fixed;
    bottom: 20px;
    right: 20px;
    z-index: 9999;
    padding: 10px 18px;
    border-radius: 6px;
    font-family: var(--font-mono);
    font-size: 12px;
    background: ${type === "error" ? "#c53030" : type === "success" ? "#276749" : "#2c3a5a"};
    color: #fff;
    border: 1px solid ${type === "error" ? "#fc8181" : type === "success" ? "#48bb78" : "#4a90e8"};
    box-shadow: 0 4px 20px rgba(0,0,0,0.6);
    animation: fadeIn 0.2s ease;
    pointer-events: none;
  `;
  document.body.appendChild(toast);
  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transition = "opacity 0.3s";
    setTimeout(() => document.body.removeChild(toast), 300);
  }, 3000);
}
