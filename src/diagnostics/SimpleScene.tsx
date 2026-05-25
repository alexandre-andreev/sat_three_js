import { Component, useEffect, useRef, useState, type ReactNode } from "react";
import { OrbitControls } from "@react-three/drei";
import { Canvas, useFrame } from "@react-three/fiber";
import type { Mesh } from "three";

// ── WebGL preflight ──────────────────────────────────────────────────────────

type PreflightResult =
  | { ok: true; version: string }
  | { ok: false; version: "none"; reason: string };

function runPreflight(): PreflightResult {
  try {
    if (!window.WebGLRenderingContext) {
      return { ok: false, version: "none", reason: "window.WebGLRenderingContext отсутствует" };
    }
    const c = document.createElement("canvas");
    const ctx =
      (c.getContext("webgl") as WebGLRenderingContext | null) ??
      (c.getContext("experimental-webgl") as WebGLRenderingContext | null);
    if (!ctx) {
      return { ok: false, version: "none", reason: "getContext('webgl') вернул null" };
    }
    const dbg = ctx.getExtension("WEBGL_debug_renderer_info");
    const renderer = dbg
      ? ctx.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
      : ctx.getParameter(ctx.RENDERER);
    return { ok: true, version: renderer as string };
  } catch (e) {
    return { ok: false, version: "none", reason: String(e) };
  }
}

// ── Error boundary ────────────────────────────────────────────────────────────

type EBState = { error: string | null };

class SceneEB extends Component<{ children: ReactNode }, EBState> {
  state: EBState = { error: null };

  static getDerivedStateFromError(e: unknown): EBState {
    return { error: e instanceof Error ? e.message : String(e) };
  }

  render() {
    if (this.state.error) {
      return (
        <div style={styles.overlay}>
          <b style={{ color: "#f87171" }}>ErrorBoundary:</b>
          <pre style={styles.pre}>{this.state.error}</pre>
        </div>
      );
    }
    return this.props.children;
  }
}

// ── Rotating cube (no textures, no custom GLSL) ──────────────────────────────

function RotatingCube() {
  const ref = useRef<Mesh>(null);
  useFrame((_, dt) => {
    if (!ref.current) return;
    ref.current.rotation.x += dt * 0.6;
    ref.current.rotation.y += dt * 0.9;
  });
  return (
    <mesh ref={ref}>
      <boxGeometry args={[1.4, 1.4, 1.4]} />
      <meshBasicMaterial color="#3b82f6" />
    </mesh>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function SimpleScene() {
  const preflight = runPreflight();
  const [status, setStatus] = useState("ожидание Canvas…");
  const [canvasOk, setCanvasOk] = useState(false);

  useEffect(() => {
    window.addEventListener("error", (e) => {
      setStatus(`JS Error: ${e.message} (${e.filename}:${e.lineno})`);
    });
    window.addEventListener("unhandledrejection", (e) => {
      setStatus(`Rejection: ${e.reason}`);
    });
  }, []);

  return (
    <div style={styles.root}>
      {/* Info overlay */}
      <div style={styles.info}>
        <div style={{ fontWeight: 700, marginBottom: 6 }}>
          Simple Scene — diagnostics
        </div>
        <div>
          <b>WebGL preflight:</b>{" "}
          {preflight.ok ? (
            <span style={{ color: "#4ade80" }}>OK — {preflight.version}</span>
          ) : (
            <span style={{ color: "#f87171" }}>
              FAIL — {preflight.reason}
            </span>
          )}
        </div>
        <div>
          <b>Canvas:</b>{" "}
          <span style={{ color: canvasOk ? "#4ade80" : "#fbbf24" }}>
            {canvasOk ? "onCreated ✓" : status}
          </span>
        </div>
        <div style={{ fontSize: 10, marginTop: 6, color: "#64748b", wordBreak: "break-all" }}>
          {navigator.userAgent}
        </div>
      </div>

      {/* 3-D scene or fallback */}
      {!preflight.ok ? (
        <div style={styles.overlay}>
          <p>WebGL недоступен.</p>
          <p style={{ fontSize: 13, color: "#64748b" }}>{preflight.reason}</p>
        </div>
      ) : (
        <SceneEB>
          <Canvas
            style={{ position: "absolute", inset: 0 }}
            dpr={[1, 1.25]}
            camera={{ position: [0, 0, 5], fov: 50 }}
            gl={{
              antialias: false,
              alpha: false,
              powerPreference: "default",
              failIfMajorPerformanceCaveat: false,
            }}
            onCreated={() => {
              setCanvasOk(true);
              setStatus("onCreated ✓");
            }}
          >
            <color attach="background" args={["#0f172a"]} />
            <RotatingCube />
            <OrbitControls enableDamping dampingFactor={0.1} />
          </Canvas>
        </SceneEB>
      )}

      <a href="/" style={styles.back}>← на главную</a>
    </div>
  );
}

// ── Inline styles (no CSS file dependency) ───────────────────────────────────

const styles = {
  root: {
    position: "fixed" as const,
    inset: 0,
    background: "#020817",
    fontFamily: "ui-monospace, monospace",
    fontSize: 12,
    color: "#cbd5e1",
  },
  info: {
    position: "absolute" as const,
    top: 12,
    left: 12,
    zIndex: 10,
    background: "rgba(2,8,23,0.88)",
    border: "1px solid rgba(148,163,184,0.2)",
    borderRadius: 8,
    padding: "10px 14px",
    maxWidth: "min(380px, calc(100vw - 24px))",
    lineHeight: 1.7,
  },
  overlay: {
    position: "absolute" as const,
    inset: 0,
    display: "flex",
    flexDirection: "column" as const,
    alignItems: "center",
    justifyContent: "center",
    color: "#cbd5e1",
    padding: 24,
    textAlign: "center" as const,
  },
  pre: {
    margin: "8px 0 0",
    fontSize: 11,
    textAlign: "left" as const,
    whiteSpace: "pre-wrap" as const,
    color: "#fca5a5",
  },
  back: {
    position: "absolute" as const,
    bottom: 16,
    left: 16,
    zIndex: 10,
    color: "#64748b",
    fontSize: 12,
    textDecoration: "none",
  },
} as const;
