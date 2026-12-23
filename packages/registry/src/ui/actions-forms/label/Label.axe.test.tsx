import { runAxe } from "#test/axe";
import { applyColorMode, COLOR_MODES } from "#test/modes";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";

import { Field } from "../field";
import { Label } from "./Label";

type LabelCase = "optional" | "required" | "field-required" | "field-disabled";

const CASES = Object.keys({
    optional: true,
    required: true,
    "field-required": true,
    "field-disabled": true,
} satisfies Record<LabelCase, true>) as LabelCase[];

function renderCase(labelCase: LabelCase): React.JSX.Element {
    if (labelCase === "optional" || labelCase === "required") {
        return (
            <>
                <Label htmlFor="display-name" required={labelCase === "required"}>
                    Display name
                </Label>
                <input
                    id="display-name"
                    className="border border-input text-foreground"
                />
            </>
        );
    }

    return (
        <Field.Root name="display-name" disabled={labelCase === "field-disabled"}>
            <Field.Label required>Display name</Field.Label>
            <Field.Control />
        </Field.Root>
    );
}

describe.each(COLOR_MODES)("Label in %s mode", (mode) => {
    test.each(CASES)("%s has no axe violations", async (labelCase) => {
        applyColorMode(mode);
        const screen = await render(renderCase(labelCase));

        expect(await runAxe(screen.container)).toHaveNoViolations();
    });
});
