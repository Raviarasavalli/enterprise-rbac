import { useState } from "react";
import type { FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";

import { authService } from "../../services/auth.service";
import { validEmail, validPassword } from "../../utils/validation";
import { getErrorMessage } from "../../utils/errors";
import ErrorMessage from "../../components/ErrorMessage";

import "../../styles/auth.css";

export default function Register() {
    const navigate = useNavigate();

    const [fullName, setFullName] = useState("");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [confirm, setConfirm] = useState("");
    const [visible, setVisible] = useState(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();
        setError("");

        if (fullName.trim().length < 2 || !validEmail(email)) {
            setError("Enter a valid name and email.");
            return;
        }

        if (!validPassword(password)) {
            setError("Password must contain at least 12 characters and at most 72 UTF-8 bytes.");
            return;
        }

        if (password !== confirm) {
            setError("Passwords do not match.");
            return;
        }

        setBusy(true);

        try {
            await authService.register({
                fullName: fullName.trim(),
                email: email.trim().toLowerCase(),
                password
            });

            navigate("/login", { replace: true });
        } catch (error) {
            setError(getErrorMessage(error));
        } finally {
            setBusy(false);
        }
    }

    return (
        <main className="auth-page">
            <form className="auth-card" onSubmit={handleSubmit}>
                <h1>Create account</h1>
                <p>Register for public access.</p>

                <ErrorMessage message={error} />

                <label>
                    Full name
                    <input
                        value={fullName}
                        onChange={e => setFullName(e.target.value)}
                        required
                        maxLength={150}
                    />
                </label>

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
                        type={visible ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={e => setPassword(e.target.value)}
                        required
                    />
                </label>

                <label>
                    Confirm password
                    <input
                        type={visible ? "text" : "password"}
                        autoComplete="new-password"
                        value={confirm}
                        onChange={e => setConfirm(e.target.value)}
                        required
                    />
                </label>

                <label className="inline">
                    <input
                        type="checkbox"
                        checked={visible}
                        onChange={e => setVisible(e.target.checked)}
                    />
                    Show passwords
                </label>

                <button className="primary" disabled={busy}>
                    {busy ? "Creating account..." : "Register"}
                </button>

                <Link to="/login">Back to login</Link>
            </form>
        </main>
    );
}