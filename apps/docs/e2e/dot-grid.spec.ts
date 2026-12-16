import { expect, test, type Locator, type Page } from "@playwright/test";

import { readApiReference } from "../lib/api-reference";
import {
    countRunningAnimations,
    expectSetting,
    expectSnippet,
    getControls,
    getSlider,
    getSwitch,
    gotoHydrated,
    waitForMotionStart,
} from "./playground";

const PAGE_PATH = "/docs/components/dot-grid";
const STAGE_PATH = "/stage/dot-grid";
const DOT_GRID_IMPORT = 'import { DotGrid } from "@/components/ui/dot-grid";';
const OPENING_TAG = '<DotGrid className="grid h-64 w-full place-items-center">';
const STAGE_TEXT = "The space is the material.";
/** The pill the stage text sits on, one indent under the grid's opening tag. */
const PILL_LINES = [
    '    <span className="relative rounded-full bg-background px-3 py-1">',
    `        ${STAGE_TEXT}`,
    "    </span>",
];
const COLOR_OPTIONS = [
    "var(--border)",
    "var(--ring)",
    "var(--muted-foreground)",
    "var(--foreground)",
];

function getStage(page: Page): Locator {
    return page.getByRole("tabpanel", { name: "Preview", exact: true }).first();
}

/** The snippet for an opening tag that fits in 90 columns; an element child always breaks. */
function toSnippet(openingTag: string): string {
    return [DOT_GRID_IMPORT, "", openingTag, ...PILL_LINES, "</DotGrid>"].join("\n");
}

function getFullScreenLink(page: Page): Locator {
    return getControls(page).getByRole("link", { name: "Open full screen", exact: true });
}

/** The link's path, settings and hash, so a check does not depend on param order. */
async function readFullScreenTarget(page: Page): Promise<{
    pathname: string;
    settings: Record<string, string>;
    hash: string;
}> {
    const href = await getFullScreenLink(page).getAttribute("href");
    const url = new URL(href ?? "", page.url());

    return {
        pathname: url.pathname,
        settings: Object.fromEntries(url.searchParams),
        hash: url.hash,
    };
}

