import { useState, useEffect, useCallback } from "react";
import { getErrorMessage } from "../utils/errors";

export function useResource<T>(
    loader: () => Promise<T>
) {
    const [data, setData] = useState<T | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [version, setVersion] = useState(0);

    const reload = useCallback(() => {
        setVersion(value => value + 1);
    }, []);

    useEffect(() => {
        let active = true;

        setLoading(true);
        setError("");
        setData(null);

        loader()
            .then(result => {
                if (active) setData(result);
            })
            .catch(error => {
                if (active) {
                    setError(getErrorMessage(error));
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, [loader, version]);

    return { data, loading, error, reload };
}