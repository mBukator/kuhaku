import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";

import {
    countRunningAnimations,
    expectSetting,
    getControls,
    getSlider,
    getSwitch,
    gotoHydrated,
    waitForMotionStart,
} from "./playground";

const STAGE_PATH = "/stage/dot-grid";
const DOCS_PATH = "/docs/components/dot-grid";
const STAGE_TEXT = "The space is the material.";
const THEME_STORAGE_KEY = "theme";
const AUDIT_TIMEOUT_MILLISECONDS = 60_000;
const PHONE = { width: 375, height: 812 };
/** The shortest common phone: the panel's content outgrows its height cap here. */
const SHORT_PHONE = { width: 375, height: 667 };
const PHONE_LANDSCAPE = { width: 812, height: 375 };
const TABLET = { width: 768, height: 1024 };
const SMALL_LAPTOP = { width: 1024, height: 768 };
const DESKTOP = { width: 1280, height: 720 };
/** Below `lg` the panel starts closed, so it never opens over the stage on its own. */
const OPENS_ON_LOAD = [
    { viewport: PHONE, isOpen: false },
    { viewport: PHONE_LANDSCAPE, isOpen: false },
    { viewport: TABLET, isOpen: false },
    { viewport: SMALL_LAPTOP, isOpen: true },
    { viewport: DESKTOP, isOpen: true },
];
const COLOR_MODES = [
    { name: "light", theme: "light", isStrict: false },
    { name: "dark", theme: "dark", isStrict: false },
    { name: "strict", theme: "light", isStrict: true },
    { name: "strict-dark", theme: "dark", isStrict: true },
] as const;

type Viewport = { width: number; height: number };
type Box = { left: number; top: number; right: number; bottom: number };

function getControlsButton(page: Page): Locator {
    return page.getByRole("button", { name: "Controls", exact: true });
}

function getBackLink(page: Page): Locator {
    return page.getByRole("link", { name: "Back to docs", exact: true });
}

/** The pill the stage text sits on. */
function getStageText(page: Page): Locator {
    return page.getByRole("main").getByText(STAGE_TEXT, { exact: true });
}

/** The DotGrid root: the pill is its direct child. */
function getDotGrid(page: Page): Locator {
    return getStageText(page).locator("..");
}

/** The wrapper the Controls button shows and hides; it clips the panel to the screen. */
async function getPanelFrame(page: Page): Promise<Locator> {
    const panelId = await getControlsButton(page).getAttribute("aria-controls");

    return page.locator(`[id="${panelId ?? ""}"]`);
}

function viewportName({ width, height }: Viewport): string {
    return `${width}x${height}`;
}

async function readBox(locator: Locator): Promise<Box> {
    return locator.evaluate((element) => {
        const { left, top, right, bottom } = element.getBoundingClientRect();
        return { left, top, right, bottom };
    });
}

function isOverlapping(first: Box, second: Box): boolean {
    return (
        first.left < second.right &&
        second.left < first.right &&
        first.top < second.bottom &&
        second.top < first.bottom
    );
}

async function expectPanelClearOfStageText(page: Page): Promise<void> {
    const panel = await readBox(await getPanelFrame(page));
    const text = await readBox(getStageText(page));

    expect(isOverlapping(panel, text), `panel ${JSON.stringify(panel)}`).toBe(false);
}

async function findAccessibilityFailures(
    page: Page,
    isStrict: boolean
): Promise<string[]> {
    const results = await new AxeBuilder({ page })
        .withTags([
            "wcag2a",
            "wcag2aa",
            "wcag21a",
            "wcag21aa",
            "wcag22aa",
            ...(isStrict ? ["wcag2aaa"] : []),
        ])
        .analyze();
    // Unmeasured contrast counts as a failure, as in the registry's axe matcher.
    const unmeasured = results.incomplete.filter((result) =>
        result.id.startsWith("color-contrast")
    );

    return [...results.violations, ...unmeasured].flatMap((result) =>
        result.nodes.map(
            (node) =>
                `${result.id} ${node.target.join(" ")}: ${node.failureSummary ?? ""}`
        )
    );
}

