import { useSyncExternalStore } from "react";

export class ExternalSnapshotStore<Snapshot> {
  private readonly listeners = new Set<() => void>();
  private snapshot: Snapshot;

  constructor(initialSnapshot: Snapshot) {
    this.snapshot = initialSnapshot;
  }

  readonly getSnapshot = (): Snapshot => this.snapshot;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  readonly update = (snapshot: Snapshot): void => {
    if (Object.is(snapshot, this.snapshot)) {
      return;
    }
    this.snapshot = snapshot;
    for (const listener of this.listeners) {
      listener();
    }
  };
}

export interface ExternalSnapshotSource<Snapshot> {
  readonly getSnapshot: () => Snapshot;
  readonly subscribe: (listener: () => void) => () => void;
}

export function useExternalSnapshot<Snapshot>(store: ExternalSnapshotSource<Snapshot>): Snapshot {
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
