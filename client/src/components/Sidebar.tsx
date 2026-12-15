import { ShieldCheck, X } from "lucide-react";

import { useAuth } from "../hooks/useAuth";
import MenuNode from "./MenuNode";

export default function Sidebar({
    open,
    onClose
}: {
    open: boolean;
    onClose: () => void;
}) {
    const { context } = useAuth();

    return (
        <>
            {open && (
                <button
                    className="sidebar-overlay"
                    onClick={onClose}
                    aria-label="Close navigation"
                />
            )}

            <aside className={`sidebar ${open ? "open" : ""}`}>
                <div className="brand">
                    <ShieldCheck />
                    <strong>EUMS</strong>

                    <button
                        className="mobile-toggle"
                        onClick={onClose}
                        aria-label="Close navigation"
                    >
                        <X />
                    </button>
                </div>

                <div className="workspace">
                    {context?.user.clientCode} /
                    {" "}{context?.user.tenantCode}
                </div>

                <nav aria-label="Main navigation">
                    {context?.menus.map(menu => (
                        <MenuNode
                            key={menu.id}
                            menu={menu}
                            onNavigate={onClose}
                        />
                    ))}
                </nav>
            </aside>
        </>
    );
}