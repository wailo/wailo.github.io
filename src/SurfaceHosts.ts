import { shallowReactive } from 'vue'

/**
 * Surfaces that outlive a layout. The cockpit is not listed: it owns the
 * rendering canvas and occupies the same pane in every layout. The airport
 * surface is pilot-mode-only: the pilot Airport drawer hosts it, while
 * Instructor shows the Airport tab inside the Flight Model surface.
 */
export type SurfaceId =
  | 'realtime'
  | 'simulation'
  | 'autopilot'
  | 'flightmodel'
  | 'classroom'
  | 'learningmodules'
  | 'prompt'
  | 'airport'

/**
 * Layouts only move panel surfaces; they do not own them. A surface is mounted
 * once at the application root and teleported into whichever host the active
 * layout (or drawer) currently provides.
 *
 * The map is shallow: its values are DOM nodes, and Teleport must receive the
 * real element, never a reactive proxy of one.
 */
const hosts = shallowReactive(new Map<SurfaceId, HTMLElement>())

export function registerSurfaceHost(surface: SurfaceId, element: HTMLElement) {
  hosts.set(surface, element)
}

export function unregisterSurfaceHost(surface: SurfaceId, element: HTMLElement | null) {
  // A layout switch can mount the new host before the old one unmounts, so only
  // the current holder may clear the entry.
  if (element && hosts.get(surface) === element) hosts.delete(surface)
}

export function getSurfaceHost(surface: SurfaceId): HTMLElement | null {
  return hosts.get(surface) ?? null
}
