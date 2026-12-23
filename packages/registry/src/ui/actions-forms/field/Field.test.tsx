import { applyColorMode } from "#test/modes";
import { expect, test } from "vitest";
import { render } from "vitest-browser-react";
import { userEvent } from "vitest/browser";

import { Field, Fieldset, Form } from "./index";
import type { FormErrors, FormValues } from "./types";

const SHAKE_SAMPLE_MILLISECONDS = 400;

const EMAIL_MISSING = "Enter your email.";

const EMAIL_TAKEN = "This email is taken.";

type AccountFormOptions = {
    errors?: FormErrors;
    isDisabled?: boolean;
    isInvalid?: boolean;
    isRequired?: boolean;
    errorText?: string;
    errorMatch?: boolean;
    controlClassName?: string;
};

function nextFrame(): Promise<void> {
    return new Promise((resolve) => requestAnimationFrame(() => resolve()));
}

/** Reads an element's horizontal offset from its computed transform, in CSS pixels. */
function readOffsetX(element: Element): number {
    const transform = getComputedStyle(element).transform;
    return transform === "none" ? 0 : new DOMMatrix(transform).m41;
}

/** Samples an element's horizontal offset once per frame for a while. */
async function sampleOffsets(
    element: Element,
    durationMilliseconds: number
): Promise<number[]> {
    const offsets: number[] = [];
    const start = performance.now();
    while (performance.now() - start < durationMilliseconds) {
        offsets.push(readOffsetX(element));
        await nextFrame();
    }
    return offsets;
}

/** Samples an element's horizontal offset every frame, from before an action until a while after it resolves. */
async function sampleOffsetsAround(
    element: Element,
    action: () => Promise<void>
): Promise<number[]> {
    const offsets: number[] = [];
    let isSampling = true;
    const sampling = (async () => {
        while (isSampling) {
            offsets.push(readOffsetX(element));
            await nextFrame();
        }
    })();
    await action();
    await new Promise((resolve) => setTimeout(resolve, SHAKE_SAMPLE_MILLISECONDS));
    isSampling = false;
    await sampling;
    return offsets;
}

/** Types a value in one step, so a test can act between two animation frames. */
function setNativeValue(input: HTMLInputElement, value: string): void {
    const setter = Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value"
    )?.set;
    setter?.call(input, value);
    input.dispatchEvent(new Event("input", { bubbles: true }));
}

