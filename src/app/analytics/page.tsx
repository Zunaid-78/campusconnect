"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/client";

export default function Analytics() {
  const [o, setO] = useState<any>(null);
  const [error, setError] = useState("");
  useEffect(() => { api("/api/analytics").then(setO).catch((e) => setError(e.message)); }, []);
  if (error) return <p className="error">{error}</p>;
  if (!o) return <p>Loading…</p>;
  return (
    <>
      <h2>Participation report</h2>
      <div className="card">
        Events: <b>{o.totals.events}</b> · Registrations: <b>{o.totals.registrations}</b> · Attendances: <b>{o.totals.attendances}</b> · Avg attendance: <b>{o.totals.averageAttendanceRate}%</b>
      </div>
      <div className="card"><table><thead><tr><th>Event</th><th>Status</th><th>Registered / Capacity</th><th>Fill</th><th>Attended</th><th>Attendance</th></tr></thead><tbody>
        {o.events.map((e: any) => <tr key={e.eventId}><td>{e.title}</td><td>{e.status}</td><td>{e.registered} / {e.capacity}</td><td>{e.fillRate}%</td><td>{e.attended}</td><td>{e.attendanceRate}%</td></tr>)}
      </tbody></table></div>
    </>
  );
}
