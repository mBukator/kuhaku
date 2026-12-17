import { cn } from "@/lib/cn";
import type { CSSProperties } from "react";

import { DotGridDriftLayer } from "./DotGridDriftLayer";
import type { DotGridDrift, DotGridProps } from "./types";

const DEFAULT_DRIFT_SPEED = 6;
const MIN_DRIFT_SPEED = 1;
const DOT_LAYER_CLASS_NAME = "pointer-events-none absolute inset-0 -z-10";

function resolveDriftSpeed(drift: boolean | DotGridDrift): number | undefined {
    if (drift === true) return DEFAULT_DRIFT_SPEED;
    if (drift === false) return undefined;

    const speed = drift.speed ?? DEFAULT_DRIFT_SPEED;

    return Number.isFinite(speed)
        ? Math.max(MIN_DRIFT_SPEED, speed)
        : DEFAULT_DRIFT_SPEED;
}

export function DotGrid({
    gap = 24,
    size = 1.5,
    color = "var(--border)",
    drift = false,
    className,
    children,
    ...props
}: DotGridProps): React.JSX.Element {
    const speedPixelsPerSecond = resolveDriftSpeed(drift);
    const dotRadiusPixels = size / 2;
    const tileStyle: CSSProperties = {
        backgroundImage: `radial-gradient(circle, ${color} ${dotRadiusPixels}px, transparent ${dotRadiusPixels + 0.5}px)`,
        backgroundSize: `${gap}px ${gap}px`,
    };

    return (
        <div {...props} className={cn("relative isolate overflow-hidden", className)}>
            {speedPixelsPerSecond === undefined ? (
                <div aria-hidden className={DOT_LAYER_CLASS_NAME} style={tileStyle} />
            ) : (
                <DotGridDriftLayer
                    gap={gap}
                    speedPixelsPerSecond={speedPixelsPerSecond}
                    className={DOT_LAYER_CLASS_NAME}
                    style={tileStyle}
                />
            )}
            {children}
        </div>
    );
}