/** Resolves a token to the computed color it produces on the page. */
function resolveColor(token: string): string {
    const probe = document.createElement("i");
    probe.style.color = `var(${token})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
}

async function renderAccountForm(options: AccountFormOptions = {}) {
    const submissions: FormValues[] = [];
    const screen = await render(
        <Form errors={options.errors} onFormSubmit={(values) => submissions.push(values)}>
            <Fieldset.Root>
                <Fieldset.Legend>Account</Fieldset.Legend>
                <Field.Root
                    name="email"
                    disabled={options.isDisabled}
                    invalid={options.isInvalid}
                    validate={(value) => (value === "" ? EMAIL_MISSING : null)}
                >
                    <Field.Label required={options.isRequired ?? true}>Email</Field.Label>
                    <Field.Control className={options.controlClassName} />
                    <Field.Message>
                        <Field.Description>We send receipts here.</Field.Description>
                        <Field.Error match={options.errorMatch}>
                            {options.errorText}
                        </Field.Error>
                    </Field.Message>
                </Field.Root>
            </Fieldset.Root>
            <button type="submit">Save</button>
        </Form>
    );

    const control = screen.getByRole("textbox", { name: "Email", exact: true });
    const controlElement = control.element() as HTMLInputElement;
    const frame = controlElement.parentElement as HTMLElement;
    const message = screen.getByText("We send receipts here.").element()
        .parentElement as HTMLElement;
    const submitButton = screen.getByRole("button", { name: "Save", exact: true });

    return {
        screen,
        control,
        controlElement,
        frame,
        message,
        submissions,
        submit: () => userEvent.click(submitButton),
    };
}

test("a rejected submit skips onFormSubmit, shows the error and focuses the control", async () => {
    const { screen, control, controlElement, submissions, submit } =
        await renderAccountForm();

    await submit();

    await expect.element(screen.getByText(EMAIL_MISSING)).toBeVisible();
    await expect.element(control).toHaveFocus();
    expect(controlElement).toHaveAttribute("aria-invalid", "true");
    expect(submissions).toEqual([]);
});

test("an error given undefined children still shows the validation message", async () => {
    const { screen, submit } = await renderAccountForm({ errorText: undefined });

    await submit();

    await expect.element(screen.getByText(EMAIL_MISSING)).toBeVisible();
});

test("an accepted submit passes the values keyed by field name", async () => {
    const { control, submissions, submit } = await renderAccountForm();

    await userEvent.fill(control, "ada@studio.com");
    await submit();

    expect(submissions).toEqual([{ email: "ada@studio.com" }]);
});

test("fixing a rejected value clears the error and lets the next submit through", async () => {
    const { screen, control, controlElement, submissions, submit } =
        await renderAccountForm();

    await submit();
    await expect.element(screen.getByText(EMAIL_MISSING)).toBeVisible();
    await userEvent.fill(control, "ada@studio.com");

    await expect.element(screen.getByText(EMAIL_MISSING)).not.toBeInTheDocument();
    expect(controlElement).not.toHaveAttribute("aria-invalid");
    await submit();
    expect(submissions).toEqual([{ email: "ada@studio.com" }]);
});

test("a rejected submit shakes the control and returns it to rest", async () => {
    const { frame, submit } = await renderAccountForm();

    const offsets = await sampleOffsetsAround(frame, submit);

    expect(Math.max(...offsets.map(Math.abs))).toBeGreaterThan(2);
    expect(readOffsetX(frame)).toBe(0);
});

test("each rejected submit shakes again", async () => {
    const { screen, frame, submit } = await renderAccountForm();

    await submit();
    await expect.element(screen.getByText(EMAIL_MISSING)).toBeVisible();
    await sampleOffsets(frame, SHAKE_SAMPLE_MILLISECONDS);

    const offsets = await sampleOffsetsAround(frame, submit);

    expect(Math.max(...offsets.map(Math.abs))).toBeGreaterThan(2);
});

test("an accepted submit does not shake", async () => {
    const { control, frame, submit } = await renderAccountForm();
    await userEvent.fill(control, "ada@studio.com");

    const offsets = await sampleOffsetsAround(frame, submit);

    expect(offsets.every((offset) => offset === 0)).toBe(true);
});

test("a disabled invalid field neither blocks the submit nor shakes", async () => {
    const { controlElement, frame, submissions, submit } = await renderAccountForm({
        isDisabled: true,
        isInvalid: true,
    });

    expect(controlElement.hasAttribute("data-invalid")).toBe(true);
    const offsets = await sampleOffsetsAround(frame, submit);

    expect(submissions).toEqual([{}]);
    expect(offsets.every((offset) => offset === 0)).toBe(true);
});

test("a submit accepted mid-shake leaves the control at rest", async () => {
    const { screen, controlElement, frame, submissions } = await renderAccountForm();
    const formElement = screen.container.querySelector("form") as HTMLFormElement;

    formElement.requestSubmit();
    await expect
        .poll(() => Math.abs(readOffsetX(frame)), { interval: 5 })
        .toBeGreaterThan(1);
    setNativeValue(controlElement, "ada@example.com");
    await nextFrame();
    formElement.requestSubmit();
    await sampleOffsets(frame, SHAKE_SAMPLE_MILLISECONDS);

    expect(submissions).toEqual([{ email: "ada@example.com" }]);
    expect(readOffsetX(frame)).toBe(0);
});

test("strict mode rejects a submit without shaking", async () => {
    applyColorMode("strict");
    const { screen, frame, submit } = await renderAccountForm();

    const offsets = await sampleOffsetsAround(frame, submit);

    await expect.element(screen.getByText(EMAIL_MISSING)).toBeVisible();
    expect(offsets.every((offset) => offset === 0)).toBe(true);
});

test("the error takes the description's line without moving the layout", async () => {
    const { screen, message, submit } = await renderAccountForm();
    const formElement = screen.container.querySelector("form") as HTMLFormElement;
    const heightBefore = formElement.getBoundingClientRect().height;

    await submit();
    const error = screen.getByText(EMAIL_MISSING);
    await expect.poll(() => getComputedStyle(error.element()).opacity).toBe("1");

    expect(message.getBoundingClientRect().height).toBe(20);
    expect(formElement.getBoundingClientRect().height).toBe(heightBefore);
    expect(
        getComputedStyle(screen.getByText("We send receipts here.").element()).opacity
    ).toBe("0");
});

test("the message line is a polite live region that holds the error", async () => {
    const { screen, message, submit } = await renderAccountForm();

    expect(message).toHaveAttribute("aria-live", "polite");
    await submit();

    await expect.element(screen.getByText(EMAIL_MISSING)).toBeVisible();
    expect(message.contains(screen.getByText(EMAIL_MISSING).element())).toBe(true);
});

test("a required label sets aria-required and keeps its marker out of the name", async () => {
    const { controlElement } = await renderAccountForm();

    expect(controlElement).toHaveAttribute("aria-required", "true");
});

test("an optional label leaves aria-required off", async () => {
    const { controlElement } = await renderAccountForm({ isRequired: false });

    expect(controlElement).not.toHaveAttribute("aria-required");
});

test("aria-describedby names the description, and the error while it shows", async () => {
    const { screen, controlElement, submit } = await renderAccountForm();
    const description = screen.getByText("We send receipts here.").element();
    const describedBy = () => controlElement.getAttribute("aria-describedby")?.split(" ");

    expect(describedBy()).toContain(description.id);
    await submit();
    const error = screen.getByText(EMAIL_MISSING).element();

    expect(error.id).not.toBe("");
    expect(describedBy()).toContain(error.id);
});

test("a server error shows under its field and clears when the value changes", async () => {
    const { screen, control, controlElement } = await renderAccountForm({
        errors: { email: EMAIL_TAKEN },
    });

    await expect.element(screen.getByText(EMAIL_TAKEN)).toBeVisible();
    expect(controlElement).toHaveAttribute("aria-invalid", "true");
    await userEvent.fill(control, "grace@studio.com");

    await expect.element(screen.getByText(EMAIL_TAKEN)).not.toBeInTheDocument();
});

test("invalid marks the field but shows an error only with match", async () => {
    const { screen, controlElement } = await renderAccountForm({
        isInvalid: true,
        errorText: EMAIL_TAKEN,
    });

    expect(controlElement).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText(EMAIL_TAKEN).query()).toBeNull();
});

test("the description stays while the field is invalid but shows no error", async () => {
    applyColorMode("strict");
    const withoutError = await renderAccountForm({ isInvalid: true });
    const description = withoutError.screen.getByText("We send receipts here.").element();
    const readOpacity = () => getComputedStyle(description).opacity;

    expect(withoutError.controlElement.hasAttribute("data-invalid")).toBe(true);
    expect(readOpacity()).toBe("1");

    await withoutError.submit();
    await expect.element(withoutError.screen.getByText(EMAIL_MISSING)).toBeVisible();
    await expect.poll(readOpacity).toBe("0");

    await withoutError.control.fill("ada@example.com");
    await expect.poll(readOpacity).toBe("1");
});

test("an error with nothing to say leaves the description in place", async () => {
    applyColorMode("strict");
    const { screen, message } = await renderAccountForm({
        isInvalid: true,
        errorText: "",
        errorMatch: true,
    });
    const description = screen.getByText("We send receipts here.").element();

    expect(message.children).toHaveLength(2);
    expect(getComputedStyle(description).opacity).toBe("1");
});

test("the description starts its return as the error starts to leave", async () => {
    const { screen, control, message, submit } = await renderAccountForm();
    const description = screen.getByText("We send receipts here.").element();
    await submit();
    await expect.element(screen.getByText(EMAIL_MISSING)).toBeVisible();
    expect(getComputedStyle(description).transitionDelay).toBe("0s");

    const delaysWhileLeaving: string[] = [];
    const observer = new MutationObserver(() => {
        if (message.querySelector("[data-ending-style]") === null) return;
        delaysWhileLeaving.push(getComputedStyle(description).transitionDelay);
    });
    observer.observe(message, { attributes: true, subtree: true });
    await control.fill("ada@example.com");
    await expect.poll(() => message.children.length).toBe(1);
    observer.disconnect();

    expect(Number.parseFloat(delaysWhileLeaving[0] ?? "0")).toBeCloseTo(0.15);
});

test("invalid with match shows the error's own children", async () => {
    const { screen, controlElement } = await renderAccountForm({
        isInvalid: true,
        errorText: EMAIL_TAKEN,
        errorMatch: true,
    });

    await expect.element(screen.getByText(EMAIL_TAKEN)).toBeVisible();
    expect(controlElement.getAttribute("aria-describedby")?.split(" ")).toContain(
        screen.getByText(EMAIL_TAKEN).element().id
    );
});

test("a disabled field disables its control, dims its label and skips validation", async () => {
    const { screen, controlElement, submissions, submit } = await renderAccountForm({
        isDisabled: true,
    });

    expect(controlElement).toBeDisabled();
    expect(controlElement.labels?.[0]).toHaveAttribute("data-disabled");
    await submit();

    expect(screen.getByText(EMAIL_MISSING).query()).toBeNull();
    expect(submissions).toHaveLength(1);
});

test("the fieldset is a group named by its legend", async () => {
    const { screen } = await renderAccountForm();

    await expect.element(screen.getByRole("group", { name: "Account" })).toBeVisible();
});

test("the control keeps its own styling beside a passed className", async () => {
    const { controlElement } = await renderAccountForm({
        controlClassName: "text-right",
    });
    const style = getComputedStyle(controlElement);

    expect(style.textAlign).toBe("right");
    expect(controlElement.getBoundingClientRect().height).toBe(40);
    expect(style.borderTopColor).toBe(resolveColor("--input"));
});

test("the border recolors in 100ms out, 150ms on focus and 250ms when invalid", async () => {
    const { controlElement, submit } = await renderAccountForm();

    expect(getComputedStyle(controlElement).transitionDuration).toBe("0.1s");
    await userEvent.tab();
    expect(controlElement).toHaveFocus();
    expect(getComputedStyle(controlElement).transitionDuration).toBe("0.15s");
    await expect
        .poll(() => getComputedStyle(controlElement).borderTopColor)
        .toBe(resolveColor("--ring"));

    await submit();
    await expect.element(controlElement).toHaveAttribute("data-invalid");
    expect(getComputedStyle(controlElement).transitionDuration).toBe("0.25s");
});

test("keyboard focus draws the ring outside the border", async () => {
    const { frame } = await renderAccountForm();

    expect(getComputedStyle(frame, "::after").opacity).toBe("0");
    await userEvent.tab();

    await expect.poll(() => getComputedStyle(frame, "::after").opacity).toBe("1");
});

test("strict mode keeps the solid outline on a focused control", async () => {
    applyColorMode("strict");
    const { controlElement } = await renderAccountForm();

    await userEvent.tab();
    const style = getComputedStyle(controlElement);

    expect(controlElement).toHaveFocus();
    expect(style.outlineStyle).toBe("solid");
    expect(style.outlineColor).toBe(resolveColor("--ring"));
});
