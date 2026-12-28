import { useEffect, useRef } from 'react';
import { App as CapacitorApp } from '@capacitor/app';
import { Capacitor, type PluginListenerHandle } from '@capacitor/core';

export type BackActionOutcome =
  | 'dismissed-overlay'
  | 'blocked-unsaved'
  | 'navigated-back'
  | 'navigated-root'
  | 'exited-app';

export interface BackNavigationContext {
  /** Whether CreatorFlow has a previous route in its in-app navigation history. */
  canNavigateBack: boolean;
  /** Whether the user is genuinely at the root screen (e.g. 'dashboard' with depth === 0). */
  isAtRootScreen: boolean;
  /** Step back through CreatorFlow's browser/hash history stack. */
  navigateBack: () => void;
  /** Return to the root screen when depth === 0 on a non-root deep-linked route. */
  navigateToRoot: () => void;
  /** Exit the native Android application (Capacitor App.exitApp). */
  exitApp: () => void | Promise<void>;
}

interface LayerEntry {
  id: number;
  onDismiss: () => void;
}

interface UnsavedGuardEntry {
  id: number;
  hasUnsavedChanges: () => boolean;
  onBlocked: () => void;
}

interface FlushSaveEntry {
  id: number;
  onFlush: () => void;
}

let nextRegistryId = 1;
const dismissibleLayers: LayerEntry[] = [];
const unsavedGuards: UnsavedGuardEntry[] = [];
const flushSaveHooks: FlushSaveEntry[] = [];

/**
 * Registers a dismissible overlay (modal, drawer, popover, menu) on a LIFO stack.
 * Topmost layer is dismissed first when the Android hardware back button is pressed.
 */
export function registerDismissibleLayer(onDismiss: () => void): () => void {
  const id = nextRegistryId++;
  dismissibleLayers.push({ id, onDismiss });
  return () => {
    const idx = dismissibleLayers.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      dismissibleLayers.splice(idx, 1);
    }
  };
}

/**
 * Registers a guard that prevents navigating away / exiting when a form holds unsaved edits.
 */
export function registerUnsavedGuard(
  hasUnsavedChanges: () => boolean,
  onBlocked: () => void
): () => void {
  const id = nextRegistryId++;
  unsavedGuards.push({ id, hasUnsavedChanges, onBlocked });
  return () => {
    const idx = unsavedGuards.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      unsavedGuards.splice(idx, 1);
    }
  };
}

/**
 * Registers a debounced auto-save flush callback executed prior to navigating away.
 */
export function registerFlushPendingSave(onFlush: () => void): () => void {
  const id = nextRegistryId++;
  flushSaveHooks.push({ id, onFlush });
  return () => {
    const idx = flushSaveHooks.findIndex((entry) => entry.id === id);
    if (idx !== -1) {
      flushSaveHooks.splice(idx, 1);
    }
  };
}

export function getActiveDismissibleLayerCount(): number {
  return dismissibleLayers.length;
}

/**
 * React hook to bind a dismissible modal, drawer, or menu without re-registering on re-renders.
 */
export function useBackLayer(isActive: boolean, onDismiss: () => void): void {
  const dismissRef = useRef(onDismiss);
  dismissRef.current = onDismiss;

  useEffect(() => {
    if (!isActive) return;
    return registerDismissibleLayer(() => {
      dismissRef.current();
    });
  }, [isActive]);
}

/**
 * React hook to protect unsaved user input from being lost on hardware back navigation.
 */
export function useUnsavedBackGuard(
  hasUnsavedChanges: boolean,
  onBlocked: () => void
): void {
  const dirtyRef = useRef(hasUnsavedChanges);
  dirtyRef.current = hasUnsavedChanges;
  const blockedRef = useRef(onBlocked);
  blockedRef.current = onBlocked;

  useEffect(() => {
    if (!hasUnsavedChanges) return;
    return registerUnsavedGuard(
      () => dirtyRef.current,
      () => blockedRef.current()
    );
  }, [hasUnsavedChanges]);
}

