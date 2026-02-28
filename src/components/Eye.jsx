import React from "react";
import Eyebrow from "./Eyebrow";

/**
 * Eye
 * Renders one eye: sclera (white), iris, pupil, highlight, eyelids (top+bottom), eyebrow.
 *
 * The eyelid system:
 *   - A clipping rectangle masks the eye from top/bottom
 *   - topLid (0–1): how much of the eye height is covered from the top
 *   - bottomLid (0–1): how much is covered from the bottom
 *   This creates expressions without complex path math.
 *
 * Props:
 *   cx, cy         - center position
 *   radius         - eye circle radius
 *   config         - { topLid, bottomLid, pupil, eyebrow } from expression
 *   idleOffset     - { x, y } gaze wander offset (fractions of radius)
 *   side           - "left" | "right"
 *   transitionMs   - integer ms
 *   colors         - { sclera, iris, pupil, lid, eyebrow }
 */
export default function Eye({
  cx,
  cy,
  radius,
  config,
  idleOffset = { x: 0, y: 0 },
  side = "left",
  transitionMs = 400,
  colors = {},
}) {
  const {
    sclera = "#1a1a2e",
    iris = "#00d4ff",
    pupil: pupilColor = "#0a0a1a",
    lid = "#0d0d1d",
    eyebrow: browColor = "#e0e8ff",
    highlight = "rgba(255,255,255,0.85)",
    irisInner = "#0099cc",
  } = colors;

  const { topLid = 0.08, bottomLid = 0.05, pupil = {}, eyebrow: eyebrowConfig = {} } = config || {};

  const {
    scale: pupilScale = 1,
    offsetX: pupilOffX = 0,
    offsetY: pupilOffY = 0,
  } = pupil;

  const transition = `${transitionMs}ms cubic-bezier(0.4, 0, 0.2, 1)`;
  const diameter = radius * 2;

  // Pupil position: expression offset + idle gaze wander
  const totalPupilX = cx + (pupilOffX + idleOffset.x) * radius;
  const totalPupilY = cy + (pupilOffY + idleOffset.y) * radius;

  // Iris size
  const irisRadius = radius * 0.62;
  const pupilRadius = irisRadius * 0.52 * pupilScale;
  const highlightRadius = pupilRadius * 0.35;

  // Eyelid geometry — two rectangles that slide over the eye from top and bottom
  // The eye circle sits in a bounding box from (cx-r, cy-r) to (cx+r, cy+r)
  const topLidHeight = diameter * topLid;
  const bottomLidHeight = diameter * bottomLid;

  // Unique clip id per eye
  const clipId = `eye-clip-${side}`;

  return (
    <g>
      {/* ── Eyebrow ── */}
      <Eyebrow
        cx={cx}
        cy={cy}
        eyeRadius={radius}
        config={eyebrowConfig}
        color={browColor}
        side={side}
        transition={transition}
      />

      {/* ── Eye base (sclera) ── */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill={sclera}
        style={{ filter: "drop-shadow(0 0 18px rgba(0, 212, 255, 0.25))" }}
      />

      {/* ── Iris + pupil group (moves with gaze) ── */}
      <g
        style={{
          transition: `transform ${transition}`,
          transform: `translate(${(pupilOffX + idleOffset.x) * radius}px, ${(pupilOffY + idleOffset.y) * radius}px)`,
        }}
      >
        {/* Iris */}
        <circle cx={cx} cy={cy} r={irisRadius} fill={iris}>
          <animate
            attributeName="r"
            values={`${irisRadius};${irisRadius * 1.02};${irisRadius}`}
            dur="4s"
            repeatCount="indefinite"
          />
        </circle>

        {/* Iris inner ring */}
        <circle cx={cx} cy={cy} r={irisRadius * 0.72} fill={irisInner} opacity="0.6" />

        {/* Pupil */}
        <circle
          cx={cx}
          cy={cy}
          r={pupilRadius}
          fill={pupilColor}
          style={{ transition: `r ${transition}` }}
        />

        {/* Highlight (off-center for depth) */}
        <circle
          cx={cx - pupilRadius * 0.3}
          cy={cy - pupilRadius * 0.35}
          r={highlightRadius}
          fill={highlight}
          opacity="0.9"
        />
        {/* Second tiny highlight */}
        <circle
          cx={cx + pupilRadius * 0.4}
          cy={cy + pupilRadius * 0.3}
          r={highlightRadius * 0.4}
          fill={highlight}
          opacity="0.5"
        />
      </g>

      {/* ── Eyelids (slide over the top of everything) ── */}
      {/* Top lid */}
      <rect
        x={cx - radius}
        y={cy - radius}
        width={diameter}
        height={topLidHeight}
        rx={topLid > 0.5 ? radius : radius * 0.3}
        fill={lid}
        style={{
          transition: `height ${transition}, y ${transition}, rx ${transition}`,
        }}
      />

      {/* Bottom lid */}
      <rect
        x={cx - radius}
        y={cy + radius - bottomLidHeight}
        width={diameter}
        height={bottomLidHeight}
        rx={bottomLid > 0.3 ? radius * 0.5 : radius * 0.15}
        fill={lid}
        style={{
          transition: `height ${transition}, y ${transition}`,
        }}
      />

      {/* ── Eye border ring (gives definition) ── */}
      <circle
        cx={cx}
        cy={cy}
        r={radius}
        fill="none"
        stroke="rgba(0, 212, 255, 0.35)"
        strokeWidth="2"
      />
    </g>
  );
}