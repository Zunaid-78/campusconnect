"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

export default function RegisterPage() {
  const router = useRouter();
  const [f, setF] = useState({ name: "", email: "", password: "", role: "STUDENT", phone: "" });
  const [error, setError] = useState("");
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    try { await api("/api/auth/register", { json: f }); router.push("/login"); }
    catch (err) { setError((err as Error).message); }
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Create account</h2>
      <label>Name<input value={f.name} onChange={set("name")} required /></label>
      <label>Email<input type="email" value={f.email} onChange={set("email")} required /></label>
      <label>Phone (optional)<input value={f.phone} onChange={set("phone")} /></label>
      <label>Password (min 8 characters)<input type="password" value={f.password} onChange={set("password")} required /></label>
      <label>I am a<select value={f.role} onChange={set("role")}><option value="STUDENT">Student</option><option value="ORGANIZER">Event organizer</option></select></label>
      {error && <p className="error">{error}</p>}
      <button type="submit">Register</button>
    </form>
  );
}
