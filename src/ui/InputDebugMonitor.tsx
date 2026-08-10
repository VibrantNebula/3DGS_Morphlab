import { useSyncExternalStore } from "react";
import type { InputRouter } from "../input/InputRouter";

export function InputDebugMonitor({ inputRouter }: { readonly inputRouter: InputRouter }) {
  const events = useSyncExternalStore(
    inputRouter.subscribeDebug.bind(inputRouter),
    inputRouter.readDebugEvents.bind(inputRouter),
    inputRouter.readDebugEvents.bind(inputRouter),
  );

  if (events.length === 0) {
    return (
      <div className="input-debug-monitor">
        <p className="perf-panel__note">
          No input received yet. Press a movement key, drag the view, or use touch controls.
        </p>
      </div>
    );
  }

  return (
    <div className="input-debug-monitor" aria-label="Debug input monitor">
      <div className="input-debug-monitor__header">
        <span>Physical Input</span>
        <span>Resolved Action</span>
        <span>State</span>
        <span>Value</span>
      </div>
      {events.slice(0, 8).map((event) => (
        <div className="input-debug-monitor__row" key={`${event.timestampMs}-${event.action}`}>
          <span>{event.physicalInput}</span>
          <span>{event.resolvedBinding}</span>
          <span>{event.state}</span>
          <span>{event.value.toFixed(2)}</span>
        </div>
      ))}
    </div>
  );
}
