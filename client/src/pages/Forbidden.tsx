import { Link } from "react-router-dom";
import { ShieldAlert } from "lucide-react";

export default function Forbidden() {
    return (
        <div className="empty-state">
            <ShieldAlert size={48} />
            <h1>403 — Access denied</h1>
            <p>You do not have permission to view this page.</p>
            <Link to="/">Return to workspace</Link>
        </div>
    );
}