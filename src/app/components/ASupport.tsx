/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from "react";
import {
  Search, RefreshCw, ChevronLeft, ChevronRight, Loader2, Mail, MessageCircle, Plus, Trash2,
  ArrowUp, ArrowDown, Send, Save, Inbox, Settings2, Smartphone, User as UserIcon,
} from "lucide-react";
import { C, P, M, AD, APrimary, AGhost, AIn, ATa, ASel, AModal, ACard, Chip, IconBtn } from "./shared";
import { useToast } from "./SuccessToast";
import {
  useGetSupportSettingsQuery,
  useGetSupportTicketsQuery,
  useReplySupportTicketMutation,
  useUpdateSupportSettingsMutation,
  useUpdateSupportTicketMutation,
  type SupportCategory,
  type SupportFaq,
  type SupportTicket,
  type TicketStatus,
} from "../../store/api/supportApi";

const STATUS_META: Record<TicketStatus, { label: string; chip: "warn" | "info" | "ok" | "muted" }> = {
  open: { label: "Open", chip: "warn" },
  in_progress: { label: "In progress", chip: "info" },
  resolved: { label: "Resolved", chip: "ok" },
  closed: { label: "Closed", chip: "muted" },
};
const STATUSES = Object.keys(STATUS_META) as TicketStatus[];

const errMsg = (err: any, fallback: string) =>
  err?.data?.errorSources?.[0]?.message && err?.data?.errorSources?.[0]?.path
    ? err.data.errorSources[0].message
    : err?.data?.message || fallback;

const fmtDate = (v?: string) =>
  v
    ? new Date(v).toLocaleString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "-";

const userName = (u: SupportTicket["user"]) =>
  u ? u.name || [u.firstName, u.lastName].filter(Boolean).join(" ") || u.email || "User" : "";

export default function ASupport() {
  const [tab, setTab] = useState<"tickets" | "settings">("tickets");
  const { data: settingsRes } = useGetSupportSettingsQuery();
  const categories = settingsRes?.data?.categories || [];

  const tabBtn = (id: typeof tab, label: string, Icon: any) => (
    <button
      onClick={() => setTab(id)}
      className="a-btn"
      style={{
        display: "flex", alignItems: "center", gap: 8, padding: "9px 18px", borderRadius: 10, cursor: "pointer",
        fontFamily: P, fontSize: 13, fontWeight: 600,
        background: tab === id ? "rgba(128,0,255,0.14)" : "transparent",
        border: `1px solid ${tab === id ? "rgba(128,0,255,0.35)" : AD.cardB}`,
        color: tab === id ? C.t1 : C.t2,
      }}
    >
      <Icon size={15} color={tab === id ? C.brand : C.tm} /> {label}
    </button>
  );

  return (
    <div style={{ padding: "32px 40px" }}>
      <div style={{ display: "flex", gap: 10, marginBottom: 24 }}>
        {tabBtn("tickets", "Tickets", Inbox)}
        {tabBtn("settings", "Support settings", Settings2)}
      </div>
      {tab === "tickets" ? <TicketsTab categories={categories} /> : <SettingsTab />}
    </div>
  );
}

// ─── Tickets ──────────────────────────────────────────────────────────────────

