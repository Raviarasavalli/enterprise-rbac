import { useState, useCallback } from "react";
import type { FormEvent } from "react";

import { rbacService } from "../services/rbac.service";
import { getData } from "../services/api";

import { useResource } from "../hooks/useResource";
import { usePermission } from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";

import type { CatalogMenu } from "../types";
import { getErrorMessage } from "../utils/errors";

import ErrorMessage from "../components/ErrorMessage";
import Loading from "../components/Loading";
import EmptyState from "../components/EmptyState";

export default function Profiles() {
    const { can, isCatalogAdmin } = usePermission();
    const { refresh } = useAuth();

    const profiles = useResource(rbacService.profiles);
    const categories = useResource(rbacService.categories);

    const [code, setCode] = useState("");
    const [name, setName] = useState("");
    const [category, setCategory] = useState("MNP");
    const [editId, setEditId] = useState("");
    const [selected, setSelected] = useState("");

    const [categoryCode, setCategoryCode] = useState("");
    const [categoryName, setCategoryName] = useState("");

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    const loadMenus = useCallback(
        () => selected
            ? getData<CatalogMenu[]>(`/profiles/${selected}/menus`)
            : Promise.resolve([]),
        [selected]
    );

    const menus = useResource(loadMenus);

    async function execute(action: () => Promise<unknown>) {
        setBusy(true);
        setError("");

        try {
            await action();
            profiles.reload();
            categories.reload();
            menus.reload();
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
                await rbacService.updateProfile(editId, name);
            } else {
                await rbacService.createProfile(code, name, category);
            }

            setEditId("");
            setName("");
            setCode("");
        });
    }

    return (
        <section>
            <h1>Profile Management</h1>

            <ErrorMessage message={
                error || profiles.error || categories.error || menus.error
            } />

            {isCatalogAdmin && can("MASTER_DATA", "create") && (
                <form className="panel form-grid" onSubmit={event => {
                    event.preventDefault();

                    void execute(() => rbacService.createCategory(
                        categoryCode,
                        categoryName
                    ));
                }}>
                    <h2>Create category</h2>

                    <input
                        placeholder="Category code"
                        value={categoryCode}
                        onChange={e => setCategoryCode(e.target.value)}
                        required
                    />

                    <input
                        placeholder="Category name"
                        value={categoryName}
                        onChange={e => setCategoryName(e.target.value)}
                        required
                    />

                    <button disabled={busy}>Create category</button>
                </form>
            )}

            {((editId && can("MASTER_DATA", "update")) ||
                (!editId && can("MASTER_DATA", "create"))) && (
                <form className="panel form-grid" onSubmit={save}>
                    <h2>{editId ? "Edit profile" : "Create profile"}</h2>

                    {!editId && (
                        <>
                            <input
                                placeholder="Profile code"
                                value={code}
                                onChange={e => setCode(e.target.value)}
                                required
                            />

                            <select
                                value={category}
                                onChange={e => setCategory(e.target.value)}
                            >
                                {categories.data?.map(item => (
                                    <option key={item.code} value={item.code}>
                                        {item.code} — {item.name}
                                    </option>
                                ))}
                            </select>
                        </>
                    )}

                    <input
                        placeholder="Profile name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                    />

                    <button className="primary" disabled={busy}>
                        Save profile
                    </button>

                    <button type="button" onClick={() => {
                        setEditId("");
                        setName("");
                        setCode("");
                    }}>
                        Clear
                    </button>
                </form>
            )}

            {profiles.loading ? <Loading /> : (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Category</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {profiles.data?.map(profile => (
                                <tr key={profile.id}>
                                    <td>{profile.code}</td>
                                    <td>{profile.name}</td>
                                    <td>{profile.category_code}</td>
                                    <td>{profile.is_active ? "Active" : "Inactive"}</td>
                                    <td className="actions">
                                        <button onClick={() => setSelected(profile.id)}>
                                            View menus
                                        </button>

                                        {can("MASTER_DATA", "update") && (
                                            <>
                                                <button onClick={() => {
                                                    setEditId(profile.id);
                                                    setName(profile.name);
                                                }}>
                                                    Edit
                                                </button>

                                                <button
                                                    disabled={busy}
                                                    onClick={() => execute(
                                                        () => rbacService.profileStatus(
                                                            profile.id,
                                                            !profile.is_active
                                                        )
                                                    )}
                                                >
                                                    Toggle status
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            {selected && (
                <article className="panel">
                    <h2>Assigned menus</h2>

                    {menus.loading ? <Loading /> : (
                        <>
                            {menus.data?.map(menu => (
                                <p key={menu.id}>
                                    {menu.label} — {menu.route || "Parent menu"}
                                </p>
                            ))}

                            {!menus.data?.length && <EmptyState />}
                        </>
                    )}
                </article>
            )}
        </section>
    );
}