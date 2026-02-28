import React from "react";

/**
 * Eyebrow
 * Renders a single eyebrow as a rounded SVG path.
 *
 * Props:
 *   cx, cy       - center of the parent eye circle
 *   eyeRadius    - radius of the eye
 *   config       - { offsetY, angle, scale } from expression config
 *   color        - stroke color
 *   side         - "left" | "right" (for mirror transforms)
 *   transition   - CSS transition duration string
 */
export default function Eyebrow({ cx, cy, eyeRadius, config, color, side, transition }) {
  const { offsetY = -40, angle = 0, scale = 1 } = config || {};

  const browWidth = eyeRadius * 1.4 * scale;
  const browThickness = eyeRadius * 0.14;
  const browY = cy + offsetY;

  // The brow is a rounded rectangle / pill shape, rotated by angle
  // We draw it centered at (cx, browY)
  const halfW = browWidth / 2;
  const halfH = browThickness / 2;

  // Rounded rect path
  const r = halfH;
  const path = `
    M ${cx - halfW + r} ${browY - halfH}
    L ${cx + halfW - r} ${browY - halfH}
    Q ${cx + halfW} ${browY - halfH} ${cx + halfW} ${browY}
    Q ${cx + halfW} ${browY + halfH} ${cx + halfW - r} ${browY + halfH}
    L ${cx - halfW + r} ${browY + halfH}
    Q ${cx - halfW} ${browY + halfH} ${cx - halfW} ${browY}
    Q ${cx - halfW} ${browY - halfH} ${cx - halfW + r} ${browY - halfH}
    Z
  `;

  return (
    <g
      style={{
        transform: `rotate(${angle}deg)`,
        transformOrigin: `${cx}px ${browY}px`,
        transition: `transform ${transition}`,
      }}
    >
      <path
        d={path}
        fill={color}
        style={{
          transition: `d ${transition}, fill ${transition}`,
        }}
      />
    </g>
  );
}