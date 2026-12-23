"use client";

import { createContext, use } from "react";

export type FormContextValue = { submitAttempt: number };
export const FormContext = createContext<FormContextValue>({ submitAttempt: 0 });

export function useFormContext(): FormContextValue {
    return use(FormContext);
}
