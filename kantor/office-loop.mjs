export function createOfficeLoop(render, requestFrame, cancelFrame) {
  const reasons = new Set();
  let frameId = null;
  let previous = null;
  let elapsed = 0;

  function schedule() {
    if (frameId !== null || reasons.size) return;
    frameId = requestFrame((now) => {
      frameId = null;
      if (reasons.size) return;
      if (previous !== null && now - previous < 32) {
        schedule();
        return;
      }
      const delta = previous === null ? 0 : Math.min(0.08, Math.max(0, (now - previous) / 1000));
      previous = now;
      elapsed += delta;
      render(now, delta, elapsed);
      schedule();
    });
  }

  function pause(reason) {
    if (!reason || reasons.has(reason)) return;
    reasons.add(reason);
    previous = null;
    if (frameId !== null) {
      cancelFrame(frameId);
      frameId = null;
    }
  }

  function resume(reason) {
    if (!reasons.delete(reason)) return;
    if (!reasons.size) {
      previous = null;
      schedule();
    }
  }

  function set(reason, active) {
    if (active) pause(reason);
    else resume(reason);
  }

  schedule();
  return {
    pause,
    resume,
    set,
    get paused() { return reasons.size > 0; },
    get reasons() { return new Set(reasons); },
    get elapsed() { return elapsed; },
  };
}
