/**
 * activity.jsx — Full activity history page (route: "/activity").
 * Displays the RecentActivity log of actions performed by VARNA.
 */
import RecentActivity from '../../components/recentActivity/recentActivity.jsx';
import './activity.css';

export default function Activity() {
  return (
    <div className="page activity-page">
      <h1 className="page-title">Activity</h1>
      <p className="page-subtitle">Everything VARNA has done for you.</p>
      <RecentActivity />
    </div>
  );
}
