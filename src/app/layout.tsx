import type { Metadata } from "next";
import { FirebaseBootstrap } from "@/components/firebase-bootstrap";
import "./globals.css";

export const metadata: Metadata = {
  title: "Second Shelf AI",
  description:
    "AI-assisted deadstock exchange MVP for surplus inventory recovery.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <FirebaseBootstrap />
        {children}
      </body>
    </html>
  );
}
