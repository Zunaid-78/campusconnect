"use client";
import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const res = await signIn("credentials", { email, password, redirect: false });
    if (res?.error) setError("Invalid email or password");
    else { router.push("/dashboard"); router.refresh(); }
  }
  return (
    <form className="card" onSubmit={submit}>
      <h2>Log in</h2>
      <label>Email<input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
      <label>Password<input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
      {error && <p className="error" id="login-error">{error}</p>}
      <button id="login-submit" type="submit">Log in</button>
    </form>
  );
}
