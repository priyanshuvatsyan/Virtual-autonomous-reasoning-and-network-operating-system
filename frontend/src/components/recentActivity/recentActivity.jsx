/**
 * recentActivity.jsx — Recent actions feed card component.
 * Lists recent VARNA operations with their module source and relative time,
 * reused on both Command Center (with a "View all" link) and the Activity page.
 */
import { Link } from 'react-router-dom';
import { Check } from 'lucide-react';
import './recentActivity.css';

// Sample data until the backend exposes an activity feed.
const activities = [
  { title: 'Checked VM health', source: 'system.health', time: '2m ago' },
  { title: 'Listed Kubernetes pods', source: 'kubernetes.pods', time: '8m ago' },
  { title: 'Checked Docker containers', source: 'docker.list', time: '15m ago' },
  { title: 'Created reminder', source: 'google.calendar', time: '32m ago' },
];

export default function RecentActivity({ showViewAll = false }) {
  return (
    <section className="card">
      <div className="card-head">
        <h2 className="card-title">Recent Activity</h2>
        {showViewAll && <Link to="/activity" className="card-link">View all</Link>}
      </div>
      <ul className="activity-list">
        {activities.map(({ title, source, time }) => (
          <li key={source}>
            <span className="activity-check"><Check size={11} aria-hidden="true" /></span>
            <div>
              <p>{title}</p>
              <p className="activity-source">{source}</p>
            </div>
            <span className="activity-time">{time}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
