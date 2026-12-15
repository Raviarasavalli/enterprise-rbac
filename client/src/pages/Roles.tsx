import { useState, useCallback } from "react";
import type { FormEvent } from "react";

import { rbacService } from "../services/rbac.service";
import { useResource } from "../hooks/useResource";
import { usePermission } from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";
import { getErrorMessage } from "../utils/errors";

import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";

export default function Roles() {
    const { can } = usePermission();
    const { refresh } = useAuth();

    const roles = useResource(rbacService.roles);

    const [selected, setSelected] = useState("");
    const [code, setCode] = useState("");
    const [name, setName] = useState("");
    const [editId, setEditId] = useState("");
    const [profileId, setProfileId] = useState("");
    const [userId, setUserId] = useState("");

    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const loadDetails = useCallback(
        () => selected
            ? rbacService.role(selected)
            : Promise.resolve(null),
        [selected]
    );

    const loadProfiles = useCallback(
        () => can("MASTER_DATA", "read")
            ? rbacService.profiles()
            : Promise.resolve([]),
        // Permission changes should reload the available profiles.
        // eslint-disable-next-line react-hooks/exhaustive-deps
        [can("MASTER_DATA", "read")]
    );

    const details = useResource(loadDetails);
    const profiles = useResource(loadProfiles);

    async function execute(action: () => Promise<unknown>) {
        setBusy(true);
        setError("");

        try {
            await action();
            roles.reload();
            details.reload();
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
                await rbacService.updateRole(editId, name);
            } else {
                await rbacService.createRole(code, name);
            }

            setCode("");
            setName("");
            setEditId("");
        });
    }

    return (
        <section>
            <h1>Role Management</h1>

            <ErrorMessage message={
                error || roles.error || details.error || profiles.error
            } />

            {((editId && can("ROLES", "update")) ||
                (!editId && can("ROLES", "create"))) && (
                <form className="panel form-grid" onSubmit={save}>
                    <h2>{editId ? "Edit role" : "Create role"}</h2>

                    {!editId && (
                        <label>
                            Role code
                            <input
                                value={code}
                                onChange={e => setCode(e.target.value)}
                                required
                            />
                        </label>
                    )}

                    <label>
                        Role name
                        <input
                            value={name}
                            onChange={e => setName(e.target.value)}
                            required
                        />
                    </label>

                    <button className="primary" disabled={busy}>
                        Save role
                    </button>

                    <button
                        type="button"
                        onClick={() => {
                            setEditId("");
                            setName("");
                            setCode("");
                        }}
                    >
                        Clear
                    </button>
                </form>
            )}

            {roles.loading ? <Loading /> : (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Name</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {roles.data?.map(role => (
                                <tr key={role.id}>
                                    <td>{role.code}</td>
                                    <td>{role.name}</td>
                                    <td>{role.is_active ? "Active" : "Inactive"}</td>
                                    <td className="actions">
                                        <button onClick={() => setSelected(role.id)}>
                                            Details
                                        </button>

                                        {can("ROLES", "update") && (
                                            <>
                                                <button onClick={() => {
                                                    setEditId(role.id);
                                                    setName(role.name);
                                                }}>
                                                    Edit
                                                </button>

                                                <button
                                                    disabled={busy || ["ADMIN", "STAFF", "PUBLIC"].includes(role.code)}
                                                    onClick={() => execute(
                                                        () => rbacService.roleStatus(
                                                            role.id,
                                                            !role.is_active
                                                        )
                                                    )}
                                                >
                                                    {role.is_active ? "Deactivate" : "Activate"}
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

            {selected && details.loading && <Loading />}

            {details.data && (
                <article className="panel">
                    <h2>{details.data.name} — Assigned profiles</h2>

                    {details.data.profiles.map(profile => (
                        <div className="mapping-row" key={profile.id}>
                            <span>
                                {profile.name} ({profile.category_code})
                            </span>

                            {can("ROLES", "update") && (
                                <button
                                    disabled={busy}
                                    onClick={() => execute(
                                        () => rbacService.removeProfile(
                                            selected,
                                            profile.id
                                        )
                                    )}
                                >
                                    Remove
                                </button>
                            )}
                        </div>
                    ))}

                    {!details.data.profiles.length && <EmptyState />}

                    {can("ROLES", "update") && (
                        <>
                            <div className="actions">
                                <select
                                    value={profileId}
                                    onChange={e => setProfileId(e.target.value)}
                                >
                                    <option value="">Select profile</option>

                                    {profiles.data?.filter(p => p.is_active).map(p => (
                                        <option key={p.id} value={p.id}>
                                            {p.name}
                                        </option>
                                    ))}
                                </select>

                                <button
                                    disabled={!profileId || busy}
                                    onClick={() => execute(
                                        () => rbacService.assignProfile(
                                            selected,
                                            profileId
                                        )
                                    )}
                                >
                                    Assign profile
                                </button>
                            </div>

                            <h3>User role assignment</h3>

                            <label>
                                User ID
                                <input
                                    value={userId}
                                    onChange={e => setUserId(e.target.value)}
                                />
                            </label>

                            <div className="actions">
                                <button
                                    disabled={!userId || busy}
                                    onClick={() => {
                                        if (window.confirm("Replace this user's current role?")) {
                                            void execute(
                                                () => rbacService.assignRole(userId, selected)
                                            );
                                        }
                                    }}
                                >
                                    Assign selected role
                                </button>

                                {can("ROLES", "delete") && (
                                    <button
                                        disabled={!userId || busy}
                                        onClick={() => {
                                            if (window.confirm("Remove the user's role and revoke access?")) {
                                                void execute(
                                                    () => rbacService.removeRole(userId)
                                                );
                                            }
                                        }}
                                    >
                                        Remove user role
                                    </button>
                                )}
                            </div>
                        </>
                    )}

                    <h3>Configured object permissions</h3>

                    {details.data.permissions.map(permission => (
                        <p key={permission.code}>
                            {permission.code}:{" "}
                            {permission.can_create && "C "}
                            {permission.can_read && "R "}
                            {permission.can_update && "U "}
                            {permission.can_delete && "D "}
                        </p>
                    ))}
                </article>
            )}
        </section>
    );
}