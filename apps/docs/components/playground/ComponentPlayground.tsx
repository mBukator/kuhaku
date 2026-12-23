import { readApiReference, type ApiProperty } from "@/lib/api-reference";
import { cache, type ComponentType } from "react";

import { ButtonPlayground } from "./entries/ButtonPlayground";
import { DotGridPlayground } from "./entries/DotGridPlayground";
import { LabelPlayground } from "./entries/LabelPlayground";
import type { PlaygroundEntryProps } from "./types";

const readCachedApiReference = cache((itemName: string, typeName?: string) =>
    readApiReference(itemName, { typeName })
);

type PlaygroundEntry = {
    entry: ComponentType<PlaygroundEntryProps>;
    /** Other exported types whose props the entry turns into controls. */
    relatedTypes: readonly string[];
    /** Whether the item has a full-screen stage at `/stage/<name>`. */
    hasStage: boolean;
};

/** One client entry per component with a playground, keyed by registry item name. */
const PLAYGROUND_ENTRIES = {
    button: { entry: ButtonPlayground, relatedTypes: [], hasStage: false },
    "dot-grid": {
        entry: DotGridPlayground,
        relatedTypes: ["DotGridDrift"],
        hasStage: true,
    },
    label: { entry: LabelPlayground, relatedTypes: [], hasStage: false },
} satisfies Record<string, PlaygroundEntry>;

/** The registry items with a full-screen stage at `/stage/<name>`. */
export const STAGE_NAMES: readonly string[] = Object.entries(PLAYGROUND_ENTRIES)
    .filter(([, { hasStage }]) => hasStage)
    .map(([name]) => name);

type PlaygroundName = keyof typeof PLAYGROUND_ENTRIES;

type ComponentPlaygroundProps = {
    /** The registry item name, such as `button`. */
    name: string;
};

/** Narrows a string to a registered playground name; `Object.hasOwn` skips inherited keys. */
function isPlaygroundName(name: string): name is PlaygroundName {
    return Object.hasOwn(PLAYGROUND_ENTRIES, name);
}

type ResolvedPlayground = Pick<
    PlaygroundEntryProps,
    "properties" | "relatedProperties"
> & {
    Entry: ComponentType<PlaygroundEntryProps>;
};

/** The entry for a registry item and the props it reads on the server. */
export function readPlaygroundProps(name: string): ResolvedPlayground {
    if (!isPlaygroundName(name)) {
        throw new Error(`${name}: no playground entry; add one to PLAYGROUND_ENTRIES`);
    }

    const { entry, relatedTypes } = PLAYGROUND_ENTRIES[name];
    const relatedProperties = Object.fromEntries(
        relatedTypes.map((typeName) => [typeName, readCachedApiReference(name, typeName)])
    );

    return { Entry: entry, properties: readCachedApiReference(name), relatedProperties };
}

/** The interactive playground for a registry item: controls, a live preview and the matching code. */
export function ComponentPlayground({
    name,
}: ComponentPlaygroundProps): React.JSX.Element {
    const { Entry, properties, relatedProperties } = readPlaygroundProps(name);
    const stageHref = STAGE_NAMES.includes(name) ? `/stage/${name}` : undefined;

    return (
        <Entry
            properties={properties}
            relatedProperties={relatedProperties}
            frame={{ kind: "docs", stageHref }}
        />
    );
}
