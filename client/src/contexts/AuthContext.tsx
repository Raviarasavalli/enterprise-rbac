import {
    createContext,
    useState,
    useEffect,
    useCallback,
    useRef
} from "react";

import type { ReactNode } from "react";

import { authService } from "../services/auth.service";
import type { LoginInput } from "../services/auth.service";
import type { UserContext } from "../types";

export interface AuthContextValue {
    context: UserContext | null;
    checking: boolean;
    login: (data: LoginInput) => Promise<void>;
    logout: () => Promise<void>;
    refresh: () => Promise<void>;
}

export const AuthContext =
    createContext<AuthContextValue | null>(null);

export function AuthProvider({
    children
}: {
    children: ReactNode;
}) {
    const [context, setContext] =
        useState<UserContext | null>(null);

    const [checking, setChecking] = useState(true);

    const generation = useRef(0);

    const clearSession = useCallback(() => {
        generation.current += 1;
        setContext(null);
    }, []);

    const refresh = useCallback(async () => {
        const requestGeneration = ++generation.current;

        const [data, menus] = await Promise.all([
            authService.context(),
            authService.menus()
        ]);

        if (requestGeneration === generation.current) {
            setContext({ ...data, menus });
        }
    }, []);

    useEffect(() => {
        window.addEventListener(
            "rbac:session-expired",
            clearSession
        );

        refresh()
            .catch(clearSession)
            .finally(() => setChecking(false));

        return () => {
            generation.current += 1;

            window.removeEventListener(
                "rbac:session-expired",
                clearSession
            );
        };
    }, [refresh, clearSession]);

    async function login(data: LoginInput) {
        await authService.login(data);
        await refresh();
    }

    async function logout() {
        await authService.logout();
        clearSession();
    }

    return (
        <AuthContext.Provider
            value={{
                context,
                checking,
                login,
                logout,
                refresh
            }}
        >
            {children}
        </AuthContext.Provider>
    );
}