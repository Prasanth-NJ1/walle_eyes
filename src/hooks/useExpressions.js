import { useState, useEffect, useRef, useCallback } from "react";
import { expressions } from "../config/expressions";

/**
 * useExpression
 * Manages the active expression, blink automation, and idle micro-animations.
 *
 * Returns:
 *   currentExpression  - the expression key string
 *   eyeState           - live animated eye parameters (interpolated)
 *   setExpression(key) - trigger an expression change
 *   idleOffset         - { x, y } subtle gaze wander for idle animation
 */
export function useExpression(initialExpression = "idle") {
  const [currentExpression, setCurrentExpressionKey] = useState(initialExpression);
  const [displayExpression, setDisplayExpression] = useState(initialExpression);
  const blinkTimer = useRef(null);
  const idleWanderTimer = useRef(null);
  const [idleOffset, setIdleOffset] = useState({ x: 0, y: 0 });
  const prevExpressionRef = useRef(initialExpression);

  // Schedule the next blink
  const scheduleNextBlink = useCallback((expressionKey) => {
    if (blinkTimer.current) clearTimeout(blinkTimer.current);
    const expr = expressions[expressionKey];
    if (!expr || expr.blinkInterval === 0) return;

    // Add some randomness so it doesn't feel mechanical
    const jitter = (Math.random() - 0.5) * 1500;
    const delay = expr.blinkInterval + jitter;

    blinkTimer.current = setTimeout(() => {
      // Blink: go to blinking state briefly, then return
      setDisplayExpression("blinking");
      setTimeout(() => {
        setDisplayExpression(expressionKey);
        scheduleNextBlink(expressionKey);
      }, 180); // blink duration
    }, delay);
  }, []);

  // Trigger expression change
  const setExpression = useCallback((key) => {
    if (!expressions[key]) return;
    prevExpressionRef.current = currentExpression;
    setCurrentExpressionKey(key);
    setDisplayExpression(key);
    scheduleNextBlink(key);
  }, [currentExpression, scheduleNextBlink]);

  // Start blink schedule on mount
  useEffect(() => {
    scheduleNextBlink(currentExpression);
    return () => {
      if (blinkTimer.current) clearTimeout(blinkTimer.current);
    };
  }, []);

  // Idle gaze wander — only when in idle expression
  useEffect(() => {
    if (currentExpression !== "idle") {
      setIdleOffset({ x: 0, y: 0 });
      if (idleWanderTimer.current) clearInterval(idleWanderTimer.current);
      return;
    }

    const wander = () => {
      // Small random gaze shift
      const x = (Math.random() - 0.5) * 0.18;
      const y = (Math.random() - 0.5) * 0.1;
      setIdleOffset({ x, y });
    };

    idleWanderTimer.current = setInterval(wander, 2800 + Math.random() * 1500);
    return () => clearInterval(idleWanderTimer.current);
  }, [currentExpression]);

  return {
    currentExpression,
    displayExpression,
    setExpression,
    idleOffset,
    expressionConfig: expressions[displayExpression] || expressions.idle,
  };
}