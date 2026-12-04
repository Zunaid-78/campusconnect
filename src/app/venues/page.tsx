"use client";
import { useCallback, useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { api } from "@/lib/client";

export default function Venues() {
  const { data, status } = useSession();
  const [venues, setVenues] = useState<any[]>([]);
  const [f, setF] = useState({ name: "", type: "CLASSROOM", capacity: "30", location: "" });
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => { if (status === "authenticated") setVenues(await api("/api/venues")); }, [status]);
  useEffect(() => { load().catch((e) => setMsg(e.message)); }, [load]);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });

  async function add(e: React.FormEvent) {
    e.preventDefault();
    try { await api("/api/venues", { json: f }); setMsg("Venue added"); await load(); } catch (err) { setMsg((err as Error).message); }
  }
  if (status !== "authenticated") return <div className="card"><Link href="/login">Log in</Link> to see venues.</div>;
  return (
    <>
      <h2>Venues</h2>
      {msg && <p>{msg}</p>}
      <div className="card"><table><thead><tr><th>Name</th><th>Type</th><th>Capacity</th><th>Location</th></tr></thead>
        <tbody>{venues.map((v) => <tr key={v.id}><td>{v.name}</td><td>{v.type}</td><td>{v.capacity}</td><td>{v.location}</td></tr>)}</tbody></table></div>
      {data?.user?.role === "ADMIN" && (
        <form className="card" onSubmit={add}>
          <h3>Add venue</h3>
          <input placeholder="Name" value={f.name} onChange={set("name")} required />
          <select value={f.type} onChange={set("type")}><option>CLASSROOM</option><option>AUDITORIUM</option><option>SEMINAR_ROOM</option></select>
          <input type="number" min={1} value={f.capacity} onChange={set("capacity")} required />
          <input placeholder="Location" value={f.location} onChange={set("location")} required />
          <button type="submit">Add</button>
        </form>
      )}
    </>
  );
}
