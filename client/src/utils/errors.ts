import axios from "axios";

export function getErrorMessage(error: unknown): string {
    if (axios.isAxiosError(error)) {
        if (!error.response) {
            return "Unable to connect to the server. Check your connection.";
        }

        if (error.response.status === 403) {
            return "You do not have permission to perform this operation.";
        }

        return (
            error.response.data?.message ||
            "Request failed. Please try again."
        );
    }

    return error instanceof Error
        ? error.message
        : "An unexpected error occurred.";
}