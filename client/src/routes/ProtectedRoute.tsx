import { Navigate, Outlet } from "react-router-dom";

import { useAuth } from "../hooks/useAuth";
import Loading from "../components/Loading";

export default function ProtectedRoute() {
    const { context, checking } = useAuth();

    if (checking) {
        return <Loading />;
    }

    if (!context) {
        return <Navigate to="/login" replace />;
    }

    return <Outlet />;
}