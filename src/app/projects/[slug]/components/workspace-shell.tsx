"use client";

import { startTransition, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { io } from "socket.io-client";

import { createColumn, createTask, deleteSavedView, renameSavedView, saveSavedView } from "../actions";
import { ActivityBoardDrawer } from "./activity-board-drawer";
import { ArchivedTasksDialog } from "./archived-tasks-dialog";
import { BoardDnd } from "./board-dnd";
import { ArchiveIcon, BoltIcon, CheckIcon, ChevronDownIcon, CloseIcon, FilterIcon, InfoIcon, LoaderIcon, PanelIcon, PencilIcon, PlusIcon, SaveIcon, SearchIcon, UserCircleIcon } from "./icons";
import { markLocalRealtimeMutation, shouldSuppressNextRealtimeRefresh } from "./local-realtime-mutation";
import { ProjectMembersDialog } from "./project-members-dialog";
import { SubmitButton } from "./submit-button";
import { ToastViewport } from "./toast-viewport";
import { showToast } from "./toast-events";
import type { ActivityFilterValue, BoardArchivedTask, BoardColumn, BoardDensity, BoardMember, BoardProjectActivity, BoardProjectInvite, BoardSavedView, BoardTask } from "./types";
import type { ProjectPresenceMember, ProjectPresenceState, ProjectRealtimeEvent } from "@/lib/realtime-events";
import { taskLabelOptions } from "@/lib/task-metadata";

type WorkspaceShellProps = {
  projectSlug: string;
  projectName: string;
  totalTasks: number;
  columns: BoardColumn[];
  members: BoardMember[];
  pendingInvites: BoardProjectInvite[];
  savedViews: BoardSavedView[];
  projectActivity: BoardProjectActivity[];
  archivedTasks: BoardArchivedTask[];
  currentUser: BoardMember;
};

type AssigneeFilterValue = "all" | "me" | "unassigned";
type DueDateFilterValue = "all" | "overdue" | "upcoming" | "no-date";
const densityOptions: Array<{ value: BoardDensity; label: string }> = [
  { value: "compact", label: "Compact" },
  { value: "comfortable", label: "Comfortable" },
  { value: "expanded", label: "Expanded" },
];
const DENSITY_STORAGE_KEY = "mini-trello:board-density";
const SELECTED_COLUMN_STORAGE_KEY = "mini-trello:selected-column-id";
const ACTIVITY_LAST_SEEN_STORAGE_KEY = "mini-trello:activity-last-seen-at";
const ACTIVITY_HIGHLIGHT_CLASSES = ["ring-2", "ring-amber-300", "ring-offset-2", "ring-offset-zinc-950", "shadow-[0_0_0_1px_rgba(251,191,36,0.18)]"];
const HEADER_ACTION_BUTTON_CLASSNAME = "inline-flex h-10 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/70 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100";
const HEADER_ACTION_ICON_CLASSNAME = "h-3.5 w-3.5";
const HEADER_BADGE_CLASSNAME = "inline-flex h-8 items-center rounded-full border border-zinc-700 bg-zinc-900/70 px-3 text-[9px] uppercase tracking-[0.18em] text-stone-300";
const FILTER_META_BADGE_CLASSNAME = "inline-flex h-10 items-center rounded-full border px-3 text-[10px] uppercase tracking-[0.16em]";
const DENSITY_BUTTON_CLASSNAME = "inline-flex h-8 items-center rounded-full border px-3 text-[9px] uppercase tracking-[0.18em] transition";
const FILTER_SELECT_WRAPPER_CLASSNAME = "relative h-10 min-w-[11.5rem]";
const FILTER_SELECT_CLASSNAME = "h-10 w-full appearance-none rounded-full border border-zinc-700 bg-zinc-900/70 pl-3 pr-9 text-[10px] uppercase tracking-[0.16em] text-stone-300 outline-none transition hover:border-zinc-500 focus:border-amber-300";
const SAVED_VIEWS_META_BADGE_CLASSNAME = "inline-flex h-8 items-center rounded-full border px-3 text-[9px] uppercase tracking-[0.18em]";
const SAVED_VIEW_ITEM_CLASSNAME = "flex h-8 items-center gap-1 rounded-full border pr-1 transition";

function getMemberInitials(member: { name: string | null; email: string }) {
  const label = member.name?.trim() || member.email;
  const parts = label.split(/\s+/).filter(Boolean);

  if (parts.length === 0) {
    return "?";
  }

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0] ?? ""}${parts[1][0] ?? ""}`.toUpperCase();
}

function getFilterSignature(
  searchQuery: string,
  labelFilter: string,
  assigneeFilter: AssigneeFilterValue,
  dueDateFilter: DueDateFilterValue,
) {
  return JSON.stringify({
    searchQuery: searchQuery.trim().toLowerCase(),
    labelFilter,
    assigneeFilter,
    dueDateFilter,
  });
}

function getSavedViewSignature(savedView: BoardSavedView) {
  return getFilterSignature(
    savedView.searchQuery ?? "",
    savedView.labelFilter ?? "all",
    (savedView.assigneeFilter as AssigneeFilterValue | null) ?? "all",
    (savedView.dueDateFilter as DueDateFilterValue | null) ?? "all",
  );
}

function getActivityTimestamp(value: string | Date) {
  const date = value instanceof Date ? value : new Date(value);

  if (Number.isNaN(date.getTime())) {
    return 0;
  }

  return date.getTime();
}

function taskMatchesFilters(
  task: BoardTask,
  currentUser: BoardMember,
  labelFilter: string,
  assigneeFilter: AssigneeFilterValue,
  dueDateFilter: DueDateFilterValue,
  searchQuery: string,
) {
  if (searchQuery) {
    const searchableText = [
      task.title,
      task.description ?? "",
      ...task.checklistItems.map((item) => item.title),
      ...task.comments.map((comment) => comment.content),
    ]
      .join(" ")
      .toLowerCase();

    if (!searchableText.includes(searchQuery)) {
      return false;
    }
  }

  if (labelFilter !== "all" && task.label !== labelFilter) {
    return false;
  }

  if (assigneeFilter === "me" && task.assigneeId !== currentUser.id) {
    return false;
  }

  if (assigneeFilter === "unassigned" && task.assigneeId) {
    return false;
  }

  const dueDate = task.dueDate ? new Date(task.dueDate) : null;
  const hasValidDueDate = Boolean(dueDate && !Number.isNaN(dueDate.getTime()));

  if (dueDateFilter === "no-date") {
    return !hasValidDueDate;
  }

  if (dueDateFilter === "overdue") {
    return hasValidDueDate ? (dueDate as Date).getTime() < Date.now() : false;
  }

  if (dueDateFilter === "upcoming") {
    if (!hasValidDueDate) {
      return false;
    }

    const now = Date.now();
    const dueTime = (dueDate as Date).getTime();
    return dueTime >= now && dueTime <= now + 1000 * 60 * 60 * 24 * 7;
  }

  return true;
}

export function WorkspaceShell({ projectSlug, projectName, totalTasks, columns, members, pendingInvites, savedViews, projectActivity, archivedTasks, currentUser }: WorkspaceShellProps) {
  const router = useRouter();
  const [density, setDensity] = useState<BoardDensity>("compact");
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isMembersOpen, setIsMembersOpen] = useState(false);
  const [isArchiveOpen, setIsArchiveOpen] = useState(false);
  const [paletteMode, setPaletteMode] = useState<"column" | "task">("column");
  const [paletteQuery, setPaletteQuery] = useState("");
  const [selectedColumnId, setSelectedColumnId] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [savedViewName, setSavedViewName] = useState("");
  const [renamingSavedViewId, setRenamingSavedViewId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [labelFilter, setLabelFilter] = useState<string>("all");
  const [assigneeFilter, setAssigneeFilter] = useState<AssigneeFilterValue>("all");
  const [dueDateFilter, setDueDateFilter] = useState<DueDateFilterValue>("all");
  const [isActivityOpen, setIsActivityOpen] = useState(false);
  const [activityFilter, setActivityFilter] = useState<ActivityFilterValue>("all");
  const [pendingActivityTaskId, setPendingActivityTaskId] = useState<string | null>(null);
  const [lastActivitySeenAt, setLastActivitySeenAt] = useState<number>(0);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isRealtimeConnected, setIsRealtimeConnected] = useState(false);
  const [isRealtimeRefreshing, setIsRealtimeRefreshing] = useState(false);
  const [lastRealtimeUpdateAt, setLastRealtimeUpdateAt] = useState<number | null>(null);
  const [presenceMembers, setPresenceMembers] = useState<ProjectPresenceMember[]>([]);
  const [isPresencePanelOpen, setIsPresencePanelOpen] = useState(false);
  const [liveUpdateCount, setLiveUpdateCount] = useState(0);
  const [pendingSavedViewId, setPendingSavedViewId] = useState<string | null>(null);
  const [pendingSavedViewMode, setPendingSavedViewMode] = useState<"rename" | "delete" | null>(null);
  const columnNameInputRef = useRef<HTMLInputElement | null>(null);
  const paletteSearchInputRef = useRef<HTMLInputElement | null>(null);
  const taskTitleInputRef = useRef<HTMLInputElement | null>(null);
  const realtimeRefreshTimeoutRef = useRef<number | null>(null);
  const activityOpenRef = useRef(false);
  const presencePanelRef = useRef<HTMLDivElement | null>(null);

  function openPalette(mode: "column" | "task") {
    setPaletteMode(mode);
    setPaletteQuery("");
    setIsPaletteOpen(true);
  }

  useEffect(() => {
    const storedDensity = window.localStorage.getItem(DENSITY_STORAGE_KEY);
    const storedSelectedColumnId = window.localStorage.getItem(SELECTED_COLUMN_STORAGE_KEY) ?? "";
    const storedLastActivitySeenAt = window.localStorage.getItem(ACTIVITY_LAST_SEEN_STORAGE_KEY);
    const nextDensity =
      storedDensity === "compact" || storedDensity === "comfortable" || storedDensity === "expanded"
        ? storedDensity
        : "compact";
    const nextLastActivitySeenAt = storedLastActivitySeenAt ? Number(storedLastActivitySeenAt) : Date.now();

    const animationFrameId = window.requestAnimationFrame(() => {
      setDensity(nextDensity);
      setSelectedColumnId(storedSelectedColumnId);
      setLastActivitySeenAt(Number.isFinite(nextLastActivitySeenAt) ? nextLastActivitySeenAt : Date.now());
      setIsHydrated(true);
    });

    if (!storedLastActivitySeenAt) {
      window.localStorage.setItem(ACTIVITY_LAST_SEEN_STORAGE_KEY, String(Date.now()));
    }

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();

        if (isPaletteOpen) {
          setIsPaletteOpen(false);
          return;
        }

        openPalette("task");
      }

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "b") {
        event.preventDefault();
        setIsInfoOpen((currentValue) => !currentValue);
      }

      if (event.key === "Escape") {
        setIsPaletteOpen(false);
        setIsInfoOpen(false);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isPaletteOpen]);

  useEffect(() => {
    if (!isPaletteOpen) {
      return;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      if (paletteMode === "column") {
        columnNameInputRef.current?.focus();
        return;
      }

      paletteSearchInputRef.current?.focus();
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [isPaletteOpen, paletteMode]);

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    window.localStorage.setItem(DENSITY_STORAGE_KEY, density);
  }, [density, isHydrated]);

  useEffect(() => {
    activityOpenRef.current = isActivityOpen;
  }, [isActivityOpen]);

  useEffect(() => {
    if (!isPresencePanelOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!presencePanelRef.current?.contains(event.target as Node)) {
        setIsPresencePanelOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [isPresencePanelOpen]);

  useEffect(() => {
    const configuredRealtimeUrl = process.env.NEXT_PUBLIC_REALTIME_URL?.trim();
    const realtimeUrl = configuredRealtimeUrl || (process.env.NODE_ENV === "development" ? "http://localhost:3002" : null);

    if (!realtimeUrl) {
      setIsRealtimeConnected(false);
      setPresenceMembers([]);
      setIsPresencePanelOpen(false);
      return;
    }

    const socket = io(realtimeUrl, {
      transports: ["websocket", "polling"],
      reconnection: true,
    });

    socket.on("connect", () => {
      setIsRealtimeConnected(true);
      socket.emit("project:join", {
        projectSlug,
        userId: currentUser.id,
        name: currentUser.name,
        email: currentUser.email,
        image: currentUser.image,
      });
    });

    socket.on("disconnect", () => {
      setIsRealtimeConnected(false);
      setPresenceMembers([]);
      setIsPresencePanelOpen(false);
    });

    socket.on("project:updated", (event: ProjectRealtimeEvent) => {
      if (event.projectSlug !== projectSlug) {
        return;
      }

      if (shouldSuppressNextRealtimeRefresh()) {
        return;
      }

      setIsRealtimeRefreshing(true);
      setLastRealtimeUpdateAt(Date.now());

      if (!activityOpenRef.current) {
        setLiveUpdateCount((currentValue) => currentValue + 1);
      }

      if (realtimeRefreshTimeoutRef.current !== null) {
        window.clearTimeout(realtimeRefreshTimeoutRef.current);
      }

      realtimeRefreshTimeoutRef.current = window.setTimeout(() => {
        setIsRealtimeRefreshing(false);
        realtimeRefreshTimeoutRef.current = null;
      }, 1600);

      startTransition(() => {
        router.refresh();
      });
    });

    socket.on("project:presence", (presenceState: ProjectPresenceState) => {
      if (presenceState.projectSlug !== projectSlug) {
        return;
      }

      setPresenceMembers(presenceState.members);
    });

    return () => {
      if (realtimeRefreshTimeoutRef.current !== null) {
        window.clearTimeout(realtimeRefreshTimeoutRef.current);
        realtimeRefreshTimeoutRef.current = null;
      }

      socket.disconnect();
    };
  }, [currentUser.email, currentUser.id, currentUser.image, currentUser.name, projectSlug, router]);

  const totalColumns = columns.length;
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const isProjectOwner = members.some((member) => member.id === currentUser.id && member.role === "owner");
  const validSelectedColumnId = columns.some((column) => column.id === selectedColumnId)
    ? selectedColumnId
    : (columns[0]?.id ?? "");
  const normalizedPaletteQuery = paletteQuery.trim().toLowerCase();
  const filteredColumns = normalizedPaletteQuery
    ? columns.filter((column) => column.name.toLowerCase().includes(normalizedPaletteQuery))
    : columns;
  const paletteSelectedColumnId = filteredColumns.some((column) => column.id === validSelectedColumnId)
    ? validSelectedColumnId
    : (filteredColumns[0]?.id ?? validSelectedColumnId);
  const paletteSelectedColumnName =
    filteredColumns.find((column) => column.id === paletteSelectedColumnId)?.name ?? "";
  const allTasks = columns.flatMap((column) => column.tasks);
  const availableLabels = taskLabelOptions.filter((option) => allTasks.some((task) => task.label === option.value));
  const boardColumns = columns.map((column) => ({
    ...column,
    tasks: column.tasks.filter((task) => taskMatchesFilters(task, currentUser, labelFilter, assigneeFilter, dueDateFilter, normalizedSearchQuery)),
  }));
  const visibleTaskCount = boardColumns.reduce((count, column) => count + column.tasks.length, 0);
  const hasActiveTaskFilters = normalizedSearchQuery.length > 0 || labelFilter !== "all" || assigneeFilter !== "all" || dueDateFilter !== "all";
  const currentFilterSignature = getFilterSignature(searchQuery, labelFilter, assigneeFilter, dueDateFilter);
  const activeSavedView = savedViews.find((savedView) => getSavedViewSignature(savedView) === currentFilterSignature) ?? null;
  const activeSavedViewId = activeSavedView?.id ?? null;
  const hasSavedViewMatch = Boolean(activeSavedView);
  const hasUnsavedFilterChanges = hasActiveTaskFilters && !hasSavedViewMatch;
  const latestActivityTimestamp = projectActivity.reduce((latest, entry) => Math.max(latest, getActivityTimestamp(entry.createdAt)), 0);
  const unreadActivityCount = projectActivity.filter((entry) => getActivityTimestamp(entry.createdAt) > lastActivitySeenAt).length;
  const visiblePresenceMembers = presenceMembers.slice(0, 3);
  const extraPresenceCount = Math.max(0, presenceMembers.length - visiblePresenceMembers.length);
  const isSavedViewPending = pendingSavedViewId !== null;
  const totalPresenceConnections = presenceMembers.reduce((count, member) => count + member.connectionCount, 0);
  const activityNeedsAttention = liveUpdateCount > 0 && !isActivityOpen;
  const archivedTaskCount = archivedTasks.length;
  const realtimeStatusLabel = isRealtimeRefreshing
    ? "Syncing"
    : lastRealtimeUpdateAt && Date.now() - lastRealtimeUpdateAt < 5000
      ? "Updated now"
      : isRealtimeConnected
        ? "Live"
        : "Offline";

  useEffect(() => {
    if (!isHydrated) {
      return;
    }

    if (!validSelectedColumnId) {
      return;
    }

    window.localStorage.setItem(SELECTED_COLUMN_STORAGE_KEY, validSelectedColumnId);
  }, [validSelectedColumnId, isHydrated]);

  useEffect(() => {
    if (!pendingActivityTaskId || !isHydrated) {
      return;
    }

    const animationFrameId = window.requestAnimationFrame(() => {
      const taskCard = document.querySelector<HTMLElement>(`[data-task-card-id="${pendingActivityTaskId}"]`);
      const taskOpenButton = document.querySelector<HTMLButtonElement>(`[data-task-open-button-id="${pendingActivityTaskId}"]`);

      if (!taskCard) {
        return;
      }

      taskCard.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
      taskCard.classList.add(...ACTIVITY_HIGHLIGHT_CLASSES);
      taskOpenButton?.click();

      window.setTimeout(() => {
        taskCard.classList.remove(...ACTIVITY_HIGHLIGHT_CLASSES);
      }, 1800);

      setPendingActivityTaskId(null);
    });

    return () => {
      window.cancelAnimationFrame(animationFrameId);
    };
  }, [pendingActivityTaskId, boardColumns, isHydrated]);

  async function handleQuickCreateColumn(formData: FormData) {
    try {
      await createColumn(formData);
      showToast({ title: "Column created", description: "The new lane has been added to the board.", variant: "success" });
    } catch {
      showToast({ title: "Column not created", description: "Something went wrong while creating the column.", variant: "error" });
    }
  }

  async function handleQuickCreateTask(formData: FormData) {
    try {
      await createTask(formData);
      showToast({ title: "Task created", description: "The task has been added to the selected column.", variant: "success" });
    } catch {
      showToast({ title: "Task not created", description: "Something went wrong while creating the task.", variant: "error" });
    }
  }

  async function handleSaveView(formData: FormData) {
    try {
      await saveSavedView(formData);
      setSavedViewName("");
      router.refresh();
      showToast({ title: "View saved", description: "Your current board filters were saved.", variant: "success" });
    } catch {
      showToast({ title: "View not saved", description: "Something went wrong while saving this view.", variant: "error" });
    }
  }

  async function handleDeleteSavedView(savedViewId: string) {
    const formData = new FormData();
    formData.set("projectSlug", projectSlug);
    formData.set("savedViewId", savedViewId);

    try {
      markLocalRealtimeMutation();
      setPendingSavedViewId(savedViewId);
      setPendingSavedViewMode("delete");
      await deleteSavedView(formData);
      if (renamingSavedViewId === savedViewId) {
        setRenamingSavedViewId(null);
        setRenameValue("");
      }
      router.refresh();
      showToast({ title: "View removed", description: "The saved view was deleted.", variant: "success" });
    } catch {
      showToast({ title: "View not removed", description: "Something went wrong while deleting this saved view.", variant: "error" });
    } finally {
      setPendingSavedViewId(null);
      setPendingSavedViewMode(null);
    }
  }

  async function handleRenameSavedView(savedViewId: string) {
    const nextName = renameValue.trim();

    if (!nextName) {
      return;
    }

    const formData = new FormData();
    formData.set("projectSlug", projectSlug);
    formData.set("savedViewId", savedViewId);
    formData.set("name", nextName);

    try {
      markLocalRealtimeMutation();
      setPendingSavedViewId(savedViewId);
      setPendingSavedViewMode("rename");
      await renameSavedView(formData);
      if (activeSavedViewId === savedViewId) {
        setSavedViewName(nextName);
      }
      setRenamingSavedViewId(null);
      setRenameValue("");
      router.refresh();
      showToast({ title: "View renamed", description: `Saved view renamed to ${nextName}.`, variant: "success" });
    } catch {
      showToast({ title: "View not renamed", description: "Something went wrong while renaming this saved view.", variant: "error" });
    } finally {
      setPendingSavedViewId(null);
      setPendingSavedViewMode(null);
    }
  }

  function applySavedView(savedView: BoardSavedView) {
    setRenamingSavedViewId(null);
    setRenameValue("");
    setSavedViewName(savedView.name);
    setSearchQuery(savedView.searchQuery ?? "");
    setLabelFilter(savedView.labelFilter ?? "all");
    setAssigneeFilter((savedView.assigneeFilter as AssigneeFilterValue | null) ?? "all");
    setDueDateFilter((savedView.dueDateFilter as DueDateFilterValue | null) ?? "all");
    showToast({ title: "View applied", description: `Applied ${savedView.name}.`, variant: "info" });
  }

  function resetFilters() {
    setRenamingSavedViewId(null);
    setRenameValue("");
    setSavedViewName("");
    setSearchQuery("");
    setLabelFilter("all");
    setAssigneeFilter("all");
    setDueDateFilter("all");
  }

  function beginRenameSavedView(savedView: BoardSavedView) {
    setRenamingSavedViewId(savedView.id);
    setRenameValue(savedView.name);
  }

  function cancelRenameSavedView() {
    setRenamingSavedViewId(null);
    setRenameValue("");
  }

  function handleManualSearchChange(value: string) {
    setSavedViewName("");
    setSearchQuery(value);
  }

  function handleManualLabelChange(value: string) {
    setSavedViewName("");
    setLabelFilter(value);
  }

  function handleManualAssigneeChange(value: AssigneeFilterValue) {
    setSavedViewName("");
    setAssigneeFilter(value);
  }

  function handleManualDueDateChange(value: DueDateFilterValue) {
    setSavedViewName("");
    setDueDateFilter(value);
  }

  function openActivityPanel() {
    setLiveUpdateCount(0);
    setIsActivityOpen(true);
  }

  function markActivitySeen() {
    const nextSeenAt = latestActivityTimestamp;
    setLastActivitySeenAt(nextSeenAt);
    window.localStorage.setItem(ACTIVITY_LAST_SEEN_STORAGE_KEY, String(nextSeenAt));
  }

  function closeActivityPanel() {
    markActivitySeen();
    setIsActivityOpen(false);
  }

  function updateTaskDeepLink(nextTaskId: string | null) {
    if (typeof window === "undefined") {
      return;
    }

    const url = new URL(window.location.href);

    if (nextTaskId) {
      url.searchParams.set("task", nextTaskId);
    } else {
      url.searchParams.delete("task");
    }

    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new Event("mini-trello:task-route-change"));
  }

  function locateActivityTask(entry: BoardProjectActivity) {
    const taskCard = document.querySelector<HTMLElement>(`[data-task-card-id="${entry.task.id}"]`);
    updateTaskDeepLink(entry.task.id);

    if (taskCard) {
      setPendingActivityTaskId(entry.task.id);
      closeActivityPanel();
      return;
    }

    if (hasActiveTaskFilters) {
      resetFilters();
      setPendingActivityTaskId(entry.task.id);
      closeActivityPanel();
      showToast({
        title: "Showing card on board",
        description: `Reset the filters so you can open ${entry.task.title}.`,
        variant: "info",
      });
      return;
    }

    showToast({
      title: "Card not found",
      description: `Could not find ${entry.task.title} on the current board view.`,
      variant: "error",
    });
  }

  return (
    <main
      onSubmitCapture={() => markLocalRealtimeMutation()}
      className="h-screen overflow-hidden bg-zinc-950 p-1.5 text-stone-50 lg:p-2"
    >
      <ToastViewport />
      <div className="flex h-full w-full flex-col overflow-hidden rounded-[26px] border border-zinc-800/80 bg-zinc-950/88 shadow-[0_32px_120px_-80px_rgba(251,191,36,0.22)] backdrop-blur">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800/80 bg-zinc-900/78 px-3 py-2.5 lg:px-4">
          <div className="min-w-0 space-y-1.5">
            <p className="pl-0.5 text-[9px] uppercase leading-none tracking-[0.26em] text-stone-500">Workspace</p>
            <div className="flex min-w-0 items-center gap-2">
              <Link
                href="/"
                className="inline-flex h-9 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-900/65 px-3.5 text-[10px] uppercase tracking-[0.16em] text-stone-400 transition hover:border-zinc-500 hover:text-stone-100"
              >
                Projects
              </Link>
              <div className="h-5 w-px shrink-0 bg-zinc-700/80" />
              <h1 title={projectName} className="min-w-0 truncate text-base font-semibold leading-none text-stone-100 lg:text-lg">
                {projectName}
              </h1>
              <div
                className={`inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-[9px] uppercase tracking-[0.16em] ${
                  isRealtimeRefreshing
                    ? "border-amber-300/45 bg-amber-300/10 text-amber-100"
                    : realtimeStatusLabel === "Updated now"
                      ? "border-sky-400/35 bg-sky-400/10 text-sky-100"
                    : isRealtimeConnected
                      ? "border-emerald-400/35 bg-emerald-400/10 text-emerald-100"
                      : "border-zinc-700 bg-zinc-900/70 text-stone-400"
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isRealtimeRefreshing
                      ? "animate-pulse bg-amber-300"
                      : realtimeStatusLabel === "Updated now"
                        ? "bg-sky-400"
                        : isRealtimeConnected
                          ? "bg-emerald-400"
                          : "bg-zinc-500"
                  }`}
                />
                <span>{realtimeStatusLabel}</span>
              </div>
              {presenceMembers.length > 0 ? (
                <div className="hidden items-center gap-1.5 md:flex">
                  {visiblePresenceMembers.map((member) => (
                    <div
                      key={member.userId}
                      title={`${member.name ?? member.email}${member.connectionCount > 1 ? ` (${member.connectionCount} tabs)` : ""}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900/80 text-[9px] font-semibold uppercase tracking-[0.08em] text-stone-200"
                    >
                      {getMemberInitials(member)}
                    </div>
                  ))}
                  {extraPresenceCount > 0 ? (
                    <div className="inline-flex h-8 items-center rounded-full border border-zinc-700 bg-zinc-900/80 px-2.5 text-[9px] uppercase tracking-[0.16em] text-stone-400">
                      +{extraPresenceCount}
                    </div>
                  ) : null}
                </div>
              ) : null}
            </div>
          </div>

          <div className="relative flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMembersOpen(true)}
              className={HEADER_ACTION_BUTTON_CLASSNAME}
            >
              <span className="inline-flex items-center justify-center gap-1.5 leading-none">
                <UserCircleIcon className={HEADER_ACTION_ICON_CLASSNAME} />
                <span>{isProjectOwner ? "Manage team" : "Team"}</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => openPalette("task")}
              className={HEADER_ACTION_BUTTON_CLASSNAME}
            >
              <span className="inline-flex items-center justify-center gap-1.5 leading-none">
                <BoltIcon className={HEADER_ACTION_ICON_CLASSNAME} />
                <span>Quick add</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setIsArchiveOpen(true)}
              className={HEADER_ACTION_BUTTON_CLASSNAME}
            >
              <span className="inline-flex items-center justify-center gap-1.5 leading-none">
                <ArchiveIcon className={HEADER_ACTION_ICON_CLASSNAME} />
                <span>Archive</span>
                {archivedTaskCount > 0 ? (
                  <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-amber-300 px-1.5 text-[8px] font-semibold tracking-normal text-stone-950">
                    {archivedTaskCount}
                  </span>
                ) : null}
              </span>
            </button>
            <button
              type="button"
              onClick={() => (isActivityOpen ? closeActivityPanel() : openActivityPanel())}
              className={`inline-flex h-10 items-center justify-center rounded-full border px-4 text-[10px] uppercase tracking-[0.16em] transition ${
                isActivityOpen
                  ? "border-amber-300/55 bg-amber-300/10 text-amber-100"
                  : activityNeedsAttention
                    ? "animate-pulse border-sky-400/55 bg-sky-400/12 text-sky-100 hover:border-sky-300"
                  : "border-zinc-700 bg-zinc-900/70 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
              }`}
            >
              <span className="inline-flex items-center justify-center gap-1.5 leading-none">
                <PanelIcon className="h-3.5 w-3.5" />
                <span>{isActivityOpen ? "Hide activity" : "Activity"}</span>
                {liveUpdateCount > 0 ? (
                  <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-sky-300 px-1.5 text-[8px] font-semibold tracking-normal text-slate-950">
                    +{liveUpdateCount}
                  </span>
                ) : null}
                {unreadActivityCount > 0 ? (
                  <span className="inline-flex min-w-4 items-center justify-center rounded-full bg-amber-300 px-1.5 text-[8px] font-semibold tracking-normal text-stone-950">
                    {unreadActivityCount}
                  </span>
                ) : null}
              </span>
            </button>
            {presenceMembers.length > 0 ? (
              <div ref={presencePanelRef} className="relative hidden md:block">
                <button
                  type="button"
                  onClick={() => setIsPresencePanelOpen((currentValue) => !currentValue)}
                  className={`inline-flex h-10 items-center gap-2 rounded-full border px-3 text-[10px] uppercase tracking-[0.16em] transition ${
                    isPresencePanelOpen
                      ? "border-sky-400/50 bg-sky-400/12 text-sky-100"
                      : "border-zinc-700 bg-zinc-900/70 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                  }`}
                >
                  <div className="flex -space-x-1.5">
                    {visiblePresenceMembers.map((member) => (
                      <span
                        key={member.userId}
                        className="inline-flex h-7 w-7 items-center justify-center rounded-full border border-zinc-800 bg-zinc-900 text-[8px] font-semibold uppercase text-stone-200"
                      >
                        {getMemberInitials(member)}
                      </span>
                    ))}
                  </div>
                  <span>{presenceMembers.length} viewing</span>
                </button>

                {isPresencePanelOpen ? (
                  <div className="absolute right-0 top-[calc(100%+0.6rem)] z-30 w-88 rounded-3xl border border-zinc-700/80 bg-zinc-950/96 p-3 shadow-[0_32px_80px_-40px_rgba(0,0,0,0.9)] backdrop-blur">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Presence</p>
                        <h3 className="mt-1 text-sm font-semibold text-stone-100">Who is viewing this board</h3>
                      </div>
                      <div className="rounded-full border border-zinc-700 bg-zinc-900/80 px-2.5 py-1 text-[9px] uppercase tracking-[0.16em] text-stone-400">
                        {totalPresenceConnections} tabs
                      </div>
                    </div>

                    <div className="mt-3 space-y-2">
                      {presenceMembers.map((member) => (
                        <div key={member.userId} className="flex items-center gap-3 rounded-[20px] border border-zinc-800/80 bg-linear-to-r from-zinc-900/86 to-zinc-950/92 px-3 py-3">
                          <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-900 text-[10px] font-semibold uppercase tracking-[0.08em] text-stone-100">
                            {getMemberInitials(member)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-stone-100">{member.name ?? member.email}</p>
                            <p className="truncate text-xs text-stone-500">{member.email}</p>
                          </div>
                          <div className="inline-flex h-10 shrink-0 items-center rounded-full border border-zinc-700 bg-zinc-950/80 px-3 text-[9px] uppercase tracking-[0.16em] text-stone-300">
                            {member.connectionCount}
                            <span className="ml-1 text-stone-500">{member.connectionCount === 1 ? "tab" : "tabs"}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}
              </div>
            ) : null}
            <button
              type="button"
              onClick={() => setIsInfoOpen(true)}
              className={HEADER_ACTION_BUTTON_CLASSNAME}
            >
              <span className="inline-flex items-center justify-center gap-1.5 leading-none">
                <InfoIcon className={HEADER_ACTION_ICON_CLASSNAME} />
                <span>Canvas help</span>
              </span>
            </button>
          </div>
        </header>

        <div className="flex shrink-0 items-center justify-between gap-3 border-b border-zinc-800/70 bg-zinc-900/45 px-3 py-2 lg:px-4">
          <div className="flex items-center gap-2 overflow-x-auto">
            {densityOptions.map((option) => (
              <button
                key={option.value}
                type="button"
                onClick={() => setDensity(option.value)}
                className={`${DENSITY_BUTTON_CLASSNAME} ${
                  density === option.value
                    ? "border-amber-300 bg-amber-300 text-stone-950"
                    : "border-zinc-700 bg-zinc-900/70 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>

          <div className="hidden items-center gap-2 md:flex">
            <div className={HEADER_BADGE_CLASSNAME}>
              {totalColumns} columns
            </div>
            <div className={HEADER_BADGE_CLASSNAME}>
              {hasActiveTaskFilters ? `${visibleTaskCount} / ${totalTasks} tasks` : `${totalTasks} tasks`}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-2.5 border-b border-zinc-800/70 bg-zinc-900/35 px-3 py-2.5 lg:px-4">
          <div className={`${FILTER_META_BADGE_CLASSNAME} gap-1.5 border-zinc-700 bg-zinc-900/70 text-stone-300`}>
            <FilterIcon className="h-3.5 w-3.5" />
            <span>Filters</span>
          </div>

          <label className="relative min-w-56 max-w-sm flex-1">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
            <input
              value={searchQuery}
              onChange={(event) => handleManualSearchChange(event.target.value)}
              type="text"
              placeholder="Search title, notes, checklist, comments"
              className="h-10 w-full rounded-full border border-zinc-700 bg-zinc-900/70 pl-9 pr-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
            />
          </label>

          <div className={FILTER_SELECT_WRAPPER_CLASSNAME}>
            <select
              value={labelFilter}
              onChange={(event) => handleManualLabelChange(event.target.value)}
              className={FILTER_SELECT_CLASSNAME}
            >
              <option value="all">All labels</option>
              {availableLabels.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          </div>

          <div className={FILTER_SELECT_WRAPPER_CLASSNAME}>
            <select
              value={assigneeFilter}
              onChange={(event) => handleManualAssigneeChange(event.target.value as AssigneeFilterValue)}
              className={FILTER_SELECT_CLASSNAME}
            >
              <option value="all">All assignees</option>
              <option value="me">Assigned to {currentUser.name ?? "me"}</option>
              <option value="unassigned">Unassigned</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          </div>

          <div className={FILTER_SELECT_WRAPPER_CLASSNAME}>
            <select
              value={dueDateFilter}
              onChange={(event) => handleManualDueDateChange(event.target.value as DueDateFilterValue)}
              className={FILTER_SELECT_CLASSNAME}
            >
              <option value="all">All dates</option>
              <option value="upcoming">Due in 7 days</option>
              <option value="overdue">Overdue</option>
              <option value="no-date">No due date</option>
            </select>
            <ChevronDownIcon className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
          </div>

          {hasSavedViewMatch ? (
            <div className={`${FILTER_META_BADGE_CLASSNAME} border-amber-300/40 bg-amber-300/10 text-amber-100`}>
              Matched view: {activeSavedView?.name}
            </div>
          ) : null}

          {hasUnsavedFilterChanges ? (
            <div className={`${FILTER_META_BADGE_CLASSNAME} border-zinc-700 bg-zinc-900/70 text-stone-300`}>
              Unsaved filter changes
            </div>
          ) : null}

          <form action={handleSaveView} className="flex min-w-60 flex-1 items-center gap-2 md:max-w-md md:flex-none">
            <input type="hidden" name="projectSlug" value={projectSlug} />
            <input type="hidden" name="searchQuery" value={searchQuery} />
            <input type="hidden" name="labelFilter" value={labelFilter} />
            <input type="hidden" name="assigneeFilter" value={assigneeFilter} />
            <input type="hidden" name="dueDateFilter" value={dueDateFilter} />
            <input
              name="name"
              value={savedViewName}
              onChange={(event) => setSavedViewName(event.target.value)}
              type="text"
              required
              minLength={2}
              maxLength={40}
              placeholder="Save current view"
              className="h-10 min-w-0 flex-1 rounded-full border border-zinc-700 bg-zinc-900/70 px-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
            />
            <SubmitButton
              idleLabel="Save view"
              pendingLabel="Saving..."
              className="h-10 rounded-full border border-amber-300/35 bg-amber-300/12 px-4 text-[10px] font-semibold uppercase tracking-[0.16em] text-amber-100 transition hover:border-amber-300/55 hover:bg-amber-300/18 disabled:opacity-70"
            />
          </form>
        </div>

        {savedViews.length > 0 ? (
          <div className="flex shrink-0 flex-wrap items-center gap-x-2 gap-y-2.5 border-b border-zinc-800/70 bg-zinc-900/25 px-3 py-2.5 lg:px-4">
            <div className={`${SAVED_VIEWS_META_BADGE_CLASSNAME} gap-1.5 border-dashed border-zinc-700/80 bg-zinc-950/70 text-stone-500`}>
              <SaveIcon className="h-3.5 w-3.5" />
              <span>Saved views</span>
            </div>
            {hasActiveTaskFilters ? (
              <button
                type="button"
                onClick={resetFilters}
                className={`${SAVED_VIEWS_META_BADGE_CLASSNAME} border-zinc-700 bg-zinc-900/80 text-[10px] tracking-[0.16em] text-stone-300 transition hover:border-zinc-500 hover:text-stone-100`}
              >
                Reset filters
              </button>
            ) : null}
            {hasSavedViewMatch ? (
              <div className={`${SAVED_VIEWS_META_BADGE_CLASSNAME} border-amber-300/35 bg-amber-300/10 text-amber-100`}>
                Using {activeSavedView?.name}
              </div>
            ) : null}
            {hasUnsavedFilterChanges ? (
              <div className={`${SAVED_VIEWS_META_BADGE_CLASSNAME} border-zinc-700 bg-zinc-900/75 text-stone-400`}>
                Current filters not saved
              </div>
            ) : null}
            {savedViews.map((savedView) => (
              <div
                key={savedView.id}
                className={`${SAVED_VIEW_ITEM_CLASSNAME} ${
                  activeSavedViewId === savedView.id
                    ? "border-amber-300/70 bg-amber-300/12 shadow-[0_0_0_1px_rgba(253,224,71,0.08)]"
                    : "border-zinc-700 bg-zinc-900/80 hover:border-zinc-500"
                }`}
              >
                {renamingSavedViewId === savedView.id ? (
                  <>
                    <input
                      value={renameValue}
                      onChange={(event) => setRenameValue(event.target.value)}
                      type="text"
                      minLength={2}
                      maxLength={40}
                      disabled={isSavedViewPending}
                      className="h-8 min-w-28 bg-transparent px-3 text-[9px] uppercase tracking-[0.18em] text-stone-100 outline-none placeholder:text-stone-500"
                    />
                    <button
                      type="button"
                      disabled={isSavedViewPending}
                      onClick={() => void handleRenameSavedView(savedView.id)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 text-stone-400 transition hover:border-emerald-500/35 hover:text-emerald-200"
                      aria-label={`Confirm rename for ${savedView.name}`}
                    >
                      {pendingSavedViewId === savedView.id && pendingSavedViewMode === "rename" ? <LoaderIcon className="h-3.5 w-3.5 animate-spin" /> : <CheckIcon className="h-3.5 w-3.5" />}
                    </button>
                    <button
                      type="button"
                      disabled={isSavedViewPending}
                      onClick={cancelRenameSavedView}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-zinc-500 hover:text-stone-200"
                      aria-label={`Cancel rename for ${savedView.name}`}
                    >
                      <CloseIcon className="h-3.5 w-3.5" />
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={isSavedViewPending}
                      onClick={() => applySavedView(savedView)}
                      className={`inline-flex h-8 items-center px-3 text-[9px] uppercase tracking-[0.18em] transition ${
                        activeSavedViewId === savedView.id ? "text-amber-100" : "text-stone-300 hover:text-stone-100"
                      }`}
                    >
                      {savedView.name}
                    </button>
                    <button
                      type="button"
                      disabled={isSavedViewPending}
                      onClick={() => beginRenameSavedView(savedView)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-zinc-500 hover:text-stone-100"
                      aria-label={`Rename saved view ${savedView.name}`}
                    >
                      <PencilIcon className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={isSavedViewPending}
                      onClick={() => void handleDeleteSavedView(savedView.id)}
                      className="inline-flex h-6 w-6 items-center justify-center rounded-full border border-zinc-700 text-stone-500 transition hover:border-red-500/35 hover:text-red-200"
                      aria-label={`Delete saved view ${savedView.name}`}
                    >
                      {pendingSavedViewId === savedView.id && pendingSavedViewMode === "delete" ? <LoaderIcon className="h-3.5 w-3.5 animate-spin" /> : <CloseIcon className="h-3.5 w-3.5" />}
                    </button>
                  </>
                )}
              </div>
            ))}
          </div>
        ) : null}

        <div className="relative flex min-h-0 min-w-0 flex-1">
          {isActivityOpen ? (
            <button
              type="button"
              aria-label="Close activity panel"
              onClick={closeActivityPanel}
              className="absolute inset-0 z-10 bg-zinc-950/52 backdrop-blur-[1px] xl:hidden"
            />
          ) : null}

          <section className={`flex min-h-0 min-w-0 flex-1 flex-col bg-zinc-950/25 p-1.5 transition-[padding] duration-300 lg:p-2 ${isActivityOpen ? "xl:pr-88" : ""}`}>
            {columns.length > 0 ? (
              isHydrated ? (
                <BoardDnd
                  projectSlug={projectSlug}
                  columns={boardColumns}
                  density={density}
                  currentUser={currentUser}
                  members={members}
                  dragEnabled={!hasActiveTaskFilters}
                />
              ) : (
                <div className="flex h-full items-center justify-center rounded-[28px] border border-zinc-800/70 bg-zinc-900/35 text-sm text-stone-500">
                  Preparing board...
                </div>
              )
            ) : (
              <div className="flex h-full items-center justify-center rounded-[28px] border border-dashed border-zinc-700 bg-zinc-900/50 p-10 text-center text-sm text-stone-400">
                Add your first column from the sidebar or the quick palette to start using the board.
              </div>
            )}
          </section>

          <ActivityBoardDrawer
            open={isActivityOpen}
            activityFilter={activityFilter}
            projectActivity={projectActivity}
            unreadActivityCount={unreadActivityCount}
            lastActivitySeenAt={lastActivitySeenAt}
            liveUpdateCount={liveUpdateCount}
            onClose={closeActivityPanel}
            onFilterChange={setActivityFilter}
            onLocateTask={locateActivityTask}
          />
        </div>

        {isInfoOpen ? (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/76 p-4 backdrop-blur-sm">
            <div className="w-full max-w-lg rounded-[26px] border border-zinc-700 bg-zinc-900/95 p-4 shadow-[0_30px_100px_-50px_rgba(251,191,36,0.32)]">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[9px] uppercase tracking-[0.24em] text-amber-300">Canvas help</p>
                  <h2 className="mt-1.5 text-lg font-semibold text-stone-100">How to move around the board</h2>
                </div>
                <button
                  type="button"
                  onClick={() => setIsInfoOpen(false)}
                  className="rounded-full border border-zinc-700 px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] text-stone-400 transition hover:border-zinc-500 hover:text-stone-100"
                >
                  Close
                </button>
              </div>

              <div className="mt-4 grid gap-3 text-sm text-stone-300">
                <div className="rounded-3xl border border-zinc-700 bg-zinc-800/60 p-3">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Pan</p>
                  <p className="mt-1.5 text-sm leading-6">Hold the middle mouse button anywhere on the canvas and move the mouse to pan freely.</p>
                </div>
                <div className="rounded-3xl border border-zinc-700 bg-zinc-800/60 p-3">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Wheel</p>
                  <p className="mt-1.5 text-sm leading-6">Use the normal wheel for vertical movement. Hold Shift while using the wheel to scroll horizontally.</p>
                </div>
                <div className="rounded-3xl border border-zinc-700 bg-zinc-800/60 p-3">
                  <p className="text-[9px] uppercase tracking-[0.22em] text-stone-500">Quick add</p>
                  <p className="mt-1.5 text-sm leading-6">Use the Quick add button or Ctrl/Cmd + K to create tasks and columns without leaving the board.</p>
                </div>
              </div>
            </div>
          </div>
        ) : null}

        <ArchivedTasksDialog open={isArchiveOpen} onClose={() => setIsArchiveOpen(false)} projectSlug={projectSlug} archivedTasks={archivedTasks} />

        {isPaletteOpen ? (
          <div className="absolute inset-0 z-40 flex items-center justify-center bg-zinc-950/76 p-4 backdrop-blur-sm">
            <div className="w-full max-w-2xl rounded-[30px] border border-zinc-700/90 bg-linear-to-b from-zinc-900/98 to-zinc-950/98 p-5 shadow-[0_36px_110px_-58px_rgba(251,191,36,0.36)]">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-[9px] uppercase tracking-[0.24em] text-amber-300">Quick add</p>
                  <h2 className="mt-1.5 text-lg font-semibold text-stone-100">Create without leaving the canvas</h2>
                  <p className="mt-2 max-w-lg text-sm leading-6 text-stone-400">
                    Add a fresh lane or drop a task into the right column without breaking your board flow.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsPaletteOpen(false)}
                  className="inline-flex h-10 items-center rounded-full border border-zinc-700 px-4 text-[10px] uppercase tracking-[0.16em] text-stone-400 transition hover:border-zinc-500 hover:text-stone-100"
                >
                  Close
                </button>
              </div>

              <div className="mt-4 rounded-3xl border border-zinc-800/80 bg-zinc-900/65 p-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setPaletteMode("column")}
                    className={`inline-flex h-10 items-center rounded-full px-4 text-[10px] uppercase tracking-[0.16em] transition ${
                      paletteMode === "column"
                        ? "bg-amber-300 text-stone-950"
                        : "border border-zinc-700 bg-zinc-900/65 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                    }`}
                  >
                    Column
                  </button>
                  <button
                    type="button"
                    onClick={() => setPaletteMode("task")}
                    className={`inline-flex h-10 items-center rounded-full px-4 text-[10px] uppercase tracking-[0.16em] transition ${
                      paletteMode === "task"
                        ? "bg-amber-300 text-stone-950"
                        : "border border-zinc-700 bg-zinc-900/65 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                    }`}
                  >
                    Task
                  </button>
                </div>
              </div>

              {paletteMode === "column" ? (
                <form action={handleQuickCreateColumn} className="mt-4 rounded-[26px] border border-zinc-800/80 bg-zinc-900/62 p-4 space-y-3.5">
                  <input type="hidden" name="projectSlug" value={projectSlug} />
                  <div>
                    <p className="text-sm font-semibold text-stone-100">Create a new lane</p>
                    <p className="mt-1 text-sm text-stone-500">Name a column clearly so the board stays readable as it grows.</p>
                  </div>
                  <input
                    ref={columnNameInputRef}
                    name="name"
                    type="text"
                    required
                    minLength={2}
                    maxLength={40}
                    placeholder="Add a new production lane"
                    className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 px-4 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                  />
                  <SubmitButton
                    idleLabel="Create column"
                    pendingLabel="Creating..."
                    className="h-11 rounded-full bg-amber-300 px-4 text-[11px] font-semibold text-stone-950 transition hover:bg-amber-200 disabled:opacity-70"
                  >
                    <PlusIcon className="h-3.5 w-3.5" />
                  </SubmitButton>
                </form>
              ) : (
                <form action={handleQuickCreateTask} className="mt-4 rounded-[26px] border border-zinc-800/80 bg-zinc-900/62 p-4 space-y-3.5">
                  <input type="hidden" name="projectSlug" value={projectSlug} />
                  <div className="space-y-3.5">
                    <div>
                      <p className="text-sm font-semibold text-stone-100">Create a new card</p>
                      <p className="mt-1 text-sm text-stone-500">Pick the right lane first, then add the smallest useful context.</p>
                    </div>
                    <label className="block space-y-2">
                      <span className="inline-flex items-center gap-1.5 text-[9px] uppercase tracking-[0.2em] text-stone-500">
                        <SearchIcon className="h-3.5 w-3.5" />
                        <span>Find column</span>
                      </span>
                      <div className="relative">
                        <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-500" />
                        <input
                        ref={paletteSearchInputRef}
                        value={paletteQuery}
                        onChange={(event) => setPaletteQuery(event.target.value)}
                        type="text"
                        placeholder="Search lane by name"
                        className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 pl-9 pr-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                        />
                      </div>
                    </label>

                    {filteredColumns.length > 0 ? (
                      <>
                        <div className="flex flex-wrap gap-1.5">
                          {filteredColumns.slice(0, 8).map((column) => (
                            <button
                              key={column.id}
                              type="button"
                              title={column.name}
                              onClick={() => setSelectedColumnId(column.id)}
                              className={`max-w-44 truncate rounded-full border px-2.5 py-1 text-[9px] uppercase tracking-[0.18em] transition ${
                                paletteSelectedColumnId === column.id
                                  ? "border-amber-300 bg-amber-300 text-stone-950"
                                  : "border-zinc-700 bg-zinc-900/65 text-stone-300 hover:border-zinc-500 hover:text-stone-100"
                              }`}
                            >
                              {column.name}
                            </button>
                          ))}
                        </div>

                        <div className="relative">
                          <select
                            name="columnId"
                            value={paletteSelectedColumnId}
                            onChange={(event) => setSelectedColumnId(event.target.value)}
                            title={paletteSelectedColumnName}
                            className="h-12 w-full appearance-none rounded-2xl border border-zinc-700 bg-zinc-800/80 px-4 pr-10 text-sm text-stone-100 outline-none transition focus:border-amber-300"
                          >
                            {filteredColumns.map((column) => (
                              <option key={column.id} value={column.id} title={column.name}>
                                {column.name}
                              </option>
                            ))}
                          </select>
                          <ChevronDownIcon className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-500" />
                        </div>

                        <input
                          ref={taskTitleInputRef}
                          name="title"
                          type="text"
                          required
                          minLength={2}
                          maxLength={120}
                          placeholder="Ship keyboard canvas pan"
                          className="h-12 w-full rounded-2xl border border-zinc-700 bg-zinc-800/80 px-4 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                        />
                        <textarea
                          name="description"
                          rows={3}
                          maxLength={280}
                          placeholder="Optional context for the task"
                          className="w-full resize-none rounded-2xl border border-zinc-700 bg-zinc-800/80 px-4 py-3 text-sm text-stone-100 outline-none transition placeholder:text-stone-500 focus:border-amber-300"
                        />
                        <SubmitButton
                          idleLabel="Create task"
                          pendingLabel="Creating..."
                          className="h-11 rounded-full bg-amber-300 px-4 text-[11px] font-semibold text-stone-950 transition hover:bg-amber-200 disabled:opacity-70"
                        >
                          <PlusIcon className="h-3.5 w-3.5" />
                        </SubmitButton>
                      </>
                    ) : (
                      <div className="rounded-3xl border border-dashed border-zinc-700 bg-zinc-800/55 px-4 py-5 text-sm text-stone-400">
                        No columns match this search. Clear the filter or create a new column first.
                      </div>
                    )}
                  </div>
                </form>
              )}

              <p className="mt-4 text-xs text-stone-500">Shortcuts: Ctrl/Cmd + K quick add, Ctrl/Cmd + B canvas help.</p>
            </div>
          </div>
        ) : null}

        <ProjectMembersDialog
          open={isMembersOpen}
          onClose={() => setIsMembersOpen(false)}
          projectSlug={projectSlug}
          members={members}
          pendingInvites={pendingInvites}
          currentUserId={currentUser.id}
        />
      </div>
    </main>
  );
}