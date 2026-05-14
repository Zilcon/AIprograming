/**
 * views/stateView.js
 * 右サイドバーの state 表示
 * 現在の state を見やすく表示する
 */

import { flattenState, stringify } from "../utils.js";

/**
 * 右サイドバーの state 表示を更新する
 * @param {HTMLElement} container
 * @param {object} stateDef  { [key]: { type, value } }
 */
export function renderStateView(container, stateDef) {
  container.innerHTML = "";

  const flatState = flattenState(stateDef);
  const entries = Object.entries(flatState);

  if (entries.length === 0) {
    const empty = document.createElement("div");
    empty.className = "log-empty";
    empty.textContent = "state は空です";
    container.appendChild(empty);
    return;
  }

  for (const [key, value] of entries) {
    const row = document.createElement("div");
    row.className = "state-entry";

    const keyEl = document.createElement("span");
    keyEl.className = "state-key";
    keyEl.textContent = key;

    const valueEl = document.createElement("span");
    valueEl.className = "state-value";
    valueEl.textContent = stringify(value);
    valueEl.title = stringify(value);

    row.appendChild(keyEl);
    row.appendChild(valueEl);
    container.appendChild(row);
  }
}
