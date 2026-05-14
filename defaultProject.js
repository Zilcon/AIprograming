/**
 * defaultProject.js
 * 初回起動時に投入するサンプルプロジェクト定義
 */

export const DEFAULT_PROJECT = {
  version: 1,
  name: "Counter Sample",

  main: {
    "calc.incrementCounter": {
      kind: "logic",
      needs: ["counter"],
      writes: ["counter"],
      description: "counter を 1 増やす"
    },
    "view.counterText": {
      kind: "view",
      needs: ["counter"],
      writes: [],
      description: "現在の counter を表示する"
    }
  },

  register: {
    "CLICK_PLUS_ONE": [
      "calc.incrementCounter",
      "view.counterText"
    ]
  },

  state: {
    counter: {
      type: "number",
      value: 0
    }
  },

  project: {
    "calc.incrementCounter": {
      code: `const current = Number(inputs.counter ?? 0);
return {
  writes: {
    counter: current + 1
  },
  log: "counter を +1 しました"
};`,
      lastCompiledAt: null,
      enabled: true
    },
    "view.counterText": {
      code: `return {
  display: \`現在のカウント: \${inputs.counter}\`
};`,
      lastCompiledAt: null,
      enabled: true
    }
  }
};
