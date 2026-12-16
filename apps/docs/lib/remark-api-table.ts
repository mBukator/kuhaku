import type {
    InlineCode,
    Parent,
    PhrasingContent,
    Root,
    Table,
    TableCell,
    TableRow,
    Text,
} from "mdast";
import type { MdxJsxFlowElement } from "mdast-util-mdx-jsx";

import { readApiReference, type ApiProperty } from "./api-reference";
import { toBuildInputs, type BuildInputs } from "./build-dependency";
import { readItemName } from "./read-item-name";

const ELEMENT_NAME = "ApiTable";
const HEADERS = ["Prop", "Type", "Default", "Description"];
const TYPE_NAME_PATTERN = /^[A-Z][A-Za-z0-9]*$/;

/** The exported type an `<ApiTable>` names with `type`, or `undefined` for `<Name>Props`. */
function readTypeName(element: MdxJsxFlowElement): string | undefined {
    const attribute = element.attributes.find(
        (each) => each.type === "mdxJsxAttribute" && each.name === "type"
    );
    if (attribute === undefined) return undefined;
    if (
        attribute.type !== "mdxJsxAttribute" ||
        typeof attribute.value !== "string" ||
        !TYPE_NAME_PATTERN.test(attribute.value)
    ) {
        throw new Error(`<${ELEMENT_NAME}> type must be a PascalCase type name`);
    }

    return attribute.value;
}

/** Splits JSDoc text on backticks, so code spans render as code. */
function toPhrasing(text: string): (InlineCode | Text)[] {
    return text
        .split("`")
        .map((part, index): InlineCode | Text =>
            index % 2 === 1
                ? { type: "inlineCode", value: part }
                : { type: "text", value: part }
        )
        .filter((node) => node.value !== "");
}

function toCell(children: PhrasingContent[]): TableCell {
    return { type: "tableCell", children };
}

function toRow(property: ApiProperty): TableRow {
    const name: PhrasingContent[] = [{ type: "inlineCode", value: property.name }];
    return {
        type: "tableRow",
        children: [
            toCell(
                property.isOptional
                    ? name
                    : [...name, { type: "text", value: " (required)" }]
            ),
            toCell([{ type: "inlineCode", value: property.type }]),
            toCell([
                property.defaultValue === undefined
                    ? { type: "text", value: "-" }
                    : { type: "inlineCode", value: property.defaultValue },
            ]),
            toCell(toPhrasing(property.description)),
        ],
    };
}

function toTable(properties: ApiProperty[]): Table {
    const header: TableRow = {
        type: "tableRow",
        children: HEADERS.map((title) => toCell([{ type: "text", value: title }])),
    };
    return {
        type: "table",
        align: [null, null, null, null],
        children: [header, ...properties.map(toRow)],
    };
}

function replaceApiTables(parent: Parent, inputs: BuildInputs): void {
    parent.children.forEach((child, index) => {
        if (child.type === "mdxJsxTextElement" && child.name === ELEMENT_NAME) {
            throw new Error(`<${ELEMENT_NAME}> must stand on its own line`);
        }
        if (child.type === "mdxJsxFlowElement" && child.name === ELEMENT_NAME) {
            parent.children[index] = toTable(
                readApiReference(readItemName(child), {
                    typeName: readTypeName(child),
                    inputs,
                })
            );
            return;
        }
        if ("children" in child) replaceApiTables(child, inputs);
    });
}

/**
 * Expands `<ApiTable name="button" />` into a markdown table of the installed component's
 * props at compile time, so the page and its processed markdown carry the same rows.
 * `type="DotGridDrift"` lists another exported type, such as a nested options object.
 */
export function remarkApiTable(): (tree: Root, file: { data: object }) => void {
    return (tree, file) => replaceApiTables(tree, toBuildInputs(file));
}
