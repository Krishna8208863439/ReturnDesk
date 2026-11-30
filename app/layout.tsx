import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AdminSidebar } from "@/components/AdminSidebar";
import { AdminHeader } from "@/components/AdminHeader";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "ReturnDesk - Returns Management System",
  description: "Professional returns and replacements management for online stores",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className="min-h-screen bg-gray-50" suppressHydrationWarning>
        <AdminSidebar />
        <div className="lg:pl-64 flex flex-col min-h-screen">
          <div className="pt-16 lg:pt-0">
            <AdminHeader />
            <main className="flex-1 px-4 sm:px-6 lg:px-8 py-8">
              {children}
            </main>
          </div>
        </div>
      </body>
    </html>
  );
}
