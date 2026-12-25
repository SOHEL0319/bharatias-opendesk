import {
  createContext,
  createElement,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
} from 'react';

export interface AppHistorySnapshot {
  app: 'bharatias';
  view: string;
  tab: string | null;
  modal: string | null;
  panel: string | null;
}

interface InternalHistoryState extends AppHistorySnapshot {
  _cushion?: boolean;
}

export interface UseAppHistoryOptions {
  view: string;
  tab?: string | null;
  modal?: string | null;
  panel?: string | null;
  rootView?: string;
  onRestoreState: (snapshot: AppHistorySnapshot) => void;
}

export interface AppHistoryController {
  pushSnapshot: (partial: Partial<Omit<AppHistorySnapshot, 'app'>>) => void;
  replaceSnapshot: (partial: Partial<Omit<AppHistorySnapshot, 'app'>>) => void;
  pushView: (view: string, tab?: string | null) => void;
  pushTab: (tab: string | null) => void;
  openModal: (modalId: string, onBackClose?: () => void) => void;
  closeModal: (modalId?: string) => void;
  openPanel: (panelId: string, onBackCollapse?: () => void) => void;
  closePanel: (panelId?: string) => void;
  registerModalHandler: (modalId: string, onBackClose: () => void) => () => void;
  registerPanelHandler: (panelId: string, onBackCollapse: () => void) => () => void;
  registerTabHandler: (view: string, onRestoreTab: (tab: string | null) => void) => () => void;
}

function isBharatIasState(raw: unknown): raw is InternalHistoryState {
  return (
    typeof raw === 'object' &&
    raw !== null &&
    (raw as { app?: unknown }).app === 'bharatias' &&
    typeof (raw as { view?: unknown }).view === 'string'
  );
}

function normalizeSnapshot(
  input: Partial<Omit<AppHistorySnapshot, 'app'>>,
  fallback: AppHistorySnapshot,
): AppHistorySnapshot {
  return {
    app: 'bharatias',
    view: input.view !== undefined ? input.view : fallback.view,
    tab: input.tab !== undefined ? input.tab : fallback.tab,
    modal: input.modal !== undefined ? input.modal : fallback.modal,
    panel: input.panel !== undefined ? input.panel : fallback.panel,
  };
}

export function areHistorySnapshotsEqual(
  a: Pick<AppHistorySnapshot, 'view' | 'tab' | 'modal' | 'panel'>,
  b: Pick<AppHistorySnapshot, 'view' | 'tab' | 'modal' | 'panel'>,
): boolean {
  return (
    a.view === b.view &&
    (a.tab ?? null) === (b.tab ?? null) &&
    (a.modal ?? null) === (b.modal ?? null) &&
    (a.panel ?? null) === (b.panel ?? null)
  );
}

