import Link from "next/link";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import { ThemeProvider } from "next-themes";
import { GraduationCap } from "lucide-react";
import Nav from "@/components/Nav";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap",
});

export const metadata = {
  title: "EduPath — Student Readiness, Academic Telemetry & Career Studio",
  description:
    "Comprehensive student help platform connecting admissions, verified academic records, smart study planning, resume intelligence, skill verification, and AI mock interviews.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${jakarta.variable} ${jetbrains.variable}`}
    >
      <head>
        <meta name="color-scheme" content="light dark" />
      </head>
      <body className="flex min-h-screen flex-col antialiased selection:bg-primary/20 selection:text-primary">
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          themes={["light", "dark", "system"]}
        >
          <header className="sticky top-0 z-40 border-b border-border/80 bg-surface/80 backdrop-blur-md print:hidden">
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
              <Link
                href="/"
                className="group flex items-center gap-2.5 text-lg font-bold tracking-tight text-text transition hover:text-primary"
              >
                <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm transition-transform duration-200 group-hover:scale-105">
                  <GraduationCap size={20} />
                </span>
                <span>
                  Edu<span className="text-primary">Path</span>
                </span>
              </Link>
              <Nav />
            </div>
          </header>

          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
            {children}
          </main>

          <footer className="mt-16 border-t border-border/80 bg-surface/50 py-8 text-xs text-text-muted print:hidden">
            <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-4 px-4 sm:flex-row sm:items-center sm:px-6">
              <div className="flex items-center gap-2">
                <GraduationCap size={16} className="text-primary" />
                <span className="font-semibold text-text">EduPath</span>
                <span>· Verified Student Readiness & Academic Hub</span>
              </div>
              <div className="flex flex-wrap gap-4">
                <Link href="/admission" className="hover:text-primary">
                  Admissions Assistant
                </Link>
                <Link href="/study" className="hover:text-primary">
                  Study Hub
                </Link>
                <Link href="/resume" className="hover:text-primary">
                  Resume Studio
                </Link>
                <Link href="/career" className="hover:text-primary">
                  Career Paths
                </Link>
                <Link href="/interview" className="hover:text-primary">
                  Mock Interview
                </Link>
              </div>
            </div>
          </footer>
        </ThemeProvider>
      </body>
    </html>
  );
}