test.describe("layout", () => {
    for (const viewport of [DESKTOP, PHONE]) {
        test(`fills the ${viewportName(viewport)} viewport without scrolling`, async ({
            page,
        }) => {
            await page.setViewportSize(viewport);
            await gotoHydrated(page, STAGE_PATH);

            // A reserved scrollbar gutter would leave a strip beside the stage.
            expect(await readBox(page.getByRole("main"))).toEqual({
                left: 0,
                top: 0,
                right: viewport.width,
                bottom: viewport.height,
            });
            expect(
                await page.evaluate(() => ({
                    width: document.documentElement.scrollWidth,
                    height: document.documentElement.scrollHeight,
                }))
            ).toEqual(viewport);
        });
    }

    test("renders no docs chrome", async ({ page }) => {
        await gotoHydrated(page, STAGE_PATH);

        await expect(page.locator("#nd-sidebar")).toHaveCount(0);
        await expect(page.getByRole("button", { name: /search/i })).toHaveCount(0);
        await expect(page.getByRole("heading", { level: 1 })).toHaveText("DotGrid");
    });
});

test.describe("controls panel", () => {
    for (const { viewport, isOpen } of OPENS_ON_LOAD) {
        test(`starts ${isOpen ? "open, clear of the stage text," : "closed"} at ${viewportName(viewport)}`, async ({
            page,
        }) => {
            await page.setViewportSize(viewport);
            await gotoHydrated(page, STAGE_PATH);

            await expect(getControlsButton(page)).toHaveAttribute(
                "aria-expanded",
                String(isOpen)
            );
            if (!isOpen) {
                await expect(getControls(page)).toBeHidden();
                return;
            }
            await expect(getControls(page)).toBeVisible();
            await expectPanelClearOfStageText(page);
        });
    }

    test("on a short phone the opened sheet stays below the stage text", async ({
        page,
    }) => {
        await page.setViewportSize(SHORT_PHONE);
        await gotoHydrated(page, STAGE_PATH);

        await getControlsButton(page).click();

        await expect(getControlsButton(page)).toHaveAttribute("aria-expanded", "true");
        await expect(getControls(page)).toBeVisible();
        await expectPanelClearOfStageText(page);
    });

    test("closing and reopening keeps the same panel mounted", async ({ page }) => {
        await gotoHydrated(page, STAGE_PATH);

        // A remounted panel would be a new node, without the mark.
        await getControls(page).evaluate((element) => {
            element.dataset.mountProbe = "kept";
        });
        await getControlsButton(page).click();
        await expect(getControls(page)).toBeHidden();
        await getControlsButton(page).click();

        await expect(getControls(page)).toHaveAttribute("data-mount-probe", "kept");
    });
});

test.describe("server markup", () => {
    test.use({ javaScriptEnabled: false });

    test("hides the panel below lg before any script runs", async ({ page }) => {
        await page.setViewportSize(PHONE_LANDSCAPE);
        await page.goto(STAGE_PATH);

        await expect(getControls(page)).toBeHidden();
    });

    test("shows the panel from lg before any script runs", async ({ page }) => {
        await page.setViewportSize(SMALL_LAPTOP);
        await page.goto(STAGE_PATH);

        await expect(getControls(page)).toBeVisible();
    });
});

