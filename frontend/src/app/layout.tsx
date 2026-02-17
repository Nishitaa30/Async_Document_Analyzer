import "./globals.css";
import { AuthProvider } from "@/lib/auth";

export const metadata = {
  title: "Async Document Analyzer",
  description: "Upload and analyze documents asynchronously",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
