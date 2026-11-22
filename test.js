"use strict";

const assert = require("assert");
const {
  createElement,
  render,
  useState,
  useEffect,
  reset,
  createMockDOM,
  runSelfTests,
} = require("./main.js");

function testFiberTreePlacementAndTextRendering() {
  const mockDoc = createMockDOM();
  const container = mockDoc.createElement("div");
  reset();

  const tree = createElement(
    "section",
    { id: "app", className: "shell" },
    createElement("h1", null, "Title"),
    createElement(
      "ul",
      null,
      createElement("li", null, "one"),
      createElement("li", null, "two")
    )
  );

  render(tree, container, mockDoc);
  const html = container.toHTML();
  assert.strictEqual(
    html,
    '<div><section id="app" class="shell"><h1>Title</h1><ul><li>one</li><li>two</li></ul></section></div>'
  );
}

function testElementUpdatesPropsEventsAndTypeReplacement() {
  const mockDoc = createMockDOM();
  const container = mockDoc.createElement("div");
  reset();

  const clicks = [];
  const firstHandler = () => clicks.push("first");
  const secondHandler = () => clicks.push("second");

  render(
    createElement(
      "div",
      { id: "box", title: "initial" },
      createElement("button", { onClick: firstHandler }, "Go"),
      createElement("span", null, "keep"),
      createElement("em", null, "remove-me")
    ),
    container,
    mockDoc
  );

  const firstBox = container.childNodes[0];
  const firstBtn = firstBox.childNodes[0];
  firstBtn.dispatchEvent({ type: "click" });
  assert.deepStrictEqual(clicks, ["first"]);
  assert.strictEqual(firstBox.title, "initial");
  assert.strictEqual(firstBox.childNodes.length, 3);

  // Re-render same root type with updated props, replaced event handler, and deleted third child
  render(
    createElement(
      "div",
      { id: "box" },
      createElement("button", { onClick: secondHandler }, "Go Now"),
      createElement("span", null, "updated")
    ),
    container,
    mockDoc
  );

  const updatedBox = container.childNodes[0];
  assert.strictEqual(updatedBox, firstBox, "same-type host fiber should reuse DOM node");
  assert.strictEqual(updatedBox.title, "", "removed prop should be cleared on update");
  assert.strictEqual(updatedBox.childNodes.length, 2, "excess old sibling fiber should be deleted");
  assert.strictEqual(updatedBox.childNodes[1].childNodes[0].nodeValue, "updated");

  updatedBox.childNodes[0].dispatchEvent({ type: "click" });
  assert.deepStrictEqual(clicks, ["first", "second"], "old click listener removed, new one active");

  // Replace root element type (div -> article): old fiber deleted, new fiber placed
  render(
    createElement("article", { id: "replaced" }, createElement("p", null, "fresh")),
    container,
    mockDoc
  );

  assert.strictEqual(container.childNodes.length, 1);
  assert.strictEqual(container.childNodes[0].tagName, "article");
  assert.strictEqual(container.toHTML(), '<div><article id="replaced"><p>fresh</p></article></div>');
}

function testUseStateTransitionsAndMultipleHooks() {
  const mockDoc = createMockDOM();
  const container = mockDoc.createElement("div");
  reset();

  let initCalls = 0;
  function CounterPanel() {
    const [count, setCount] = useState(() => {
      initCalls += 1;
      return 10;
    });
    const [label, setLabel] = useState("idle");

    return createElement(
      "div",
      { id: "panel" },
      createElement("span", { id: "summary" }, `${label}:${count}`),
      createElement("button", { id: "inc", onClick: () => setCount((c) => c + 5) }, "Inc"),
      createElement("button", { id: "set-zero", onClick: () => setCount(0) }, "Reset"),
      createElement("button", { id: "rename", onClick: () => setLabel("active") }, "Rename")
    );
  }

  render(createElement(CounterPanel, null), container, mockDoc);
  assert.strictEqual(initCalls, 1, "lazy initializer should run only on mount");
  assert(container.toHTML().includes("idle:10"));

  const panel = container.childNodes[0];
  const incBtn = panel.childNodes[1];
  const zeroBtn = panel.childNodes[2];
  const renameBtn = panel.childNodes[3];

  incBtn.dispatchEvent({ type: "click" });
  assert.strictEqual(initCalls, 1, "lazy initializer must not re-run on updates");
  assert(container.toHTML().includes("idle:15"), "functional updater should increment count");

  renameBtn.dispatchEvent({ type: "click" });
  assert(container.toHTML().includes("active:15"), "second useState hook should update independently");

  zeroBtn.dispatchEvent({ type: "click" });
  assert(container.toHTML().includes("active:0"), "direct value setState should reset count");
}

function testConditionalDeletionAndEffectCleanup() {
  const mockDoc = createMockDOM();
  const container = mockDoc.createElement("div");
  reset();

  const log = [];
  function Child({ value }) {
    useEffect(() => {
      log.push("mount:" + value);
      return () => log.push("cleanup:" + value);
    }, [value]);
    return createElement("p", null, String(value));
  }

  function Wrapper() {
    const [visible, setVisible] = useState(true);
    const [value, setValue] = useState("a");
    return createElement(
      "div",
      null,
      createElement("button", { onClick: () => setValue("b") }, "Update"),
      createElement("button", { onClick: () => setVisible(false) }, "Hide"),
      visible ? createElement(Child, { value }) : null
    );
  }

  render(createElement(Wrapper, null), container, mockDoc);
  assert.deepStrictEqual(log, ["mount:a"]);

  const rootDiv = container.childNodes[0];
  rootDiv.childNodes[0].dispatchEvent({ type: "click" });
  assert.deepStrictEqual(log, ["mount:a", "cleanup:a", "mount:b"]);

  rootDiv.childNodes[1].dispatchEvent({ type: "click" });
  assert.deepStrictEqual(log, ["mount:a", "cleanup:a", "mount:b", "cleanup:b"]);
  assert.strictEqual(rootDiv.childNodes.length, 2);
}

const tests = [
  ["Fiber tree placement and text rendering", testFiberTreePlacementAndTextRendering],
  ["Element updates, props/listeners, and deletions", testElementUpdatesPropsEventsAndTypeReplacement],
  ["useState transitions and multiple hooks", testUseStateTransitionsAndMultipleHooks],
  ["Conditional deletion and useEffect cleanup", testConditionalDeletionAndEffectCleanup],
  ["Built-in runSelfTests suite", () => {
    const res = runSelfTests();
    assert(res.units > 0, "expected processed Fiber work units");
  }],
];

for (const [name, fn] of tests) {
  fn();
  console.log(`PASS: ${name}`);
}
console.log(`All ${tests.length} test suites passed.`);
