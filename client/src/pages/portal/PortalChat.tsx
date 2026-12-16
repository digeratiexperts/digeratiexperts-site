import { useState, useEffect, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PortalLayout } from "./PortalLayout";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import {
  Send,
  AlertCircle,
  MessageSquare,
  Ticket,
  X,
  Users,
  Radio,
  Globe2,
  Building2,
  Clock3,
  Headphones,
  RefreshCw,
  Copy,
  UserCheck,
  Bot,
  ChevronDown,
  Archive,
  ArchiveRestore,
  Trash2,
  Folder,
  FolderOpen,
  KeyRound,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ToastAction } from "@/components/ui/toast";
import { SwipeableDeskRow } from "@/components/portal/desk/SwipeableDeskRow";
import { Link, useLocation } from "wouter";
import { portalFetch, portalGet, portalPost } from "@/lib/portalApi";
import { usePortalSession } from "@/components/portal/shell/portalSession";
import { useToast } from "@/hooks/use-toast";
import { PortalChatSecureShare } from "@/components/portal/desk/PortalSecureFields";
import {
  DE_SECURE_REQUEST_TEMPLATE_WEBSITE,
  SECRET_IN_AGENT_REPLY_WARNING,
  SECRET_IN_CHAT_WARNING,
  looksLikeSecret,
} from "@/lib/deskSecureField";
import { CARD_DATA_REJECTED_MESSAGE, CARD_DATA_REJECTED_TITLE, looksLikeCardData } from "@shared/pciGuard";

interface ChatMessage {
  id: string;
  senderName: string;
  senderRole: "client" | "support";
  content: string;
  timestamp: string;
  isRead: boolean;
}

interface DeskSession {
  sessionId: string;
  email: string | null;
  contactName: string | null;
  companyName: string | null;
  pagePath: string | null;
  messageCount: number;
  preview: string | null;
  agentActive?: boolean;
  agentName?: string | null;
  /** Set when DE staff archived the chat into its company folder. */
  archivedAt?: string | null;
  archiveFolder?: string | null;
  createdAt: string;
  updatedAt: string;
}

interface DeskMessage {
  id: string;
  sessionId: string;
  role: "user" | "assistant" | "agent";
  content: string;
  senderName?: string | null;
  createdAt: string;
}

type OpsChannel = "website" | "portal";

/** One past portal chat, as the collapsed list shows it. */
type ChatSession = {
  sessionId: string;
  startedAt: string;
  lastAt: string;
  messageCount: number;
  preview: string;
  open: boolean;
};

type DeskSessionAction =
  | "open"
  | "claim"
  | "release"
  | "copy-id"
  | "copy-email"
  | "copy-path"
  | "create-ticket"
  | "close-tab"
  | "archive"
  | "archive-company"
  | "unarchive"
  | "delete";

type DeskView = "live" | "archive";

type FloatingSessionMenu = {
  session: DeskSession;
  x: number;
  y: number;
};

const DESK_TICKET_DRAFT_KEY = "de-portal-desk-ticket-draft";

function sessionNameLabel(s: DeskSession): string {
  const name = s.contactName?.trim();
  return name || "Name not given yet";
}

function sessionCompanyLabel(s: DeskSession): string | null {
  const company = s.companyName?.trim();
  return company || null;
}

/** Archived chats grouped into their company folders, folders A–Z with "No company" last. */
function groupArchiveFolders(sessions: DeskSession[]): { folder: string; sessions: DeskSession[] }[] {
  const byFolder = new Map<string, DeskSession[]>();
  for (const s of sessions) {
    const folder = s.archiveFolder || "No company";
    const list = byFolder.get(folder) || [];
    list.push(s);
    byFolder.set(folder, list);
  }
  return Array.from(byFolder.entries())
    .map(([folder, list]) => ({ folder, sessions: list }))
    .sort((a, b) => {
      if (a.folder === "No company") return 1;
      if (b.folder === "No company") return -1;
      return a.folder.localeCompare(b.folder, undefined, { sensitivity: "base" });
    });
}

function viewerLabel(s: DeskSession): string {
  return sessionNameLabel(s);
}

function formatClock(iso: string): string {
  return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

/**
 * The label a collapsed row leads with. Recent chats are easiest to place by
 * day, older ones by date; a year is only worth the space once it is not this
 * one.
 */
function sessionDateLabel(iso: string, now: Date = new Date()): string {
  const when = new Date(iso);
  if (Number.isNaN(when.getTime())) return "Unknown date";

  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const days = Math.round((startOfDay(now) - startOfDay(when)) / 86_400_000);

  if (days === 0) return `Today, ${formatClock(iso)}`;
  if (days === 1) return `Yesterday, ${formatClock(iso)}`;
  if (days < 7) return when.toLocaleDateString([], { weekday: "long" });
  const sameYear = when.getFullYear() === now.getFullYear();
  return when.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    ...(sameYear ? {} : { year: "numeric" }),
  });
}

function clampMenuPosition(x: number, y: number, width = 240, height = 320) {
  const pad = 8;
  const maxX = Math.max(pad, window.innerWidth - width - pad);
  const maxY = Math.max(pad, window.innerHeight - height - pad);
  return {
    left: Math.min(Math.max(pad, x), maxX),
    top: Math.min(Math.max(pad, y), maxY),
  };
}

