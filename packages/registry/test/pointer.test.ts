import { afterEach, expect, test } from "vitest";
import { userEvent } from "vitest/browser";

const HOVER_SETTLE_MILLISECONDS = 300;

function mountTarget(): HTMLButtonElement {
    const target = document.createElement("button");
    target.type = "button";
    target.textContent = "Target";
    target.style.cssText = "position:fixed;inset:0 auto auto 0;width:200px;height:200px";
    document.body.append(target);
    return target;
}

afterEach(() => {
    document.body.replaceChildren();
});

test("hovers a target in the top-left corner", async () => {
    const target = mountTarget();
    await userEvent.hover(target);

    expect(target.matches(":hover")).toBe(true);
});

// Reads the pointer the previous test left, so it relies on in-file test order.
test("renders the next target unhovered", async () => {
    const target = mountTarget();
    await new Promise((resolve) => setTimeout(resolve, HOVER_SETTLE_MILLISECONDS));

    expect(target.matches(":hover")).toBe(false);
});
