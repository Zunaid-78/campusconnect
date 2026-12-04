"use client";
import { useCallback, useEffect, useState } from "react";
import { api, fmt } from "@/lib/client";

export default function ManageEvents() {
  const [events, setEvents] = useState<any[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [venueFor, setVenueFor] = useState<Record<string, string>>({});
  const [regs, setRegs] = useState<Record<string, any[]>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    setEvents(await api("/api/events?scope=mine"));
    setVenues(await api("/api/venues"));
  }, []);
  useEffect(() => { load().catch((e) => setMsg(e.message)); }, [load]);

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); setMsg(ok); await load(); } catch (e) { setMsg((e as Error).message); }
  };
  const showRegs = async (id: string) => setRegs({ ...regs, [id]: await api(`/api/events/${id}/registrations`) });

  return (
    <>
      <h2>My events</h2>
      {msg && <p id="message">{msg}</p>}
      {events.map((e) => (
        <div className="card" key={e.id}>
          <h3>{e.title} <span className="badge">{e.status}</span></h3>
          <p>{fmt(e.startsAt)} · capacity {e.capacity} · venue: {venues.find((v) => v.id === e.venueId)?.name ?? "none"}</p>
          {e.status === "DRAFT" && <button onClick={() => run(() => api(`/api/events/${e.id}/status`, { json: { action: "publish" } }), "Published")}>Publish</button>}
          {e.status !== "CANCELLED" && <button className="danger" onClick={() => run(() => api(`/api/events/${e.id}/status`, { json: { action: "cancel" } }), "Cancelled")}>Cancel event</button>}
          {e.status !== "CANCELLED" && (
            <p>
              <select value={venueFor[e.id] ?? ""} onChange={(ev) => setVenueFor({ ...venueFor, [e.id]: ev.target.value })}>
                <option value="">Select venue…</option>
                {venues.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.type}, {v.capacity})</option>)}
              </select>
              <button disabled={!venueFor[e.id]} onClick={() => run(() => api("/api/bookings", { json: { eventId: e.id, venueId: venueFor[e.id] } }), "Booking request processed — see Bookings")}>Request venue</button>
            </p>
          )}
          <button className="secondary" onClick={() => showRegs(e.id).catch((er) => setMsg(er.message))}>View registrations</button>
          {regs[e.id] && (
            <table><tbody>
              {regs[e.id].map((r) => (
                <tr key={r.id}><td>{r.user?.name}</td><td>{r.status}</td><td>{r.attended ? "Attended" : ""}</td>
                  <td>{r.status === "REGISTERED" && !r.attended && <button onClick={() => run(async () => { await api(`/api/events/${e.id}/attendance`, { json: { userId: r.userId } }); await showRegs(e.id); }, "Attendance marked")}>Mark attended</button>}</td></tr>
              ))}
            </tbody></table>
          )}
        </div>
      ))}
    </>
  );
}
