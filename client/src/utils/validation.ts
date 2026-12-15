export function validEmail(email: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
        email.trim()
    );
}

export function validPassword(password: string): boolean {
    return (
        password.length >= 12 &&
        password.trim().length > 0 &&
        new TextEncoder().encode(password).length <= 72
    );
}