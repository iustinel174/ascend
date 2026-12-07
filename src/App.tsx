import { Component, type ReactNode } from 'react';
import { Dumbbell, Home as HomeIcon, Layers, LineChart, MessageSquareQuote } from 'lucide-react';
import { go, useRoute } from './router';
import { useStore } from './store/store';
import Home from './screens/Home';
import CheckIn from './screens/CheckIn';
import Train from './screens/Train';
import Session from './screens/Session';
import SkillDetail from './screens/SkillDetail';
import AssessmentScreen from './screens/Assessment';
import History from './screens/History';
import Life from './screens/Life';
import Sleep from './screens/Sleep';
import Skin from './screens/Skin';
import Dental from './screens/Dental';
import Voice from './screens/Voice';
import Confidence from './screens/Confidence';
import Martial from './screens/Martial';
import Grooming from './screens/Grooming';
import Nutrition from './screens/Nutrition';
import Posture from './screens/Posture';
import Routine from './screens/Routine';
import Progress from './screens/Progress';
import Photos from './screens/Photos';
import Roadmap from './screens/Roadmap';
import { WeeklyReviewScreen, MonthlyReviewScreen } from './screens/Review';
import Critique from './screens/Critique';
import AppearanceCheckScreen from './screens/AppearanceCheck';
import Comeback from './screens/Comeback';
import Settings from './screens/Settings';
import Setup from './screens/Setup';

const TABS = [
  { id: '', label: 'Today', icon: HomeIcon },
  { id: 'train', label: 'Train', icon: Dumbbell },
  { id: 'life', label: 'Life', icon: Layers },
  { id: 'progress', label: 'Progress', icon: LineChart },
  { id: 'critique', label: 'Critique', icon: MessageSquareQuote },
];

// Full-screen flows hide the tab bar so the focus is on the task.
const FULLSCREEN = new Set(['checkin', 'session', 'routine', 'assessment', 'comeback']);

function screenFor(r: string[]): ReactNode {
  const [a, b, c] = r;
  switch (a) {
    case undefined: case '': case 'today': return <Home />;
    case 'checkin': return <CheckIn />;
    case 'train':
      if (b === 'session') return <Session />;
      if (b === 'skill' && c) return <SkillDetail id={c} />;
      if (b === 'assessment') return <AssessmentScreen />;
      if (b === 'history') return <History />;
      return <Train />;
    case 'assessment': return <AssessmentScreen />;
    case 'session': return <Session />;
    case 'life':
      switch (b) {
        case 'sleep': return <Sleep />;
        case 'skin': return <Skin />;
        case 'dental': return <Dental />;
        case 'voice': return <Voice />;
        case 'confidence': return <Confidence />;
        case 'martial': return <Martial />;
        case 'grooming': return <Grooming />;
        case 'nutrition': return <Nutrition />;
        case 'posture': return <Posture />;
        default: return <Life />;
      }
    case 'routine': return <Routine id={b ?? 'posture'} />;
    case 'progress':
      if (b === 'photos') return <Photos />;
      if (b === 'roadmap') return <Roadmap />;
      return <Progress />;
    case 'review': return b === 'monthly' ? <MonthlyReviewScreen /> : <WeeklyReviewScreen />;
    case 'critique': return b === 'appearance' ? <AppearanceCheckScreen /> : <Critique />;
    case 'comeback': return <Comeback />;
    case 'settings': return <Settings />;
    default: return <Home />;
  }
}

class Boundary extends Component<{ children: ReactNode; k: string }, { err: Error | null; k: string }> {
  state = { err: null as Error | null, k: this.props.k };
  static getDerivedStateFromError(err: Error) { return { err }; }
  static getDerivedStateFromProps(p: { k: string }, s: { k: string; err: Error | null }) { return p.k !== s.k ? { err: null, k: p.k } : null; }
  render() {
    if (this.state.err) {
      return (
        <main className="screen">
          <div className="card stack" style={{ marginTop: 40 }}>
            <h2 className="title-md">Something went wrong on this screen</h2>
            <p className="small muted">Your data is safe — it is stored separately. Try going back to Today.</p>
            <p className="tiny faint">{this.state.err.message}</p>
            <button className="btn primary" onClick={() => { this.setState({ err: null }); go('/'); }}>Back to Today</button>
          </div>
        </main>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const route = useRoute();
  const { state, toasts, saveError, loadError } = useStore();
  const top = route[0] ?? '';
  const setup = !state.meta.setupDone;
  const full = setup || FULLSCREEN.has(top) || (top === 'train' && (route[1] === 'session' || route[1] === 'assessment'));
  const activeTab = top === 'today' ? '' : ['', 'train', 'life', 'progress', 'critique'].includes(top) ? top : top === 'routine' ? 'life' : top === 'review' ? 'progress' : top === 'settings' ? '' : '';

  return (
    <div className="app">
      <Boundary k={route.join('/')}>{setup ? <Setup /> : screenFor(route)}</Boundary>
      {!full && (
        <nav className="tabbar" aria-label="Main">
          <div className="tabbar-inner">
            {TABS.map((t) => {
              const Icon = t.icon;
              const on = activeTab === t.id;
              return (
                <button key={t.id} className={`tab${on ? ' on' : ''}`} aria-current={on ? 'page' : undefined} onClick={() => go('/' + t.id)}>
                  <Icon size={22} strokeWidth={on ? 2.2 : 1.8} />
                  {t.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
      <div className="toasts" aria-live="polite">
        {saveError && <div className="toast" style={{ borderColor: 'var(--bad)' }}>{saveError}</div>}
        {loadError && <div className="toast" style={{ borderColor: 'var(--warn)' }}>Saved data could not be read ({loadError}). A copy was kept; started fresh.</div>}
        {toasts.map((t) => <div key={t.id} className="toast">{t.text}</div>)}
      </div>
    </div>
  );
}