test.describe("playground", () => {
    test("starts at the defaults", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);

        await expect(getSlider(page, "gap")).toHaveValue("24");
        await expect(getSlider(page, "size")).toHaveValue("1.5");
        await expect(getSlider(page, "speed")).toHaveValue("6");
        await expect(
            getControls(page).getByRole("combobox", { name: "color", exact: true })
        ).toHaveText("var(--border)");
        await expect(
            getControls(page).getByRole("switch", { name: "drift", exact: true })
        ).not.toBeChecked();
        await expect(getStage(page)).toContainText(STAGE_TEXT);
        await expectSnippet(page, toSnippet(OPENING_TAG));
    });

    test("each range is the one its JSDoc declares", async ({ page }) => {
        const ranges = [
            ...readApiReference("dot-grid"),
            ...readApiReference("dot-grid", { typeName: "DotGridDrift" }),
        ].flatMap((property) =>
            property.range === undefined
                ? []
                : [{ name: property.name, ...property.range }]
        );
        await page.goto(PAGE_PATH);

        expect(ranges.map(({ name }) => name)).toEqual(["gap", "size", "speed"]);
        for (const { name, min, max, step } of ranges) {
            const slider = getSlider(page, name);
            await expect(slider).toHaveAttribute("min", String(min));
            await expect(slider).toHaveAttribute("max", String(max));
            await expect(slider).toHaveAttribute("step", String(step));
        }
    });

    test("an arrow key steps a range and prints it", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);

        await getSlider(page, "size").focus();
        await page.keyboard.press("ArrowRight");

        await expect(getSlider(page, "size")).toHaveValue("2");
        await expectSetting(page, "size", "2");
        await expectSnippet(
            page,
            toSnippet(
                '<DotGrid className="grid h-64 w-full place-items-center" size={2}>'
            )
        );
    });

    test("offers exactly the semantic colors and prints a choice", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);
        const color = getControls(page).getByRole("combobox", {
            name: "color",
            exact: true,
        });

        await color.click();
        await expect(page.getByRole("option")).toHaveText(COLOR_OPTIONS);
        await page
            .getByRole("option", { name: "var(--foreground)", exact: true })
            .click();

        await expect(color).toHaveText("var(--foreground)");
        await expectSnippet(
            page,
            toSnippet(
                '<DotGrid className="grid h-64 w-full place-items-center" color="var(--foreground)">'
            )
        );
    });

    test("drift prints bare at the default speed and as an object off it", async ({
        page,
    }) => {
        await gotoHydrated(page, PAGE_PATH);

        await getControls(page)
            .getByRole("switch", { name: "drift", exact: true })
            .click();
        await expectSnippet(
            page,
            toSnippet('<DotGrid className="grid h-64 w-full place-items-center" drift>')
        );

        await getSlider(page, "speed").focus();
        await page.keyboard.press("ArrowRight");
        await expectSnippet(
            page,
            toSnippet(
                '<DotGrid className="grid h-64 w-full place-items-center" drift={{ speed: 7 }}>'
            )
        );
    });

    test("speed is live only while drift is on", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);
        const driftSwitch = getControls(page).getByRole("switch", {
            name: "drift",
            exact: true,
        });

        await expect(getSlider(page, "speed")).toBeDisabled();
        await driftSwitch.click();
        await expect(getSlider(page, "speed")).toBeEnabled();
        await driftSwitch.click();
        await expect(getSlider(page, "speed")).toBeDisabled();
    });

    test("the stage drifts only while drift is on", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);
        await expect(getStage(page)).toContainText(STAGE_TEXT);
        await waitForMotionStart(page);

        expect(await countRunningAnimations(getStage(page))).toBe(0);
        await getControls(page)
            .getByRole("switch", { name: "drift", exact: true })
            .click();
        await expect.poll(() => countRunningAnimations(getStage(page))).toBe(1);
        await getControls(page)
            .getByRole("switch", { name: "drift", exact: true })
            .click();
        await expect.poll(() => countRunningAnimations(getStage(page))).toBe(0);
    });
});

test.describe("full-screen link", () => {
    test("links to the stage at the defaults", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);

        await expect(getFullScreenLink(page)).toHaveAttribute("href", STAGE_PATH);
    });

    test("carries the current settings, not the address bar's", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);

        await getSlider(page, "size").focus();
        await page.keyboard.press("ArrowRight");

        await expect(getFullScreenLink(page)).toHaveAttribute(
            "href",
            `${STAGE_PATH}?size=2`
        );
        await expectSetting(page, "size", "2");
        await expect(getFullScreenLink(page)).toHaveAttribute(
            "href",
            `${STAGE_PATH}?size=2`
        );
    });

    test("carries only the settings the controls own", async ({ page }) => {
        await gotoHydrated(
            page,
            `${PAGE_PATH}?gap=32&color=var(--foreground)&drift=true&speed=12&from=search#tuning`
        );

        await expect
            .poll(() => readFullScreenTarget(page))
            .toEqual({
                pathname: STAGE_PATH,
                settings: {
                    gap: "32",
                    color: "var(--foreground)",
                    drift: "true",
                    speed: "12",
                },
                hash: "",
            });
    });

    test("Tab reaches the link after the page's own actions", async ({ page }) => {
        await gotoHydrated(page, `${PAGE_PATH}?drift=true`);
        const controls = getControls(page);
        const reset = controls.getByRole("button", { name: "Reset", exact: true });
        const targets = [
            reset,
            controls.getByRole("button", { name: "Copy link", exact: true }),
            getFullScreenLink(page),
            getSlider(page, "gap"),
        ];

        await expect(reset).toBeVisible();
        await controls.getByRole("heading", { name: "Customize", exact: true }).focus();

        for (const target of targets) {
            await page.keyboard.press("Tab");
            await expect(target).toBeFocused();
        }
    });
});

