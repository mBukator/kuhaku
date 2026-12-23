"use client";

import { Label, type LabelProps } from "@/components/ui/label";

import { Playground } from "../Playground";
import type {
    ControlOverrides,
    PlaygroundEntryProps,
    PlaygroundValues,
    SnippetModel,
} from "../types";

const TEXT_CONTROL_NAME = "text";
const DEFAULT_TEXT = "Accept the terms";
const MAX_TEXT_LENGTH_CHARACTERS = 40;
const CONTROL_ID = "terms";

const LABEL_IMPORT = 'import { Label } from "@/components/ui/label";';

const OVERRIDES: ControlOverrides = {
    exclude: [],
    extras: [
        {
            kind: "text",
            name: TEXT_CONTROL_NAME,
            defaultValue: DEFAULT_TEXT,
            maxLengthCharacters: MAX_TEXT_LENGTH_CHARACTERS,
        },
    ],
};

/** The trimmed text, or the default when empty, so the checkbox always has a name. */
function readText(values: PlaygroundValues): string {
    const text = values[TEXT_CONTROL_NAME];
    if (typeof text !== "string") return DEFAULT_TEXT;

    const trimmed = text.trim();

    return trimmed === "" ? DEFAULT_TEXT : trimmed;
}

/** The snippet for these values: the control's id, then every prop off its default. */
function toLabelModel(
    values: PlaygroundValues,
    defaults: PlaygroundValues
): SnippetModel {
    const changedProps = Object.entries(values).filter(
        ([name, value]) => name !== TEXT_CONTROL_NAME && value !== defaults[name]
    );

    return {
        componentName: "Label",
        imports: [LABEL_IMPORT],
        props: [["htmlFor", CONTROL_ID], ...changedProps],
        children: { kind: "text", text: readText(values) },
    };
}

/** The label beside the checkbox it names, so a click has something to toggle. */
function LabelStage(props: LabelProps): React.JSX.Element {
    return (
        <div className="flex items-center gap-2">
            <input
                id={CONTROL_ID}
                type="checkbox"
                required={props.required}
                className="size-4 accent-primary"
            />
            <Label {...props} />
        </div>
    );
}

export function LabelPlayground({
    properties,
    frame,
}: PlaygroundEntryProps): React.JSX.Element {
    return (
        <Playground
            component={LabelStage}
            properties={properties}
            overrides={OVERRIDES}
            toModel={toLabelModel}
            frame={frame}
        />
    );
}
