"use client";

import { useMotionSuppressed } from "@/lib/motion";
import { animate } from "motion/react";
import { useEffect, useRef, type CSSProperties } from "react";

type DotGridDriftLayerProps = {
    gap: number;
    speedPixelsPerSecond: number;
    className: string;
    style: CSSProperties;
};

export function DotGridDriftLayer({
    gap,
    speedPixelsPerSecond,
    className,
    style,
}: DotGridDriftLayerProps): React.JSX.Element {
    const layerRef = useRef<HTMLDivElement>(null);
    const isMotionSuppressed = useMotionSuppressed();

    useEffect(() => {
        const layer = layerRef.current;
        if (layer === null || isMotionSuppressed) return;

        const controls = animate(
            layer,
            { transform: ["translate(0px, 0px)", `translate(${gap}px, ${gap}px)`] },
            { duration: gap / speedPixelsPerSecond, ease: "linear", repeat: Infinity }
        );
        const observer = new IntersectionObserver((entries) => {
            if (entries.at(-1)?.isIntersecting === true) controls.play();
            else controls.pause();
        });
        observer.observe(layer);

        return () => {
            observer.disconnect();
            controls.cancel();
        };
    }, [gap, speedPixelsPerSecond, isMotionSuppressed]);

    // One tile larger up and left, so the translation never exposes an empty edge.
    const driftStyle: CSSProperties = { ...style, top: -gap, left: -gap };

    return <div ref={layerRef} aria-hidden className={className} style={driftStyle} />;
}
