/**
 * modules.jsx — Integrations and tools page (route: "/modules").
 * Lists the active VARNA modules (System, Docker, Kubernetes, Google) and
 * summarizes what each module can do.
 */
import { Box, Boxes, Calendar, HeartPulse } from 'lucide-react';
import './modules.css';

// Sample data until the backend exposes its modules.
const modules = [
  { name: 'System', description: 'VM health, uptime and resource usage.', icon: HeartPulse },
  { name: 'Docker', description: 'List and inspect running containers.', icon: Box },
  { name: 'Kubernetes', description: 'View pods and their status.', icon: Boxes },
  { name: 'Google', description: 'Send email and manage calendar events.', icon: Calendar },
];

export default function Modules() {
  return (
    <div className="page">
      <h1 className="page-title">Modules</h1>
      <p className="page-subtitle">The tools VARNA can use.</p>
      <div className="card-grid">
        {modules.map(({ name, description, icon: Icon }) => (
          <section key={name} className="card">
            <div className="card-head">
              <h2 className="card-title module-name"><Icon size={18} aria-hidden="true" />{name}</h2>
              <span className="status">Active</span>
            </div>
            <p className="module-description">{description}</p>
          </section>
        ))}
      </div>
    </div>
  );
}
