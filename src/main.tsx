import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { SimpleScene } from "./diagnostics/SimpleScene";
import "./styles.css";

// ── WebGL preflight (runs before React) ─────────────────────────────────────

function checkWebGL(): boolean {
  try {
    if (!window.WebGLRenderingContext) return false;
    const canvas = document.createElement("canvas");
    const gl =
      canvas.getContext("webgl") ||
      canvas.getContext("experimental-webgl");
    return !!gl;
  } catch {
    return false;
  }
}

function mountWebGLFallback(root: HTMLElement) {
  root.innerHTML = `
    <div style="
      position:fixed;inset:0;display:flex;flex-direction:column;
      align-items:center;justify-content:center;
      background:#02040a;color:#cbd5e1;
      font-family:ui-sans-serif,system-ui,sans-serif;
      padding:32px;text-align:center;gap:16px;
    ">
      <p style="margin:0;font-size:1.1rem;font-weight:700;color:#f8fafc">
        WebGL недоступен в этом браузере
      </p>
      <p style="margin:0;font-size:0.85rem;color:#94a3b8;max-width:440px;line-height:1.6">
        Для просмотра 3D-сцены необходим браузер с включённым
        аппаратным ускорением.
      </p>
      <ul style="
        margin:0;padding:0;list-style:none;
        font-size:0.82rem;color:#64748b;line-height:2;
      ">
        <li>✓ Firefox — работает на большинстве устройств</li>
        <li>✓ Safari на iPhone / Mac</li>
        <li>✓ Chrome с включённым GPU (<code style="color:#94a3b8">chrome://flags/#ignore-gpu-blocklist</code>)</li>
        <li>✓ Chrome → Настройки → Система → аппаратное ускорение</li>
      </ul>
    </div>
  `;
}

// ── Global JS error display ──────────────────────────────────────────────────

function showFatalError(msg: string) {
  const el = document.createElement("div");
  el.style.cssText = [
    "position:fixed", "inset:0", "z-index:9999",
    "display:flex", "flex-direction:column",
    "align-items:center", "justify-content:center",
    "background:#020817", "color:#f87171",
    "padding:24px", "font-family:monospace",
    "font-size:13px", "text-align:center",
    "word-break:break-word", "white-space:pre-wrap",
  ].join(";");
  el.textContent = msg;
  document.body.appendChild(el);
}

window.addEventListener("error", (e) => {
  showFatalError(`JS Error: ${e.message}\n${e.filename ?? ""}:${e.lineno ?? ""}`);
});

window.addEventListener("unhandledrejection", (e) => {
  showFatalError(`Unhandled rejection:\n${String(e.reason)}`);
});

// ── Bootstrap ────────────────────────────────────────────────────────────────

const rootElement = document.getElementById("root");

if (!rootElement) {
  showFatalError("Root element #root not found");
} else if (!checkWebGL()) {
  mountWebGLFallback(rootElement);
} else {
  const path = window.location.pathname;
  const isDiag =
    path === "/diagnostics/simple-scene" ||
    path === "/diagnostics/simple-scene/";

  createRoot(rootElement).render(
    <StrictMode>
      {isDiag ? <SimpleScene /> : <App />}
    </StrictMode>,
  );
}
