/**
 * commandCenter.jsx — Home dashboard page (route: "/").
 * Combines the CommandBar, VmHealth summary card, and RecentActivity feed into
 * VARNA's main workspace.
 */
import CommandBar from '../../components/commandBar/commandBar.jsx';
import RecentActivity from '../../components/recentActivity/recentActivity.jsx';
import VmHealth from '../../components/vmHealth/vmHealth.jsx';
import './commandCenter.css';

export default function CommandCenter() {
  return (
    <div className="page command-center">
      <h1 className="command-center-title">Command Center</h1>
      <CommandBar />
      <div className="card-grid">
        <VmHealth showDetailsLink />
        <RecentActivity showViewAll />
      </div>
    </div>
  );
}
