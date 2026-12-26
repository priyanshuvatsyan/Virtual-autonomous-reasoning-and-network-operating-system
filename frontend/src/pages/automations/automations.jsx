/**
 * automations.jsx — Scheduled automations page (route: "/automations").
 * Placeholder view for recurring VARNA workflows, currently showing an empty
 * state until scheduled tasks are configured.
 */
import { Zap } from 'lucide-react';
import './automations.css';

export default function Automations() {
  return (
    <div className="page">
      <h1 className="page-title">Automations</h1>
      <p className="page-subtitle">Tasks VARNA runs on a schedule.</p>
      <section className="card automations-empty">
        <Zap size={22} aria-hidden="true" />
        <h2 className="card-title">No automations yet</h2>
        <p>Scheduled tasks will appear here.</p>
      </section>
    </div>
  );
}
