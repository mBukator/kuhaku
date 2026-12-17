import {
    readPlaygroundProps,
    STAGE_NAMES,
} from "@/components/playground/ComponentPlayground";
import { source } from "@/lib/source";
import type { Metadata } from "next";

export const dynamicParams = false;

export function generateStaticParams(): { name: string }[] {
    return STAGE_NAMES.map((name) => ({ name }));
}

/** The item's docs page; throws when it has none, so the build fails before Back to docs can 404. */
function readDocsPage(name: string): (typeof source)["$inferPage"] {
    const page = source.getPage(["components", name]);
    if (page === undefined) {
        throw new Error(`${name}: a stage needs a docs page at /docs/components/${name}`);
    }

    return page;
}

export default async function StagePage(
    props: PageProps<"/stage/[name]">
): Promise<React.JSX.Element> {
    const { name } = await props.params;
    const docsPage = readDocsPage(name);
    const { Entry, properties, relatedProperties } = readPlaygroundProps(name);

    return (
        <main data-stage className="relative h-dvh overflow-hidden">
            <h1 className="sr-only">{docsPage.data.title}</h1>
            <Entry
                properties={properties}
                relatedProperties={relatedProperties}
                frame={{ kind: "stage", docsHref: docsPage.url }}
            />
        </main>
    );
}

export async function generateMetadata(
    props: PageProps<"/stage/[name]">
): Promise<Metadata> {
    const { name } = await props.params;
    const docsPage = readDocsPage(name);

    return {
        title: `${docsPage.data.title} stage`,
        description: docsPage.data.description,
        robots: { index: false },
    };
}
