"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabase/client";
import { triggerDeploy } from "@/lib/trigger-deploy";
import { removeEventCoverObject } from "@/lib/storage-cleanup";
import type { Event, EventStatus } from "@/types/database";
import { formatEventDate } from "@/components/events/event-display";
import SelectionBar, { bulkActionClass, bulkDangerClass } from "@/components/admin/SelectionBar";

const statusStyles: Record<EventStatus, string> = {
  draft: "bg-brand-gray text-brand-charcoal",
  published: "bg-green-100 text-green-800",
  archived: "bg-brand-charcoal/10 text-brand-charcoal/80",
};

export default function AdminEventsPage() {
  const [events, setEvents] = useState<Event[] | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [tab, setTab] = useState<"current" | "archive">("current");
  // Archived events live on their own tab so the main list stays short.
  const current = events ? events.filter((e) => e.status !== "archived") : [];
  const archive = events ? events.filter((e) => e.status === "archived") : [];
  const rows = tab === "archive" ? archive : current;
  // Selection only ever covers the rows on screen under the current tab.
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [bulkBusy, setBulkBusy] = useState(false);
  const selectedRows = rows.filter((e) => selectedIds.has(e.id));

  async function reload() {
    const { data } = await supabase
      .from("events")
      .select("*")
      .order("event_date", { ascending: false, nullsFirst: false })
      .order("created_at", { ascending: false });
    setEvents(data ?? []);
  }

  useEffect(() => {
    // Initial external data fetch on mount, not derived state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    reload();
  }, []);

  async function setStatus(id: string, status: EventStatus) {
    setBusyId(id);
    await supabase.from("events").update({ status }).eq("id", id);
    await reload();
    setBusyId(null);
    triggerDeploy();
  }

  function toggleSelected(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function toggleAll() {
    setSelectedIds(
      selectedRows.length === rows.length ? new Set() : new Set(rows.map((e) => e.id))
    );
  }

  async function archiveSelected() {
    const picked = selectedRows;
    if (picked.length === 0) return;
    const what = picked.length === 1 ? `"${picked[0].title}"` : `${picked.length} events`;
    if (
      !window.confirm(
        `Archive ${what}? Archived events move to the Archive tab and come off the website.`
      )
    ) {
      return;
    }
    setBulkBusy(true);
    const { error } = await supabase
      .from("events")
      .update({ status: "archived" })
      .in(
        "id",
        picked.map((e) => e.id)
      );
    setBulkBusy(false);
    if (error) {
      window.alert(`Could not archive those events: ${error.message}`);
      return;
    }
    setSelectedIds(new Set());
    await reload();
    triggerDeploy();
  }

  async function deleteSelected() {
    const picked = selectedRows;
    if (picked.length === 0) return;
    const what = picked.length === 1 ? `"${picked[0].title}"` : `${picked.length} events`;
    const covers = picked.length === 1 ? "its cover photo" : "their cover photos";
    if (!window.confirm(`Delete ${what}? This also removes ${covers} and cannot be undone.`)) {
      return;
    }
    setBulkBusy(true);
    const { error } = await supabase
      .from("events")
      .delete()
      .in(
        "id",
        picked.map((e) => e.id)
      );
    if (error) {
      setBulkBusy(false);
      window.alert(`Could not delete those events: ${error.message}`);
      return;
    }
    // Storage isn't touched by the row delete. Covers go only once the rows
    // are really gone, so a failed delete never leaves an event without one.
    for (const event of picked) await removeEventCoverObject(event.cover_image_url);
    setBulkBusy(false);
    setSelectedIds(new Set());
    await reload();
    triggerDeploy();
  }

  async function remove(id: string, title: string, coverImageUrl: string | null) {
    if (!window.confirm(`Delete "${title}"? This also removes its cover photo and cannot be undone.`)) {
      return;
    }
    setBusyId(id);
    // Storage isn't touched by the row delete, so the cover would otherwise
    // sit in the bucket forever with nothing pointing at it.
    await removeEventCoverObject(coverImageUrl);
    await supabase.from("events").delete().eq("id", id);
    await reload();
    setBusyId(null);
    triggerDeploy();
  }

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="font-heading text-2xl font-semibold text-brand-deep-blue">Events</h1>
        <Link
          href="/admin/events/edit/"
          className="rounded-full bg-brand-purple px-4 py-2 text-sm font-semibold text-brand-white hover:bg-brand-deep-blue"
        >
          Add Event
        </Link>
      </div>

      {!events ? (
        <p className="mt-6 text-brand-charcoal/80">Loading…</p>
      ) : events.length === 0 ? (
        <p className="mt-6 text-brand-charcoal/80">No events yet. Add your first one.</p>
      ) : (
        <>
          <div role="tablist" aria-label="Events" className="mt-6 flex gap-1 border-b border-brand-soft-blue/60">
            {(
              [
                ["current", `Events (${current.length})`],
                ["archive", `Archive (${archive.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => {
                  setTab(key);
                  setSelectedIds(new Set());
                }}
                className={`-mb-px rounded-t-md border-b-2 px-4 py-2 text-sm font-semibold ${
                  tab === key
                    ? "border-brand-purple text-brand-purple"
                    : "border-transparent text-brand-charcoal/70 hover:text-brand-charcoal"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {rows.length === 0 ? (
            <p className="mt-4 text-sm text-brand-charcoal/80">
              {tab === "archive"
                ? "Nothing in the archive yet. Use Archive on an event to move it here."
                : "No events here. Archived events are on the Archive tab."}
            </p>
          ) : (
            <>
              <SelectionBar
                total={rows.length}
                selectedCount={selectedRows.length}
                onToggleAll={toggleAll}
                onClear={() => setSelectedIds(new Set())}
                busy={bulkBusy}
                hint={
                  tab === "archive"
                    ? "Select events to delete several at once."
                    : "Select events to archive or delete several at once."
                }
              >
                {tab === "current" && (
                  <button type="button" disabled={bulkBusy} onClick={archiveSelected} className={bulkActionClass}>
                    Archive
                  </button>
                )}
                <button type="button" disabled={bulkBusy} onClick={deleteSelected} className={bulkDangerClass}>
                  Delete
                </button>
              </SelectionBar>
              <div className="mt-3 overflow-x-auto rounded-xl border border-brand-soft-blue/60">
                <table className="min-w-full divide-y divide-brand-soft-blue/60 bg-brand-white text-sm">
                  <thead className="bg-brand-gray/50 text-left text-xs uppercase tracking-wide text-brand-charcoal/80">
                    <tr>
                      <th className="w-px py-3 pl-4">
                        <span className="sr-only">Select</span>
                      </th>
                      <th className="px-4 py-3">Title</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3">Date</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-brand-soft-blue/30">
                    {rows.map((event) => (
                      <tr key={event.id} className={busyId === event.id ? "opacity-50" : ""}>
                        <td className="py-3 pl-4">
                          <input
                            type="checkbox"
                            checked={selectedIds.has(event.id)}
                            onChange={() => toggleSelected(event.id)}
                            aria-label={`Select ${event.title}`}
                          />
                        </td>
                        <td className="px-4 py-3 font-medium text-brand-charcoal">{event.title}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-full px-2 py-1 text-xs font-medium ${statusStyles[event.status]}`}
                          >
                            {event.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-brand-charcoal/80">
                          {formatEventDate(event.event_date) || "-"}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap justify-end gap-2">
                            <Link
                              href={`/admin/events/edit/?id=${event.id}`}
                              className="text-brand-purple hover:underline"
                            >
                              Edit
                            </Link>
                            {event.status !== "published" && (
                              <button
                                type="button"
                                disabled={busyId === event.id}
                                onClick={() => setStatus(event.id, "published")}
                                className="text-brand-purple hover:underline"
                              >
                                Publish
                              </button>
                            )}
                            {event.status === "published" && (
                              <button
                                type="button"
                                disabled={busyId === event.id}
                                onClick={() => setStatus(event.id, "draft")}
                                className="text-brand-charcoal/70 hover:underline"
                              >
                                Unpublish
                              </button>
                            )}
                            {event.status !== "archived" && (
                              <button
                                type="button"
                                disabled={busyId === event.id}
                                onClick={() => setStatus(event.id, "archived")}
                                className="text-brand-charcoal/70 hover:underline"
                              >
                                Archive
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={busyId === event.id}
                              onClick={() => remove(event.id, event.title, event.cover_image_url)}
                              className="text-red-700 hover:underline"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
