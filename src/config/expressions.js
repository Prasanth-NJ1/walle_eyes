/**
 * Expression Config
 * Each expression defines the geometric properties of the eyes.
 *
 * Eye shape is controlled by eyelid "coverage":
 *   topLid: 0 = fully open, 1 = fully closed (from top)
 *   bottomLid: 0 = fully open, 1 = fully closed (from bottom)
 *
 * Pupil:
 *   scale: size multiplier (1 = normal)
 *   offsetX/Y: position offset as fraction of eye radius
 *
 * Eyebrow:
 *   offsetY: vertical distance above eye (negative = closer)
 *   angle: tilt in degrees (negative = sad inner tilt, positive = angry)
 *   scale: width multiplier
 *
 * transition: duration in ms for morphing into this expression
 */

export const expressions = {
  idle: {
    label: "Idle",
    left: {
      topLid: 0.08,
      bottomLid: 0.05,
      pupil: { scale: 1, offsetX: 0, offsetY: 0 },
      eyebrow: { offsetY: -38, angle: 0, scale: 1 },
    },
    right: {
      topLid: 0.08,
      bottomLid: 0.05,
      pupil: { scale: 1, offsetX: 0, offsetY: 0 },
      eyebrow: { offsetY: -38, angle: 0, scale: 1 },
    },
    blinkInterval: 5000, // ms between blinks
    transition: 400,
  },

  happy: {
    label: "Happy",
    left: {
      topLid: 0.35,       // squinting from top
      bottomLid: 0.22,    // cheek push from bottom
      pupil: { scale: 1.15, offsetX: 0, offsetY: -0.05 },
      eyebrow: { offsetY: -44, angle: 6, scale: 1.05 },
    },
    right: {
      topLid: 0.35,
      bottomLid: 0.22,
      pupil: { scale: 1.15, offsetX: 0, offsetY: -0.05 },
      eyebrow: { offsetY: -44, angle: -6, scale: 1.05 },
    },
    blinkInterval: 4000,
    transition: 300,
  },

  sad: {
    label: "Sad",
    left: {
      topLid: 0.28,
      bottomLid: 0.0,
      pupil: { scale: 0.9, offsetX: 0, offsetY: 0.1 },
      eyebrow: { offsetY: -30, angle: -12, scale: 0.9 },
    },
    right: {
      topLid: 0.28,
      bottomLid: 0.0,
      pupil: { scale: 0.9, offsetX: 0, offsetY: 0.1 },
      eyebrow: { offsetY: -30, angle: 12, scale: 0.9 },
    },
    blinkInterval: 7000,
    transition: 600,
  },

  angry: {
    label: "Angry",
    left: {
      topLid: 0.38,       // heavy brow crush from top
      bottomLid: 0.0,
      pupil: { scale: 0.82, offsetX: 0.05, offsetY: 0 },
      eyebrow: { offsetY: -26, angle: 14, scale: 1.1 },
    },
    right: {
      topLid: 0.38,
      bottomLid: 0.0,
      pupil: { scale: 0.82, offsetX: -0.05, offsetY: 0 },
      eyebrow: { offsetY: -26, angle: -14, scale: 1.1 },
    },
    blinkInterval: 8000,
    transition: 200,
  },

  surprised: {
    label: "Surprised",
    left: {
      topLid: 0.0,
      bottomLid: 0.0,
      pupil: { scale: 1.3, offsetX: 0, offsetY: 0 },
      eyebrow: { offsetY: -52, angle: 0, scale: 1.1 },
    },
    right: {
      topLid: 0.0,
      bottomLid: 0.0,
      pupil: { scale: 1.3, offsetX: 0, offsetY: 0 },
      eyebrow: { offsetY: -52, angle: 0, scale: 1.1 },
    },
    blinkInterval: 3000,
    transition: 150,
  },

  sleepy: {
    label: "Sleepy",
    left: {
      topLid: 0.55,
      bottomLid: 0.08,
      pupil: { scale: 0.85, offsetX: 0, offsetY: 0.12 },
      eyebrow: { offsetY: -32, angle: 0, scale: 0.85 },
    },
    right: {
      topLid: 0.55,
      bottomLid: 0.08,
      pupil: { scale: 0.85, offsetX: 0, offsetY: 0.12 },
      eyebrow: { offsetY: -32, angle: 0, scale: 0.85 },
    },
    blinkInterval: 3000,
    transition: 800,
  },

  curious: {
    label: "Curious",
    left: {
      topLid: 0.05,
      bottomLid: 0.0,
      pupil: { scale: 1.1, offsetX: 0.1, offsetY: -0.1 },
      eyebrow: { offsetY: -46, angle: -5, scale: 1 },
    },
    right: {
      topLid: 0.15,
      bottomLid: 0.0,
      pupil: { scale: 1.1, offsetX: 0.1, offsetY: -0.1 },
      eyebrow: { offsetY: -38, angle: 8, scale: 1 },
    },
    blinkInterval: 4500,
    transition: 350,
  },

  // Special: mid-blink (internal use)
  blinking: {
    label: "Blink",
    left: {
      topLid: 0.95,
      bottomLid: 0.05,
      pupil: { scale: 1, offsetX: 0, offsetY: 0 },
      eyebrow: { offsetY: -38, angle: 0, scale: 1 },
    },
    right: {
      topLid: 0.95,
      bottomLid: 0.05,
      pupil: { scale: 1, offsetX: 0, offsetY: 0 },
      eyebrow: { offsetY: -38, angle: 0, scale: 1 },
    },
    blinkInterval: 0,
    transition: 100,
  },
};

export const expressionList = Object.keys(expressions).filter(k => k !== 'blinking');