import {
    Routes,
    Route,
    Navigate
} from "react-router-dom";

import { useAuth } from "../hooks/useAuth";

import ProtectedRoute from "./ProtectedRoute";
import PermissionRoute from "./PermissionRoute";

import MainLayout from "../layouts/MainLayout";

import Login from "../pages/auth/Login";
import Register from "../pages/auth/Register";

import Dashboard from "../pages/Dashboard";
import Users from "../pages/Users";
import Roles from "../pages/Roles";
import Profiles from "../pages/Profiles";
import Menus from "../pages/Menus";
import MasterData from "../pages/MasterData";
import ObjectPermissions from "../pages/ObjectPermissions";

import FeaturePage from "../pages/FeaturePage";
import Forbidden from "../pages/Forbidden";
import NotFound from "../pages/NotFound";

function WorkspaceHome() {
    const { context } = useAuth();

    if (context?.permissions.DASHBOARD?.read) {
        return <Navigate to="/dashboard" replace />;
    }

    return <Navigate to="/forbidden" replace />;
}

export default function AppRoutes() {
    return (
        <Routes>
            <Route path="/login" element={<Login />} />

            <Route
                path="/register"
                element={
                    import.meta.env.VITE_REGISTRATION_ENABLED === "true"
                        ? <Register />
                        : <Navigate to="/login" replace />
                }
            />

            <Route element={<ProtectedRoute />}>
                <Route element={<MainLayout />}>
                    <Route index element={<WorkspaceHome />} />

                    <Route
                        path="/dashboard"
                        element={
                            <PermissionRoute resource="DASHBOARD">
                                <Dashboard />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/users"
                        element={
                            <PermissionRoute resource="USERS">
                                <Users />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/users/list"
                        element={
                            <PermissionRoute resource="USERS">
                                <Users />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/roles"
                        element={
                            <PermissionRoute resource="ROLES" adminOnly>
                                <Roles />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/master-data"
                        element={
                            <PermissionRoute resource="MASTER_DATA" adminOnly>
                                <MasterData />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/master-data/profiles"
                        element={
                            <PermissionRoute resource="MASTER_DATA" adminOnly>
                                <Profiles />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/master-data/menus"
                        element={
                            <PermissionRoute resource="MASTER_DATA" adminOnly>
                                <Menus />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/master-data/permissions"
                        element={
                            <PermissionRoute
                                resource="ROLES"
                                additionalResources={["MASTER_DATA"]}
                                adminOnly
                            >
                                <ObjectPermissions />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/reports"
                        element={
                            <PermissionRoute resource="REPORTS">
                                <FeaturePage title="Reports" />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/public-reports"
                        element={
                            <PermissionRoute resource="PUBLIC_REPORTS">
                                <FeaturePage title="Public Reports" />
                            </PermissionRoute>
                        }
                    />

                    <Route
                        path="/settings"
                        element={
                            <PermissionRoute resource="SETTINGS">
                                <FeaturePage title="Settings" />
                            </PermissionRoute>
                        }
                    />

                    <Route path="/forbidden" element={<Forbidden />} />
                    <Route path="*" element={<NotFound />} />
                </Route>
            </Route>
        </Routes>
    );
}