test.describe("settings", () => {
    test("Open full screen carries an edit made inside the URL debounce", async ({
        page,
    }) => {
        await page.setViewportSize(DESKTOP);
        await gotoHydrated(page, DOCS_PATH);

        await getSlider(page, "size").focus();
        await page.keyboard.press("ArrowRight");
        await getControls(page)
            .getByRole("link", { name: "Open full screen", exact: true })
            .click();

        await expect(page).toHaveURL(`${STAGE_PATH}?size=2`);
        await expect(getSlider(page, "size")).toHaveValue("2");
    });

    test("Back to docs carries the stage's settings", async ({ page }) => {
        await gotoHydrated(page, STAGE_PATH);

        await getSwitch(page, "drift").click();
        await getSlider(page, "speed").focus();
        await page.keyboard.press("ArrowRight");
        await expect(getBackLink(page)).toHaveAttribute(
            "href",
            `${DOCS_PATH}?drift=true&speed=7`
        );
        await getBackLink(page).click();

        await expect(page).toHaveURL(`${DOCS_PATH}?drift=true&speed=7`);
        await expect(getSwitch(page, "drift")).toBeChecked();
        await expect(getSlider(page, "speed")).toHaveValue("7");
    });

    test("an edit on the stage reaches its own URL", async ({ page }) => {
        await gotoHydrated(page, STAGE_PATH);

        await getSlider(page, "gap").focus();
        await page.keyboard.press("ArrowRight");
        const gap = await getSlider(page, "gap").inputValue();

        expect(gap).not.toBe("24");
        await expectSetting(page, "gap", gap);
    });
});

test("the stage drifts only while drift is on", async ({ page }) => {
    await gotoHydrated(page, STAGE_PATH);
    await waitForMotionStart(page);

    expect(await countRunningAnimations(getDotGrid(page))).toBe(0);
    await getSwitch(page, "drift").click();
    await expect.poll(() => countRunningAnimations(getDotGrid(page))).toBe(1);
    await getSwitch(page, "drift").click();
    await expect.poll(() => countRunningAnimations(getDotGrid(page))).toBe(0);
});

test.describe("routes", () => {
    for (const path of ["/stage/button", "/stage/nope"]) {
        test(`${path} is not found`, async ({ request }) => {
            expect((await request.get(path)).status()).toBe(404);
        });
    }

    test("the stage asks search engines not to index it", async ({ page }) => {
        await page.goto(STAGE_PATH);

        await expect(page).toHaveTitle(/^DotGrid stage/);
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
            "content",
            /noindex/
        );
    });
});

test.describe("keyboard", () => {
    test("Tab runs Back to docs, Controls, then the controls", async ({ page }) => {
        await page.setViewportSize(DESKTOP);
        await gotoHydrated(page, STAGE_PATH);
        const targets = [
            getBackLink(page),
            getControlsButton(page),
            getSlider(page, "gap"),
            getSlider(page, "size"),
            getControls(page).getByRole("combobox", { name: "color", exact: true }),
            getSwitch(page, "drift"),
        ];

        for (const target of targets) {
            await page.keyboard.press("Tab");
            await expect(target).toBeFocused();
        }
    });

    test("Enter on Controls closes and reopens the panel", async ({ page }) => {
        await page.setViewportSize(DESKTOP);
        await gotoHydrated(page, STAGE_PATH);

        await getControlsButton(page).focus();
        await page.keyboard.press("Enter");
        await expect(getControls(page)).toBeHidden();
        await page.keyboard.press("Enter");

        await expect(getControls(page)).toBeVisible();
        await expect(getControlsButton(page)).toHaveAttribute("aria-expanded", "true");
    });
});

test.describe("accessibility", () => {
    test.describe.configure({ timeout: AUDIT_TIMEOUT_MILLISECONDS });

    for (const { name, theme, isStrict } of COLOR_MODES) {
        test(`passes axe with the panel open in ${name} mode`, async ({ page }) => {
            await page.setViewportSize(DESKTOP);
            await page.addInitScript(
                ([key, value]) => window.localStorage.setItem(key, value),
                [THEME_STORAGE_KEY, theme] as const
            );
            await gotoHydrated(page, STAGE_PATH);
            await expect(page.locator("html")).toHaveClass(new RegExp(`\\b${theme}\\b`));
            if (isStrict) {
                await page.evaluate(() => {
                    document.documentElement.dataset.a11y = "strict";
                });
            }
            await expect(getControls(page)).toBeVisible();

            expect(await findAccessibilityFailures(page, isStrict)).toEqual([]);
        });
    }
});
