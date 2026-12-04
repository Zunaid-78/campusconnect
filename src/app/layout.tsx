import "./globals.css";
import Providers from "@/components/Providers";
import Nav from "@/components/Nav";

export const metadata = { title: "CampusConnect", description: "University Event & Facility Management System" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers><Nav /><main>{children}</main></Providers>
      </body>
    </html>
  );
}
