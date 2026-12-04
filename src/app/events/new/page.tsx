"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export default function NewEvent() {
  const router = useRouter();
  const [f, setF] = useState({ title: "", description: "", startsAt: "", endsAt: "", capacity: "50" });
  const [error, setError] = useState("");
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api("/api/events", { json: f }); router.push("/events/manage"); }
    catch (err) { setError((err as Error).message); }
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Create event (saved as draft)</h2>
      <label>Title<input value={f.title} onChange={set("title")} required /></label>
      <label>Description<textarea value={f.description} onChange={set("description")} required /></label>
      <label>Starts<input type="datetime-local" value={f.startsAt} onChange={set("startsAt")} required /></label>
      <label>Ends<input type="datetime-local" value={f.endsAt} onChange={set("endsAt")} required /></label>
      <label>Capacity<input type="number" min={1} value={f.capacity} onChange={set("capacity")} required /></label>
      {error && <p className="error">{error}</p>}
      <button type="submit">Create</button>
    </form>
  );
}
