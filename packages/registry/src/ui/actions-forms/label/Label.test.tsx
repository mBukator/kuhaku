import { Field } from "@/components/ui/field";
import { expect, test } from "vitest";
import { render } from "vitest-browser-react";

import { Label } from "./Label";

test("outside a field, the label names its control through htmlFor", async () => {
    const screen = await render(
        <>
            <Label htmlFor="display-name">Display name</Label>
            <input id="display-name" />
        </>
    );

    await expect
        .element(screen.getByRole("textbox", { name: "Display name", exact: true }))
        .toBeVisible();
});

test("the required marker is visible but stays out of the accessible name", async () => {
    const screen = await render(
        <>
            <Label htmlFor="display-name" required>
                Display name
            </Label>
            <input id="display-name" />
        </>
    );
    const marker = screen.getByText("*", { exact: true });

    await expect.element(marker).toBeVisible();
    expect(marker.element()).toHaveAttribute("aria-hidden", "true");
    await expect
        .element(screen.getByRole("textbox", { name: "Display name", exact: true }))
        .toBeVisible();
});

test("a passed className merges with the label's own styling", async () => {
    const screen = await render(<Label className="text-lg">Display name</Label>);
    const style = getComputedStyle(screen.getByText("Display name").element());

    expect(style.fontSize).toBe("18px");
    expect(style.fontWeight).toBe("500");
});

test("inside a field, required follows the label as it changes", async () => {
    const renderField = (isRequired: boolean) => (
        <Field.Root name="email">
            <Field.Label required={isRequired}>Email</Field.Label>
            <Field.Control />
        </Field.Root>
    );
    const screen = await render(renderField(true));
    const control = screen.getByRole("textbox", { name: "Email", exact: true });

    await expect.element(control).toHaveAttribute("aria-required", "true");
    await screen.rerender(renderField(false));

    await expect.element(control).not.toHaveAttribute("aria-required");
});
