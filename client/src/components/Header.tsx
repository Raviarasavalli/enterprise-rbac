import { useState } from "react";
import { Menu, LogOut, RefreshCw, CircleUser } from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";
import ErrorMessage from "./ErrorMessage";

export default function Header({
    onMenu
}: {
    onMenu: () => void;
}) {
    const { context, logout, refresh } = useAuth();

    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    async function execute(action: () => Promise<void>) {
        setBusy(true);
        setError("");

        try {
            await action();
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setBusy(false);
        }
    }

    return (
        <header className="app-header">
            <button
                className="mobile-toggle"
                onClick={onMenu}
                aria-label="Open navigation"
            >
                <Menu />
            </button>

            <div className="header-title">
                Enterprise Workspace
            </div>

            <ErrorMessage message={error} />

            <div className="header-actions">
                <button
                    disabled={busy}
                    onClick={() => execute(refresh)}
                    aria-label="Refresh permissions"
                    title="Refresh permissions"
                >
                    <RefreshCw size={18} />
                </button>

                <CircleUser size={25} />

                <div className="user-info">
                    <strong>{context?.user.fullName}</strong>
                    <small>{context?.role}</small>
                </div>

                <button
                    disabled={busy}
                    onClick={() => execute(logout)}
                    aria-label="Logout"
                >
                    <LogOut size={19} />
                </button>
            </div>
        </header>
    );
}