export function useAppHistory({
  view,
  tab = null,
  modal = null,
  panel = null,
  rootView = 'daily',
  onRestoreState,
}: UseAppHistoryOptions): AppHistoryController {
  const currentRef = useRef<AppHistorySnapshot>({
    app: 'bharatias',
    view,
    tab,
    modal,
    panel,
  });

  // Track active overlay/panel IDs triggered by child components (drawers, cards, briefings)
  const localModalRef = useRef<string | null>(modal);
  const localPanelRef = useRef<string | null>(panel);
  const localTabRef = useRef<string | null>(tab);
  const prevControlledModalRef = useRef<string | null>(modal);
  const prevControlledPanelRef = useRef<string | null>(panel);
  const prevControlledTabRef = useRef<string | null>(tab);

  const modalClosersRef = useRef<Map<string, () => void>>(new Map());
  const panelClosersRef = useRef<Map<string, () => void>>(new Map());
  const tabSettersRef = useRef<Map<string, (nextTab: string | null) => void>>(new Map());
  const onRestoreRef = useRef(onRestoreState);
  onRestoreRef.current = onRestoreState;

  if (modal !== prevControlledModalRef.current) {
    localModalRef.current = modal;
    prevControlledModalRef.current = modal;
  }
  if (panel !== prevControlledPanelRef.current) {
    localPanelRef.current = panel;
    prevControlledPanelRef.current = panel;
  }
  if (tab !== prevControlledTabRef.current) {
    localTabRef.current = tab;
    prevControlledTabRef.current = tab;
  }

  // Keep synced with top-level controlled props
  currentRef.current = {
    app: 'bharatias',
    view,
    tab: localTabRef.current ?? tab,
    modal: localModalRef.current ?? modal,
    panel: localPanelRef.current ?? panel,
  };

  // Track when an overlay entry was replaced in-place by UI close button so Back skips the duplicate
  const replacedEntryCountRef = useRef(0);

  // Initialize root entry + root-guard cushion on mount
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const rootSnapshot: AppHistorySnapshot = {
      app: 'bharatias',
      view: rootView,
      tab: null,
      modal: null,
      panel: null,
    };

    const existing = window.history.state;
    if (!isBharatIasState(existing)) {
      window.history.replaceState(rootSnapshot, '');
      window.history.pushState({ ...rootSnapshot, _cushion: true } satisfies InternalHistoryState, '');
    } else if (!existing._cushion) {
      window.history.pushState({ ...existing, _cushion: true } satisfies InternalHistoryState, '');
    }
  }, [rootView]);

  const pushSnapshot = useCallback(
    (partial: Partial<Omit<AppHistorySnapshot, 'app'>>) => {
      if (typeof window === 'undefined') return;
      const next = normalizeSnapshot(partial, currentRef.current);
      if (areHistorySnapshotsEqual(currentRef.current, next)) {
        return;
      }
      currentRef.current = next;
      localTabRef.current = next.tab;
      localModalRef.current = next.modal;
      localPanelRef.current = next.panel;
      window.history.pushState(next, '');
    },
    [],
  );

  const replaceSnapshot = useCallback(
    (partial: Partial<Omit<AppHistorySnapshot, 'app'>>) => {
      if (typeof window === 'undefined') return;
      const next = normalizeSnapshot(partial, currentRef.current);
      currentRef.current = next;
      localTabRef.current = next.tab;
      localModalRef.current = next.modal;
      localPanelRef.current = next.panel;
      window.history.replaceState(next, '');
    },
    [],
  );

  const pushView = useCallback(
    (nextView: string, nextTab: string | null = null) => {
      pushSnapshot({
        view: nextView,
        tab: nextTab,
        modal: null,
        panel: null,
      });
    },
    [pushSnapshot],
  );

  const pushTab = useCallback(
    (nextTab: string | null) => {
      pushSnapshot({
        tab: nextTab,
        modal: null,
      });
    },
    [pushSnapshot],
  );

  const openModal = useCallback(
    (modalId: string, onBackClose?: () => void) => {
      if (onBackClose) {
        modalClosersRef.current.set(modalId, onBackClose);
      }
      pushSnapshot({ modal: modalId });
    },
    [pushSnapshot],
  );

  const closeModal = useCallback(
    (modalId?: string) => {
      if (typeof window === 'undefined') return;
      const activeModal = currentRef.current.modal;
      if (!activeModal || (modalId && activeModal !== modalId)) {
        return;
      }
      replacedEntryCountRef.current += 1;
      replaceSnapshot({ modal: null });
    },
    [replaceSnapshot],
  );

  const openPanel = useCallback(
    (panelId: string, onBackCollapse?: () => void) => {
      if (onBackCollapse) {
        panelClosersRef.current.set(panelId, onBackCollapse);
      }
      pushSnapshot({ panel: panelId });
    },
    [pushSnapshot],
  );

  const closePanel = useCallback(
    (panelId?: string) => {
      if (typeof window === 'undefined') return;
      const activePanel = currentRef.current.panel;
      if (!activePanel || (panelId && activePanel !== panelId)) {
        return;
      }
      replacedEntryCountRef.current += 1;
      replaceSnapshot({ panel: null });
    },
    [replaceSnapshot],
  );

  const registerModalHandler = useCallback((modalId: string, onBackClose: () => void) => {
    modalClosersRef.current.set(modalId, onBackClose);
    return () => {
      if (modalClosersRef.current.get(modalId) === onBackClose) {
        modalClosersRef.current.delete(modalId);
      }
    };
  }, []);

  const registerPanelHandler = useCallback((panelId: string, onBackCollapse: () => void) => {
    panelClosersRef.current.set(panelId, onBackCollapse);
    return () => {
      if (panelClosersRef.current.get(panelId) === onBackCollapse) {
        panelClosersRef.current.delete(panelId);
      }
    };
  }, []);

  const registerTabHandler = useCallback(
    (targetView: string, onRestoreTab: (nextTab: string | null) => void) => {
      tabSettersRef.current.set(targetView, onRestoreTab);
      return () => {
        if (tabSettersRef.current.get(targetView) === onRestoreTab) {
          tabSettersRef.current.delete(targetView);
        }
      };
    },
    [],
  );

  // Unified popstate handler enforcing Back-gesture priority:
  // 1. Close open modal/drawer
  // 2. Collapse expanded panel
  // 3. Return to previous tab/view
  // 4. Maintain root-guard entry on Dashboard so stray swipes never exit
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const handlePopState = (event: PopStateEvent) => {
      const prev = currentRef.current;
      const rawTarget = event.state;
      const target: InternalHistoryState = isBharatIasState(rawTarget)
        ? rawTarget
        : {
            app: 'bharatias',
            view: rootView,
            tab: null,
            modal: null,
            panel: null,
          };

      const isAtRootDashboard =
        target.view === rootView &&
        !target.tab &&
        !target.modal &&
        !target.panel;

      // Skip redundant entry left behind when user closed an overlay via UI 'X' button
      if (
        replacedEntryCountRef.current > 0 &&
        areHistorySnapshotsEqual(prev, target) &&
        !isAtRootDashboard
      ) {
        replacedEntryCountRef.current = Math.max(0, replacedEntryCountRef.current - 1);
        window.history.back();
        return;
      }

      // Priority 1: Close open modal/drawer first
      if (prev.modal && target.modal === prev.modal) {
        const forced: AppHistorySnapshot = { ...prev, modal: null };
        currentRef.current = forced;
        localModalRef.current = null;
        modalClosersRef.current.get(prev.modal)?.();
        onRestoreRef.current(forced);
        return;
      }

      if (prev.modal && !target.modal) {
        modalClosersRef.current.get(prev.modal)?.();
      }

      // Priority 2: Collapse expanded inline panel
      if (!prev.modal && prev.panel && target.panel === prev.panel && target.view === prev.view) {
        const forced: AppHistorySnapshot = { ...prev, panel: null };
        currentRef.current = forced;
        localPanelRef.current = null;
        panelClosersRef.current.get(prev.panel)?.();
        onRestoreRef.current(forced);
        return;
      }

      if (prev.panel && (!target.panel || target.view !== prev.view)) {
        panelClosersRef.current.get(prev.panel)?.();
      }

      // Priority 3: Restore previous tab/view without reload
      const restored: AppHistorySnapshot = {
        app: 'bharatias',
        view: target.view,
        tab: target.tab ?? null,
        modal: target.modal ?? null,
        panel: target.panel ?? null,
      };
      currentRef.current = restored;
      localTabRef.current = restored.tab;
      localModalRef.current = restored.modal;
      localPanelRef.current = restored.panel;

      if (restored.modal) {
        // Only reopen a registered modal if returning into a nested modal flow
        onRestoreRef.current(restored);
      } else {
        onRestoreRef.current(restored);
      }

      const tabSetter = tabSettersRef.current.get(restored.view);
      if (tabSetter) {
        tabSetter(restored.tab);
      }

      // Priority 4: Re-arm root-guard cushion whenever Back lands on the root anchor entry
      if (isAtRootDashboard && !target._cushion) {
        window.history.pushState(
          {
            app: 'bharatias',
            view: rootView,
            tab: null,
            modal: null,
            panel: null,
            _cushion: true,
          } satisfies InternalHistoryState,
          '',
        );
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [rootView]);

  return useMemo<AppHistoryController>(
    () => ({
      pushSnapshot,
      replaceSnapshot,
      pushView,
      pushTab,
      openModal,
      closeModal,
      openPanel,
      closePanel,
      registerModalHandler,
      registerPanelHandler,
      registerTabHandler,
    }),
    [
      pushSnapshot,
      replaceSnapshot,
      pushView,
      pushTab,
      openModal,
      closeModal,
      openPanel,
      closePanel,
      registerModalHandler,
      registerPanelHandler,
      registerTabHandler,
    ],
  );
}

const AppHistoryContext = createContext<AppHistoryController | null>(null);

export function AppHistoryProvider({
  controller,
  children,
}: {
  controller: AppHistoryController;
  children: ReactNode;
}) {
  return createElement(AppHistoryContext.Provider, { value: controller }, children);
}

export function useOptionalAppHistory(): AppHistoryController | null {
  return useContext(AppHistoryContext);
}
