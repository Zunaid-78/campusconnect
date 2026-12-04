"use client";
import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export default function Nav() {
  const { data, status } = useSession();
  const role = data?.user?.role;
  return (
    <nav>
      <Link href="/"><strong>CampusConnect</strong></Link>
      <Link href="/events">Events</Link>
      <Link href="/venues">Venues</Link>
      {status === "authenticated" && <Link href="/dashboard">Dashboard</Link>}
      {(role === "ORGANIZER" || role === "ADMIN") && <><Link href="/events/new">New event</Link><Link href="/events/manage">My events</Link><Link href="/bookings">Bookings</Link></>}
      {role === "ADMIN" && <Link href="/analytics">Analytics</Link>}
      <span className="spacer" />
      {status === "authenticated" ? (
        <><span id="whoami">{data.user.name} ({role})</span><button onClick={() => signOut({ callbackUrl: "/" })}>Sign out</button></>
      ) : (
        <><Link href="/login">Log in</Link><Link href="/register">Register</Link></>
      )}
    </nav>
  );
}
