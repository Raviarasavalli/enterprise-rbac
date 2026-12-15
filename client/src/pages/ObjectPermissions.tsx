import { useState, useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { rbacService } from "../services/rbac.service";
import { useResource } from "../hooks/useResource";
import { usePermission } from "../hooks/usePermission";
import { useAuth } from "../hooks/useAuth";

import type { RolePermission } from "../types";
import { getErrorMessage } from "../utils/errors";

import ErrorMessage from "../components/ErrorMessage";
import Loading from "../components/Loading";

const actions = [
    "can_create",
    "can_read",
    "can_update",
    "can_delete"
] as const;

export default function ObjectPermissions() {
    const { can, isCatalogAdmin } = usePermission();
    const { refresh } = useAuth();

    const roles = useResource(rbacService.roles);
    const objects = useResource(rbacService.objects);

    const [roleId, setRoleId] = useState("");
    const [rows, setRows] = useState<RolePermission[]>([]);

    const [code, setCode] = useState("");
    const [name, setName] = useState("");

    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [notice, setNotice] = useState("");

    const loader = useCallback(
        () => roleId
            ? rbacService.permissions(roleId)
            : Promise.resolve([]),
        [roleId]
    );

    const permissions = useResource(loader);

    useEffect(() => {
        setRows(permissions.data || []);
    }, [permissions.data]);

    async function execute(
        action: () => Promise<unknown>,
        message: string
    ) {
        setBusy(true);
        setError("");
        setNotice("");

        try {
            await action();
            setNotice(message);
            permissions.reload();
            objects.reload();
            await refresh();
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setBusy(false);
        }
    }

    function createObject(event: FormEvent) {
        event.preventDefault();

        void execute(async () => {
            await rbacService.createObject(code, name);
            setCode("");
            setName("");
        }, "Object created.");
    }

    function save(row: RolePermission) {
        void execute(
            () => rbacService.savePermissions(
                roleId,
                row.object_id,
                {
                    canCreate: row.can_create,
                    canRead: row.can_read,
                    canUpdate: row.can_update,
                    canDelete: row.can_delete
                }
            ),
            "Permissions saved."
        );
    }

    return (
        <section>
            <h1>Object Permissions</h1>

            <ErrorMessage message={
                error || roles.error || objects.error || permissions.error
            } />

            {notice && <p className="notice">{notice}</p>}

            {isCatalogAdmin && can("MASTER_DATA", "create") && (
                <form className="panel form-grid" onSubmit={createObject}>
                    <h2>Create resource object</h2>

                    <input
                        placeholder="Object code"
                        value={code}
                        onChange={e => setCode(e.target.value)}
                        required
                    />

                    <input
                        placeholder="Object name"
                        value={name}
                        onChange={e => setName(e.target.value)}
                        required
                    />

                    <button className="primary" disabled={busy}>
                        Create object
                    </button>
                </form>
            )}

            <article className="panel">
                <h2>Available objects</h2>

                <div className="actions">
                    {objects.data?.map(object => (
                        <span className="tag" key={object.id}>
                            {object.code}
                        </span>
                    ))}
                </div>
            </article>

            <label>
                Select role
                <select
                    value={roleId}
                    disabled={busy}
                    onChange={e => {
                        setRows([]);
                        setRoleId(e.target.value);
                    }}
                >
                    <option value="">Choose a role</option>

                    {roles.data?.map(role => (
                        <option key={role.id} value={role.id}>
                            {role.name}
                        </option>
                    ))}
                </select>
            </label>

            {roleId && (
                permissions.loading ? <Loading /> : (
                    <div className="table-wrap">
                        <table>
                            <thead>
                                <tr>
                                    <th>Object</th>
                                    <th>Create</th>
                                    <th>Read</th>
                                    <th>Update</th>
                                    <th>Delete</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>
                                {rows.map(row => (
                                    <tr key={row.object_id}>
                                        <td>{row.name}</td>

                                        {actions.map(action => (
                                            <td key={action}>
                                                <input
                                                    type="checkbox"
                                                    aria-label={`${row.code} ${action}`}
                                                    checked={row[action]}
                                                    disabled={
                                                        busy ||
                                                        !can("ROLES", "update")
                                                    }
                                                    onChange={e => {
                                                        const checked = e.target.checked;

                                                        setRows(old => old.map(item =>
                                                            item.object_id === row.object_id
                                                                ? {
                                                                    ...item,
                                                                    [action]: checked
                                                                }
                                                                : item
                                                        ));
                                                    }}
                                                />
                                            </td>
                                        ))}

                                        <td className="actions">
                                            {can("ROLES", "update") && (
                                                <button
                                                    disabled={busy}
                                                    onClick={() => save(row)}
                                                >
                                                    Save
                                                </button>
                                            )}

                                            {can("ROLES", "delete") && (
                                                <button
                                                    disabled={busy}
                                                    onClick={() => {
                                                        if (window.confirm("Remove this permission mapping?")) {
                                                            void execute(
                                                                () => rbacService.removePermissions(
                                                                    roleId,
                                                                    row.object_id
                                                                ),
                                                                "Permission mapping removed."
                                                            );
                                                        }
                                                    }}
                                                >
                                                    Remove
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )
            )}
        </section>
    );
}