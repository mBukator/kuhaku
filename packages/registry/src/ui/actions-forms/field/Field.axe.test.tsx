import { runAxe } from "#test/axe";
import { applyColorMode, COLOR_MODES } from "#test/modes";
import { describe, expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";

import { Field, Fieldset, Form } from "./index";

type FieldState = "rest" | "rejected" | "server-error" | "invalid-match" | "disabled";

const STATES = Object.keys({
    rest: true,
    rejected: true,
    "server-error": true,
    "invalid-match": true,
    disabled: true,
} satisfies Record<FieldState, true>) as FieldState[];

const ERROR_TEXT = {
    rest: null,
    rejected: "Enter your email.",
    "server-error": "This email is taken.",
    "invalid-match": "This email is taken.",
    disabled: null,
} satisfies Record<FieldState, string | null>;

async function renderInState(state: FieldState) {
    const screen = await render(
        <Form
            errors={
                state === "server-error" ? { email: "This email is taken." } : undefined
            }
        >
            <Fieldset.Root>
                <Fieldset.Legend>Account</Fieldset.Legend>
                <Field.Root
                    name="email"
                    disabled={state === "disabled"}
                    invalid={state === "invalid-match"}
                    validate={(value) => (value === "" ? "Enter your email." : null)}
                >
                    <Field.Label required>Email</Field.Label>
                    <Field.Control placeholder="you@studio.com" />
                    <Field.Message>
                        <Field.Description>We send receipts here.</Field.Description>
                        {state === "invalid-match" ? (
                            <Field.Error match>This email is taken.</Field.Error>
                        ) : (
                            <Field.Error />
                        )}
                    </Field.Message>
                </Field.Root>
            </Fieldset.Root>
            <button type="submit">Save</button>
        </Form>
    );

    if (state === "rejected") {
        await userEvent.click(screen.getByRole("button", { name: "Save", exact: true }));
    }

    const errorText = ERROR_TEXT[state];
    if (errorText !== null) {
        const error = screen.getByText(errorText).element();
        await expect.poll(() => getComputedStyle(error).opacity).toBe("1");
    }

    return screen;
}

describe.each(COLOR_MODES)("Field in %s mode", (mode) => {
    test.each(STATES)("%s has no axe violations", async (state) => {
        applyColorMode(mode);
        const screen = await renderInState(state);

        expect(await runAxe(screen.container)).toHaveNoViolations();
    });
});
