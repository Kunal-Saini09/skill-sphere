import Link from "next/link";
import SecuritySettings from "../security-settings";

export default function SecuritySettingsPage() {
    return (
        <div className="bg-white text-black min-h-screen px-6 py-12">
            <div className="mx-auto max-w-3xl space-y-8">
                <div className="flex items-center justify-between gap-4">
                    <h1 className="text-3xl font-semibold">Security settings</h1>
                    <Link href="/freelancer/profile" className="rounded-xl border border-black/10 px-4 py-2 text-sm hover:bg-black hover:text-white transition-colors">
                        Back to profile
                    </Link>
                </div>

                <SecuritySettings />
            </div>
        </div>
    );
}