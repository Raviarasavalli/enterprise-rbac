import { LayoutDashboard } from "lucide-react";

import { getData } from "../services/api";
import { useResource } from "../hooks/useResource";
import type { DashboardData } from "../types";

import Loading from "../components/Loading";
import ErrorMessage from "../components/ErrorMessage";
import EmptyState from "../components/EmptyState";

import "../styles/dashboard.css";

const loadDashboard = () =>
    getData<DashboardData>("/dashboard");

export default function Dashboard() {
    const { data, loading, error, reload } =
        useResource(loadDashboard);

    if (loading) return <Loading />;

    if (error) {
        return (
            <>
                <ErrorMessage message={error} />
                <button onClick={reload}>Retry</button>
            </>
        );
    }

    return (
        <section>
            <div className="page-heading">
                <div>
                    <h1>{data?.welcome || "Dashboard"}</h1>
                    <p>{data?.role} workspace overview</p>
                </div>

                <button onClick={reload}>Refresh</button>
            </div>

            <div className="dashboard-grid">
                {data?.cards.map(card => (
                    <article
                        className="stat-card"
                        key={card.code}
                    >
                        <LayoutDashboard size={22} />
                        <p>{card.label}</p>
                        <strong>{card.value}</strong>
                    </article>
                ))}
            </div>

            {!data?.cards.length && (
                <EmptyState message="No dashboard statistics are available." />
            )}
        </section>
    );
}