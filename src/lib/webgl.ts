let supported: boolean | null = null;

/** Whether this browser can create a WebGL2 context (three.js requires it). */
export function hasWebGL() {
  if (supported !== null) return supported;
  if (typeof document === "undefined") return false;
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    supported = Boolean(context);
    context?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    supported = false;
  }
  return supported;
}

/** Runs a task once the main thread is free, so 3D never delays first paint. */
export function whenIdle(task: () => void, timeout = 1200) {
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(task, { timeout });
    return () => window.cancelIdleCallback(id);
  }
  const id = window.setTimeout(task, 200);
  return () => window.clearTimeout(id);
}

let capable: boolean | null = null;

/**
 * Whether to draw the 3D space: WebGL2 on real graphics hardware, and no request
 * to save data. Asked once, as each answer costs a context.
 */
export function canRender3D() {
  if (capable !== null) return capable;
  // ?force3d skips the hardware check, for testing on software renderers.
  if (new URLSearchParams(window.location.search).has("force3d")) return (capable = hasWebGL());
  const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } };
  if (connection?.saveData) return (capable = false);
  const context = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
  context?.getExtension("WEBGL_lose_context")?.loseContext();
  return (capable = Boolean(context));
}

/** Shorter screens cannot hold the hero's pinned stage, so they get the drawing. */
export const MIN_HEIGHT_3D = 576;
