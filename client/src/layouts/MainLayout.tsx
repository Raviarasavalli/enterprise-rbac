import { useState } from "react";
import { Outlet } from "react-router-dom";

import Header from "../components/Header";
import Sidebar from "../components/Sidebar";

import "../styles/layout.css";

export default function MainLayout() {
    const [open, setOpen] = useState(false);

    return (
        <div className="app-shell">
            <Sidebar
                open={open}
                onClose={() => setOpen(false)}
            />

            <div className="main-area">
                <Header onMenu={() => setOpen(true)} />

                <main className="page-content">
                    <Outlet />
                </main>
            </div>
        </div>
    );
}