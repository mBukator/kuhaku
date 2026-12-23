import type { ComponentType } from "react";

import { ActionGroup } from "./button/ActionGroup";
import { AsyncSubmit } from "./button/AsyncSubmit";
import { IconOnly } from "./button/IconOnly";
import { LinkAsButton } from "./button/LinkAsButton";
import { Drift } from "./dot-grid/Drift";
import { ExternalState } from "./field/ExternalState";
import { ShippingAddress } from "./field/ShippingAddress";
import { SignUp } from "./field/SignUp";
import { Required } from "./label/Required";
import { Standalone } from "./label/Standalone";

type Demo = {
    /** The demo rendered in the Preview tab. */
    component: ComponentType;
    /** The demo's file under components/demos, shown in the Code tab. */
    sourcePath: string;
};

/** Every demo a docs page can preview, keyed by name. */
export const DEMOS = {
    "button-async-submit": {
        component: AsyncSubmit,
        sourcePath: "button/AsyncSubmit.tsx",
    },
    "button-action-group": {
        component: ActionGroup,
        sourcePath: "button/ActionGroup.tsx",
    },
    "button-icon-only": {
        component: IconOnly,
        sourcePath: "button/IconOnly.tsx",
    },
    "button-link": {
        component: LinkAsButton,
        sourcePath: "button/LinkAsButton.tsx",
    },
    "dot-grid-drift": {
        component: Drift,
        sourcePath: "dot-grid/Drift.tsx",
    },
    "field-sign-up": {
        component: SignUp,
        sourcePath: "field/SignUp.tsx",
    },
    "field-fieldset": {
        component: ShippingAddress,
        sourcePath: "field/ShippingAddress.tsx",
    },
    "field-external-state": {
        component: ExternalState,
        sourcePath: "field/ExternalState.tsx",
    },
    "label-standalone": {
        component: Standalone,
        sourcePath: "label/Standalone.tsx",
    },
    "label-required": {
        component: Required,
        sourcePath: "label/Required.tsx",
    },
} satisfies Record<string, Demo>;

export type DemoName = keyof typeof DEMOS;
