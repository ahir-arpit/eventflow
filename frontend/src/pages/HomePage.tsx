import { Link } from "react-router-dom";
import { Calendar, Layout, Users, Ticket, ArrowRight, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export function HomePage() {
  const { organization } = useAuth();

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-white to-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 font-bold text-white shadow-sm">
              EF
            </div>
            <span className="text-xl font-bold tracking-tight text-slate-900">EventFlow</span>
          </Link>
          <div className="flex items-center gap-3">
            {organization ? (
              <Link
                to="/dashboard"
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
              >
                Go to Dashboard
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-100"
                >
                  Log in
                </Link>
                <Link
                  to="/signup"
                  className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-semibold text-indigo-700 ring-1 ring-inset ring-indigo-600/20">
            Free Event Management & Registration
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Build, publish, and manage event registrations in minutes
          </h1>
          <p className="mt-5 text-lg leading-relaxed text-slate-600">
            Sign up as an organization, design custom event landing pages without code,
            configure dynamic registration forms and ticket capacities, and track every attendee from your dashboard.
          </p>
          <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
            <Link
              to={organization ? "/dashboard" : "/signup"}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all hover:bg-indigo-700 sm:w-auto"
            >
              {organization ? "Open Organization Dashboard" : "Create Organization Account"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            {!organization && (
              <Link
                to="/login"
                className="inline-flex w-full items-center justify-center rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-700 transition-all hover:bg-slate-50 sm:w-auto"
              >
                Organization Login
              </Link>
            )}
          </div>
        </div>

        <div className="mt-20 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: Layout,
              title: "No-Code Page Builder",
              desc: "Customize headings, colors, fonts, and reorderable sections with live preview.",
            },
            {
              icon: Users,
              title: "Dynamic Forms",
              desc: "Collect exactly the participant fields you need with built-in validation.",
            },
            {
              icon: Ticket,
              title: "Ticket Categories",
              desc: "Set free pass types, capacity limits, and automatic registration cutoffs.",
            },
            {
              icon: Calendar,
              title: "Dashboard & CSV Export",
              desc: "Search, filter, monitor remaining seats, and export attendee data anytime.",
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                <item.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold text-slate-900">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <h3 className="text-lg font-semibold text-slate-900">End-to-End Event Workflow</h3>
          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "Organization sign-up & isolated dashboard",
              "Step-by-step event creation & media upload",
              "Visual landing page builder & preview",
              "Dynamic registration form & validation",
              "Free ticket categories & seat tracking",
              "Public link, email confirmations & CSV export",
            ].map((point) => (
              <div key={point} className="flex items-center gap-2.5 text-sm text-slate-700">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 text-xs text-slate-500 sm:px-6">
          <span>EventFlow — Event Management &amp; Registration Platform</span>
          <Link to="/admin/login" className="font-medium text-slate-600 hover:text-slate-900">
            Platform Admin
          </Link>
        </div>
      </footer>
    </div>
  );
}
