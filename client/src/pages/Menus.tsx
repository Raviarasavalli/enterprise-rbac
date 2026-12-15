import { useState, useCallback } from "react";
import type { FormEvent } from "react";

import { rbacService } from "../services/rbac.service";
import type { MenuInput } from "../services/rbac.service";

import { getData } from "../services/api";
import type { CatalogMenu } from "../types";

import { useResource } from "../hooks/useResource";
import { usePermission } from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";

import { getErrorMessage } from "../utils/errors";
import ErrorMessage from "../components/ErrorMessage";
import Loading from "../components/Loading";

const initialMenu: MenuInput = {
    label: "",
    route: null,
    icon: null,
    parentId: null,
    displayOrder: 0
};

export default function Menus() {
    const { can, isCatalogAdmin } = usePermission();
    const { refresh } = useAuth();

    const menus = useResource(rbacService.menus);
    const profiles = useResource(rbacService.profiles);

    const [code, setCode] = useState("");
    const [form, setForm] = useState<MenuInput>(initialMenu);
    const [editId, setEditId] = useState("");

    const [profileId, setProfileId] = useState("");
    const [menuId, setMenuId] = useState("");

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const loadAssigned = useCallback(
        () => profileId
            ? getData<CatalogMenu[]>(`/profiles/${profileId}/menus`)
            : Promise.resolve([]),
        [profileId]
    );

    const assigned = useResource(loadAssigned);

    function edit(menu: CatalogMenu) {
        setEditId(menu.id);
        setForm({
            label: menu.label,
            route: menu.route,
            icon: menu.icon,
            parentId: menu.parent_id,
            displayOrder: menu.display_order
        });
    }

    async function execute(action: () => Promise<unknown>) {
        setBusy(true);
        setError("");

        try {
            await action();
            menus.reload();
            assigned.reload();
            await refresh();
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setBusy(false);
        }
    }

    function save(event: FormEvent) {
        event.preventDefault();

        void execute(async () => {
            if (editId) {
                await rbacService.updateMenu(editId, form);
            } else {
                await rbacService.createMenu({ ...form, code });
            }

            setForm(initialMenu);
            setCode("");
            setEditId("");
        });
    }

    return (
        <section>
            <h1>Menu Management</h1>

            <ErrorMessage message={
                error || menus.error || profiles.error || assigned.error
            } />

            {isCatalogAdmin &&
                ((editId && can("MASTER_DATA", "update")) ||
                (!editId && can("MASTER_DATA", "create"))) && (
                <form className="panel form-grid" onSubmit={save}>
                    <h2>{editId ? "Edit menu" : "Create menu"}</h2>

                    {!editId && (
                        <label>
                            Menu code
                            <input
                                value={code}
                                onChange={e => setCode(e.target.value)}
                                required
                            />
                        </label>
                    )}

                    <label>
                        Label
                        <input
                            value={form.label}
                            onChange={e => setForm({
                                ...form,
                                label: e.target.value
                            })}
                            required
                        />
                    </label>

                    <label>
                        Route
                        <input
                            placeholder="/users/list"
                            value={form.route || ""}
                            onChange={e => setForm({
                                ...form,
                                route: e.target.value || null
                            })}
                        />
                    </label>

                    <label>
                        Icon
                        <input
                            placeholder="users"
                            value={form.icon || ""}
                            onChange={e => setForm({
                                ...form,
                                icon: e.target.value || null
                            })}
                        />
                    </label>

                    <label>
                        Parent menu
                        <select
                            value={form.parentId || ""}
                            onChange={e => setForm({
                                ...form,
                                parentId: e.target.value || null
                            })}
                        >
                            <option value="">Top-level menu</option>

                            {menus.data?.filter(m =>
                                m.is_active && m.id !== editId
                            ).map(menu => (
                                <option key={menu.id} value={menu.id}>
                                    {menu.label}
                                </option>
                            ))}
                        </select>
                    </label>

                    <label>
                        Display order
                        <input
                            type="number"
                            min={0}
                            value={form.displayOrder}
                            onChange={e => setForm({
                                ...form,
                                displayOrder: Number(e.target.value)
                            })}
                        />
                    </label>

                    <button className="primary" disabled={busy}>
                        Save menu
                    </button>

                    <button type="button" onClick={() => {
                        setEditId("");
                        setForm(initialMenu);
                        setCode("");
                    }}>
                        Clear
                    </button>
                </form>
            )}

            {menus.loading ? <Loading /> : (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Label</th>
                                <th>Route</th>
                                <th>Parent</th>
                                <th>Order</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {menus.data?.map(menu => (
                                <tr key={menu.id}>
                                    <td>{menu.label}</td>
                                    <td>{menu.route || "—"}</td>
                                    <td>
                                        {menus.data?.find(m =>
                                            m.id === menu.parent_id
                                        )?.label || "Root"}
                                    </td>
                                    <td>{menu.display_order}</td>
                                    <td>{menu.is_active ? "Active" : "Inactive"}</td>

                                    <td className="actions">
                                        {isCatalogAdmin && can("MASTER_DATA", "update") && (
                                            <>
                                                <button onClick={() => edit(menu)}>
                                                    Edit
                                                </button>

                                                <button
                                                    disabled={busy}
                                                    onClick={() => execute(
                                                        () => rbacService.menuStatus(
                                                            menu.id,
                                                            !menu.is_active
                                                        )
                                                    )}
                                                >
                                                    Toggle status
                                                </button>
                                            </>
                                        )}

                                        {isCatalogAdmin && can("MASTER_DATA", "delete") && (
                                            <button
                                                className="danger"
                                                disabled={busy}
                                                onClick={() => {
                                                    if (window.confirm("Disable this global menu?")) {
                                                        void execute(
                                                            () => rbacService.removeMenu(menu.id)
                                                        );
                                                    }
                                                }}
                                            >
                                                Delete
                                            </button>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <article className="panel">
                <h2>Profile-menu assignment</h2>

                <label>
                    Menu profile
                    <select
                        value={profileId}
                        onChange={e => setProfileId(e.target.value)}
                    >
                        <option value="">Select profile</option>

                        {profiles.data?.filter(p =>
                            p.category_code === "MNP" && p.is_active
                        ).map(profile => (
                            <option key={profile.id} value={profile.id}>
                                {profile.name}
                            </option>
                        ))}
                    </select>
                </label>

                {profileId && (
                    <>
                        {assigned.data?.map(menu => (
                            <div className="mapping-row" key={menu.id}>
                                <span>{menu.label}</span>

                                {can("MASTER_DATA", "update") && (
                                    <button
                                        disabled={busy}
                                        onClick={() => execute(
                                            () => rbacService.removeMenuAssignment(
                                                profileId,
                                                menu.id
                                            )
                                        )}
                                    >
                                        Remove
                                    </button>
                                )}
                            </div>
                        ))}

                        {can("MASTER_DATA", "update") && (
                            <div className="actions">
                                <select
                                    value={menuId}
                                    onChange={e => setMenuId(e.target.value)}
                                >
                                    <option value="">Select menu</option>

                                    {menus.data?.filter(m => m.is_active).map(menu => (
                                        <option key={menu.id} value={menu.id}>
                                            {menu.label}
                                        </option>
                                    ))}
                                </select>

                                <button
                                    disabled={!menuId || busy}
                                    onClick={() => execute(
                                        () => rbacService.assignMenu(profileId, menuId)
                                    )}
                                >
                                    Assign menu
                                </button>
                            </div>
                        )}
                    </>
                )}
            </article>
        </section>
    );
}