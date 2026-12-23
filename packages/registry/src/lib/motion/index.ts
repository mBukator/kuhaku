"use client";

import type { Transition } from "motion/react";
import * as React from "react";

export { springs, springSnappy, springSoft } from "./springs";
export type { SpringToken, SpringName } from "./springs";

/** Seconds, because motion/react speaks seconds. Mirrors --motion-duration-*. */
export const duration = {
    instant: 0.05,
    fast: 0.15,
    default: 0.25,
    slow: 0.4,
    slower: 0.6,
} as const;

/** Cubic-bezier control points. Mirrors --motion-ease-*. */
export const ease = {
    out: [0.16, 1, 0.3, 1],
    inOut: [0.66, 0, 0.34, 1],
    anticipate: [0.44, -0.24, 0.28, 1],
} as const;

/** Seconds. Mirrors --motion-stagger-*. */
export const stagger = {
    tight: 0.025,
    default: 0.045,
    loose: 0.08,
} as const;

/** Seconds. Mirrors --motion-hold-tight and --motion-hold. */
export const hold = {
    tight: 0.05,
    default: 0.08,
} as const;

/** Seconds. Mirrors --motion-delay-hint. */
export const delayHint = 0.4;

/** Pixels. One rejection shake, starting and ending at rest. */
export const SHAKE_OFFSETS = [0, -4, 4, -4, 4, -4, 4, 0];

/** Seconds. The whole rejection shake, inside the 300ms law. */
export const SHAKE_SECONDS = 0.24;

const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function readMotionSuppressed(): boolean {
    return (
        window.matchMedia(REDUCED_MOTION_QUERY).matches ||
        document.documentElement.dataset.a11y === "strict" ||
        document.body.dataset.a11y === "strict"
    );
}

function subscribeToMotionSuppression(onChange: () => void): () => void {
    const query = window.matchMedia(REDUCED_MOTION_QUERY);
    query.addEventListener("change", onChange);

    const observer = new MutationObserver(onChange);
    const options = { attributes: true, attributeFilter: ["data-a11y"] };
    observer.observe(document.documentElement, options);
    observer.observe(document.body, options);

    return () => {
        query.removeEventListener("change", onChange);
        observer.disconnect();
    };
}

/** The server sees neither signal, so SSR and hydration render with motion on. */
function readServerMotionSuppressed(): boolean {
    return false;
}

/**
 * True when motion should collapse to its end state.
 *
 * Two signals, one answer: the OS reduced-motion preference, and kuhaku's
 * page-level strict accessibility mode. CSS handles both by collapsing the
 * duration tokens to zero; JavaScript-driven motion has no token to read,
 * so it reads this instead.
 *
 * @returns `false` during SSR and hydration, so markup never mismatches.
 * A component that mounts later - a check that appears on success, a spinner
 * that appears on loading - reads the real value on its first render, so its
 * entrance animation already honors suppression.
 */
export function useMotionSuppressed(): boolean {
    return React.useSyncExternalStore(
        subscribeToMotionSuppression,
        readMotionSuppressed,
        readServerMotionSuppressed
    );
}

/** Returns `transition`, or an instant cut with no delay when `suppressed`. */
export function withSuppression(transition: Transition, suppressed: boolean): Transition {
    return suppressed ? { duration: 0, delay: 0 } : transition;
}
