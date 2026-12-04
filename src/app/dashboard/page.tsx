"use client";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { api, fmt } from "@/lib/client";

export default function Dashboard() {
  const { data } = useSession();
  const [notes, setNotes] = useState<any[]>([]);
  useEffect(() => { api("/api/notifications").then(setNotes).catch(() => {}); }, []);
  return (
    <>
      <div className="card"><h2>Welcome, {data?.user?.name}</h2><p>Role: <span className="badge">{data?.user?.role}</span></p></div>
      <div className="card">
        <h3>Notifications</h3>
        {notes.length === 0 && <p>No notifications yet.</p>}
        {notes.map((n) => <p key={n.id}><strong>{n.title}</strong> — {n.message} <small>({fmt(n.createdAt)})</small></p>)}
      </div>
    </>
  );
}
