import { Label } from "@/components/ui/label";

export function Standalone(): React.JSX.Element {
    return (
        <div className="flex items-center gap-2">
            <input id="changelog" type="checkbox" className="size-4 accent-primary" />
            <Label htmlFor="changelog">Email me the monthly changelog</Label>
        </div>
    );
}
