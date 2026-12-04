"use client";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { api, fmt } from "@/lib/client";

export default function Bookings() {
  const { data } = useSession();
  const [bookings, setBookings] = useState<any[]>([]);
  const [venues, setVenues] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => { setBookings(await api("/api/bookings")); setVenues(await api("/api/venues")); }, []);
  useEffect(() => { load().catch((e) => setMsg(e.message)); }, [load]);

  async function decide(id: string, verdict: "APPROVED" | "REJECTED") {
    try { await api(`/api/bookings/${id}/decision`, { json: { verdict } }); setMsg(`Booking ${verdict.toLowerCase()}`); await load(); }
    catch (e) { setMsg((e as Error).message); }
  }
  return (
    <>
      <h2>Facility bookings</h2>
      {msg && <p id="message">{msg}</p>}
      <div className="card"><table><thead><tr><th>Venue</th><th>When</th><th>Status</th><th>Note</th><th /></tr></thead><tbody>
        {bookings.map((b) => (
          <tr key={b.id}>
            <td>{venues.find((v) => v.id === b.venueId)?.name}</td><td>{fmt(b.startsAt)}</td>
            <td><span className="badge">{b.status}</span></td><td>{b.reason}</td>
            <td>{data?.user?.role === "ADMIN" && b.status === "PENDING" && <><button onClick={() => decide(b.id, "APPROVED")}>Approve</button><button className="danger" onClick={() => decide(b.id, "REJECTED")}>Reject</button></>}</td>
          </tr>
        ))}
      </tbody></table></div>
    </>
  );
}
