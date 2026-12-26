/**
 * systems.jsx — Connected machines overview page (route: "/systems").
 * Pairs the VmHealth gauges with a key-value Details card for the connected VM
 * and orchestrator.
 */
import VmHealth from '../../components/vmHealth/vmHealth.jsx';
import './systems.css';

// Sample data until the backend exposes system details.
const details = [
  ['VM', 'vm-local'],
  ['Status', 'Connected'],
  ['Orchestrator', 'v2.4.1'],
  ['Uptime', '12d 4h'],
];

export default function Systems() {
  return (
    <div className="page">
      <h1 className="page-title">Systems</h1>
      <p className="page-subtitle">Machines connected to VARNA.</p>
      <div className="card-grid">
        <VmHealth />
        <section className="card">
          <div className="card-head"><h2 className="card-title">Details</h2></div>
          <dl className="system-details">
            {details.map(([label, value]) => (
              <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}
