import { Rubik } from "next/font/google";
import "./globals.css";
import Footer from "@/components/layout/Footer";
import Header from "@/components/layout/Header";
import ClubRootShell from "@/lib/app-shell/shell/ClubRootShell";
import { clubMetadataRoute } from "@/lib/app-shell/shell/clubRoutes";
import { BASE_URL } from "@/lib/siteUrl";

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  display: "swap",
});

export const generateMetadata = clubMetadataRoute(BASE_URL);

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <ClubRootShell fontVariables={rubik.variable} baseUrl={BASE_URL}>
      <Header />
      <main className="flex-1 overflow-x-clip">{children}</main>
      <Footer />
    </ClubRootShell>
  );
}
