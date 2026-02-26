import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { Route, Switch, Redirect } from "wouter";
import { WalletProvider, useWallet } from "@/context/WalletContext";
import { Sidebar } from "@/components/ui/Sidebar";
import { Login } from "@/pages/Login";
import { Dashboard } from "@/pages/Dashboard";
import { Cards } from "@/pages/Cards";
import { Transactions } from "@/pages/Transactions";
import { Liquidity } from "@/pages/Liquidity";
import { Settings } from "@/pages/Settings";
function AppContent() {
    const { wallet, setWallet } = useWallet();
    const handleLogout = () => setWallet(null);
    // No storage — wallet in memory only. Refresh clears it.
    if (!wallet) {
        return _jsx(Login, {});
    }
    return (_jsxs("div", { className: "flex min-h-screen bg-[#080A0F]", children: [_jsx(Sidebar, { onLogout: handleLogout }), _jsxs("main", { className: "flex-1 overflow-y-auto min-h-screen", children: [_jsx("div", { className: "fixed top-0 left-60 right-0 h-px pointer-events-none", style: { background: "linear-gradient(90deg, transparent, rgba(247,147,26,0.3), transparent)" } }), _jsxs(Switch, { children: [_jsx(Route, { path: "/", component: Dashboard }), _jsx(Route, { path: "/cards", component: Cards }), _jsx(Route, { path: "/transactions", component: Transactions }), _jsx(Route, { path: "/liquidity", component: Liquidity }), _jsx(Route, { path: "/settings", component: Settings }), _jsx(Route, { children: _jsx(Redirect, { to: "/" }) })] })] })] }));
}
export default function App() {
    return (_jsx(WalletProvider, { children: _jsx(AppContent, {}) }));
}
