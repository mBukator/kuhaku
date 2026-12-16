import type { ComponentProps } from "react";

export type DotGridDrift = {
    /**
     * How fast the field drifts, in pixels per second. Values below 1 drift at 1, and a
     * value that is not a finite number uses the default.
     *
     * @default 6
     * @min 1
     * @max 40
     * @step 1
     */
    speed?: number;
};

export type DotGridProps = ComponentProps<"div"> & {
    /**
     * Distance between dot centers in pixels.
     *
     * @default 24
     * @min 8
     * @max 64
     * @step 1
     */
    gap?: number;
    /**
     * Diameter of each dot in pixels.
     *
     * @default 1.5
     * @min 0.5
     * @max 4
     * @step 0.5
     */
    size?: number;
    /**
     * Any CSS color for the dots. The default follows the theme's border color, so
     * the grid stays faint in both color modes. Pass `"currentColor"` to drive the
     * dots from a `text-*` class instead.
     *
     * @default "var(--border)"
     */
    color?: string;
    /**
     * Moves the field slowly and steadily, one tile per loop. `true` drifts at the
     * default speed; an object such as `{ speed: 12 }` sets the speed. The grid holds
     * still under reduced motion and strict mode, and pauses while offscreen.
     *
     * @default false
     */
    drift?: boolean | DotGridDrift;
};
