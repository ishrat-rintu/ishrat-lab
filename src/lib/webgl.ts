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
