import type { ApiProperty } from "@/lib/api-reference";
import type { ComponentType } from "react";

export type PlaygroundValue = string | boolean | number;

export type PlaygroundValues = Record<string, PlaygroundValue>;

/** A prop value the snippet and the stage take: a control value, or a flat options object. */
export type SnippetValue = PlaygroundValue | Readonly<Record<string, PlaygroundValue>>;

export type Control =
    | {
          kind: "select";
          name: string;
          options: string[];
          defaultValue: string;
      }
    | {
          /** A select whose options are CSS colors, each shown with its swatch. */
          kind: "color";
          name: string;
          options: string[];
          defaultValue: string;
      }
    | {
          kind: "range";
          name: string;
          min: number;
          max: number;
          step: number;
          defaultValue: number;
          /** A switch control this range belongs to; the range is disabled while it is off. */
          enabledBy?: string;
      }
    | {
          kind: "switch";
          name: string;
          defaultValue: boolean;
      }
    | {
          kind: "text";
          name: string;
          defaultValue: string;
          maxLengthCharacters: number;
      };

export type ControlOverrides = {
    exclude: string[];
    extras: Control[];
};

export type SnippetChildren =
    | {
          kind: "text";
          text: string;
      }
    | {
          kind: "icon";
          iconName: string;
      }
    | {
          kind: "element";
          element: SnippetElement;
      };

export type SnippetElement = {
    componentName: string;
    props: [string, SnippetValue][];
    children: SnippetChildren;
};

export type SnippetModel = SnippetElement & { imports: readonly string[] };

export type IconComponents = Readonly<Partial<Record<string, ComponentType>>>;

export type PlaygroundFrame =
    | {
          kind: "docs";
          /** The item's full-screen stage, such as `/stage/dot-grid`; absent when it has none. */
          stageHref?: string;
      }
    | {
          kind: "stage";
          /** The item's docs page, such as `/docs/components/dot-grid`, for Back to docs. */
          docsHref: string;
      };

export type PlaygroundEntryProps = {
    /** The component's public props, read on the server from its installed source. */
    properties: ApiProperty[];
    /** The props of the other exported types the entry asks for, keyed by type name. */
    relatedProperties: Readonly<Record<string, ApiProperty[]>>;
    /** Where the playground renders: inline on the docs page, or on the full-screen stage. */
    frame: PlaygroundFrame;
};
