
import { Link } from "react-router";
import {
  UsersIcon,
  UserCircleIcon,
  InstagramIcon,
  CalendarIcon,
  CheckCircleIcon,
  SendIcon,
  UserIcon,
  BarChartIcon,
  TableIcon,
  GearIcon,
} from "@/icons";

const adminOptions = [
  {
    number: "01",
    title: "Users & Access",
    description: "Manage admin and manager accounts, roles and permissions.",
    icon: UsersIcon,
    accent: "bg-blue-500",
    light: "bg-blue-50 text-blue-600",
    path: "/admin/users",
  },
  {
    number: "02",
    title: "Client Workspaces",
    description: "Create client workspaces and manage assigned team members.",
    icon: UserCircleIcon,
    accent: "bg-violet-500",
    light: "bg-violet-50 text-violet-600",
    path: "/admin/workspaces",
  },
  {
    number: "03",
    title: "Social Accounts",
    description: "Monitor connected social accounts, tokens and reconnections.",
    icon: InstagramIcon,
    accent: "bg-pink-500",
    light: "bg-pink-50 text-pink-600",
    path: "/admin/social-accounts",
  },
  {
    number: "04",
    title: "Publishing Control",
    description: "Monitor scheduled posts, failed jobs and publishing activity.",
    icon: CalendarIcon,
    accent: "bg-cyan-500",
    light: "bg-cyan-50 text-cyan-600",
    path: "/admin/publishing",
  },
  {
    number: "05",
    title: "Approval Management",
    description: "Manage client approval rules and content approval workflows.",
    icon: CheckCircleIcon,
    accent: "bg-emerald-500",
    light: "bg-emerald-50 text-emerald-600",
    path: "/admin/approvals",
  },
  {
    number: "06",
    title: "Campaign Management",
    description: "Control email campaigns, WhatsApp templates and sending limits.",
    icon: SendIcon,
    accent: "bg-orange-500",
    light: "bg-orange-50 text-orange-600",
    path: "/admin/campaigns",
  },
  {
    number: "07",
    title: "CRM Management",
    description: "Manage leads, contacts, segments and customer information.",
    icon: UserIcon,
    accent: "bg-indigo-500",
    light: "bg-indigo-50 text-indigo-600",
    path: "/admin/crm",
  },
  {
    number: "08",
    title: "Reports & Analytics",
    description: "View agency-wide performance and team activity reports.",
    icon: BarChartIcon,
    accent: "bg-sky-500",
    light: "bg-sky-50 text-sky-600",
    path: "/admin/reports",
  },
  {
    number: "09",
    title: "Audit Logs",
    description: "Track user actions, approvals, login history and system changes.",
    icon: TableIcon,
    accent: "bg-rose-500",
    light: "bg-rose-50 text-rose-600",
    path: "/admin/audit-logs",
  },
  {
    number: "10",
    title: "Settings & Security",
    description: "Manage agency settings, security, notifications and backups.",
    icon: GearIcon,
    accent: "bg-slate-500",
    light: "bg-slate-100 text-slate-600",
    path: "/admin/settings",
  },
];

export default function AdminDashboard() {
  return (
    <div className="min-h-screen space-y-9 bg-[#f8f9fc] p-1">

      {/* Welcome Section */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#111827] px-7 py-10 text-white shadow-xl sm:px-10 sm:py-12">
        <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full border-[45px] border-white/[0.04]" />
        <div className="absolute -bottom-40 right-36 h-80 w-80 rounded-full border-[1px] border-white/[0.08]" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-sm font-semibold tracking-widest text-blue-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            CAMERIN INNOVATE
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Your agency.
            <br />
            <span className="text-blue-300">Your control centre.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
            Manage your clients, team, campaigns and social media operations
            through one unified workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4 text-base text-slate-300">
            <span className="rounded-lg bg-white/10 px-4 py-2">
              Administrator workspace
            </span>
            <span className="text-sm">10 management modules</span>
          </div>
        </div>
      </section>

      {/* Section Header */}
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.2em] text-violet-600">
              Workspace
            </p>
            <h2 className="mt-2 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Management modules
            </h2>
            <p className="mt-2 text-base text-slate-500">
              Everything you need to operate your agency.
            </p>
          </div>

          <span className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-500">
            10 Modules
          </span>
        </div>
      </section>

      {/* Module Cards */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {adminOptions.map((option) => {
          const Icon = option.icon;

          return (
            <Link
              key={option.number}
              to={option.path}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
            >
              <div className={`absolute left-0 top-0 h-full w-1 ${option.accent}`} />

              <div className="flex items-start justify-between">
                <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${option.light}`}>
                  <Icon />
                </div>

                <span className="text-3xl font-light tracking-tight text-slate-200 transition-colors group-hover:text-slate-400">
                  {option.number}
                </span>
              </div>

              <h3 className="mt-7 text-xl font-bold tracking-tight text-slate-900">
                {option.title}
              </h3>

              <p className="mt-2 min-h-[56px] text-base leading-7 text-slate-500">
                {option.description}
              </p>

              <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Management module
                </span>

                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-50 text-lg text-slate-500 transition-all group-hover:bg-slate-900 group-hover:text-white">
                  →
                </span>
              </div>
            </Link>
          );
        })}
      </section>

      <footer className="pb-5 text-center text-sm text-slate-400">
        CAMERIN INNOVATE · ADMINISTRATION
      </footer>
    </div>
  );
}
