"use client";

import { cn } from "@/lib/cn";
import { Field as BaseField } from "@base-ui/react/field";
import { useLayoutEffect } from "react";

import { useFieldContext } from "./field-context";
import type { LabelProps } from "./types";

const LABEL_CLASS =
    "text-sm leading-5 font-medium text-foreground data-disabled:cursor-not-allowed data-disabled:opacity-50";
const MARKER_CLASS = "ms-0.5 text-muted-foreground";

export function Label({
    required = false,
    className,
    children,
    ...props
}: LabelProps): React.JSX.Element {
    const field = useFieldContext();
    const setIsRequired = field?.setIsRequired;

    useLayoutEffect(() => {
        if (setIsRequired === undefined) return;

        setIsRequired(required);

        return () => setIsRequired(false);
    }, [required, setIsRequired]);

    const isInField = field !== null;
    const labelClassName = cn(LABEL_CLASS, className);

    const content = (
        <>
            {children}
            {required && (
                <span aria-hidden="true" className={MARKER_CLASS}>
                    *
                </span>
            )}
        </>
    );

    if (isInField) {
        return (
            <BaseField.Label {...props} className={labelClassName}>
                {content}
            </BaseField.Label>
        );
    }

    return (
        <label {...props} className={labelClassName}>
            {content}
        </label>
    );
}