function TicketsTab({ categories }: { categories: SupportCategory[] }) {
  const [status, setStatus] = useState("");
  const [category, setCategory] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SupportTicket | null>(null);

  // Debounce the search box.
  useEffect(() => {
    const t = setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 350);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isFetching, refetch } = useGetSupportTicketsQuery(
    { status, category, search, page, limit: 20 },
    { refetchOnMountOrArgChange: true },
  );
  const tickets = data?.data?.tickets || [];
  const counts = data?.data?.counts;
  const pg = data?.pagination;
  const catLabel = (id: string) => categories.find((c) => c.id === id)?.label || id;

  const COLS = "120px 1.3fr 1fr 1.8fr 130px 170px";
  const HEAD = ["TICKET", "FROM", "TOPIC", "SUBJECT", "STATUS", "RECEIVED"];

  const statCard = (key: string, label: string, value: number | undefined, color: string) => {
    const active = status === key;
    return (
      <button
        key={key || "all"}
        onClick={() => { setStatus(key); setPage(1); }}
        className="a-btn"
        style={{
          flex: 1, minWidth: 140, textAlign: "left", cursor: "pointer", padding: "16px 18px", borderRadius: 14,
          background: active ? "rgba(128,0,255,0.10)" : AD.card,
          border: `1px solid ${active ? "rgba(128,0,255,0.35)" : AD.cardB}`,
        }}
      >
        <div style={{ fontFamily: M, fontSize: 10, color: C.td, letterSpacing: "0.12em" }}>{label.toUpperCase()}</div>
        <div style={{ fontFamily: P, fontSize: 24, fontWeight: 700, color, marginTop: 4 }}>{value ?? "–"}</div>
      </button>
    );
  };
  const total = counts ? Object.values(counts).reduce((a, b) => a + b, 0) : undefined;

  return (
    <>
      <div style={{ display: "flex", gap: 12, marginBottom: 20, flexWrap: "wrap" }}>
        {statCard("", "All", total, C.t1)}
        {statCard("open", "Open", counts?.open, "#F59E0B")}
        {statCard("in_progress", "In progress", counts?.in_progress, "#60A5FA")}
        {statCard("resolved", "Resolved", counts?.resolved, C.buy)}
        {statCard("closed", "Closed", counts?.closed, "#94A3B8")}
      </div>

      <ACard style={{ padding: "16px 20px", marginBottom: 20, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 240, display: "flex", alignItems: "center", gap: 8, background: AD.inp, border: `1px solid ${AD.inpB}`, borderRadius: 9, padding: "0 12px" }}>
          <Search size={14} color={C.tm} />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search ticket number, name, email or subject"
            style={{ flex: 1, background: "transparent", border: "none", outline: "none", padding: "9px 0", fontFamily: P, fontSize: 13, color: C.t1 }}
          />
        </div>
        <div style={{ width: 220 }}>
          <ASel
            value={category}
            onChange={(v) => { setCategory(v); setPage(1); }}
            opts={[{ l: "All topics", v: "" }, ...categories.map((c) => ({ l: c.label, v: c.id }))]}
          />
        </div>
        <button
          onClick={() => refetch()}
          disabled={isFetching}
          style={{ display: "flex", alignItems: "center", gap: 6, padding: "9px 14px", background: AD.inp, border: `1px solid ${AD.inpB}`, borderRadius: 9, fontFamily: P, fontSize: 12, color: C.t2, cursor: "pointer" }}
        >
          <RefreshCw size={14} className={isFetching ? "animate-spin" : ""} color={C.tm} /> Refresh
        </button>
      </ACard>

      {isLoading ? (
        <div style={{ padding: 80, textAlign: "center", color: C.tm, fontFamily: P, fontSize: 14 }}>
          <Loader2 size={28} className="animate-spin" style={{ margin: "0 auto 12px", color: C.brand }} />
          Loading tickets...
        </div>
      ) : (
        <ACard style={{ marginBottom: 32 }}>
          <div className="a-tscroll" style={{ overflowX: "auto" }}>
            <div style={{ minWidth: 960 }}>
              <div style={{ display: "grid", gridTemplateColumns: COLS, padding: "16px 28px", background: AD.nav, borderRadius: "18px 18px 0 0", borderBottom: `1px solid ${AD.cardB}` }}>
                {HEAD.map((h) => <span key={h} style={{ fontFamily: M, fontSize: 10, color: C.td, letterSpacing: "0.12em" }}>{h}</span>)}
              </div>
              {tickets.length === 0 ? (
                <div style={{ padding: "60px 20px", textAlign: "center", color: C.tm, fontFamily: P, fontSize: 14 }}>
                  No support tickets{status || category || search ? " match these filters" : " yet"}.
                </div>
              ) : (
                tickets.map((t, i) => (
                  <div
                    key={t._id}
                    className="a-row"
                    onClick={() => setSelected(t)}
                    style={{ display: "grid", gridTemplateColumns: COLS, padding: "18px 28px", borderBottom: i < tickets.length - 1 ? `1px solid ${AD.cardB}` : "none", alignItems: "center", cursor: "pointer" }}
                  >
                    <span style={{ fontFamily: M, fontSize: 13, fontWeight: 700, color: C.brand }}>{t.ticketNumber}</span>
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontFamily: P, fontSize: 13, color: C.t1, fontWeight: 500, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{t.name}</div>
                      <div style={{ fontFamily: P, fontSize: 11, color: C.tm, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {t.email}{t.user ? "" : " · guest"}
                      </div>
                    </div>
                    <span style={{ fontFamily: P, fontSize: 12, color: C.t2 }}>{catLabel(t.category)}</span>
                    <span style={{ fontFamily: P, fontSize: 13, color: C.t2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", paddingRight: 16 }}>{t.subject}</span>
                    <div><Chip label={STATUS_META[t.status]?.label || t.status} type={STATUS_META[t.status]?.chip || "muted"} /></div>
                    <span style={{ fontFamily: M, fontSize: 11.5, color: C.td }}>{fmtDate(t.createdAt)}</span>
                  </div>
                ))
              )}
            </div>
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "16px 28px", borderTop: `1px solid ${AD.cardB}`, background: AD.nav, borderRadius: "0 0 18px 18px" }}>
            <span style={{ fontFamily: P, fontSize: 12, color: C.td }}>
              {pg ? `Page ${pg.currentPage} of ${pg.totalPage} · ${pg.totalData} tickets` : ""}
            </span>
            <div style={{ display: "flex", gap: 8 }}>
              <PageBtn disabled={!pg?.prevPage} onClick={() => setPage((p) => Math.max(1, p - 1))}><ChevronLeft size={16} /></PageBtn>
              <PageBtn disabled={!pg?.nextPage} onClick={() => setPage((p) => p + 1)}><ChevronRight size={16} /></PageBtn>
            </div>
          </div>
        </ACard>
      )}

      {selected && (
        <TicketModal
          ticket={selected}
          categoryLabel={catLabel(selected.category)}
          onChange={setSelected}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

function PageBtn({ children, disabled, onClick }: { children: React.ReactNode; disabled?: boolean; onClick: () => void }) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      style={{ width: 32, height: 32, borderRadius: 8, background: AD.inp, border: `1px solid ${AD.inpB}`, display: "flex", alignItems: "center", justifyContent: "center", cursor: disabled ? "not-allowed" : "pointer", color: disabled ? C.td : C.t1, opacity: disabled ? 0.5 : 1 }}
    >
      {children}
    </button>
  );
}

function TicketModal({
  ticket, categoryLabel, onChange, onClose,
}: {
  ticket: SupportTicket;
  categoryLabel: string;
  onChange: (t: SupportTicket) => void;
  onClose: () => void;
}) {
  const { showToast } = useToast();
  const [updateTicket, { isLoading: saving }] = useUpdateSupportTicketMutation();
  const [replyTicket, { isLoading: sending }] = useReplySupportTicketMutation();
  const [notes, setNotes] = useState(ticket.adminNotes || "");
  const [reply, setReply] = useState("");
  const [replyStatus, setReplyStatus] = useState<string>("");

  const changeStatus = async (status: TicketStatus) => {
    try {
      const res = await updateTicket({ id: ticket._id, status }).unwrap();
      onChange(res.data);
      showToast(`Ticket marked as ${STATUS_META[status].label.toLowerCase()}.`, "success");
    } catch (err) {
      showToast(errMsg(err, "Failed to update ticket"), "error");
    }
  };

  const saveNotes = async () => {
    try {
      const res = await updateTicket({ id: ticket._id, adminNotes: notes }).unwrap();
      onChange(res.data);
      showToast("Notes saved.", "success");
    } catch (err) {
      showToast(errMsg(err, "Failed to save notes"), "error");
    }
  };

  const sendReply = async () => {
    if (!reply.trim()) {
      showToast("Write a reply first.", "warning");
      return;
    }
    try {
      const res = await replyTicket({
        id: ticket._id,
        message: reply.trim(),
        ...(replyStatus ? { status: replyStatus as TicketStatus } : {}),
      }).unwrap();
      onChange(res.data);
      setReply("");
      setReplyStatus("");
      showToast(`Reply emailed to ${ticket.email}.`, "success");
    } catch (err) {
      showToast(errMsg(err, "Failed to send reply"), "error");
    }
  };

  const label = (text: string) => (
    <div style={{ fontFamily: M, fontSize: 10, color: C.td, letterSpacing: "0.12em", marginBottom: 6 }}>{text}</div>
  );
  const box: React.CSSProperties = { background: AD.inp, border: `1px solid ${AD.inpB}`, borderRadius: 12, padding: "14px 16px" };

  return (
    <AModal title={`${ticket.ticketNumber} · ${ticket.subject}`} sub={`Received ${fmtDate(ticket.createdAt)}`} onClose={onClose} width={760}>
      <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
        {/* Status */}
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontFamily: P, fontSize: 12, color: C.tm, marginRight: 4 }}>Status:</span>
          {STATUSES.map((s) => (
            <button
              key={s}
              disabled={saving || ticket.status === s}
              onClick={() => changeStatus(s)}
              className="a-btn"
              style={{
                padding: "6px 14px", borderRadius: 100, fontFamily: P, fontSize: 12, fontWeight: 500,
                cursor: ticket.status === s ? "default" : "pointer",
                background: ticket.status === s ? "rgba(128,0,255,0.18)" : "transparent",
                border: `1px solid ${ticket.status === s ? "rgba(128,0,255,0.45)" : AD.cardB}`,
                color: ticket.status === s ? C.t1 : C.t2,
              }}
            >
              {STATUS_META[s].label}
            </button>
          ))}
        </div>

        {/* Sender */}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
          <div style={box}>
            {label("FROM")}
            <div style={{ fontFamily: P, fontSize: 14, color: C.t1, fontWeight: 600 }}>{ticket.name}</div>
            <a href={`mailto:${ticket.email}`} style={{ fontFamily: P, fontSize: 12.5, color: "#C084FC" }}>{ticket.email}</a>
            <div style={{ display: "flex", alignItems: "center", gap: 6, marginTop: 8, fontFamily: P, fontSize: 12, color: C.tm }}>
              <Smartphone size={13} /> {[ticket.platform, ticket.appVersion && `v${ticket.appVersion}`].filter(Boolean).join(" · ") || "Unknown device"}
            </div>
          </div>
          <div style={box}>
            {label("ACCOUNT")}
            {ticket.user ? (
              <>
                <div style={{ display: "flex", alignItems: "center", gap: 6, fontFamily: P, fontSize: 14, color: C.t1, fontWeight: 600 }}>
                  <UserIcon size={14} color={C.brand} /> {userName(ticket.user)}
                </div>
                <div style={{ fontFamily: P, fontSize: 12.5, color: C.tm }}>{ticket.user.email}</div>
                <div style={{ fontFamily: P, fontSize: 12, color: C.t2, marginTop: 8 }}>
                  Plan: <strong>{ticket.user.subscriptionType || "Free"}</strong> ({ticket.user.subscriptionStatus || "none"})
                </div>
              </>
            ) : (
              <div style={{ fontFamily: P, fontSize: 13, color: C.tm }}>Guest: sent without signing in.</div>
            )}
            <div style={{ fontFamily: P, fontSize: 12, color: C.t2, marginTop: 8 }}>Topic: <strong>{categoryLabel}</strong></div>
          </div>
        </div>

        {/* Message */}
        <div>
          {label("MESSAGE")}
          <div style={{ ...box, fontFamily: P, fontSize: 13.5, color: C.t1, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{ticket.message}</div>
        </div>

        {/* Replies */}
        {ticket.replies?.length > 0 && (
          <div>
            {label(`REPLIES SENT (${ticket.replies.length})`)}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {ticket.replies.map((r, i) => (
                <div key={i} style={{ ...box, background: "rgba(128,0,255,0.06)", borderColor: "rgba(128,0,255,0.2)" }}>
                  <div style={{ fontFamily: M, fontSize: 10.5, color: C.td, marginBottom: 6 }}>{fmtDate(r.sentAt)}</div>
                  <div style={{ fontFamily: P, fontSize: 13, color: C.t1, lineHeight: 1.6, whiteSpace: "pre-wrap" }}>{r.message}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Reply */}
        <div style={{ borderTop: `1px solid ${AD.cardB}`, paddingTop: 18 }}>
          {label("REPLY BY EMAIL")}
          <ATa value={reply} onChange={setReply} rows={5} placeholder={`Hi ${ticket.name.split(" ")[0]}, …`} />
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, marginTop: 10 }}>
            <div style={{ width: 240 }}>
              <ASel
                value={replyStatus}
                onChange={setReplyStatus}
                opts={[
                  { l: "Keep status (open → in progress)", v: "" },
                  ...STATUSES.map((s) => ({ l: `…and mark ${STATUS_META[s].label.toLowerCase()}`, v: s })),
                ]}
              />
            </div>
            <APrimary onClick={sendReply} loading={sending} icon={<Send size={14} />}>Send reply</APrimary>
          </div>
          <div style={{ fontFamily: P, fontSize: 11, color: C.td, marginTop: 6 }}>
            Sent to {ticket.email}. The user can reply to the email directly.
          </div>
        </div>

        {/* Internal notes */}
        <div>
          {label("INTERNAL NOTES (NOT SENT TO THE USER)")}
          <ATa value={notes} onChange={setNotes} rows={3} placeholder="Notes for the team…" />
          <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 8 }}>
            <AGhost size="sm" onClick={saveNotes} icon={<Save size={13} />}>{saving ? "Saving…" : "Save notes"}</AGhost>
          </div>
        </div>
      </div>
    </AModal>
  );
}

// ─── Settings ─────────────────────────────────────────────────────────────────

const slugify = (v: string) =>
  v.toLowerCase().trim().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40);

function move<T>(list: T[], index: number, dir: -1 | 1): T[] {
  const next = [...list];
  const target = index + dir;
  if (target < 0 || target >= next.length) return list;
  [next[index], next[target]] = [next[target], next[index]];
  return next;
}

function SettingsTab() {
  const { showToast } = useToast();
  const { data, isLoading } = useGetSupportSettingsQuery();
  const [save, { isLoading: saving }] = useUpdateSupportSettingsMutation();

  const [email, setEmail] = useState("");
  const [whatsapp, setWhatsapp] = useState("");
  const [responseTime, setResponseTime] = useState("");
  // isNew: added in this session, so its id still follows the label. Saved topics keep
  // their id, because tickets store it.
  const [categories, setCategories] = useState<(SupportCategory & { isNew?: boolean })[]>([]);
  const [faqs, setFaqs] = useState<SupportFaq[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    if (data?.data && !loaded) {
      setEmail(data.data.email || "");
      setWhatsapp(data.data.whatsapp || "");
      setResponseTime(data.data.responseTime || "");
      setCategories(data.data.categories || []);
      setFaqs(data.data.faqs || []);
      setLoaded(true);
    }
  }, [data, loaded]);

  const problems = useMemo(() => {
    const list: string[] = [];
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) list.push("Support email is not a valid email address.");
    if (whatsapp && !/^\+[1-9]\d{6,14}$/.test(whatsapp.replace(/[\s-]/g, ""))) list.push("WhatsApp must be in international format, e.g. +15551234567.");
    if (categories.some((c) => !c.label.trim())) list.push("Every topic needs a label.");
    const ids = categories.map((c) => c.id);
    if (new Set(ids).size !== ids.length) list.push("Two topics have the same name; rename one.");
    if (faqs.some((f) => !f.question.trim() || !f.answer.trim())) list.push("Every FAQ needs a question and an answer.");
    return list;
  }, [email, whatsapp, categories, faqs]);

  const handleSave = async () => {
    if (problems.length) {
      showToast(problems[0], "warning");
      return;
    }
    try {
      await save({
        email: email.trim(),
        whatsapp: whatsapp.replace(/[\s-]/g, ""),
        responseTime: responseTime.trim(),
        categories: categories.map((c) => ({ id: c.id || slugify(c.label), label: c.label.trim() })),
        faqs: faqs.map((f) => ({ question: f.question.trim(), answer: f.answer.trim() })),
      }).unwrap();
      setCategories(categories.map((c) => ({ id: c.id || slugify(c.label), label: c.label.trim() })));
      showToast("Support settings saved. The app shows them right away.", "success");
    } catch (err) {
      showToast(errMsg(err, "Failed to save settings"), "error");
    }
  };

  if (isLoading || !loaded) {
    return (
      <div style={{ padding: 80, textAlign: "center", color: C.tm, fontFamily: P, fontSize: 14 }}>
        <Loader2 size={28} className="animate-spin" style={{ margin: "0 auto 12px", color: C.brand }} />
        Loading support settings...
      </div>
    );
  }

  const sectionTitle = (title: string, sub: string, action?: React.ReactNode) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
      <div>
        <div style={{ fontFamily: P, fontSize: 15, fontWeight: 700, color: C.t1 }}>{title}</div>
        <div style={{ fontFamily: P, fontSize: 12, color: C.tm, marginTop: 2 }}>{sub}</div>
      </div>
      {action}
    </div>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20, maxWidth: 900 }}>
      <ACard style={{ padding: 24 }}>
        {sectionTitle("Contact details", "Shown on the app's Help & Support screen and on the public /support page. Empty fields are hidden.")}
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <Mail size={18} color={C.tm} style={{ marginBottom: 10 }} />
            <div style={{ flex: 1 }}><AIn label="Support email" value={email} onChange={setEmail} placeholder="support@elitetradersignals.com" /></div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "flex-end" }}>
            <MessageCircle size={18} color={C.tm} style={{ marginBottom: 10 }} />
            <div style={{ flex: 1 }}><AIn label="WhatsApp (international format)" value={whatsapp} onChange={setWhatsapp} placeholder="+15551234567" /></div>
          </div>
          <AIn label='Response time ("We usually reply within …")' value={responseTime} onChange={setResponseTime} placeholder="24 hours" />
        </div>
        <div style={{ fontFamily: P, fontSize: 11, color: C.td, marginTop: 10 }}>New-ticket alerts are emailed to the support email.</div>
      </ACard>

      <ACard style={{ padding: 24 }}>
        {sectionTitle(
          "Topics",
          "The choices users pick from on the contact form. Use the arrows to reorder.",
          <AGhost size="sm" icon={<Plus size={13} />} onClick={() => setCategories([...categories, { id: "", label: "", isNew: true }])}>Add topic</AGhost>,
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {categories.length === 0 && (
            <div style={{ fontFamily: P, fontSize: 13, color: C.tm }}>No topics: the app will use its 5 default topics.</div>
          )}
          {categories.map((c, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <div style={{ flex: 1 }}>
                <AIn
                  value={c.label}
                  placeholder="e.g. Account & login"
                  onChange={(v) =>
                    setCategories(categories.map((x, j) => (j === i ? { ...x, label: v, id: x.isNew ? slugify(v) : x.id } : x)))
                  }
                />
              </div>
              <span style={{ fontFamily: M, fontSize: 11, color: C.td, width: 150, overflow: "hidden", textOverflow: "ellipsis" }} title="Topic id stored on tickets">
                {c.id || "–"}
              </span>
              <IconBtn icon={<ArrowUp size={14} color={C.t2} />} title="Move up" onClick={() => setCategories(move(categories, i, -1))} />
              <IconBtn icon={<ArrowDown size={14} color={C.t2} />} title="Move down" onClick={() => setCategories(move(categories, i, 1))} />
              <IconBtn icon={<Trash2 size={14} color={C.sell} />} title="Remove" onClick={() => setCategories(categories.filter((_, j) => j !== i))} />
            </div>
          ))}
        </div>
      </ACard>

      <ACard style={{ padding: 24 }}>
        {sectionTitle(
          "Common questions (FAQs)",
          "Plain text, shown under \"Common questions\" in the app and on /support.",
          <AGhost size="sm" icon={<Plus size={13} />} onClick={() => setFaqs([...faqs, { question: "", answer: "" }])}>Add FAQ</AGhost>,
        )}
        <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
          {faqs.length === 0 && <div style={{ fontFamily: P, fontSize: 13, color: C.tm }}>No FAQs yet: the section is hidden in the app.</div>}
          {faqs.map((f, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start", background: AD.inp, border: `1px solid ${AD.inpB}`, borderRadius: 12, padding: 14 }}>
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                <AIn label={`Question ${i + 1}`} value={f.question} onChange={(v) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, question: v } : x)))} placeholder="How do I cancel my subscription?" />
                <ATa label="Answer" rows={3} value={f.answer} onChange={(v) => setFaqs(faqs.map((x, j) => (j === i ? { ...x, answer: v } : x)))} placeholder="Open Profile → My Subscription…" />
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 22 }}>
                <IconBtn icon={<ArrowUp size={14} color={C.t2} />} title="Move up" onClick={() => setFaqs(move(faqs, i, -1))} />
                <IconBtn icon={<ArrowDown size={14} color={C.t2} />} title="Move down" onClick={() => setFaqs(move(faqs, i, 1))} />
                <IconBtn icon={<Trash2 size={14} color={C.sell} />} title="Remove" onClick={() => setFaqs(faqs.filter((_, j) => j !== i))} />
              </div>
            </div>
          ))}
        </div>
      </ACard>

      <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 14, paddingBottom: 24 }}>
        {problems.length > 0 && <span style={{ fontFamily: P, fontSize: 12, color: "#F59E0B" }}>{problems[0]}</span>}
        <APrimary onClick={handleSave} loading={saving} icon={<Save size={14} />}>Save settings</APrimary>
      </div>
    </div>
  );
}
