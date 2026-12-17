"use client";

import { cn } from "@/lib/cn";
import { ArrowLeftIcon, SlidersHorizontalIcon } from "lucide-react";
import { useId, useState, useSyncExternalStore, type ReactNode } from "react";

import { ACTION_CLASS_NAME } from "./action-class-name";

/** Tailwind's `lg` breakpoint: at and above it the panel starts open. */
const WIDE_VIEWPORT_QUERY = "(min-width: 64rem)";

type StageFrameProps = {
    /** The docs page with the current settings, for Back to docs. */
    backHref: string;
    /** The controls panel the Controls button shows and hides. */
    panel: ReactNode;
    /** The live component, filling the viewport. */
    children: ReactNode;
};

function subscribeToViewport(onChange: () => void): () => void {
    const query = window.matchMedia(WIDE_VIEWPORT_QUERY);
    query.addEventListener("change", onChange);
    return () => {
        query.removeEventListener("change", onChange);
    };
}

function readIsWideViewport(): boolean {
    return window.matchMedia(WIDE_VIEWPORT_QUERY).matches;
}

function readServerIsWideViewport(): boolean {
    return true;
}

export function StageFrame({
    backHref,
    panel,
    children,
}: StageFrameProps): React.JSX.Element {
    const [openOverride, setOpenOverride] = useState<boolean | null>(null);
    const panelId = useId();
    const isWideViewport = useSyncExternalStore(
        subscribeToViewport,
        readIsWideViewport,
        readServerIsWideViewport
    );

    const isOpen = openOverride ?? isWideViewport;

    function handleToggle(): void {
        setOpenOverride(!isOpen);
    }

    return (
        <>
            {children}
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4">
                <a
                    href={backHref}
                    className={cn(ACTION_CLASS_NAME, "pointer-events-auto")}
                >
                    <ArrowLeftIcon className="size-4" />
                    Back to docs
                </a>
                <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={handleToggle}
                    className={cn(ACTION_CLASS_NAME, "pointer-events-auto")}
                >
                    <SlidersHorizontalIcon className="size-4" />
                    Controls
                </button>
            </div>
            <div
                id={panelId}
                hidden={!isOpen}
                className={cn(
                    "absolute inset-x-0 bottom-0 max-h-[40dvh] overflow-y-auto sm:inset-x-auto sm:top-16 sm:right-4 sm:bottom-auto sm:max-h-[calc(100dvh-5rem)] sm:w-96",
                    openOverride === null && "max-lg:hidden"
                )}
            >
                {panel}
            </div>
        </>
    );
}
