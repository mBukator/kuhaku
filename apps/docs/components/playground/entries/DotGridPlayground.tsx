"use client";

import { DotGrid } from "@/components/ui/dot-grid";
import type { ApiProperty } from "@/lib/api-reference";
import { useMemo } from "react";

import { parseDefault, toControls } from "../control-model";
import { Playground } from "../Playground";
import type {
    ControlOverrides,
    PlaygroundEntryProps,
    PlaygroundValues,
    SnippetModel,
    SnippetValue,
} from "../types";

const DRIFT_TYPE_NAME = "DotGridDrift";
const DOT_GRID_IMPORT = 'import { DotGrid } from "@/components/ui/dot-grid";';
const DOCS_STAGE_CLASS_NAME = "grid h-64 w-full place-items-center";
const FULL_SCREEN_STAGE_CLASS_NAME = "grid h-dvh w-full place-items-center";
const STAGE_TEXT = "The space is the material.";
const STAGE_TEXT_CLASS_NAME = "relative rounded-full bg-background px-3 py-1";
/** Semantic colors only, so every choice follows the theme in both color modes. */
const COLOR_OPTIONS = [
    "var(--border)",
    "var(--ring)",
    "var(--muted-foreground)",
    "var(--foreground)",
];
const NO_OVERRIDES: ControlOverrides = { exclude: [], extras: [] };
/** Controls that fold into the one `drift` prop instead of printing as their own. */
const DRIFT_CONTROL_NAMES = new Set(["drift", "speed"]);

function findProperty(properties: ApiProperty[], name: string): ApiProperty {
    const property = properties.find((each) => each.name === name);
    if (property === undefined) throw new Error(`DotGridProps has no ${name}`);

    return property;
}

/**
 * The controls the generated ranges leave out: `color` as a choice of semantic colors,
 * and `drift` split into a switch and the ranges of its options object, live only while
 * the switch is on.
 */
function toOverrides(
    properties: ApiProperty[],
    relatedProperties: PlaygroundEntryProps["relatedProperties"]
): ControlOverrides {
    const driftProperties = relatedProperties[DRIFT_TYPE_NAME];
    if (driftProperties === undefined) {
        throw new Error(`dot-grid: the playground needs ${DRIFT_TYPE_NAME}`);
    }

    const colorDefault = parseDefault(findProperty(properties, "color"));
    if (typeof colorDefault !== "string" || !COLOR_OPTIONS.includes(colorDefault)) {
        throw new Error(`color: @default ${String(colorDefault)} is not a color option`);
    }

    const driftDefault = parseDefault(findProperty(properties, "drift"));
    if (typeof driftDefault !== "boolean") {
        throw new Error(`drift: @default ${String(driftDefault)} is not a boolean`);
    }

    return {
        exclude: [],
        extras: [
            {
                kind: "color",
                name: "color",
                options: COLOR_OPTIONS,
                defaultValue: colorDefault,
            },
            { kind: "switch", name: "drift", defaultValue: driftDefault },
            ...toControls(driftProperties, NO_OVERRIDES).map((control) =>
                control.kind === "range" ? { ...control, enabledBy: "drift" } : control
            ),
        ],
    };
}

/** `drift` as the snippet writes it: left out when off, bare at the default speed. */
function toDriftValue(
    values: PlaygroundValues,
    defaults: PlaygroundValues
): SnippetValue | undefined {
    if (values.drift !== true) return undefined;
    if (values.speed === defaults.speed || values.speed === undefined) return true;

    return { speed: values.speed };
}

/**
 * The snippet for these values on a stage of this className: a sized grid,
 * then every prop off its default.
 */
function toDotGridModel(
    values: PlaygroundValues,
    defaults: PlaygroundValues,
    className: string
): SnippetModel {
    const props: [string, SnippetValue][] = [
        ["className", className],
        ...Object.entries(values).filter(
            ([name, value]) => !DRIFT_CONTROL_NAMES.has(name) && value !== defaults[name]
        ),
    ];
    const drift = toDriftValue(values, defaults);

    return {
        componentName: "DotGrid",
        imports: [DOT_GRID_IMPORT],
        props: drift === undefined ? props : [...props, ["drift", drift]],
        children: {
            kind: "element",
            element: {
                componentName: "span",
                props: [["className", STAGE_TEXT_CLASS_NAME]],
                children: { kind: "text", text: STAGE_TEXT },
            },
        },
    };
}

export function DotGridPlayground({
    properties,
    relatedProperties,
    frame,
}: PlaygroundEntryProps): React.JSX.Element {
    const overrides = useMemo(
        () => toOverrides(properties, relatedProperties),
        [properties, relatedProperties]
    );

    const stageClassName =
        frame.kind === "stage" ? FULL_SCREEN_STAGE_CLASS_NAME : DOCS_STAGE_CLASS_NAME;

    return (
        <Playground
            component={DotGrid}
            properties={properties}
            overrides={overrides}
            toModel={(values, defaults) =>
                toDotGridModel(values, defaults, stageClassName)
            }
            frame={frame}
        />
    );
}