/**
 * React hook to flush debounced editor drafts immediately when navigating via back button.
 */
export function useFlushPendingSave(isDirty: boolean, onFlush: () => void): void {
  const flushRef = useRef(onFlush);
  flushRef.current = onFlush;

  useEffect(() => {
    if (!isDirty) return;
    return registerFlushPendingSave(() => {
      flushRef.current();
    });
  }, [isDirty]);
}

let lastBlockedContext: BackNavigationContext | null = null;
let bypassGuardsOnce = false;

/**
 * Executes CreatorFlow's deterministic Android hardware back button decision tree:
 * 1. Dismiss topmost open modal / drawer / menu.
 * 2. Block navigation if a form has unsaved edits and trigger confirmation UI.
 * 3. Flush any pending debounced studio saves.
 * 4. Navigate backward through CreatorFlow's navigation history (or return to root dashboard).
 * 5. Exit the Android app only when genuinely at the root screen with no dismissible UI open.
 */
export async function executeBackNavigation(
  ctx: BackNavigationContext
): Promise<BackActionOutcome> {
  if (dismissibleLayers.length > 0) {
    const topLayer = dismissibleLayers[dismissibleLayers.length - 1];
    topLayer.onDismiss();
    return 'dismissed-overlay';
  }

  if (!bypassGuardsOnce) {
    for (let i = unsavedGuards.length - 1; i >= 0; i -= 1) {
      const guard = unsavedGuards[i];
      if (guard.hasUnsavedChanges()) {
        lastBlockedContext = ctx;
        guard.onBlocked();
        return 'blocked-unsaved';
      }
    }
  }
  bypassGuardsOnce = false;
  lastBlockedContext = null;

  for (const hook of [...flushSaveHooks]) {
    try {
      hook.onFlush();
    } catch {
      // Never block navigation if a flush hook throws
    }
  }

  if (ctx.canNavigateBack) {
    ctx.navigateBack();
    return 'navigated-back';
  }

  if (!ctx.isAtRootScreen) {
    ctx.navigateToRoot();
    return 'navigated-root';
  }

  await ctx.exitApp();
  return 'exited-app';
}

/**
 * Resumes a previously blocked back navigation after the user explicitly chooses to discard unsaved edits.
 */
export async function resumeBlockedBackNavigation(): Promise<BackActionOutcome | null> {
  const ctx = lastBlockedContext;
  if (!ctx) return null;
  lastBlockedContext = null;
  bypassGuardsOnce = true;
  return executeBackNavigation(ctx);
}

let activeListenerPromise: Promise<PluginListenerHandle> | null = null;

/**
 * Attaches a single @capacitor/app `backButton` listener on native Capacitor Android/iOS platforms.
 * Prevents duplicate registrations across React re-renders or StrictMode remounts.
 */
export function attachCapacitorBackButtonListener(
  getContext: () => BackNavigationContext
): () => void {
  if (typeof window === 'undefined' || !Capacitor.isNativePlatform()) {
    return () => {};
  }

  let disposed = false;

  if (!activeListenerPromise) {
    activeListenerPromise = CapacitorApp.addListener('backButton', () => {
      void executeBackNavigation(getContext());
    }).catch(() => {
      activeListenerPromise = null;
      return {
        remove: async () => {},
      } as PluginListenerHandle;
    });
  }

  return () => {
    disposed = true;
    const pending = activeListenerPromise;
    activeListenerPromise = null;
    if (pending) {
      void pending.then((handle) => {
        if (disposed) {
          return handle.remove();
        }
        return undefined;
      });
    }
  };
}

export function resetBackHandlerRegistryForTests(): void {
  dismissibleLayers.length = 0;
  unsavedGuards.length = 0;
  flushSaveHooks.length = 0;
  activeListenerPromise = null;
}
