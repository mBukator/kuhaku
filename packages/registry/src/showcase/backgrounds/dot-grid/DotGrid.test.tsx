import { applyColorMode } from "#test/modes";
import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";

import { DotGrid } from "./DotGrid";

const GRID_LABEL = "Dot field";

/** The one dot layer inside a rendered grid. */
function getDotLayer(grid: Element): HTMLElement {
    const layer = grid.querySelector<HTMLElement>(":scope > [aria-hidden]");
    if (layer === null) throw new Error("expected a dot layer inside the grid");

    return layer;
}

/** The drift animations running on the dot layer. */
function readDrift(grid: Element): Animation[] {
    return getDotLayer(grid).getAnimations();
}

/**
 * Resolves after `count` real animation frames. motion starts an animation a frame or
 * two after it is requested, so an empty `readDrift` proves nothing until then.
 */
function waitForFrames(count: number): Promise<void> {
    return new Promise((resolve) => {
        const step = (remaining: number): void => {
            if (remaining === 0) return resolve();
            requestAnimationFrame(() => step(remaining - 1));
        };
        step(count);
    });
}

const MOTION_START_FRAMES = 6;

test("renders its children and passes div attributes through", async () => {
    const screen = await render(
        <DotGrid
            role="region"
            aria-label={GRID_LABEL}
            className="h-40"
            data-testid="grid"
        >
            <p>The space is the material.</p>
        </DotGrid>
    );
    const grid = screen.getByRole("region", { name: GRID_LABEL });

    await expect.element(grid.getByText("The space is the material.")).toBeVisible();
    expect(grid.element()).toHaveAttribute("data-testid", "grid");
    expect(grid.element().getBoundingClientRect().height).toBe(160);
});

test("hides the dots from assistive technology", async () => {
    const screen = await render(
        <DotGrid role="region" aria-label={GRID_LABEL} className="h-40">
            <p>The space is the material.</p>
        </DotGrid>
    );
    const grid = screen.getByRole("region", { name: GRID_LABEL });

    expect(getDotLayer(grid.element())).toHaveAttribute("aria-hidden", "true");
    await expect.element(grid).toHaveTextContent("The space is the material.");
});

test.each([false, true])(
    "passes pointer input through the dots when drift is %s",
    async (drift) => {
        const screen = await render(
            <DotGrid
                role="region"
                aria-label={GRID_LABEL}
                drift={drift}
                className="h-40"
            />
        );
        const grid = screen.getByRole("region", { name: GRID_LABEL }).element();
        const { left, top } = grid.getBoundingClientRect();

        expect(document.elementFromPoint(left + 8, top + 8)).toBe(grid);
    }
);

test("takes no Tab stop of its own", async () => {
    const screen = await render(
        <>
            <button type="button">Before</button>
            <DotGrid drift className="h-40">
                <button type="button">Inside</button>
            </DotGrid>
        </>
    );

    await userEvent.tab();
    await userEvent.tab();

    await expect.element(screen.getByRole("button", { name: "Inside" })).toHaveFocus();
});

test("draws 1.5px dots on a 24px grid by default", async () => {
    const screen = await render(
        <DotGrid role="region" aria-label={GRID_LABEL} className="h-40" />
    );
    const layer = getDotLayer(screen.getByRole("region", { name: GRID_LABEL }).element());
    const style = getComputedStyle(layer);

    expect(style.backgroundSize).toBe("24px 24px");
    expect(style.backgroundImage).toContain(" 0.75px");
    expect(style.backgroundImage).toContain(" 1.25px");
});

test("draws the dots at the gap and size it is given", async () => {
    const screen = await render(
        <DotGrid
            role="region"
            aria-label={GRID_LABEL}
            gap={16}
            size={3}
            className="h-40"
        />
    );
    const layer = getDotLayer(screen.getByRole("region", { name: GRID_LABEL }).element());
    const style = getComputedStyle(layer);

    expect(style.backgroundSize).toBe("16px 16px");
    expect(style.backgroundImage).toContain(" 1.5px");
    expect(style.backgroundImage).toContain(" 2px");
});

test("holds still without drift", async () => {
    const screen = await render(
        <DotGrid role="region" aria-label={GRID_LABEL} className="h-40" />
    );

    expect(readDrift(screen.getByRole("region", { name: GRID_LABEL }).element())).toEqual(
        []
    );
});

test.each([
    { drift: true, gap: 24, loopMilliseconds: 4000 },
    { drift: { speed: 12 }, gap: 12, loopMilliseconds: 1000 },
    { drift: {}, gap: 24, loopMilliseconds: 4000 },
    { drift: { speed: 0 }, gap: 24, loopMilliseconds: 24000 },
    { drift: { speed: -5 }, gap: 24, loopMilliseconds: 24000 },
    { drift: { speed: Number.NaN }, gap: 24, loopMilliseconds: 4000 },
])(
    "drifts one $gap px tile every $loopMilliseconds ms with drift $drift",
    async ({ drift, gap, loopMilliseconds }) => {
        const screen = await render(
            <DotGrid
                role="region"
                aria-label={GRID_LABEL}
                drift={drift}
                gap={gap}
                className="h-40"
            />
        );
        const grid = screen.getByRole("region", { name: GRID_LABEL }).element();

        await expect.poll(() => readDrift(grid).length).toBe(1);
        const [animation] = readDrift(grid);
        expect(animation?.effect?.getTiming()).toMatchObject({
            duration: loopMilliseconds,
            iterations: Infinity,
            easing: "linear",
        });
    }
);

test("extends the drifting layer one tile past the top and left edges", async () => {
    const screen = await render(
        <DotGrid role="region" aria-label={GRID_LABEL} drift gap={20} className="h-40" />
    );
    const grid = screen.getByRole("region", { name: GRID_LABEL }).element();
    const layer = getDotLayer(grid);
    for (const animation of readDrift(grid)) {
        animation.pause();
        animation.currentTime = 0;
    }

    const gridBox = grid.getBoundingClientRect();
    const layerBox = layer.getBoundingClientRect();

    expect(layerBox.top).toBe(gridBox.top - 20);
    expect(layerBox.left).toBe(gridBox.left - 20);
    expect(layerBox.bottom).toBe(gridBox.bottom);
    expect(layerBox.right).toBe(gridBox.right);
});

test("pauses the drift offscreen and resumes it in view", async () => {
    const screen = await render(
        <>
            <div style={{ height: "300vh" }} />
            <DotGrid role="region" aria-label={GRID_LABEL} drift className="h-40" />
        </>
    );
    const grid = screen.getByRole("region", { name: GRID_LABEL }).element();

    await expect.poll(() => readDrift(grid)[0]?.playState).toBe("paused");

    grid.scrollIntoView();

    await expect.poll(() => readDrift(grid)[0]?.playState).toBe("running");
});

test("holds still in strict mode", async () => {
    applyColorMode("strict");
    const screen = await render(
        <DotGrid role="region" aria-label={GRID_LABEL} drift className="h-40" />
    );
    const grid = screen.getByRole("region", { name: GRID_LABEL }).element();
    await waitForFrames(MOTION_START_FRAMES);

    expect(readDrift(grid)).toEqual([]);
});

test("stops drifting when strict mode turns on", async () => {
    const screen = await render(
        <DotGrid role="region" aria-label={GRID_LABEL} drift className="h-40" />
    );
    const grid = screen.getByRole("region", { name: GRID_LABEL }).element();
    await expect.poll(() => readDrift(grid).length).toBe(1);

    applyColorMode("strict");
    await waitForFrames(MOTION_START_FRAMES);

    expect(readDrift(grid)).toEqual([]);
});
