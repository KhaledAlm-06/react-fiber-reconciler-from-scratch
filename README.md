# Build your own React

- **Category:** Front-end Framework / Library
- **Language:** JavaScript (zero external dependencies)
- **Built from:** [Build Your Own X](https://github.com/codecrafters-io/build-your-own-x) ([Build your own Front-end Framework / Library](https://github.com/codecrafters-io/build-your-own-x#build-your-own-front-end-framework--library))
- **Specific Guide & Repo:** [Build your own React](https://pomb.us/build-your-own-react/) by Rodrigo Pombo ([pomber/didact](https://github.com/pomber/didact))

## What I Learned

- Why React replaced recursive virtual DOM diffing with a linked-list Fiber tree (`parent`, `child`, `sibling`, `alternate`) so rendering work can pause and resume between browser frames.
- Why keeping DOM mutations out of the reconciliation pass and flushing `PLACEMENT`, `UPDATE`, and `DELETION` effects together in one `commitRoot` phase prevents half-rendered UI states.
- Why hooks (`useState`, `useEffect`) rely on consistent call order across renders, since each Fiber stores its hook state cells and queued updaters sequentially by index.

## Architecture & Core Mechanics

1. **Fiber Tree & Incremental Work Loop (`workLoop`, `performUnitOfWork`)**:
   - Breaks rendering into interruptible Fiber units connected via `parent`, `child`, `sibling`, and `alternate` links.
2. **Reconciliation & Single-Pass Atomic Commit (`reconcileChildren`, `commitRoot`, `commitWork`)**:
   - Tags Fibers with `PLACEMENT`, `UPDATE`, or `DELETION` during render without touching the DOM until `commitRoot()` applies all mutations atomically.
3. **Function Components & Hooks (`useState`, `useEffect`)**:
   - Stores hook cells per Fiber index across renders, processes functional updater queues, compares dependency arrays with `Object.is`, and executes cleanup callbacks on dependency changes or fiber deletion.

## How to Run

- **Node.js self-test**: `node main.js`
- **Test suite**: `npm test` (or `node test.js`)
- **Browser UI**: Open `index.html`.
