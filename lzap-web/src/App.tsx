import { useState } from "react";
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
    return <Login />;
  }

  return (
    <div className="flex min-h-screen bg-[#080A0F]">
      <Sidebar onLogout={handleLogout} />

      <main className="flex-1 overflow-y-auto min-h-screen">
        <div
          className="fixed top-0 left-60 right-0 h-px pointer-events-none"
          style={{ background: "linear-gradient(90deg, transparent, rgba(247,147,26,0.3), transparent)" }}
        />

        <Switch>
          <Route path="/"             component={Dashboard}    />
          <Route path="/cards"        component={Cards}        />
          <Route path="/transactions" component={Transactions} />
          <Route path="/liquidity"    component={Liquidity}    />
          <Route path="/settings"     component={Settings}     />
          <Route>
            <Redirect to="/" />
          </Route>
        </Switch>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <WalletProvider>
      <AppContent />
    </WalletProvider>
  );
}
