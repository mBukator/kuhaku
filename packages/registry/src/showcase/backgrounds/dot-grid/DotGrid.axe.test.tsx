import { runAxe } from "#test/axe";
import { applyColorMode, COLOR_MODES, type ColorMode } from "#test/modes";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";

import { DotGrid } from "./DotGrid";
import type { DotGridProps } from "./types";

const DRIFT_STATES = Object.entries({
    still: false,
    drifting: true,
} satisfies Record<string, DotGridProps["drift"]>);

const COLORS = Object.entries({
    border: undefined,
    "muted foreground": "currentColor",
} satisfies Record<string, DotGridProps["color"]>);

const CASES = DRIFT_STATES.flatMap(([driftName, drift]) =>
    COLORS.map(([colorName, color]) => [driftName, colorName, drift, color] as const)
);

/** Strict modes suppress the drift, so only the others have an animation to wait for. */
const IS_DRIFT_SUPPRESSED = {
    light: false,
    dark: false,
    strict: true,
    "strict-dark": true,
} satisfies Record<ColorMode, boolean>;

describe.each(COLOR_MODES)("DotGrid in %s mode", (mode) => {
    test.each(CASES)(
        "%s with %s dots has no axe violations",
        async (_driftName, _colorName, drift, color) => {
            applyColorMode(mode);
            const screen = await render(
                <DotGrid
                    drift={drift}
                    color={color}
                    className="grid h-64 place-items-center bg-background text-muted-foreground"
                >
                    <p className="relative rounded-full bg-background px-3 py-1 text-foreground">
                        The space is the material.
                    </p>
                    <button
                        type="button"
                        className="relative rounded-md bg-background px-3 py-1 text-foreground"
                    >
                        Continue
                    </button>
                </DotGrid>
            );

            if (drift && !IS_DRIFT_SUPPRESSED[mode]) {
                const dotLayer = screen.container.querySelector("[aria-hidden]");
                await expect.poll(() => dotLayer?.getAnimations().length).toBe(1);
            }

            expect(await runAxe(screen.container)).toHaveNoViolations();
        }
    );
});
