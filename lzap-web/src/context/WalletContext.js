import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useState } from "react";
const WalletContext = createContext(null);
export function WalletProvider({ children }) {
    const [wallet, setWallet] = useState(null);
    return (_jsx(WalletContext.Provider, { value: { wallet, setWallet }, children: children }));
}
export function useWallet() {
    const ctx = useContext(WalletContext);
    if (!ctx)
        throw new Error("useWallet must be used within WalletProvider");
    return ctx;
}
