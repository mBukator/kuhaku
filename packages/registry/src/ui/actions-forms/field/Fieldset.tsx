"use client";

import { cn } from "@/lib/cn";
import { Fieldset as BaseFieldset } from "@base-ui/react/fieldset";

import type { FieldsetLegendProps, FieldsetRootProps } from "./types";

/** Groups related fields under one legend. */
export function FieldsetRoot({
    className,
    ...props
}: FieldsetRootProps): React.JSX.Element {
    return (
        <BaseFieldset.Root
            {...props}
            className={cn("m-0 flex min-w-0 flex-col gap-6 border-0 p-0", className)}
        />
    );
}

/** Names the fieldset for sighted readers and assistive technology alike. */
export function FieldsetLegend({
    className,
    ...props
}: FieldsetLegendProps): React.JSX.Element {
    return (
        <BaseFieldset.Legend
            {...props}
            className={cn("text-base leading-6 font-medium text-foreground", className)}
        />
    );
}
