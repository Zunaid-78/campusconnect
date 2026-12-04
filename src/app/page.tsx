import Link from "next/link";
export default function Home() {
  return (
    <div className="card">
      <h1>CampusConnect</h1>
      <p>Organize campus events, reserve facilities, manage registrations and track participation.</p>
      <p><Link href="/events">Browse events</Link> · <Link href="/login">Log in</Link> · <Link href="/register">Create account</Link></p>
    </div>
  );
}
