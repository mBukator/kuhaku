/// <reference types="vite/client" />
import "vitest-browser-react";
import "./styles.css";

import { afterEach, expect } from "vitest";
import { commands } from "vitest/browser";

import { toHaveNoViolations } from "./axe";
import { applyColorMode } from "./modes";

declare module "vitest/browser" {
    interface BrowserCommands {
        parkPointer: () => Promise<void>;
    }
}

expect.extend({ toHaveNoViolations });

afterEach(async () => {
    applyColorMode("light");
    await commands.parkPointer();
});
