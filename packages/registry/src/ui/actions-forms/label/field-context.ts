"use client";

import { createContext, use } from "react";

export type FieldContextValue = {
    isRequired: boolean;
    setIsRequired: (isRequired: boolean) => void;
};

export const FieldContext = createContext<FieldContextValue | null>(null);

export function useFieldContext(): FieldContextValue | null {
    return use(FieldContext);
}
