import React, { useMemo } from "react";
import Eye from "./Eye";
import { useExpression } from "../hooks/useExpression";
import { expressionList } from "../config/expressions";

/**
 * RobotEyes
 * The main idle screen component for a landscape-mounted phone robot face.
 *
 * Design decisions for landscape phone:
 *   - Dark background (OLED-friendly, better immersion)
 *   - Two large eyes centered horizontally, slightly above center vertically
 *   - Subtle ambient glow behind each eye
 *   - Expression switcher UI (will be replaced by voice triggers later)
 *
 * Props:
 *   width, height     - override viewport size (default fills window)
 *   defaultExpression - starting expression key
 *   showDebugPanel    - show the expression picker (set false for production)
 */
export default function RobotEyes({
  width,
  height,
  defaultExpression = "idle",
  showDebugPanel = true,
}) {
  const vw = width || window.innerWidth;
  const vh = height || window.innerHeight;

  // Eye geometry — scales relative to viewport
  const eyeRadius = Math.min(vw * 0.155, vh * 0.32);
  const eyeSpacing = eyeRadius * 2.55; // gap between centers
  const centerX = vw / 2;
  const centerY = vh * 0.46;
  const leftEyeCX = centerX - eyeSpacing / 2;
  const rightEyeCX = centerX + eyeSpacing / 2;

  const { currentExpression, displayExpression, setExpression, idleOffset, expressionConfig } =
    useExpression(defaultExpression);

  const colors = useMemo(() => ({
    sclera: "#0d1117",
    iris: "#00ccff",
    irisInner: "#0088bb",
    pupil: "#050810",
    lid: "#0a0d14",
    eyebrow: "#c8e0ff",
    highlight: "rgba(255,255,255,0.9)",
  }), []);

  const transitionMs = expressionConfig?.transition || 400;

  return (
    <div
      style={{
        width: vw,
        height: vh,
        background: "#080c14",
        position: "relative",
        overflow: "hidden",
        fontFamily: "'Courier New', monospace",
      }}
    >
      {/* Ambient background glow */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          background: `
            radial-gradient(ellipse ${eyeRadius * 2.5}px ${eyeRadius * 1.8}px at ${leftEyeCX}px ${centerY}px, rgba(0, 180, 255, 0.06) 0%, transparent 70%),
            radial-gradient(ellipse ${eyeRadius * 2.5}px ${eyeRadius * 1.8}px at ${rightEyeCX}px ${centerY}px, rgba(0, 180, 255, 0.06) 0%, transparent 70%)
          `,
          pointerEvents: "none",
        }}
      />

      {/* Subtle scanline texture */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(0,0,0,0.08) 2px, rgba(0,0,0,0.08) 4px)",
          pointerEvents: "none",
          opacity: 0.4,
        }}
      />

      {/* Main SVG canvas */}
      <svg
        width={vw}
        height={vh}
        style={{ position: "absolute", top: 0, left: 0 }}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          {/* Glow filter for eyes */}
          <filter id="eye-glow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur in="SourceGraphic" stdDeviation="8" result="blur" />
            <feColorMatrix in="blur" type="matrix"
              values="0 0 0 0 0   0 0.7 1 0 0   0 0.9 1 0 0   0 0 0 0.4 0"
              result="coloredBlur"
            />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        <g filter="url(#eye-glow)">
          {/* Left eye */}
          <Eye
            cx={leftEyeCX}
            cy={centerY}
            radius={eyeRadius}
            config={expressionConfig?.left}
            idleOffset={currentExpression === "idle" ? idleOffset : { x: 0, y: 0 }}
            side="left"
            transitionMs={transitionMs}
            colors={colors}
          />

          {/* Right eye */}
          <Eye
            cx={rightEyeCX}
            cy={centerY}
            radius={eyeRadius}
            config={expressionConfig?.right}
            idleOffset={currentExpression === "idle" ? idleOffset : { x: 0, y: 0 }}
            side="right"
            transitionMs={transitionMs}
            colors={colors}
          />
        </g>

        {/* Nose bridge — subtle dot */}
        <circle
          cx={centerX}
          cy={centerY + eyeRadius * 0.15}
          r={eyeRadius * 0.04}
          fill="rgba(0,200,255,0.2)"
        />
      </svg>

      {/* Expression label — bottom center */}
      <div
        style={{
          position: "absolute",
          bottom: vh * 0.06,
          left: "50%",
          transform: "translateX(-50%)",
          color: "rgba(0,200,255,0.35)",
          fontSize: Math.max(10, vw * 0.018),
          letterSpacing: "0.25em",
          textTransform: "uppercase",
          pointerEvents: "none",
          transition: "opacity 0.5s",
        }}
      >
        {currentExpression}
      </div>

      {/* Debug expression panel */}
      {showDebugPanel && (
        <div
          style={{
            position: "absolute",
            bottom: vh * 0.02,
            left: "50%",
            transform: "translateX(-50%)",
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            justifyContent: "center",
            maxWidth: vw * 0.9,
          }}
        >
          {expressionList.map((key) => (
            <button
              key={key}
              onClick={() => setExpression(key)}
              style={{
                background: currentExpression === key
                  ? "rgba(0,200,255,0.25)"
                  : "rgba(255,255,255,0.05)",
                border: `1px solid ${currentExpression === key ? "rgba(0,200,255,0.6)" : "rgba(255,255,255,0.1)"}`,
                color: currentExpression === key ? "#00ccff" : "rgba(255,255,255,0.4)",
                padding: "5px 14px",
                borderRadius: 20,
                cursor: "pointer",
                fontSize: Math.max(10, vw * 0.015),
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                fontFamily: "inherit",
                transition: "all 0.2s",
              }}
            >
              {key}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}