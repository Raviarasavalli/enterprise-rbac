import { useState } from "react";
import { NavLink, useLocation } from "react-router-dom";

import {
    LayoutDashboard,
    Users,
    ChartColumn,
    Settings,
    Shield,
    Database,
    FileText,
    List,
    ChevronDown,
    ChevronRight,
    Folder
} from "lucide-react";

import type { MenuItem } from "../types";

const iconMap = {
    "layout-dashboard": LayoutDashboard,
    users: Users,
    "chart-column": ChartColumn,
    "bar-chart": ChartColumn,
    settings: Settings,
    shield: Shield,
    database: Database,
    "file-text": FileText,
    list: List
};

function containsRoute(
    menu: MenuItem,
    pathname: string
): boolean {
    return (
        menu.route === pathname ||
        menu.children.some(
            child => containsRoute(child, pathname)
        )
    );
}

export default function MenuNode({
    menu,
    onNavigate
}: {
    menu: MenuItem;
    onNavigate: () => void;
}) {
    const location = useLocation();

    const [expanded, setExpanded] = useState(
        containsRoute(menu, location.pathname)
    );

    const Icon =
        iconMap[menu.icon as keyof typeof iconMap] ||
        Folder;

    const hasChildren = menu.children.length > 0;

    return (
        <div className="menu-node">
            <div className="menu-row">
                {menu.route ? (
                    <NavLink
                        to={menu.route}
                        end
                        onClick={onNavigate}
                        className={({ isActive }) =>
                            `menu-link ${isActive ? "active" : ""}`
                        }
                    >
                        <Icon size={19} />
                        <span>{menu.label}</span>
                    </NavLink>
                ) : (
                    <button
                        className="menu-link"
                        onClick={() => setExpanded(!expanded)}
                        aria-expanded={expanded}
                    >
                        <Icon size={19} />
                        <span>{menu.label}</span>
                    </button>
                )}

                {hasChildren && (
                    <button
                        className="menu-expand"
                        aria-label={`Toggle ${menu.label}`}
                        aria-expanded={expanded}
                        onClick={() => setExpanded(!expanded)}
                    >
                        {expanded
                            ? <ChevronDown size={16} />
                            : <ChevronRight size={16} />}
                    </button>
                )}
            </div>

            {hasChildren && expanded && (
                <div className="submenu">
                    {menu.children.map(child => (
                        <MenuNode
                            key={child.id}
                            menu={child}
                            onNavigate={onNavigate}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}