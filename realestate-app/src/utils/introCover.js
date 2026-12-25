// Is the opening intro covering the app right now?
// The home page is built behind the intro so the fly-through is smooth, but its 3D should not keep
// drawing frames nobody can see. 3D scenes read this and pause while the intro is on top.
import { useSyncExternalStore } from 'react';

let covered = false;
const subs = new Set();

export function setIntroCover(v) {
  if (covered === v) return;
  covered = v;
  subs.forEach(fn => fn());
}

export function useIntroCover() {
  return useSyncExternalStore(fn => { subs.add(fn); return () => subs.delete(fn); }, () => covered, () => false);
}
