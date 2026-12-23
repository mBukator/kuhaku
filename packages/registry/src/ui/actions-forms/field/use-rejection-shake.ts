"use client";

import {
    ease,
    SHAKE_OFFSETS,
    SHAKE_SECONDS,
    useMotionSuppressed,
    withSuppression,
} from "@/lib/motion";
import { animate, type AnimationPlaybackControls } from "motion/react";
import { useEffect, useEffectEvent, type RefObject } from "react";

import { useFormContext } from "./form-context";

const REJECTED_SELECTOR = "[data-invalid]:not([data-disabled])";

/** Shakes the target once per rejected submit while it or a descendant is invalid. */
export function useRejectionShake(targetRef: RefObject<HTMLElement | null>): void {
    const { submitAttempt } = useFormContext();
    const isSuppressed = useMotionSuppressed();

    const shakeIfInvalid = useEffectEvent((): AnimationPlaybackControls | undefined => {
        const target = targetRef.current;
        if (target === null) return undefined;

        const isInvalid =
            target.matches(REJECTED_SELECTOR) ||
            target.querySelector(REJECTED_SELECTOR) !== null;
        if (!isInvalid) return undefined;

        const shake = withSuppression(
            { duration: SHAKE_SECONDS, ease: ease.inOut },
            isSuppressed
        );

        return animate(target, { x: SHAKE_OFFSETS }, shake);
    });

    useEffect(() => {
        if (submitAttempt === 0) return;

        let controls: AnimationPlaybackControls | undefined;
        const frame = requestAnimationFrame(() => {
            controls = shakeIfInvalid();
        });

        return () => {
            cancelAnimationFrame(frame);
            controls?.complete();
        };
    }, [submitAttempt]);
}
