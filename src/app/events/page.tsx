"use client";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { api, fmt } from "@/lib/client";

export default function EventsPage() {
  const { data, status } = useSession();
  const [events, setEvents] = useState<any[]>([]);
  const [mine, setMine] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");

  const load = useCallback(async () => {
    if (status !== "authenticated") return;
    setEvents(await api("/api/events?scope=published"));
    if (data?.user?.role === "STUDENT") {
      const regs = await api<any[]>("/api/registrations");
      setMine(Object.fromEntries(regs.map((r) => [r.eventId, r.status])));
    }
  }, [status, data]);
  useEffect(() => { load().catch((e) => setMsg(e.message)); }, [load]);

  async function act(id: string, method: "POST" | "DELETE") {
    try { await api(`/api/events/${id}/register`, { method }); setMsg(method === "POST" ? "Registered!" : "Registration cancelled"); await load(); }
    catch (e) { setMsg((e as Error).message); }
  }

  if (status !== "authenticated") return <div className="card"><p><Link href="/login">Log in</Link> to see upcoming events.</p></div>;
  return (
    <>
      <h2>Upcoming events</h2>
      {msg && <p id="message">{msg}</p>}
      {events.length === 0 && <p>No published events yet.</p>}
      {events.map((e) => (
        <div className="card" key={e.id}>
          <h3>{e.title}</h3><p>{e.description}</p>
          <p>{fmt(e.startsAt)} → {fmt(e.endsAt)} · capacity {e.capacity}</p>
          {data?.user?.role === "STUDENT" && (mine[e.id] === "REGISTERED"
            ? <button className="danger" onClick={() => act(e.id, "DELETE")}>Cancel registration</button>
            : <button onClick={() => act(e.id, "POST")}>Register</button>)}
        </div>
      ))}
    </>
  );
}
