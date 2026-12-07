import type { ReactNode } from 'react';
import { fmtLong } from '../lib/dates';
import { MODULE_NAMES, moduleActive, moduleStartsOn } from '../domain/tasks';
import type { ModuleId } from '../domain/types';
import { useStore } from '../store/store';

/** Shows when a gradually-introduced module joins the plan, with an option to start early. Content stays browsable. */
export function ModuleGate({ id, children }: { id: ModuleId; children?: ReactNode }) {
  const { state, today, update, toast } = useStore();
  const active = moduleActive(state, id, today);
  if (active) {
    return children ? <>{children}</> : null;
  }
  const paused = state.settings.pausedModules[id];
  return (
    <div className="card navy stack">
      <div className="title-sm">{paused ? `${MODULE_NAMES[id]} is paused` : `${MODULE_NAMES[id]} joins your plan on ${fmtLong(moduleStartsOn(state, id))}`}</div>
      <p className="small muted">{paused ? 'You paused this module. Resume it whenever you are ready.' : 'New habits are added one at a time so the daily routine stays small. You can browse everything now, or start early if your current routine already feels easy.'}</p>
      <button className="btn block" onClick={() => {
        update((d) => { if (paused) delete d.settings.pausedModules[id]; else d.settings.earlyModules[id] = true; });
        toast(`${MODULE_NAMES[id]} added to your plan.`);
      }}>{paused ? 'Resume' : 'Start now'}</button>
    </div>
  );
}
