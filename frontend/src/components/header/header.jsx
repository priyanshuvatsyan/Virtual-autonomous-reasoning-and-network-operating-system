/**
 * header.jsx — Top navigation bar component.
 * Displays the VARNA brand and full form, a time-of-day greeting with live
 * date, VM connection status, the light/dark theme toggle, and a Settings link.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Moon, Sun, User, Zap } from 'lucide-react';
import './header.css';

function greeting(hour) {
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function Header({ theme, onThemeChange }) {
  const [now, setNow] = useState(() => new Date());
  const nextTheme = theme === 'dark' ? 'light' : 'dark';

  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const date = now.toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });

  return (
    <header className="header">
      <Link to="/" className="header-brand">
        <span className="header-logo"><Zap size={16} aria-hidden="true" /></span>
        <span>
          <span className="header-name">VARNA</span>
          <span className="header-fullform">Virtual-autonomous-reasoning-and-network-operating-system</span>
        </span>
      </Link>

      <div className="header-greeting">
        <p className="header-hello">{greeting(now.getHours())}, Alex</p>
        <p className="header-date">{date} · 4 active modules</p>
      </div>

      <div className="header-actions">
        <div className="header-vm">
          <span className="status">vm-local</span>
          <span className="header-vm-state">connected</span>
        </div>
        <button
          type="button"
          className="header-icon-btn"
          onClick={() => onThemeChange(nextTheme)}
          aria-label={`Switch to ${nextTheme} mode`}
          title={`Switch to ${nextTheme} mode`}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <Link to="/settings" className="header-icon-btn header-user" aria-label="Profile and settings">
          <User size={15} />
        </Link>
      </div>
    </header>
  );
}
