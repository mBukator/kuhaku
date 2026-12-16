import { DotGrid } from "@/components/ui/dot-grid";

export function Drift(): React.JSX.Element {
    return (
        <DotGrid
            drift={{ speed: 12 }}
            gap={16}
            color="var(--muted-foreground)"
            className="flex h-64 w-full items-center justify-center rounded-xl border bg-background"
        >
            <p className="relative rounded-full bg-background px-3 py-1 text-lg font-semibold">
                One tile every 1.3 seconds.
            </p>
        </DotGrid>
    );
}
