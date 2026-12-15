import { useState, useCallback, useEffect } from "react";
import type { FormEvent } from "react";

import { usersService } from "../services/users.service";
import { rbacService } from "../services/rbac.service";

import { useAuth } from "../hooks/useAuth";
import { usePermission } from "../hooks/usePermission";
import { useResource } from "../hooks/useResource";

import { getErrorMessage } from "../utils/errors";
import { validPassword } from "../utils/validation";

import type { Role, UserRecord } from "../types";

import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";

import "../styles/management.css";

export default function Users() {
    const { context } = useAuth();
    const { can, isAdmin } = usePermission();

    const [page, setPage] = useState(1);
    const [search, setSearch] = useState("");
    const [query, setQuery] = useState("");

    const [roles, setRoles] = useState<Role[]>([]);
    const [details, setDetails] = useState<UserRecord | null>(null);

    const [mode, setMode] =
        useState<"create" | "edit" | null>(null);

    const [selectedId, setSelectedId] = useState("");
    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [roleId, setRoleId] = useState("");

    const [busy, setBusy] = useState(false);
    const [actionError, setActionError] = useState("");
    const [notice, setNotice] = useState("");

    const loader = useCallback(
        () => usersService.list(page, 10, query),
        [page, query]
    );

    const { data, loading, error, reload } =
        useResource(loader);

    const canLoadRoles =
        isAdmin && can("ROLES", "read");

    useEffect(() => {
        let active = true;

        if (canLoadRoles) {
            rbacService.roles()
                .then(result => {
                    if (active) setRoles(result);
                })
                .catch(error => {
                    if (active) {
                        setActionError(getErrorMessage(error));
                    }
                });
        }

        return () => {
            active = false;
        };
    }, [canLoadRoles]);

    useEffect(() => {
        const timer = window.setTimeout(() => {
            setQuery(search.trim());
            setPage(1);
        }, 400);

        return () => window.clearTimeout(timer);
    }, [search]);

    function openCreate() {
        setMode("create");
        setFullName("");
        setEmail("");
        setPassword("");
        setRoleId("");
        setActionError("");
    }

    function openEdit(user: UserRecord) {
        setMode("edit");
        setSelectedId(user.id);
        setFullName(user.full_name);
        setActionError("");
    }

    async function execute(
        action: () => Promise<unknown>,
        message: string
    ) {
        setBusy(true);
        setActionError("");
        setNotice("");

        try {
            await action();
            setNotice(message);
            setDetails(null);
            reload();
            return true;
        } catch (error) {
            setActionError(getErrorMessage(error));
            return false;
        } finally {
            setBusy(false);
        }
    }

    async function save(event: FormEvent) {
        event.preventDefault();

        if (mode === "create" && !validPassword(password)) {
            setActionError("Enter a valid password.");
            return;
        }

        const success = await execute(
            () => mode === "create"
                ? usersService.create({
                    fullName,
                    email,
                    password,
                    roleId
                })
                : usersService.update(selectedId, fullName),

            mode === "create" ? "User created." : "User updated."
        );

        if (success) {
            setMode(null);
            setPassword("");
        }
    }

    async function view(id: string) {
        setBusy(true);
        setActionError("");

        try {
            setDetails(await usersService.get(id));
        } catch (error) {
            setActionError(getErrorMessage(error));
        } finally {
            setBusy(false);
        }
    }

    return (
        <section>
            <div className="page-heading">
                <div>
                    <h1>User Management</h1>
                    <p>Manage users and tenant memberships.</p>
                </div>

                {isAdmin && can("USERS", "create") && canLoadRoles && (
                    <button className="primary" onClick={openCreate}>
                        + Add User
                    </button>
                )}
            </div>

            <ErrorMessage message={error || actionError} />
            {notice && <p className="notice">{notice}</p>}

            <input
                className="search-input"
                placeholder="Search name or email"
                value={search}
                onChange={e => setSearch(e.target.value)}
            />

            {mode && (
                <form className="panel form-grid" onSubmit={save}>
                    <h2>{mode === "create" ? "Create user" : "Edit user"}</h2>

                    <label>
                        Full name
                        <input
                            value={fullName}
                            onChange={e => setFullName(e.target.value)}
                            required
                        />
                    </label>

                    {mode === "create" && (
                        <>
                            <label>
                                Email
                                <input
                                    type="email"
                                    value={email}
                                    onChange={e => setEmail(e.target.value)}
                                    required
                                />
                            </label>

                            <label>
                                Password
                                <input
                                    type="password"
                                    autoComplete="new-password"
                                    value={password}
                                    onChange={e => setPassword(e.target.value)}
                                    required
                                />
                            </label>

                            <label>
                                Role
                                <select
                                    value={roleId}
                                    onChange={e => setRoleId(e.target.value)}
                                    required
                                >
                                    <option value="">Select role</option>

                                    {roles.filter(r => r.is_active).map(role => (
                                        <option key={role.id} value={role.id}>
                                            {role.name}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </>
                    )}

                    <div className="actions">
                        <button className="primary" disabled={busy}>
                            Save
                        </button>

                        <button
                            type="button"
                            onClick={() => {
                                setMode(null);
                                setPassword("");
                            }}
                        >
                            Cancel
                        </button>
                    </div>
                </form>
            )}

            {details && (
                <article className="panel">
                    <h2>User details</h2>
                    <p>Name: {details.full_name}</p>
                    <p>Email: {details.email}</p>
                    <p>Role: {details.role_name || "Unassigned"}</p>
                    <p>Account: {details.account_active ? "Active" : "Inactive"}</p>
                    <p>Membership: {details.membership_active ? "Active" : "Inactive"}</p>

                    <button onClick={() => setDetails(null)}>
                        Close
                    </button>
                </article>
            )}

            {loading ? <Loading /> : (
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Name</th>
                                <th>Email</th>
                                <th>Role</th>
                                <th>Status</th>
                                <th>Actions</th>
                            </tr>
                        </thead>

                        <tbody>
                            {data?.users.map(user => {
                                const self = user.id === context?.user.id;

                                return (
                                    <tr key={user.id}>
                                        <td>{user.full_name}</td>
                                        <td>{user.email}</td>
                                        <td>{user.role_name || "Unassigned"}</td>
                                        <td>
                                            {user.account_active && user.membership_active
                                                ? "Active"
                                                : "Inactive"}
                                        </td>

                                        <td>
                                            <div className="actions">
                                                <button
                                                    disabled={busy}
                                                    onClick={() => view(user.id)}
                                                >
                                                    View
                                                </button>

                                                {can("USERS", "update") &&
                                                    (isAdmin || user.role_code !== "ADMIN") && (
                                                    <button onClick={() => openEdit(user)}>
                                                        Edit
                                                    </button>
                                                )}

                                                {isAdmin && !self && can("USERS", "update") && (
                                                    <button
                                                        disabled={busy}
                                                        onClick={() => execute(
                                                            () => usersService.status(
                                                                user.id,
                                                                !user.membership_active
                                                            ),
                                                            "Membership status updated."
                                                        )}
                                                    >
                                                        {user.membership_active
                                                            ? "Deactivate"
                                                            : "Activate"}
                                                    </button>
                                                )}

                                                {isAdmin && !self && can("USERS", "delete") && (
                                                    <button
                                                        className="danger"
                                                        disabled={busy}
                                                        onClick={() => {
                                                            if (window.confirm("Disable this user's tenant access?")) {
                                                                void execute(
                                                                    () => usersService.remove(user.id),
                                                                    "User access disabled."
                                                                );
                                                            }
                                                        }}
                                                    >
                                                        Delete
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>

                    {!data?.users.length && <EmptyState />}
                </div>
            )}

            <div className="pagination">
                <span>Total: {data?.pagination.total ?? 0}</span>

                <button
                    disabled={page <= 1 || loading}
                    onClick={() => setPage(p => p - 1)}
                >
                    Previous
                </button>

                <span>
                    Page {page} of {Math.max(1, data?.pagination.totalPages ?? 1)}
                </span>

                <button
                    disabled={
                        loading ||
                        page >= (data?.pagination.totalPages ?? 0)
                    }
                    onClick={() => setPage(p => p + 1)}
                >
                    Next
                </button>
            </div>
        </section>
    );
}