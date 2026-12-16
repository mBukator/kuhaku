import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import type { BrowserCommand } from "vitest/node";

/** Moves the mouse off the page, so no element a later test renders starts hovered. */
const parkPointer: BrowserCommand = async ({ page }) => {
    await page.mouse.move(-1, -1);
};

export default defineConfig({
    plugins: [react(), tailwindcss()],
    resolve: {
        // `@/components/ui/*` spans several folders; only tsconfig paths try each.
        tsconfigPaths: true,
        dedupe: ["react", "react-dom"],
    },
    test: {
        include: ["src/**/*.test.{ts,tsx}", "test/**/*.test.ts"],
        setupFiles: ["./test/setup.ts"],
        browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
            commands: { parkPointer },
        },
    },
});
