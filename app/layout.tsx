import "../styles/globals.css";
import type { ReactNode } from "react";
import LayoutContent from "@/components/layout/LayoutContent";
import { Toaster } from "react-hot-toast";
import SessionProvider from "@/providers/SessionProvider";

export const metadata = {
  title: "X-like App",
  description: "Next.js + NextAuth + PostgreSQL + Prisma + shadcn + Pusher",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="zh-Hant" suppressHydrationWarning>
      <body>
        <SessionProvider>
          <Toaster />
          <LayoutContent>{children}</LayoutContent>
        </SessionProvider>
      </body>
    </html>
  );
}
