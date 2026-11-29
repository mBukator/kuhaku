import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Parent, Root } from "mdast";

import { toBuildInputs, type BuildInputs } from "./build-dependency";
import { INSTALL_DOORS, toInstallCommand } from "./install-command";
import { readItemName } from "./read-item-name";

const ELEMENT_NAME = "InstallCommand";
const REGISTRY_DIRECTORY = join(process.cwd(), "public", "r");

function toMarkdown(itemName: string): string {
    return INSTALL_DOORS.map(
        (door) => `\`\`\`bash\n${toInstallCommand("npm", door, itemName)}\n\`\`\``
    ).join("\n\n");
}

function annotateInstallCommands(parent: Parent, inputs: BuildInputs): void {
    parent.children.forEach((child) => {
        if (child.type === "mdxJsxTextElement" && child.name === ELEMENT_NAME) {
            throw new Error(`<${ELEMENT_NAME}> must stand on its own line`);
        }
        if (child.type === "mdxJsxFlowElement" && child.name === ELEMENT_NAME) {
            const itemName = readItemName(child);
            const itemPath = join(REGISTRY_DIRECTORY, `${itemName}.json`);
            inputs.addFile(itemPath);
            if (!existsSync(itemPath)) {
                throw new Error(
                    `<${ELEMENT_NAME}>: no registry item public/r/${itemName}.json`
                );
            }
            child.data = { ...child.data, _stringify: { text: toMarkdown(itemName) } };
            return;
        }
        if ("children" in child) annotateInstallCommands(child, inputs);
    });
}

/**
 * Checks each `<InstallCommand name="button" />` against the built registry and gives the
 * processed markdown both npm commands, since the page's picker renders only on the client.
 */
export function remarkInstallCommand(): (tree: Root, file: { data: object }) => void {
    return (tree, file) => annotateInstallCommands(tree, toBuildInputs(file));
}
