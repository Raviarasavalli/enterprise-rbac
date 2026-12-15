import { useState } from "react";
import type { FormEvent } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, ShieldCheck } from "lucide-react";

import { useAuth } from "../../hooks/useAuth";
import { validEmail } from "../../utils/validation";
import { getErrorMessage } from "../../utils/errors";
import ErrorMessage from "../../components/ErrorMessage";
import Loading from "../../components/Loading";

import "../../styles/auth.css";

export default function Login() {
    const { login, context, checking } = useAuth();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");

    const [clientCode, setClientCode] = useState(
        import.meta.env.VITE_DEFAULT_CLIENT || "DEMO"
    );

    const [tenantCode, setTenantCode] = useState(
        import.meta.env.VITE_DEFAULT_TENANT || "HQ"
    );

    const [visible, setVisible] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setError("");

        if (!validEmail(email) || !password) {
            setError("Enter a valid email and password.");
            return;
        }

        setBusy(true);

        try {
            await login({
                email: email.trim().toLowerCase(),
                password,
                clientCode: clientCode.trim().toUpperCase(),
                tenantCode: tenantCode.trim().toUpperCase()
            });

            navigate("/", { replace: true });
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setBusy(false);
            setPassword("");
        }
    }

    if (checking) return <Loading />;
    if (context) return <Navigate to="/" replace />;

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit}>
                <ShieldCheck size={42} />

                <h1>Welcome back</h1>
                <p>Sign in to your enterprise workspace.</p>

                <ErrorMessage message={error} />

                <label>
                    Email address
                    <input
                        type="email"
                        autoComplete="username"
                        value={email}
                        onChange={e => setEmail(e.target.value)}
                        required
                    />
                </label>

                <label>
                    Password
                    <div className="password-field">
                        <input
                            type={visible ? "text" : "password"}
                            autoComplete="current-password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                        />

                        <button
                            type="button"
                            aria-label={visible ? "Hide password" : "Show password"}
                            onClick={() => setVisible(!visible)}
                        >
                            {visible ? <EyeOff /> : <Eye />}
                        </button>
                    </div>
                </label>

                <div className="form-grid">
                    <label>
                        Client
                        <input
                            value={clientCode}
                            onChange={e => setClientCode(e.target.value)}
                            required
                        />
                    </label>

                    <label>
                        Tenant
                        <input
                            value={tenantCode}
                            onChange={e => setTenantCode(e.target.value)}
                            required
                        />
                    </label>
                </div>

                <button className="primary" disabled={busy}>
                    {busy ? "Signing in..." : "Sign in"}
                </button>

                {import.meta.env.VITE_REGISTRATION_ENABLED === "true" && (
                    <p>
                        New user? <Link to="/register">Create account</Link>
                    </p>
                )}
            </form>
        </main>
    );
}