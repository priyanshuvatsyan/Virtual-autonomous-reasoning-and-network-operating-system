/**
 * settings.jsx — Application preferences page (route: "/settings").
 * Provides Appearance controls to switch between Light and Dark themes.
 */
import { Moon, Sun } from 'lucide-react';
import './settings.css';

const themes = [
  { value: 'light', label: 'Light', icon: Sun },
  { value: 'dark', label: 'Dark', icon: Moon },
];

export default function Settings({ theme, onThemeChange }) {
  return (
    <div className="page settings-page">
      <h1 className="page-title">Settings</h1>
      <p className="page-subtitle">Customize how VARNA looks.</p>
      <section className="card settings-row">
        <h2 className="card-title">Appearance</h2>
        <div className="theme-options" role="group" aria-label="Theme">
          {themes.map(({ value, label, icon: Icon }) => (
            <button
              key={value}
              type="button"
              aria-pressed={theme === value}
              onClick={() => onThemeChange(value)}
            >
              <Icon size={15} aria-hidden="true" />{label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
