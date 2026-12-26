/**
 * navPanel.jsx — Left sidebar navigation component.
 * Renders route links for all VARNA pages with active-route highlighting and
 * a footer card showing the VM and orchestrator connection summary.
 */
import { NavLink } from 'react-router-dom';
import { Activity, Command, FileText, LayoutGrid, Monitor, Settings, Zap } from 'lucide-react';
import './navPanel.css';

const sections = [
  {
    label: 'Navigation',
    links: [
      { to: '/', label: 'Command Center', icon: Command },
      { to: '/activity', label: 'Activity', icon: Activity },
      { to: '/modules', label: 'Modules', icon: LayoutGrid },
      { to: '/systems', label: 'Systems', icon: Monitor },
      { to: '/automations', label: 'Automations', icon: Zap },
      { to: '/logs', label: 'Logs', icon: FileText },
    ],
  },
  {
    label: 'System',
    links: [{ to: '/settings', label: 'Settings', icon: Settings }],
  },
];

export default function NavPanel() {
  return (
    <aside className="nav-panel">
      <nav className="nav-links" aria-label="Main">
        {sections.map((section) => (
          <div key={section.label} className="nav-section">
            <p className="section-label nav-label">{section.label}</p>
            {section.links.map(({ to, label, icon: Icon }) => (
              <NavLink key={to} to={to} end={to === '/'} className="nav-link">
                <Icon size={16} aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      <div className="nav-connection">
        <div className="nav-row">
          <span>Connection</span>
          <span className="status">Online</span>
        </div>
        <div className="nav-connection-box">
          <div className="nav-row"><span>VM</span><span className="nav-vm">vm-local</span></div>
          <div className="nav-row"><span>Orchestrator</span><span className="nav-version">v2.4.1</span></div>
        </div>
      </div>
    </aside>
  );
}
