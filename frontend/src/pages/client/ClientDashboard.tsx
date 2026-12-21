
import { Link } from "react-router";
import {
  CalendarIcon,
  CheckCircleIcon,
  SendIcon,
  UserIcon,
  InstagramIcon,
  TableIcon,
  BarChartIcon,
  LockIcon
} from "@/icons";

const clientOptions = [
  {
    number: "01",
    title: "Check Posts",
    description:
      "Review posts submitted by your manager and approve them or request changes.",
    icon: CheckCircleIcon,
    accent: "bg-emerald-500",
    light: "bg-emerald-50 text-emerald-600",
    path: "/client/check-posts",
  },
  {
    number: "02",
    title: "Approved Posts",
    description:
      "View posts that you have approved and check their current publishing status.",
    icon: TableIcon,
    accent: "bg-blue-500",
    light: "bg-blue-50 text-blue-600",
    path: "/client/approved-posts",
  },
  {
    number: "03",
    title: "Content Calendar",
    description:
      "View your upcoming content schedule and planned social media posts.",
    icon: CalendarIcon,
    accent: "bg-purple-500",
    light: "bg-purple-50 text-purple-600",
    path: "/client/content-calendar",
  },
  {
    number: "04",
    title: "Campaigns",
    description:
      "View your marketing campaigns and track their current progress.",
    icon: SendIcon,
    accent: "bg-orange-500",
    light: "bg-orange-50 text-orange-600",
    path: "/client/campaigns",
  },
  {
    number: "05",
    title: "Brand Profile",
    description:
      "View your business information, brand identity, target audience and goals.",
    icon: UserIcon,
    accent: "bg-violet-500",
    light: "bg-violet-50 text-violet-600",
    path: "/client/brand-profile",
  },
  {
    number: "06",
    title: "Social Accounts",
    description:
      "View your connected social media accounts and account information.",
    icon: InstagramIcon,
    accent: "bg-pink-500",
    light: "bg-pink-50 text-pink-600",
    path: "/client/social-accounts",
  },
  {
  number: "07",
  title: "Change Password",
  description:
    "Update your account password and keep your account secure.",
  icon: LockIcon,
  accent: "bg-slate-500",
  light: "bg-slate-100 text-slate-600",
  path: "/client/change-password",
},
];

export default function ClientDashboard() {
  return (
    <div className="min-h-screen space-y-9 bg-[#f8f9fc] p-1">
      {/* Welcome Section */}
      <section className="relative overflow-hidden rounded-[28px] bg-[#111827] px-7 py-10 text-white shadow-xl sm:px-10 sm:py-12">
        <div className="absolute -right-20 -top-32 h-80 w-80 rounded-full border-[45px] border-white/[0.04]" />
        <div className="absolute -bottom-40 right-36 h-80 w-80 rounded-full border border-white/[0.08]" />

        <div className="relative z-10 max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.07] px-4 py-2 text-sm font-semibold tracking-widest text-blue-200">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            CAMERIN INNOVATE
          </div>

          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
            Your brand.
            <br />
            <span className="text-blue-300">Your creative space.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-8 text-slate-300 sm:text-lg">
            Stay connected with your marketing team, review social media
            content, approve posts and follow your brand's digital presence
            from one unified workspace.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-4 text-base text-slate-300">
            <span className="rounded-lg bg-white/10 px-4 py-2">
              Client workspace
            </span>
            <span className="text-sm">6 workspace modules</span>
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
              My Brand Workspace
            </h2>

            <p className="mt-2 text-base text-slate-500">
              Manage your content approvals and follow your brand activities.
            </p>
          </div>

          <span className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-500">
            6 Modules
          </span>
        </div>
      </section>

      {/* Module Cards */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {clientOptions.map((option) => {
          const Icon = option.icon;

          return (
            <Link
              key={option.number}
              to={option.path}
              className="group relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:border-slate-300 hover:shadow-xl"
            >
              <div
                className={`absolute left-0 top-0 h-full w-1 ${option.accent}`}
              />

              <div className="flex items-start justify-between">
                <div
                  className={`flex h-12 w-12 items-center justify-center rounded-2xl ${option.light}`}
                >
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
                  Client module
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
        CAMERIN INNOVATE · CLIENT WORKSPACE
      </footer>
    </div>
  );
}
