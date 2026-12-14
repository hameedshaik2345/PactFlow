"use client";

import { useEffect, useRef, useState } from "react";
import { Eraser, PenLine, Type } from "lucide-react";

interface SignaturePadProps {
  onChange: (dataUrl: string | null) => void;
  signerName?: string;
}

export function SignaturePad({ onChange, signerName = "" }: SignaturePadProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const hasInkRef = useRef(false);
  const [mode, setMode] = useState<"draw" | "type">("draw");
  const [typedText, setTypedText] = useState(signerName);

  useEffect(() => {
    if (mode !== "draw") return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.lineWidth = 2.4;
    ctx.strokeStyle = "#0f172a";
  }, [mode]);

  useEffect(() => {
    if (mode !== "type") return;
    const clean = typedText.trim();
    if (!clean) {
      onChange(null);
      return;
    }
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="110" viewBox="0 0 420 110"><text x="20" y="68" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="38" fill="#0f172a">${clean
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")}</text></svg>`;
    onChange(`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`);
  }, [mode, typedText, onChange]);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function handlePointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    drawingRef.current = true;
  }

  function handlePointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const pt = getPoint(e);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    hasInkRef.current = true;
  }

  function handlePointerUp() {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    if (hasInkRef.current && canvasRef.current) {
      onChange(canvasRef.current.toDataURL("image/png"));
    }
  }

  function clearCanvas() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    hasInkRef.current = false;
    onChange(null);
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
          <button
            type="button"
            onClick={() => {
              hasInkRef.current = false;
              onChange(null);
              setMode("draw");
            }}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              mode === "draw" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
            }`}
          >
            <PenLine className="h-3.5 w-3.5" />
            Draw
          </button>
          <button
            type="button"
            onClick={() => setMode("type")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-semibold cursor-pointer ${
              mode === "type" ? "bg-white text-slate-900 shadow-xs" : "text-slate-500"
            }`}
          >
            <Type className="h-3.5 w-3.5" />
            Type
          </button>
        </div>

        {mode === "draw" && (
          <button
            type="button"
            onClick={clearCanvas}
            className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
          >
            <Eraser className="h-3.5 w-3.5" />
            Clear
          </button>
        )}
      </div>

      {mode === "draw" ? (
        <div className="relative rounded-xl border border-dashed border-slate-300 bg-slate-50/70 overflow-hidden">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className="h-28 w-full touch-none cursor-crosshair block"
          />
          <div className="pointer-events-none absolute bottom-2 left-3 right-3 border-t border-slate-300/70 pt-1 text-[10px] text-slate-400">
            Sign above with mouse or finger
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            type="text"
            value={typedText}
            onChange={(e) => setTypedText(e.target.value)}
            placeholder="Type your full legal name..."
            className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-indigo-500 focus:outline-none"
          />
          <div className="flex h-20 items-center rounded-xl border border-slate-200 bg-slate-50 px-5">
            <span className="font-serif italic text-3xl text-slate-900">
              {typedText.trim() || "Signature preview"}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
