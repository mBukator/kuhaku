import { expect, type Locator, type Page } from "@playwright/test";

const HIGHLIGHT_TIMEOUT_MILLISECONDS = 15_000;

/** The playground's controls panel, on a docs page or a stage. */
export function getControls(page: Page): Locator {
    return page.getByRole("region", { name: "Customize", exact: true });
}

export function getSlider(page: Page, name: string): Locator {
    return getControls(page).getByRole("slider", { name, exact: true });
}

export function getSwitch(page: Page, name: string): Locator {
    return getControls(page).getByRole("switch", { name, exact: true });
}

/** Opens the page and waits until React owns the controls, so no input lands on inert markup. */
export async function gotoHydrated(page: Page, path: string): Promise<void> {
    await page.goto(path);
    // A stage below `lg` starts with the panel closed, which hides it from getByRole.
    const controls = page.getByRole("region", {
        name: "Customize",
        exact: true,
        includeHidden: true,
    });

    // React tags a node with `__reactFiber$…` when it hydrates it; server markup has none.
    await expect
        .poll(() =>
            controls.evaluate((node) =>
                Object.keys(node).some((key) => key.startsWith("__reactFiber"))
            )
        )
        .toBe(true);
}

/** Waits out the debounced `replaceState` until the URL carries `name=value`. */
export async function expectSetting(
    page: Page,
    name: string,
    value: string
): Promise<void> {
    await expect.poll(() => new URL(page.url()).searchParams.get(name)).toBe(value);
}

/** Opens the playground's Code tab and returns its code block. */
async function openCode(page: Page): Promise<Locator> {
    await page.getByRole("tab", { name: "Code", exact: true }).first().click();

    return page
        .getByRole("tabpanel", { name: "Code", exact: true })
        .first()
        .locator("pre");
}

export async function expectSnippet(page: Page, snippet: string): Promise<void> {
    const codeBlock = await openCode(page);

    // Until Shiki loads its theme the block is a placeholder whose lines carry no newlines.
    await expect
        .poll(() => codeBlock.textContent(), { timeout: HIGHLIGHT_TIMEOUT_MILLISECONDS })
        .toBe(snippet);
}

/**
 * Waits six animation frames. motion starts an animation a frame or two after it is
 * requested, so a count of zero right after hydration proves nothing until then.
 */
export async function waitForMotionStart(page: Page): Promise<void> {
    await page.evaluate(
        () =>
            new Promise<void>((resolve) => {
                const step = (remaining: number): void => {
                    if (remaining === 0) return resolve();
                    requestAnimationFrame(() => step(remaining - 1));
                };
                step(6);
            })
    );
}

/** How many animations run inside an element and its subtree. */
export async function countRunningAnimations(scope: Locator): Promise<number> {
    return scope.evaluate(
        (element) =>
            element
                .getAnimations({ subtree: true })
                .filter((animation) => animation.playState === "running").length
    );
}