export default function PortalChat() {
  const { toast } = useToast();
  // DE Desk live handoff (claim/release/reply) is a DE-staff action; the server
  // gates it to admins (#249). Hide the controls for everyone else so a client
  // IT contact never sees a button that only 403s.
  const { user: portalSessionUser } = usePortalSession();
  const isDeskAgent = portalSessionUser?.role === "admin";
  const [, navigate] = useLocation();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [messageText, setMessageText] = useState("");
  // DE Desk secure field (#1179): share a password on a ticket instead of the chat.
  const [secureShareOpen, setSecureShareOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(true);
  const [chatAllowed, setChatAllowed] = useState(true);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [deskSessions, setDeskSessions] = useState<DeskSession[]>([]);
  const [openDeskIds, setOpenDeskIds] = useState<string[]>([]);
  const [selectedDesk, setSelectedDesk] = useState<string | null>(null);
  const [deskThreads, setDeskThreads] = useState<Record<string, DeskMessage[]>>({});
  const [deskLoading, setDeskLoading] = useState(false);
  const [deskReply, setDeskReply] = useState("");
  const [deskSending, setDeskSending] = useState(false);
  // Clients only have the portal live chat; the website DE Desk inbox is for DE staff.
  const [channel, setChannel] = useState<OpsChannel>(isDeskAgent ? "website" : "portal");
  const [floatingMenu, setFloatingMenu] = useState<FloatingSessionMenu | null>(null);
  const [deskView, setDeskView] = useState<DeskView>("live");
  const [archivedSessions, setArchivedSessions] = useState<DeskSession[]>([]);
  const [openFolders, setOpenFolders] = useState<Set<string>>(() => new Set());
  const [pendingDelete, setPendingDelete] = useState<DeskSession | null>(null);
  // Touchscreens get the swipe hint; a mouse gets the right-click one.
  const [coarsePointer] = useState(
    () => typeof window !== "undefined" && !!window.matchMedia?.("(pointer: coarse)").matches,
  );
  // The chat in progress. Past ones stay collapsed until asked for, so the
  // pane shows a conversation rather than a lifetime of them.
  const [liveSessionId, setLiveSessionId] = useState<string | null>(null);
  const [chatSessions, setChatSessions] = useState<ChatSession[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [openPastId, setOpenPastId] = useState<string | null>(null);
  const [pastMessages, setPastMessages] = useState<Record<string, ChatMessage[]>>({});
  const [pastLoading, setPastLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const liveSessionIdRef = useRef<string | null>(null);
  const loadChatSessionsRef = useRef<(() => Promise<void>) | null>(null);
  const deskEndRef = useRef<HTMLDivElement>(null);
  const deskComposerRef = useRef<HTMLTextAreaElement>(null);
  const liveMessagesRef = useRef<ChatMessage[]>([]);
  const selectedDeskRef = useRef<string | null>(null);
  const openDeskIdsRef = useRef<string[]>([]);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);
  // /chat/status is the access gate. A later successful message poll must not
  // paint the composer again after that gate has already said no.
  const chatDeniedRef = useRef(false);

  useEffect(() => {
    liveMessagesRef.current = messages;
  }, [messages]);

  useEffect(() => {
    selectedDeskRef.current = selectedDesk;
  }, [selectedDesk]);

  useEffect(() => {
    openDeskIdsRef.current = openDeskIds;
  }, [openDeskIds]);

  const loadChatSessions = useCallback(async () => {
    try {
      const data = await portalGet<{ success: boolean; sessions: ChatSession[] }>(
        "/api/portal/chat/sessions",
      );
      if (data?.success && Array.isArray(data.sessions)) setChatSessions(data.sessions);
    } catch {
      // The history list is an aid, not the chat. A failure here must not take
      // the live pane down with it.
    }
  }, []);

  useEffect(() => {
    loadChatSessionsRef.current = loadChatSessions;
  }, [loadChatSessions]);

  /** Open one past chat, read-only. Fetched on demand: history is rarely
   *  wanted, and loading every transcript up front to show a list of dates
   *  would cost far more than it is worth. */
  const openPastSession = useCallback(
    async (sessionId: string) => {
      if (openPastId === sessionId) {
        setOpenPastId(null);
        return;
      }
      setOpenPastId(sessionId);
      if (pastMessages[sessionId]) return;
      setPastLoading(true);
      try {
        const data = await portalGet<{ success: boolean; messages: ChatMessage[] }>(
          `/api/portal/chat/messages?sessionId=${encodeURIComponent(sessionId)}`,
        );
        if (data?.success && Array.isArray(data.messages)) {
          setPastMessages((prev) => ({ ...prev, [sessionId]: data.messages }));
        }
      } catch {
        setPastMessages((prev) => ({ ...prev, [sessionId]: [] }));
      } finally {
        setPastLoading(false);
      }
    },
    [openPastId, pastMessages],
  );

  const loadLiveMessages = useCallback(async (since?: string) => {
    const url = since
      ? `/api/portal/chat/messages?since=${encodeURIComponent(since)}`
      : "/api/portal/chat/messages";
    const res = await fetch(url, {
      credentials: "include",
    });
    if (res.status === 403) {
      chatDeniedRef.current = true;
      setChatAllowed(false);
      const data = await res.json().catch(() => ({}));
      setStatusMessage(data.error || "Live Chat is limited to your company IT contact.");
      setConnected(false);
      return;
    }
    if (!res.ok) throw new Error("Failed to load chat");
    const data = await res.json();
    if (data.success && Array.isArray(data.messages)) {
      // The chat rolled over while the tab sat open: an incremental page of a
      // new conversation must not be glued onto the end of the old one.
      const rolled = since && data.sessionId && liveSessionIdRef.current && data.sessionId !== liveSessionIdRef.current;
      if (data.sessionId) {
        liveSessionIdRef.current = data.sessionId;
        setLiveSessionId(data.sessionId);
      }
      if (rolled) {
        void loadChatSessionsRef.current?.();
        setMessages([]);
        return;
      }
      if (since) {
        setMessages((prev) => {
          const known = new Set(prev.map((m) => m.id));
          const incoming = data.messages.filter((m: ChatMessage) => !known.has(m.id));
          return incoming.length ? [...prev, ...incoming] : prev;
        });
      } else {
        setMessages(data.messages);
      }
      if (chatDeniedRef.current) return;
      setConnected(true);
      setChatAllowed(true);
    }
  }, []);

  const loadDeskSessions = useCallback(async () => {
    try {
      const data = await portalGet<{ success: boolean; sessions: DeskSession[] }>(
        "/api/portal/desk-chats",
      );
      if (data.success) setDeskSessions(data.sessions || []);
    } catch (err) {
      console.error("Failed to load DE Desk chats:", err);
    }
  }, []);

  const loadArchivedSessions = useCallback(async () => {
    try {
      const data = await portalGet<{ success: boolean; sessions: DeskSession[] }>(
        "/api/portal/desk-chats?archived=1",
      );
      if (data.success) setArchivedSessions(data.sessions || []);
    } catch (err) {
      console.error("Failed to load archived DE Desk chats:", err);
    }
  }, []);

  useEffect(() => {
    if (isDeskAgent) void loadArchivedSessions();
  }, [isDeskAgent, loadArchivedSessions]);

  const refreshDeskThread = useCallback(async (sessionId: string) => {
    try {
      const data = await portalGet<{
        success: boolean;
        messages: DeskMessage[];
        session?: DeskSession;
      }>(`/api/portal/desk-chats/${sessionId}`);
      if (data.success) {
        setDeskThreads((prev) => ({ ...prev, [sessionId]: data.messages || [] }));
        if (data.session) {
          setDeskSessions((prev) => {
            const idx = prev.findIndex((s) => s.sessionId === sessionId);
            if (idx < 0) return [data.session!, ...prev];
            const next = [...prev];
            next[idx] = { ...next[idx], ...data.session! };
            return next;
          });
        }
      }
    } catch (err) {
      console.error("Failed to refresh DE Desk thread:", err);
    }
  }, []);

  useEffect(() => {
    fetch("/api/portal/chat/status", {
      credentials: "include",
    })
      .then((r) => r.json())
      .then((data) => {
        if (data.allowed === false) {
          chatDeniedRef.current = true;
          setChatAllowed(false);
          setConnected(false);
          setStatusMessage(data.message || "Live Chat is limited to IT contacts.");
        }
      })
      .catch(() => {});

    loadLiveMessages().catch((err) => console.error(err));
    loadDeskSessions();
    void loadChatSessions();

    pollRef.current = setInterval(() => {
      const live = liveMessagesRef.current;
      const last = live[live.length - 1]?.timestamp;
      loadLiveMessages(last).catch(() => {});
      loadDeskSessions().catch(() => {});
      const openIds = openDeskIdsRef.current;
      for (const id of openIds) {
        refreshDeskThread(id).catch(() => {});
      }
    }, 4000);

    return () => {
      if (pollRef.current) clearInterval(pollRef.current);
    };
  }, [loadLiveMessages, loadDeskSessions, refreshDeskThread]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    deskEndRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [selectedDesk, deskThreads]);

  useEffect(() => {
    if (!floatingMenu) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setFloatingMenu(null);
    };
    const onPointer = (event: MouseEvent | TouchEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest?.("[data-desk-session-menu]")) return;
      setFloatingMenu(null);
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("mousedown", onPointer);
    window.addEventListener("touchstart", onPointer);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mousedown", onPointer);
      window.removeEventListener("touchstart", onPointer);
    };
  }, [floatingMenu]);

  const openDeskSession = async (sessionId: string) => {
    setChannel("website");
    setSelectedDesk(sessionId);
    setOpenDeskIds((prev) => (prev.includes(sessionId) ? prev : [...prev, sessionId]));
    if (!deskThreads[sessionId]) setDeskLoading(true);
    try {
      await refreshDeskThread(sessionId);
      requestAnimationFrame(() => deskComposerRef.current?.focus());
    } finally {
      setDeskLoading(false);
    }
  };

  const closeDeskTab = (sessionId: string) => {
    setOpenDeskIds((prev) => prev.filter((id) => id !== sessionId));
    setSelectedDesk((cur) => {
      if (cur !== sessionId) return cur;
      const remaining = openDeskIds.filter((id) => id !== sessionId);
      return remaining[remaining.length - 1] || null;
    });
  };

  const mergeDeskSession = useCallback((updated: DeskSession) => {
    setDeskSessions((prev) => {
      const idx = prev.findIndex((s) => s.sessionId === updated.sessionId);
      if (idx < 0) return [updated, ...prev];
      const next = [...prev];
      next[idx] = { ...next[idx], ...updated };
      return next;
    });
  }, []);

  const claimDeskSession = async (sessionId: string) => {
    try {
      const data = await portalPost<{ success: boolean; session: DeskSession }>(
        `/api/portal/desk-chats/${sessionId}/claim`,
        {},
      );
      if (data.session) mergeDeskSession(data.session);
      toast({
        title: "Claimed for live handoff",
        description: "AI is paused on this thread while you reply.",
      });
      await openDeskSession(sessionId);
    } catch (err) {
      toast({
        title: "Could not claim session",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    }
  };

  const releaseDeskSession = async (sessionId: string) => {
    try {
      const data = await portalPost<{ success: boolean; session: DeskSession }>(
        `/api/portal/desk-chats/${sessionId}/release`,
        {},
      );
      if (data.session) mergeDeskSession(data.session);
      toast({
        title: "Released to AI",
        description: "Visitor chat returns to DE Desk AI.",
      });
    } catch (err) {
      toast({
        title: "Could not release session",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    }
  };

  const dropFromLists = (ids: string[]) => {
    const gone = new Set(ids);
    setDeskSessions((prev) => prev.filter((s) => !gone.has(s.sessionId)));
    setArchivedSessions((prev) => prev.filter((s) => !gone.has(s.sessionId)));
    setOpenDeskIds((prev) => prev.filter((id) => !gone.has(id)));
    setSelectedDesk((cur) => (cur && gone.has(cur) ? null : cur));
  };

  const unarchiveDeskSession = async (sessionId: string, quiet = false) => {
    try {
      const data = await portalPost<{ success: boolean; session: DeskSession | null }>(
        `/api/portal/desk-chats/${sessionId}/unarchive`,
        {},
      );
      setArchivedSessions((prev) => prev.filter((s) => s.sessionId !== sessionId));
      if (data.session) mergeDeskSession(data.session);
      if (!quiet) toast({ title: "Restored to live chats" });
    } catch (err) {
      toast({
        title: "Could not restore chat",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    }
  };

  /** File one chat, or every live chat from the same company, into its company folder. */
  const archiveDeskSession = async (session: DeskSession, wholeCompany: boolean) => {
    try {
      const data = await portalPost<{
        success: boolean;
        sessions: DeskSession[];
        folder: string | null;
      }>(`/api/portal/desk-chats/${session.sessionId}/archive`, { company: wholeCompany });
      const moved = data.sessions || [];
      // Leave any open tab alone: archiving files the chat, it does not close it.
      setDeskSessions((prev) => prev.filter((s) => !moved.some((m) => m.sessionId === s.sessionId)));
      setArchivedSessions((prev) => [
        ...moved,
        ...prev.filter((s) => !moved.some((m) => m.sessionId === s.sessionId)),
      ]);
      const folder = data.folder || "No company";
      toast({
        title: moved.length > 1 ? `Archived ${moved.length} chats` : "Chat archived",
        description: `Filed under ${folder}.`,
        action: (
          <ToastAction
            altText="Undo archive"
            onClick={() => {
              for (const m of moved) void unarchiveDeskSession(m.sessionId, true);
            }}
          >
            Undo
          </ToastAction>
        ),
      });
    } catch (err) {
      toast({
        title: "Could not archive chat",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    }
  };

  const deleteDeskSession = async (session: DeskSession) => {
    try {
      const res = await portalFetch(`/api/portal/desk-chats/${session.sessionId}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Delete failed");
      }
      dropFromLists([session.sessionId]);
      toast({ title: "Chat deleted", description: `${viewerLabel(session)} was removed for good.` });
    } catch (err) {
      toast({
        title: "Could not delete chat",
        description: err instanceof Error ? err.message : "Try again.",
        variant: "destructive",
      });
    }
  };

  const copyDeskText = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      toast({ title: `Copied ${label}` });
    } catch {
      toast({
        title: "Copy failed",
        description: "Clipboard permission was denied.",
        variant: "destructive",
      });
    }
  };

  const createTicketFromDesk = (session: DeskSession) => {
    const subject = `Website chat follow-up — ${viewerLabel(session)}`.slice(0, 200);
    const description = [
      "Source: Website DE Desk",
      `Session: ${session.sessionId}`,
      session.email ? `Visitor email: ${session.email}` : null,
      session.contactName ? `Name: ${session.contactName}` : null,
      session.companyName ? `Company: ${session.companyName}` : null,
      session.pagePath ? `Page: ${session.pagePath}` : null,
      session.preview ? `Last preview: ${session.preview}` : null,
      "",
      "Agent notes:",
    ]
      .filter((line): line is string => line !== null)
      .join("\n");
    if (looksLikeCardData(subject) || looksLikeCardData(description)) {
      toast({ title: CARD_DATA_REJECTED_TITLE, description: CARD_DATA_REJECTED_MESSAGE, variant: "destructive" });
      return;
    }
    sessionStorage.setItem(
      DESK_TICKET_DRAFT_KEY,
      JSON.stringify({ subject, description, priority: "medium" }),
    );
    navigate("/portal/tickets/create");
  };

  const runDeskSessionAction = (session: DeskSession, action: DeskSessionAction) => {
    setFloatingMenu(null);
    switch (action) {
      case "open":
        void openDeskSession(session.sessionId);
        break;
      case "claim":
        void claimDeskSession(session.sessionId);
        break;
      case "release":
        void releaseDeskSession(session.sessionId);
        break;
      case "copy-id":
        void copyDeskText("session ID", session.sessionId);
        break;
      case "copy-email":
        if (session.email) void copyDeskText("email", session.email);
        break;
      case "copy-path":
        if (session.pagePath) void copyDeskText("page path", session.pagePath);
        break;
      case "create-ticket":
        createTicketFromDesk(session);
        break;
      case "close-tab":
        closeDeskTab(session.sessionId);
        break;
      case "archive":
        void archiveDeskSession(session, false);
        break;
      case "archive-company":
        void archiveDeskSession(session, true);
        break;
      case "unarchive":
        void unarchiveDeskSession(session.sessionId);
        break;
      case "delete":
        setPendingDelete(session);
        break;
      default:
        break;
    }
  };

  const handleDeskReply = async (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!selectedDesk || !deskReply.trim() || deskSending) return;
    const content = deskReply.trim();
    if (looksLikeCardData(content)) {
      toast({ title: CARD_DATA_REJECTED_TITLE, description: CARD_DATA_REJECTED_MESSAGE, variant: "destructive" });
      return;
    }
    // The website visitor's transcript keeps every reply; a secret goes on the ticket instead (#1179).
    if (looksLikeSecret(content)) {
      toast({ title: "Not sent", description: SECRET_IN_AGENT_REPLY_WARNING, variant: "destructive" });
      return;
    }
    setDeskSending(true);
    setDeskReply("");
    const tempId = `temp-agent-${Date.now()}`;
    setDeskThreads((prev) => ({
      ...prev,
      [selectedDesk]: [
        ...(prev[selectedDesk] || []),
        {
          id: tempId,
          sessionId: selectedDesk,
          role: "agent",
          content,
          senderName: "You",
          createdAt: new Date().toISOString(),
        },
      ],
    }));

    try {
      const response = await fetch(`/api/portal/desk-chats/${selectedDesk}/reply`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({ content }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "Failed to send reply");
      setDeskThreads((prev) => {
        const thread = (prev[selectedDesk] || []).filter((m) => m.id !== tempId);
        if (data.message) thread.push(data.message as DeskMessage);
        return { ...prev, [selectedDesk]: thread };
      });
      setDeskSessions((prev) =>
        prev.map((s) =>
          s.sessionId === selectedDesk
            ? {
                ...s,
                agentActive: true,
                agentName: data.agentName || s.agentName,
                updatedAt: new Date().toISOString(),
              }
            : s,
        ),
      );
    } catch (err) {
      console.error(err);
      setDeskThreads((prev) => ({
        ...prev,
        [selectedDesk]: (prev[selectedDesk] || []).filter((m) => m.id !== tempId),
      }));
      setDeskReply(content);
    } finally {
      setDeskSending(false);
    }
  };

  // History is everything but the chat in hand — that one is already on screen.
  const pastSessions = chatSessions.filter((s) => s.sessionId !== liveSessionId);

  const handleSendMessage = useCallback(
    async (e?: React.FormEvent) => {
      e?.preventDefault();
      if (!messageText.trim() || sending || !chatAllowed) return;
      if (looksLikeCardData(messageText)) {
        toast({ title: CARD_DATA_REJECTED_TITLE, description: CARD_DATA_REJECTED_MESSAGE, variant: "destructive" });
        return;
      }
      // Keep a password out of the transcript; offer the secure field instead (#1179).
      if (looksLikeSecret(messageText)) {
        toast({ title: "Not sent: that looks like a password", description: SECRET_IN_CHAT_WARNING, variant: "destructive" });
        setSecureShareOpen(true);
        return;
      }

      const currentMessage = messageText;
      setSending(true);
      setMessageText("");

      const tempMessage: ChatMessage = {
        id: `temp-${Date.now()}`,
        senderName: "You",
        senderRole: "client",
        content: currentMessage,
        timestamp: new Date().toISOString(),
        isRead: true,
      };
      setMessages((prev) => [...prev, tempMessage]);

      try {
        const response = await fetch("/api/portal/chat/messages", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            senderName: "You",
            content: currentMessage,
          }),
        });

        if (!response.ok) throw new Error("Failed to send message");

        const data = await response.json();
        if (data.success && data.message) {
          setMessages((prev) => {
            const withoutTemp = prev.filter((m) => m.id !== tempMessage.id);
            const next = [...withoutTemp, data.message];
            if (data.reply) next.push(data.reply);
            return next;
          });
          if (data.sessionId) {
            liveSessionIdRef.current = data.sessionId;
            setLiveSessionId(data.sessionId);
          }
          // This send may have opened a new chat; keep the collapsed list true.
          void loadChatSessions();
        }
      } catch (error) {
        console.error("Error sending message:", error);
        setMessages((prev) => prev.filter((m) => m.id !== tempMessage.id));
      } finally {
        setSending(false);
      }
    },
    [messageText, sending, chatAllowed],
  );

  const activeSession =
    deskSessions.find((s) => s.sessionId === selectedDesk) ||
    archivedSessions.find((s) => s.sessionId === selectedDesk) ||
    null;
  // A visitor who writes again un-archives the chat on the server; the live
  // poll picks it up first, so never show it in both places.
  const liveIds = new Set(deskSessions.map((s) => s.sessionId));
  const archiveFolders = groupArchiveFolders(archivedSessions.filter((s) => !liveIds.has(s.sessionId)));
  /** The folder a live chat would be filed under; the server makes the final call
   *  and reuses an existing folder's spelling, so this does too. */
  const companyFolderLabel = (s: DeskSession) => {
    const company = sessionCompanyLabel(s)?.replace(/\s+/g, " ").replace(/[.,]+$/, "");
    if (!company || /^(none|no company|n\/a|na|walk-?\s?in|just myself|myself|me)$/i.test(company)) {
      return "No company";
    }
    const existing = archiveFolders.find((f) => f.folder.toLowerCase() === company.toLowerCase());
    const label = existing?.folder || company;
    return label.length > 24 ? `${label.slice(0, 23)}…` : label;
  };
  const activeMessages = selectedDesk ? deskThreads[selectedDesk] || [] : [];
  const liveCount = deskSessions.filter((s) => s.agentActive).length;

  const renderDeskRow = (s: DeskSession) => {
    const active = selectedDesk === s.sessionId;
    const open = openDeskIds.includes(s.sessionId);
    const archived = !!s.archivedAt;
    return (
          <li key={s.sessionId}>
            <ContextMenu>
              <ContextMenuTrigger asChild>
                <SwipeableDeskRow
                  onClick={() => void openDeskSession(s.sessionId)}
                  onContextMenu={() => setFloatingMenu(null)}
                  onLongPress={(x, y) => setFloatingMenu({ session: s, x, y })}
                  swipeRight={
                    !isDeskAgent
                      ? null
                      : archived
                        ? {
                            label: "Restore",
                            icon: ArchiveRestore,
                            tone: "emerald",
                            run: () => runDeskSessionAction(s, "unarchive"),
                          }
                        : {
                            label: "Archive",
                            icon: Archive,
                            tone: "violet",
                            run: () => runDeskSessionAction(s, "archive"),
                          }
                  }
                  swipeLeft={
                    isDeskAgent
                      ? {
                          label: "Delete",
                          icon: Trash2,
                          tone: "magenta",
                          run: () => runDeskSessionAction(s, "delete"),
                        }
                      : null
                  }
                  className={`w-full px-4 py-3.5 text-left select-none ${
                    active
                      ? "bg-[#3B1228]"
                      : open
                        ? "bg-[#1C191E]"
                        : "bg-[#151217] hover:bg-[#1E1B20]"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-white">
                        {sessionNameLabel(s)}
                      </span>
                      {sessionCompanyLabel(s) ? (
                        <span className="mt-0.5 block truncate text-sm font-normal text-white/55">
                          {sessionCompanyLabel(s)}
                        </span>
                      ) : null}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1 text-xs text-white/55">
                      <Clock3 className="h-3 w-3" aria-hidden />
                      {formatClock(s.updatedAt)}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-2 text-xs text-white/50">
                    {s.preview || "DE Desk conversation"}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="rounded-full bg-white/5 px-2 py-0.5 text-white/55">
                      {s.messageCount} msgs
                    </span>
                    {s.agentActive && (
                      <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 font-semibold text-emerald-300">
                        Live
                      </span>
                    )}
                    {open && !active && (
                      <span className="rounded-full bg-[#F04C97]/20 px-2 py-0.5 font-semibold text-[#F04C97]">
                        Open
                      </span>
                    )}
                    {s.pagePath && (
                      <span className="truncate rounded-full bg-white/5 px-2 py-0.5 text-white/55">
                        {s.pagePath}
                      </span>
                    )}
                  </div>
                </SwipeableDeskRow>
              </ContextMenuTrigger>
              <ContextMenuContent className="w-56 border-white/10 bg-[#151217] text-white">
                <ContextMenuItem
                  className="gap-2 focus:bg-white/10 focus:text-white"
                  onSelect={() => runDeskSessionAction(s, "open")}
                >
                  <MessageSquare className="h-4 w-4" aria-hidden />
                  Open conversation
                </ContextMenuItem>
                {isDeskAgent && (
                  <>
                    <ContextMenuItem
                      className="gap-2 focus:bg-white/10 focus:text-white"
                      disabled={!!s.agentActive}
                      onSelect={() => runDeskSessionAction(s, "claim")}
                    >
                      <UserCheck className="h-4 w-4" aria-hidden />
                      Claim for live handoff
                    </ContextMenuItem>
                    <ContextMenuItem
                      className="gap-2 focus:bg-white/10 focus:text-white"
                      disabled={!s.agentActive}
                      onSelect={() => runDeskSessionAction(s, "release")}
                    >
                      <Bot className="h-4 w-4" aria-hidden />
                      Release to AI
                    </ContextMenuItem>
                  </>
                )}
                <ContextMenuSeparator className="bg-white/10" />
                <ContextMenuItem
                  className="gap-2 focus:bg-white/10 focus:text-white"
                  onSelect={() => runDeskSessionAction(s, "copy-id")}
                >
                  <Copy className="h-4 w-4" aria-hidden />
                  Copy session ID
                </ContextMenuItem>
                <ContextMenuItem
                  className="gap-2 focus:bg-white/10 focus:text-white"
                  disabled={!s.email}
                  onSelect={() => runDeskSessionAction(s, "copy-email")}
                >
                  <Copy className="h-4 w-4" aria-hidden />
                  Copy email
                </ContextMenuItem>
                <ContextMenuItem
                  className="gap-2 focus:bg-white/10 focus:text-white"
                  disabled={!s.pagePath}
                  onSelect={() => runDeskSessionAction(s, "copy-path")}
                >
                  <Copy className="h-4 w-4" aria-hidden />
                  Copy page path
                </ContextMenuItem>
                <ContextMenuSeparator className="bg-white/10" />
                <ContextMenuItem
                  className="gap-2 focus:bg-white/10 focus:text-white"
                  onSelect={() => runDeskSessionAction(s, "create-ticket")}
                >
                  <Ticket className="h-4 w-4" aria-hidden />
                  Create support ticket
                </ContextMenuItem>
                <ContextMenuItem
                  className="gap-2 focus:bg-white/10 focus:text-white"
                  disabled={!open}
                  onSelect={() => runDeskSessionAction(s, "close-tab")}
                >
                  <X className="h-4 w-4" aria-hidden />
                  Close tab
                </ContextMenuItem>
                {isDeskAgent && (
                  <>
                    <ContextMenuSeparator className="bg-white/10" />
                    {archived ? (
                      <ContextMenuItem
                        className="gap-2 focus:bg-white/10 focus:text-white"
                        onSelect={() => runDeskSessionAction(s, "unarchive")}
                      >
                        <ArchiveRestore className="h-4 w-4" aria-hidden />
                        Restore to live chats
                      </ContextMenuItem>
                    ) : (
                      <>
                        <ContextMenuItem
                          className="gap-2 focus:bg-white/10 focus:text-white"
                          onSelect={() => runDeskSessionAction(s, "archive")}
                        >
                          <Archive className="h-4 w-4" aria-hidden />
                          Archive to {companyFolderLabel(s)}
                        </ContextMenuItem>
                        <ContextMenuItem
                          className="gap-2 focus:bg-white/10 focus:text-white"
                          onSelect={() => runDeskSessionAction(s, "archive-company")}
                        >
                          <Folder className="h-4 w-4" aria-hidden />
                          Archive all from {companyFolderLabel(s)}
                        </ContextMenuItem>
                      </>
                    )}
                    <ContextMenuItem
                      className="gap-2 text-[#F04C97] focus:bg-[#D3126A]/20 focus:text-[#FFD1E6]"
                      onSelect={() => runDeskSessionAction(s, "delete")}
                    >
                      <Trash2 className="h-4 w-4" aria-hidden />
                      Delete chat
                    </ContextMenuItem>
                  </>
                )}
              </ContextMenuContent>
            </ContextMenu>
          </li>
    );
  };

  return (
    <PortalLayout title="Chats / DE Desk" hideHeader width="wide">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-4">
        {/* Ops header */}
        <div className="overflow-hidden rounded-2xl border border-[#D3126A]/35 bg-gradient-to-br from-[#151217] via-[#0a0a0a] to-[#050312] p-4 text-white shadow-[0_0_0_1px_rgba(211,18,106,0.2),0_20px_50px_rgba(40,10,70,0.35)] sm:p-5">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#F04C97]/35 bg-[#D3126A]/15 px-2.5 py-1 text-sm font-semibold uppercase tracking-[0.14em] text-[#F04C97]">
                <Headphones className="h-3.5 w-3.5" aria-hidden />
                {isDeskAgent ? "Operations desk" : "Get help"}
              </div>
              <h1 className="text-xl font-bold tracking-tight sm:text-2xl">{isDeskAgent ? "Chats & DE Desk" : "Chat with DE"}</h1>
              {isDeskAgent ? (
              <p className="mt-1 max-w-2xl text-sm text-white/65">
                Website DE Desk replies land in the visitor widget. Portal live chat is a separate
                IT-contact channel. Tickets stay under{" "}
                <Link
                  href="/portal/tickets"
                  className="font-medium text-[#F04C97] underline-offset-2 hover:underline"
                >
                  Support Tickets
                </Link>
                .
              </p>
              ) : (
                <p className="mt-1 max-w-2xl text-sm text-white/65">
                  Send a message to DE and we will reply here. For something that needs tracking, open a{" "}
                  <Link href="/portal/tickets" className="font-medium text-[#F04C97] underline-offset-2 hover:underline">
                    support ticket
                  </Link>
                  .
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {isDeskAgent && (
              <>
              <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-white/70">
                <span className="font-semibold text-white">{deskSessions.length}</span> website
                sessions
              </div>
              <div className="rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-3 py-2 text-xs text-emerald-200">
                <span className="font-semibold">{liveCount}</span> live handoffs
              </div>
              </>
              )}
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="border-white/15 bg-white/[0.04] text-white hover:bg-white/10 hover:text-white"
                onClick={() => {
                  void loadDeskSessions();
                  if (isDeskAgent) void loadArchivedSessions();
                  void loadLiveMessages();
                  if (selectedDesk) void refreshDeskThread(selectedDesk);
                }}
              >
                <RefreshCw className="mr-1.5 h-3.5 w-3.5" aria-hidden />
                Refresh
              </Button>
            </div>
          </div>

          <div
            className="mt-4 flex max-w-full gap-2 overflow-x-auto rounded-xl border border-white/10 bg-black/20 p-1"
            role="tablist"
            aria-label="Chat channel"
            data-testid="chat-channel-tabs"
          >
            {isDeskAgent && (
            <button
              type="button"
              role="tab"
              aria-selected={channel === "website"}
              data-testid="chat-channel-website"
              onClick={() => setChannel("website")}
              className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition ${
                channel === "website"
                  ? "bg-[#D3126A] text-white"
                  : "text-white/80 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Globe2 className="h-4 w-4 shrink-0" aria-hidden />
              <span data-channel-label>Website DE Desk</span>
            </button>
            )}
            <button
              type="button"
              role="tab"
              aria-selected={channel === "portal"}
              data-testid="chat-channel-portal"
              onClick={() => setChannel("portal")}
              className={`inline-flex min-h-11 shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg px-3 text-sm font-semibold transition ${
                channel === "portal"
                  ? "bg-[#D3126A] text-white"
                  : "text-white/80 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Building2 className="h-4 w-4 shrink-0" aria-hidden />
              <span data-channel-label>Portal live chat</span>
            </button>
          </div>
        </div>

        {channel === "website" && (
          <div className="overflow-hidden rounded-2xl border border-[#D3126A]/30 bg-[#151217] text-white shadow-[0_0_0_1px_rgba(211,18,106,0.18),0_24px_60px_rgba(30,8,55,0.45)]">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <Users className="h-4 w-4 shrink-0 text-[#C4B5FD]" aria-hidden />
                <div className="min-w-0">
                  <p className="text-sm font-semibold">Website viewers</p>
                  <p className="truncate text-xs text-white/50">
                    Replies here appear in the visitor&apos;s DE Desk widget
                  </p>
                </div>
              </div>
              <Button
                asChild
                size="sm"
                className="gap-2 border border-white/10 bg-white/[0.06] text-white hover:bg-white/10"
              >
                <Link href="/portal/tickets">
                  <Ticket className="h-4 w-4" aria-hidden />
                  Tickets
                </Link>
              </Button>
            </div>

            {openDeskIds.length > 0 && (
              <div className="flex gap-1.5 overflow-x-auto border-b border-white/10 bg-[#151217]/80 px-2 py-2">
                {openDeskIds.map((id) => {
                  const s =
                    deskSessions.find((d) => d.sessionId === id) ||
                    archivedSessions.find((d) => d.sessionId === id);
                  const label = s ? viewerLabel(s) : id.slice(0, 8);
                  const active = selectedDesk === id;
                  return (
                    <div
                      key={id}
                      className={`group flex max-w-[240px] items-center gap-1 rounded-lg border px-2 py-1.5 text-xs ${
                        active
                          ? "border-[#F04C97]/60 bg-[#D3126A]/25 text-white"
                          : "border-transparent text-white/60 hover:bg-white/5"
                      }`}
                    >
                      <button
                        type="button"
                        className="min-w-0 flex-1 truncate text-left font-medium"
                        onClick={() => void openDeskSession(id)}
                      >
                        {s?.agentActive && (
                          <Radio
                            className="mr-1 inline h-3 w-3 text-emerald-400"
                            aria-hidden="true"
                          />
                        )}
                        {s ? sessionNameLabel(s) : id.slice(0, 8)}
                      </button>
                      <button
                        type="button"
                        aria-label={`Close ${label}`}
                        className="rounded p-0.5 text-white/40 hover:bg-white/10 hover:text-white"
                        onClick={() => closeDeskTab(id)}
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 lg:min-h-[32rem] lg:grid-cols-[300px_1fr]" data-testid="desk-workspace">
              <aside className="max-h-[640px] overflow-y-auto border-b border-white/10 lg:border-b-0 lg:border-r lg:border-white/10">
                {deskSessions.length === 0 && archivedSessions.length === 0 ? (
                  <div data-testid="desk-empty-list" className="flex flex-col items-center justify-center gap-2 px-6 py-8 text-center lg:h-full">
                    <MessageSquare className="h-8 w-8 text-white/25" aria-hidden />
                    <p className="text-sm text-white/55">
                      No website conversations yet. When visitors use DE Desk, they appear here.
                    </p>
                  </div>
                ) : (
                  <>
                    {isDeskAgent && (
                      <div
                        className="grid grid-cols-2 gap-1 border-b border-white/10 p-2"
                        role="tablist"
                        aria-label="Website chats view"
                      >
                        {(
                          [
                            { view: "live" as const, label: "Live", count: deskSessions.length, icon: MessageSquare },
                            {
                              view: "archive" as const,
                              label: "Archive",
                              count: archiveFolders.reduce((n, f) => n + f.sessions.length, 0),
                              icon: Archive,
                            },
                          ] as const
                        ).map(({ view, label, count, icon: Icon }) => (
                          <button
                            key={view}
                            type="button"
                            role="tab"
                            aria-selected={deskView === view}
                            onClick={() => {
                              setDeskView(view);
                              if (view === "archive") void loadArchivedSessions();
                            }}
                            className={`inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg px-2 text-sm font-semibold transition motion-reduce:transition-none ${
                              deskView === view
                                ? "bg-[#D3126A]/20 text-white shadow-[inset_0_0_0_1px_rgba(240,76,151,0.45)]"
                                : "text-white/55 hover:bg-white/5 hover:text-white"
                            }`}
                          >
                            <Icon className="h-4 w-4" aria-hidden />
                            {label}
                            <span className="rounded-full bg-white/10 px-1.5 text-xs font-medium text-white/70">
                              {count}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                    <p className="border-b border-white/5 px-4 py-2 text-xs uppercase tracking-[0.14em] text-white/40">
                      {isDeskAgent && coarsePointer
                        ? deskView === "archive"
                          ? "Swipe right to restore · left to delete · hold for options"
                          : "Swipe right to archive · left to delete · hold for options"
                        : "Right-click or long-press for options"}
                    </p>
                    {deskView === "live" ? (
                      deskSessions.length === 0 ? (
                        <p className="px-4 py-8 text-center text-sm text-white/55">
                          No live chats. Archived chats are in their company folders.
                        </p>
                      ) : (
                        <ul className="divide-y divide-white/5">{deskSessions.map(renderDeskRow)}</ul>
                      )
                    ) : archiveFolders.length === 0 ? (
                      <p className="px-4 py-8 text-center text-sm text-white/55">
                        Nothing archived yet. Swipe a chat right, or right-click it, to file it under
                        its company.
                      </p>
                    ) : (
                      <ul className="divide-y divide-white/5">
                        {archiveFolders.map(({ folder, sessions }) => {
                          const expanded = openFolders.has(folder);
                          const FolderIcon = expanded ? FolderOpen : Folder;
                          return (
                            <li key={folder}>
                              <button
                                type="button"
                                aria-expanded={expanded}
                                onClick={() =>
                                  setOpenFolders((prev) => {
                                    const next = new Set(prev);
                                    if (next.has(folder)) next.delete(folder);
                                    else next.add(folder);
                                    return next;
                                  })
                                }
                                className="flex min-h-11 w-full items-center gap-2.5 px-4 py-3 text-left hover:bg-white/[0.04]"
                              >
                                <FolderIcon className="h-4 w-4 shrink-0 text-[#C4B5FD]" aria-hidden />
                                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-white">
                                  {folder}
                                </span>
                                <span className="rounded-full bg-white/5 px-2 py-0.5 text-xs text-white/55">
                                  {sessions.length}
                                </span>
                                <ChevronDown
                                  className={`h-4 w-4 shrink-0 text-white/40 transition-transform motion-reduce:transition-none ${
                                    expanded ? "rotate-180" : ""
                                  }`}
                                  aria-hidden
                                />
                              </button>
                              {expanded ? (
                                <ul className="divide-y divide-white/5 border-l-2 border-[#A78BFA]/40 bg-black/20">
                                  {sessions.map(renderDeskRow)}
                                </ul>
                              ) : null}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </>
                )}
              </aside>

              <div className="flex min-h-0 flex-col bg-[#050312] lg:min-h-[32rem]" data-testid="desk-thread">
                {!selectedDesk ? (
                  <div data-testid="desk-empty-thread" className="flex flex-col items-center justify-center gap-2 px-6 py-8 text-center lg:flex-1 lg:py-16">
                    <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#D3126A]/35 bg-[#D3126A]/15">
                      <MessageSquare className="h-6 w-6 text-[#C4B5FD]" aria-hidden />
                    </div>
                    <p className="text-sm font-medium text-white/80">
                      Select a website viewer to open their DE Desk thread
                    </p>
                    <p className="max-w-sm text-xs text-white/55">
                      Keep multiple viewers open as tabs. Long-press or right-click a session for
                      claim, release, copy, ticket, archive or delete; on touch, swipe right to
                      archive and left to delete. Enter sends · Shift+Enter for a new line.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-[#151217]/70 px-4 py-3">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          {activeSession ? sessionNameLabel(activeSession) : "Name not given yet"}
                        </p>
                        {activeSession && sessionCompanyLabel(activeSession) ? (
                          <p className="truncate text-sm text-white/55">
                            {sessionCompanyLabel(activeSession)}
                          </p>
                        ) : null}
                        <p className="truncate text-xs text-white/50">
                          {activeSession?.email || "no email yet"}
                          {activeSession?.pagePath ? ` · ${activeSession.pagePath}` : ""}
                          {activeSession?.agentActive
                            ? ` · ${activeSession.agentName || "Agent"} live`
                            : " · AI until you reply"}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {isDeskAgent && activeSession?.agentActive ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 border-white/15 bg-white/5 text-white hover:bg-white/10"
                            onClick={() => void releaseDeskSession(activeSession.sessionId)}
                          >
                            <Bot className="h-3.5 w-3.5" aria-hidden />
                            Release
                          </Button>
                        ) : isDeskAgent && activeSession ? (
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            className="h-8 gap-1.5 border-emerald-400/30 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15"
                            onClick={() => void claimDeskSession(activeSession.sessionId)}
                          >
                            <UserCheck className="h-3.5 w-3.5" aria-hidden />
                            Claim
                          </Button>
                        ) : null}
                        {activeSession?.agentActive ? (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2.5 py-1 text-sm font-semibold text-emerald-300">
                            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                            On desk
                          </span>
                        ) : (
                          <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-sm font-medium text-white/55">
                            Standby
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex-1 space-y-3 overflow-y-auto p-4 max-h-[420px] sm:max-h-[480px]">
                      {deskLoading && activeMessages.length === 0 ? (
                        <p className="text-sm text-white/50">Loading thread…</p>
                      ) : activeMessages.length === 0 ? (
                        <p className="text-sm text-white/50">No messages in this session.</p>
                      ) : (
                        activeMessages.map((m) => {
                          const isUser = m.role === "user";
                          const isAgent = m.role === "agent";
                          return (
                            <div
                              key={m.id}
                              className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                            >
                              <div
                                className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-sm ${
                                  isUser
                                    ? "rounded-br-md bg-[#D3126A] text-white shadow-[0_8px_24px_rgba(211,18,106,0.25)]"
                                    : isAgent
                                      ? "rounded-bl-md border border-sky-400/30 bg-sky-500/15 text-sky-50"
                                      : "rounded-bl-md border border-white/10 bg-white/[0.06] text-white/90"
                                }`}
                              >
                                <div className="mb-1 flex items-center justify-between gap-3 text-xs uppercase tracking-[0.12em] opacity-70">
                                  <span>
                                    {isUser
                                      ? "Visitor"
                                      : isAgent
                                        ? m.senderName || "You (agent)"
                                        : "DE Desk AI"}
                                  </span>
                                  <span className="normal-case tracking-normal">
                                    {formatClock(m.createdAt)}
                                  </span>
                                </div>
                                <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
                              </div>
                            </div>
                          );
                        })
                      )}
                      <div ref={deskEndRef} />
                    </div>

                    {isDeskAgent && (
                      <form
                        onSubmit={handleDeskReply}
                        className="border-t border-white/10 bg-[#151217]/80 p-3"
                      >
                        <div className="flex gap-2">
                          <Textarea
                            ref={deskComposerRef}
                            value={deskReply}
                            onChange={(e) => setDeskReply(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter" && !e.shiftKey) {
                                e.preventDefault();
                                void handleDeskReply();
                              }
                            }}
                            placeholder="Reply as agent — visitor sees this in the website chat…"
                            rows={2}
                            className="min-h-[56px] resize-none border-white/15 bg-[#050312] text-white placeholder:text-white/35 focus-visible:ring-[#D3126A]"
                            disabled={deskSending}
                          />
                          <Button
                            type="submit"
                            disabled={!deskReply.trim() || deskSending}
                            className="h-auto min-h-[56px] shrink-0 bg-gradient-to-br from-[#D3126A] to-[#D3126A] px-4 text-white hover:opacity-95"
                            aria-label="Send agent reply"
                          >
                            <Send className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                          <p className="mt-2 text-sm text-white/40">
                          Enter to send · Shift+Enter for newline · This channel is website DE Desk
                          only
                        </p>
                          <button
                            type="button"
                            className="inline-flex items-center gap-1.5 rounded-md border border-white/15 px-2.5 py-1 text-xs text-white/80 hover:bg-white/10"
                            onClick={() => {
                              setDeskReply(DE_SECURE_REQUEST_TEMPLATE_WEBSITE);
                              deskComposerRef.current?.focus();
                            }}
                            data-testid="button-desk-secure-request"
                          >
                            <KeyRound className="h-3.5 w-3.5" aria-hidden />
                            Ask for it securely
                          </button>
                        </div>
                      </form>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {channel === "portal" && (
          <>
            {!chatAllowed && statusMessage && (
              <div
                data-testid="chat-access-notice"
                className="rounded-2xl border border-amber-800/40 bg-amber-50 p-4 text-amber-950 dark:border-amber-300/40 dark:bg-amber-950/40 dark:text-amber-50"
              >
                <div className="flex gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800 dark:text-amber-200" />
                  <p className="text-sm">{statusMessage}</p>
                </div>
              </div>
            )}

            {chatAllowed && (
              <div
                data-testid="portal-live-chat"
                className={`flex flex-col overflow-hidden rounded-2xl border border-[#D3126A]/30 bg-[#151217] text-white shadow-[0_0_0_1px_rgba(211,18,106,0.18)] ${
                  messages.length === 0 ? "" : "h-[min(40rem,70vh)]"
                }`}
              >
                <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold">Portal live chat</p>
                    <p className="text-xs text-white/50">
                      IT-contact channel — separate from website DE Desk
                    </p>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-white/60">
                    <span
                      className={`h-2 w-2 rounded-full ${connected ? "bg-emerald-400" : "bg-red-400"}`}
                    />
                    {connected ? "Online" : "Offline"}
                  </div>
                </div>

                {/* Earlier chats, collapsed. One line until asked for: the
                    pane is for the conversation in hand, and a list of old ones
                    standing open would cost more screen than it earns. */}
                {pastSessions.length > 0 && (
                  <div className="border-b border-white/10 bg-black/20">
                    <button
                      type="button"
                      onClick={() => setHistoryOpen((open) => !open)}
                      aria-expanded={historyOpen}
                      aria-controls="portal-chat-history"
                      className="flex min-h-11 w-full items-center gap-2 px-4 py-2 text-left text-xs text-white/60 transition hover:text-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#D3126A]"
                      data-testid="chat-history-toggle"
                    >
                      <ChevronDown
                        className={`h-3.5 w-3.5 shrink-0 transition-transform ${historyOpen ? "" : "-rotate-90"}`}
                        aria-hidden="true"
                      />
                      <span>
                        Earlier conversations
                        <span className="ml-1.5 text-white/40">{pastSessions.length}</span>
                      </span>
                    </button>

                    {historyOpen && (
                      <ul id="portal-chat-history" className="max-h-56 overflow-y-auto pb-2">
                        {pastSessions.map((session) => {
                          const isOpen = openPastId === session.sessionId;
                          const thread = pastMessages[session.sessionId];
                          return (
                            <li key={session.sessionId} className="px-2">
                              <button
                                type="button"
                                onClick={() => void openPastSession(session.sessionId)}
                                aria-expanded={isOpen}
                                className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#D3126A]"
                                data-testid={`chat-history-${session.sessionId}`}
                              >
                                <span className="shrink-0 text-xs font-medium text-white/80">
                                  {sessionDateLabel(session.lastAt)}
                                </span>
                                <span className="truncate text-xs text-white/45">
                                  {session.preview || "No question asked"}
                                </span>
                                <span className="ml-auto shrink-0 text-[11px] text-white/30">
                                  {session.messageCount}
                                </span>
                              </button>

                              {isOpen && (
                                <div className="mb-2 ml-2 space-y-2 border-l border-white/10 pl-3 pt-1">
                                  {pastLoading && !thread ? (
                                    <p className="text-xs text-white/40">Loading…</p>
                                  ) : thread && thread.length > 0 ? (
                                    thread.map((message) => (
                                      <p key={message.id} className="text-xs leading-relaxed text-white/60">
                                        <span className="font-medium text-white/80">
                                          {message.senderRole === "client" ? "You" : message.senderName}:
                                        </span>{" "}
                                        {message.content}
                                      </p>
                                    ))
                                  ) : (
                                    <p className="text-xs text-white/40">
                                      This conversation could not be loaded.
                                    </p>
                                  )}
                                </div>
                              )}
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>
                )}

                <div className={`space-y-3 overflow-y-auto p-4 ${messages.length === 0 ? "" : "flex-1"}`}>
                  {messages.length === 0 ? (
                    <p data-testid="portal-chat-empty" className="py-6 text-sm text-white/80">
                      No portal messages yet.
                    </p>
                  ) : (
                    messages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.senderRole === "client" ? "justify-end" : "justify-start"}`}
                        data-testid={`message-${message.id}`}
                      >
                        <div
                          className={`max-w-xs rounded-2xl px-4 py-2.5 sm:max-w-md ${
                            message.senderRole === "client"
                              ? "rounded-br-md bg-[#D3126A] text-white"
                              : "rounded-bl-md border border-white/10 bg-white/[0.06] text-white/90"
                          }`}
                        >
                          <p className={`mb-1 text-xs font-medium ${message.senderRole === "client" ? "text-white" : "opacity-70"}`}>{message.senderName}</p>
                          <p className="whitespace-pre-wrap text-sm">{message.content}</p>
                          <p className={`mt-1 text-xs ${message.senderRole === "client" ? "text-white" : "opacity-60"}`}>
                            {formatClock(message.timestamp)}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {secureShareOpen && (
                  <div className="border-t border-white/10 bg-[#151217]/80 p-3 text-white">
                    <PortalChatSecureShare onClose={() => setSecureShareOpen(false)} />
                  </div>
                )}
                <form
                  onSubmit={handleSendMessage}
                  className="flex gap-2 border-t border-white/10 bg-[#151217]/80 p-3"
                >
                  <Textarea
                    placeholder="Type your portal message…"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey) {
                        e.preventDefault();
                        void handleSendMessage();
                      }
                    }}
                    disabled={!connected || sending}
                    rows={2}
                    className="min-h-[52px] flex-1 resize-none border-white/15 bg-[#050312] text-white placeholder:text-white/35 focus-visible:ring-[#D3126A]"
                    data-testid="input-message"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setSecureShareOpen((open) => !open)}
                    className="h-auto min-h-[52px] shrink-0 border-white/15 bg-transparent text-white hover:bg-white/10"
                    aria-label="Share a password securely"
                    aria-expanded={secureShareOpen}
                    title="Share a password securely"
                    data-testid="button-secure-share"
                  >
                    <KeyRound className="h-4 w-4" />
                  </Button>
                  <Button
                    type="submit"
                    disabled={!messageText.trim() || !connected || sending}
                    className="h-auto min-h-[52px] shrink-0 bg-gradient-to-br from-[#D3126A] to-[#D3126A] text-white"
                    data-testid="button-send-message"
                    aria-label="Send portal message"
                  >
                    <Send className="h-4 w-4" />
                  </Button>
                </form>
              </div>
            )}
          </>
        )}

        <div className="rounded-2xl border border-gray-200 bg-white px-4 py-3 text-sm text-gray-600 shadow-sm dark:border-white/10 dark:bg-white/[0.03] dark:text-white/60">
          <p>
            <strong className="text-gray-900 dark:text-white/80">Support hours:</strong> Monday–Friday,
            9 AM–6 PM EST. Outside hours, open a ticket anytime from DE Desk or{" "}
            <Link
              href="/portal/tickets/create"
              className="text-[#D3126A] underline underline-offset-2 hover:text-[#A30E52] dark:text-[#F04C97]"
            >
              create a ticket
            </Link>
            .
          </p>
        </div>
      </div>

      {floatingMenu &&
        (() => {
          const session = floatingMenu.session;
          const open = openDeskIds.includes(session.sessionId);
          const pos = clampMenuPosition(floatingMenu.x, floatingMenu.y, 256, 520);
          return (
            <div
              data-desk-session-menu
              role="menu"
              aria-label={`Options for ${viewerLabel(session)}`}
              className="fixed z-[80] max-h-[calc(100vh-16px)] w-64 overflow-y-auto rounded-xl border border-white/15 bg-[#151217] p-1 text-white shadow-2xl"
              style={{ left: pos.left, top: pos.top }}
            >
              {(
                [
                  { action: "open", label: "Open conversation", icon: MessageSquare, disabled: false },
                  ...(isDeskAgent
                    ? ([
                        {
                          action: "claim",
                          label: "Claim for live handoff",
                          icon: UserCheck,
                          disabled: !!session.agentActive,
                        },
                        {
                          action: "release",
                          label: "Release to AI",
                          icon: Bot,
                          disabled: !session.agentActive,
                        },
                      ] as const)
                    : []),
                  { action: "copy-id", label: "Copy session ID", icon: Copy, disabled: false },
                  { action: "copy-email", label: "Copy email", icon: Copy, disabled: !session.email },
                  {
                    action: "copy-path",
                    label: "Copy page path",
                    icon: Copy,
                    disabled: !session.pagePath,
                  },
                  {
                    action: "create-ticket",
                    label: "Create support ticket",
                    icon: Ticket,
                    disabled: false,
                  },
                  { action: "close-tab", label: "Close tab", icon: X, disabled: !open },
                  ...(isDeskAgent
                    ? session.archivedAt
                      ? ([
                          {
                            action: "unarchive",
                            label: "Restore to live chats",
                            icon: ArchiveRestore,
                            disabled: false,
                          },
                        ] as const)
                      : ([
                          {
                            action: "archive",
                            label: `Archive to ${companyFolderLabel(session)}`,
                            icon: Archive,
                            disabled: false,
                          },
                          {
                            action: "archive-company",
                            label: `Archive all from ${companyFolderLabel(session)}`,
                            icon: Folder,
                            disabled: false,
                          },
                        ] as const)
                    : []),
                  ...(isDeskAgent
                    ? ([{ action: "delete", label: "Delete chat", icon: Trash2, disabled: false }] as const)
                    : []),
                ] as { action: DeskSessionAction; label: string; icon: typeof Copy; disabled: boolean }[]
              ).map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.action}
                    type="button"
                    role="menuitem"
                    disabled={item.disabled}
                    className={`flex min-h-11 w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-white/10 disabled:pointer-events-none disabled:opacity-40 ${
                      item.action === "delete" ? "text-[#F04C97]" : "text-white/90"
                    }`}
                    onClick={() => runDeskSessionAction(session, item.action)}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    {item.label}
                  </button>
                );
              })}
            </div>
          );
        })()}

      <AlertDialog open={!!pendingDelete} onOpenChange={(next) => !next && setPendingDelete(null)}>
        <AlertDialogContent className="border-[#D3126A]/40 bg-[#151217] text-white shadow-[0_0_0_1px_rgba(211,18,106,0.25),0_0_40px_rgba(211,18,106,0.25)]">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this chat?</AlertDialogTitle>
            <AlertDialogDescription className="text-white/65">
              {pendingDelete
                ? `${viewerLabel(pendingDelete)}${
                    sessionCompanyLabel(pendingDelete) ? ` (${sessionCompanyLabel(pendingDelete)})` : ""
                  } and all ${pendingDelete.messageCount} messages are removed for good. Archive keeps a copy; delete does not.`
                : null}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="border-white/15 bg-white/5 text-white hover:bg-white/10 hover:text-white">
              Cancel
            </AlertDialogCancel>
            {pendingDelete && !pendingDelete.archivedAt ? (
              <AlertDialogAction
                className="border border-[#A78BFA]/40 bg-[#A78BFA]/15 text-white hover:bg-[#A78BFA]/25"
                onClick={() => {
                  const target = pendingDelete;
                  setPendingDelete(null);
                  if (target) void archiveDeskSession(target, false);
                }}
              >
                Archive instead
              </AlertDialogAction>
            ) : null}
            <AlertDialogAction
              className="bg-[#D3126A] text-white hover:bg-[#A30E52]"
              onClick={() => {
                const target = pendingDelete;
                setPendingDelete(null);
                if (target) void deleteDeskSession(target);
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </PortalLayout>
  );
};
