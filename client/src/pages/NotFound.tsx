import { Link } from "react-router-dom";

export default function NotFound() {
    return (
        <div className="empty-state">
            <h1>404 — Page not found</h1>
            <p>The requested application page is unavailable.</p>
            <Link to="/">Return to workspace</Link>
        </div>
    );
}