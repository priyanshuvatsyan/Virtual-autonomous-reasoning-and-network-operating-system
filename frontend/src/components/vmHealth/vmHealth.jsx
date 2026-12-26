/**
 * vmHealth.jsx — VM resource health card component.
 * Renders circular SVG gauges for CPU, Memory, and Disk usage along with
 * uptime and an optional link to the Systems page.
 */
import { Link } from 'react-router-dom';
import './vmHealth.css';

// Sample data until the backend exposes VM metrics.
const metrics = [
  { label: 'CPU', value: 18, color: 'var(--accent)' },
  { label: 'Memory', value: 42, color: 'var(--purple)' },
  { label: 'Disk', value: 56, color: 'var(--green)' },
];

export default function VmHealth({ showDetailsLink = false }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">VM Health</h2>
        <span className="status">Healthy</span>
      </div>
      <div className="vm-gauges">
        {metrics.map(({ label, value, color }) => (
          <div key={label} className="vm-gauge">
            <svg viewBox="0 0 50 50" aria-hidden="true">
              <circle cx="25" cy="25" r="23" className="vm-track" />
              <circle
                cx="25" cy="25" r="23"
                pathLength="100"
                strokeDasharray={`${value} 100`}
                transform="rotate(-90 25 25)"
                style={{ stroke: color }}
              />
            </svg>
            <span className="vm-value" style={{ color }}>{value}%</span>
            <span className="vm-label">{label}</span>
          </div>
        ))}
      </div>
      <div className="vm-footer">
        <span>Uptime 12d 4h</span>
        {showDetailsLink && <Link to="/systems" className="card-link">→ Details</Link>}
      </div>
    </section>
  );
}