/** The first prop column of the table that follows a heading. */
function getTablePropNames(page: Page, heading: string): Locator {
    return page
        .getByRole("heading", { name: heading, exact: true })
        .locator("xpath=following::table[1]")
        .locator("tbody tr td:first-child");
}

test("the tuning tables list every prop DotGrid declares, in source order", async ({
    page,
}) => {
    await page.goto(PAGE_PATH);

    // `color` shares its name with a native div attribute and must still be listed.
    await expect(getTablePropNames(page, "Tuning")).toHaveText([
        "gap",
        "size",
        "color",
        "drift",
    ]);
    await expect(getTablePropNames(page, "Drift options")).toHaveText(["speed"]);
});

test.describe("URL sync", () => {
    test("a shared link applies values on the range grid", async ({ page }) => {
        await page.goto(`${PAGE_PATH}?gap=32&size=2.5&drift=true&speed=12`);

        await expect(getSlider(page, "gap")).toHaveValue("32");
        await expect(getSlider(page, "size")).toHaveValue("2.5");
        await expectSnippet(
            page,
            [
                DOT_GRID_IMPORT,
                "",
                "<DotGrid",
                '    className="grid h-64 w-full place-items-center"',
                "    gap={32}",
                "    size={2.5}",
                "    drift={{ speed: 12 }}",
                ">",
                ...PILL_LINES,
                "</DotGrid>",
            ].join("\n")
        );
    });

    test("snaps a value within float error onto the grid", async ({ page }) => {
        await page.goto(`${PAGE_PATH}?size=2.0000000001&drift=true`);

        await expectSnippet(
            page,
            toSnippet(
                '<DotGrid className="grid h-64 w-full place-items-center" size={2} drift>'
            )
        );
        await expect(getSlider(page, "size")).toHaveValue("2");
    });

    test("ignores hex and exponent notation", async ({ page }) => {
        await page.goto(`${PAGE_PATH}?gap=0x20&size=2e0&speed=1.2e1&drift=true`);

        await expectSnippet(
            page,
            toSnippet('<DotGrid className="grid h-64 w-full place-items-center" drift>')
        );
        await expect(getSlider(page, "gap")).toHaveValue("24");
        await expect(getSlider(page, "speed")).toHaveValue("6");
    });

    test("ignores values off the range, off the grid, or not offered", async ({
        page,
    }) => {
        await page.goto(`${PAGE_PATH}?gap=100&size=1.3&speed=&color=red&drift=true`);

        // The server renders the defaults; the one valid setting proves the URL was read.
        await expect(
            getControls(page).getByRole("switch", { name: "drift", exact: true })
        ).toBeChecked();
        // A range input snaps 1.3 to 1.5 on its own, so only the snippet shows what was kept.
        await expectSnippet(
            page,
            toSnippet('<DotGrid className="grid h-64 w-full place-items-center" drift>')
        );
        await expect(getSlider(page, "gap")).toHaveValue("24");
        await expect(getSlider(page, "size")).toHaveValue("1.5");
        await expect(getSlider(page, "speed")).toHaveValue("6");
        await expect(
            getControls(page).getByRole("combobox", { name: "color", exact: true })
        ).toHaveText("var(--border)");
    });

    test("drops speed once drift turns off", async ({ page }) => {
        await gotoHydrated(page, PAGE_PATH);

        await getSwitch(page, "drift").click();
        await getSlider(page, "speed").focus();
        await page.keyboard.press("ArrowRight");
        await expectSetting(page, "speed", "7");
        await getSwitch(page, "drift").click();

        await expect.poll(() => new URL(page.url()).search).toBe("");
        await expect(getFullScreenLink(page)).toHaveAttribute("href", STAGE_PATH);
        await expect(
            getControls(page).getByRole("button", { name: "Reset", exact: true })
        ).toHaveCount(0);
    });
});
