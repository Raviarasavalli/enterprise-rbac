import { Construction } from "lucide-react";

export default function FeaturePage({
    title
}: {
    title: string;
}) {
    return (
        <section>
            <h1>{title}</h1>

            <div className="panel empty-state">
                <Construction size={36} />

                <h2>Feature ready for extension</h2>

                <p>
                    Navigation and resource permissions are configured.
                    Business-specific functionality has not been implemented.
                </p>
            </div>
        </section>
    );
}