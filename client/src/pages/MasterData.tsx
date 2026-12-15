import { Link } from "react-router-dom";
import { Layers, Menu, ShieldCheck } from "lucide-react";

import { usePermission } from "../hooks/usePermission";

export default function MasterData() {
    const { can } = usePermission();

    return (
        <section>
            <h1>Master Data</h1>
            <p>Configure application access and navigation.</p>

            <div className="dashboard-grid">
                {can("MASTER_DATA", "read") && (
                    <>
                        <Link className="stat-card" to="/master-data/profiles">
                            <Layers />
                            <h2>Profiles</h2>
                            <p>Manage reusable access profiles.</p>
                        </Link>

                        <Link className="stat-card" to="/master-data/menus">
                            <Menu />
                            <h2>Menus</h2>
                            <p>Manage navigation and hierarchy.</p>
                        </Link>
                    </>
                )}

                {can("ROLES", "read") && can("MASTER_DATA", "read") && (
                    <Link className="stat-card" to="/master-data/permissions">
                        <ShieldCheck />
                        <h2>Object Permissions</h2>
                        <p>Configure resource CRUD permissions.</p>
                    </Link>
                )}
            </div>
        </section>
    );
}