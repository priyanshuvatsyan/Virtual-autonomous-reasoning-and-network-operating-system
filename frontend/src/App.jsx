/**
 * App.jsx — Root application shell and route table.
 * Manages the persisted light/dark theme state and renders the persistent
 * Header, NavPanel, and routed page views.
 */
import { useEffect, useState } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import Header from './components/header/header.jsx';
import NavPanel from './components/navPanel/navPanel.jsx';
import CommandCenter from './pages/commandCenter/commandCenter.jsx';
import Activity from './pages/activity/activity.jsx';
import Modules from './pages/modules/modules.jsx';
import Systems from './pages/systems/systems.jsx';
import Automations from './pages/automations/automations.jsx';
import Logs from './pages/logs/logs.jsx';
import Settings from './pages/settings/settings.jsx';
import './App.css';

export default function App() {
  // index.html sets the initial theme from localStorage.
  const [theme, setTheme] = useState(() => document.documentElement.dataset.theme || 'dark');

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('varna-theme', theme); } catch { /* storage unavailable */ }
  }, [theme]);

  return (
    <div className="app">
      <Header theme={theme} onThemeChange={setTheme} />
      <NavPanel />
      <main className="app-main">
        <Routes>
          <Route path="/" element={<CommandCenter />} />
          <Route path="/activity" element={<Activity />} />
          <Route path="/modules" element={<Modules />} />
          <Route path="/systems" element={<Systems />} />
          <Route path="/automations" element={<Automations />} />
          <Route path="/logs" element={<Logs />} />
          <Route path="/settings" element={<Settings theme={theme} onThemeChange={setTheme} />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}
