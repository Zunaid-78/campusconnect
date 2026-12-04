import { withAuth } from "next-auth/middleware";

// Route-level protection. API handlers/services re-check roles (defence in depth).
export default withAuth({
  pages: { signIn: "/login" },
  callbacks: {
    authorized({ token, req }) {
      if (!token) return false;
      const p = req.nextUrl.pathname;
      if (p.startsWith("/analytics")) return token.role === "ADMIN";
      if (p.startsWith("/events/new") || p.startsWith("/events/manage")) return token.role === "ORGANIZER" || token.role === "ADMIN";
      return true;
    },
  },
});

export const config = {
  matcher: ["/dashboard/:path*", "/events/new", "/events/manage", "/bookings/:path*", "/analytics/:path*"],
};
