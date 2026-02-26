import { clsx } from "clsx";
import { twMerge } from "tailwind-merge";
export function cn(...inputs) {
    return twMerge(clsx(inputs));
}
export function formatSats(sats) {
    if (sats >= 1_000_000)
        return `${(sats / 1_000_000).toFixed(2)}M sats`;
    if (sats >= 1_000)
        return `${(sats / 1_000).toFixed(1)}k sats`;
    return `${sats.toLocaleString()} sats`;
}
export function formatDate(date) {
    return new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(new Date(date));
}
export function truncateId(id, chars = 8) {
    return `${id.slice(0, chars)}...`;
}
const API_BASE = "/api/v1";
export async function apiFetch(path, options = {}) {
    const headers = {
        "Content-Type": "application/json",
        ...options.headers,
    };
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    if (!res.ok) {
        const body = await res.json().catch(() => ({ error: "Unknown error" }));
        throw new Error(body.error ?? `HTTP ${res.status}`);
    }
    return res.json();
}
