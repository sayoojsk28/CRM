
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { getMyWorkspaces, getContentPlans } from "@/services/userService";
import type { ContentPlan } from "@/services/userService";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

const statusStyles: Record<string, string> = {
  idea: "border-l-gray-400 bg-gray-50 text-gray-700 dark:bg-gray-800/70 dark:text-gray-200",
  planned: "border-l-blue-500 bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-300",
  in_progress: "border-l-amber-500 bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-300",
  ready: "border-l-emerald-500 bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-300",
};

const statusLabels: Record<string, string> = {
  idea: "Idea",
  planned: "Planned",
  in_progress: "In Progress",
  ready: "Ready",
};

const formatDate = (date: string) =>
  new Date(`${date.slice(0, 10)}T00:00:00`).toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });

export default function ContentCalendarPage() {
  const navigate = useNavigate();

  const [clientId, setClientId] = useState<number | null>(null);
  const [plans, setPlans] = useState<ContentPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentDate, setCurrentDate] = useState(() => new Date());
  const [selectedPlan, setSelectedPlan] = useState<ContentPlan | null>(null);

  useEffect(() => {
    async function loadWorkspace() {
      try {
        const workspaces = await getMyWorkspaces();

        if (!workspaces.length) {
          setError("No client workspace found.");
          setLoading(false);
          return;
        }

        setClientId(workspaces[0].id);
      } catch {
        setError("Unable to load client workspace.");
        setLoading(false);
      }
    }

    loadWorkspace();
  }, []);

  useEffect(() => {
    if (!clientId) return;

    async function loadPlans() {
      try {
        setLoading(true);
        setError("");
        const data = await getContentPlans(clientId);
        setPlans(data);
      } catch {
        setError("Unable to load content plans.");
      } finally {
        setLoading(false);
      }
    }

    loadPlans();
  }, [clientId]);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const monthLabel = currentDate.toLocaleDateString("en-US", {
    month: "long",
    year: "numeric",
  });

  const calendarDays = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const totalCells = Math.ceil((firstDay + daysInMonth) / 7) * 7;

    return Array.from({ length: totalCells }, (_, index) => {
      const day = index - firstDay + 1;
      return day > 0 && day <= daysInMonth ? day : null;
    });
  }, [year, month]);

  const plansByDate = useMemo(() => {
    const grouped: Record<string, ContentPlan[]> = {};

    plans.forEach((plan) => {
      if (!plan.planned_date) return;
      const dateKey = plan.planned_date.slice(0, 10);
      if (!grouped[dateKey]) grouped[dateKey] = [];
      grouped[dateKey].push(plan);
    });

    return grouped;
  }, [plans]);

  const getDateKey = (day: number) =>
    `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

  const monthPlans = plans.filter((plan) => {
    if (!plan.planned_date) return false;
    return plan.planned_date.slice(0, 7) === `${year}-${String(month + 1).padStart(2, "0")}`;
  });

  const previousMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
    setSelectedPlan(null);
  };

  const nextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
    setSelectedPlan(null);
  };

  const summaryCards = [
    {
      label: "Scheduled this month",
      value: monthPlans.length,
      icon: "▦",
      color: "text-blue-600",
      background: "bg-blue-50 dark:bg-blue-500/10",
    },
    {
      label: "Ready to publish",
      value: monthPlans.filter((p) => p.status === "ready").length,
      icon: "✓",
      color: "text-emerald-600",
      background: "bg-emerald-50 dark:bg-emerald-500/10",
    },
    {
      label: "In progress",
      value: monthPlans.filter((p) => p.status === "in_progress").length,
      icon: "◷",
      color: "text-amber-600",
      background: "bg-amber-50 dark:bg-amber-500/10",
    },
  ];

  return (
    <div className="space-y-6 pb-8">
      {/* Page heading */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-brand-600 dark:text-brand-400">
            <span className="h-2 w-2 rounded-full bg-brand-500" />
            Content Management
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-gray-900 dark:text-white sm:text-3xl">
            Content Calendar
          </h1>

          <p className="mt-1.5 text-sm text-gray-500 dark:text-gray-400">
            Organize, track and manage your scheduled content.
          </p>
        </div>

        <button
          onClick={() => navigate("/manager/content-planning")}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
        >
          <span className="text-lg leading-none">+</span>
          Create Content Plan
        </button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:shadow-md dark:border-gray-800 dark:bg-gray-900"
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-500 dark:text-gray-400">
                  {card.label}
                </p>
                <h3 className="mt-3 text-3xl font-bold text-gray-900 dark:text-white">
                  {card.value}
                </h3>
              </div>

              <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-xl font-bold ${card.background} ${card.color}`}>
                {card.icon}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Calendar and selected plan */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[minmax(0,1fr)_320px]">
        {/* Calendar */}
        <section className="min-w-0 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          <div className="flex flex-col gap-4 border-b border-gray-100 p-5 dark:border-gray-800 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-bold text-gray-900 dark:text-white">
                {monthLabel}
              </h2>
              <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                {monthPlans.length} scheduled content {monthPlans.length === 1 ? "item" : "items"}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setCurrentDate(new Date());
                  setSelectedPlan(null);
                }}
                className="rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                Today
              </button>

              <button
                onClick={previousMonth}
                aria-label="Previous month"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                ‹
              </button>

              <button
                onClick={nextMonth}
                aria-label="Next month"
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 text-gray-600 transition hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800"
              >
                ›
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[350px] items-center justify-center text-sm text-gray-500">
              Loading content calendar...
            </div>
          ) : error ? (
            <div className="flex min-h-[350px] items-center justify-center px-5 text-sm text-red-500">
              {error}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <div className="min-w-[680px]">
                <div className="grid grid-cols-7 border-b border-gray-100 bg-gray-50/70 dark:border-gray-800 dark:bg-white/[0.02]">
                  {WEEKDAYS.map((day) => (
                    <div
                      key={day}
                      className="py-3 text-center text-[11px] font-bold uppercase tracking-wider text-gray-400"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7">
                  {calendarDays.map((day, index) => {
                    if (!day) {
                      return (
                        <div
                          key={`empty-${index}`}
                          className="min-h-[135px] border-b border-r border-gray-100 bg-gray-50/30 dark:border-gray-800 dark:bg-white/[0.01]"
                        />
                      );
                    }

                    const dateKey = getDateKey(day);
                    const dayPlans = plansByDate[dateKey] || [];
                    const isToday = dateKey === todayKey;

                    return (
                      <div
                        key={dateKey}
                        className={`min-h-[135px] border-b border-r border-gray-100 p-2 transition-colors dark:border-gray-800 sm:p-3 ${
                          isToday
                            ? "bg-brand-50/50 dark:bg-brand-500/[0.04]"
                            : "hover:bg-gray-50/60 dark:hover:bg-white/[0.02]"
                        }`}
                      >
                        <div className="mb-2 flex items-center justify-between">
                          <span
                            className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                              isToday
                                ? "bg-brand-500 text-white shadow-sm"
                                : "text-gray-600 dark:text-gray-300"
                            }`}
                          >
                            {day}
                          </span>

                          {dayPlans.length > 0 && (
                            <span className="text-[10px] font-medium text-gray-400">
                              {dayPlans.length} {dayPlans.length === 1 ? "item" : "items"}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1.5">
                          {dayPlans.slice(0, 3).map((plan) => (
                            <button
                              key={plan.id}
                              onClick={() => setSelectedPlan(plan)}
                              className={`block w-full truncate rounded-md border-l-[3px] px-2 py-1.5 text-left text-[10px] font-semibold transition hover:brightness-95 sm:text-xs ${
                                statusStyles[plan.status] || statusStyles.idea
                              } ${
                                selectedPlan?.id === plan.id
                                  ? "ring-2 ring-brand-400 ring-offset-1 dark:ring-offset-gray-900"
                                  : ""
                              }`}
                              title={`${plan.title} — ${statusLabels[plan.status] || plan.status}`}
                            >
                              {plan.title}
                            </button>
                          ))}

                          {dayPlans.length > 3 && (
                            <p className="px-1 text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                              +{dayPlans.length - 3} more
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Legend */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-gray-100 px-5 py-4 dark:border-gray-800">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
              Status
            </span>
            {Object.entries(statusLabels).map(([key, label]) => (
              <span key={key} className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
                <span className={`h-2.5 w-2.5 rounded-sm ${key === "idea" ? "bg-gray-400" : key === "planned" ? "bg-blue-500" : key === "in_progress" ? "bg-amber-500" : "bg-emerald-500"}`} />
                {label}
              </span>
            ))}
          </div>
        </section>

        {/* Selected plan panel */}
        <aside className="rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
          {selectedPlan ? (
            <div className="p-5">
              <div className="mb-5 flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-brand-600 dark:text-brand-400">
                    Content Details
                  </p>
                  <h3 className="mt-1 text-base font-bold text-gray-900 dark:text-white">
                    Selected Plan
                  </h3>
                </div>

                <button
                  onClick={() => setSelectedPlan(null)}
                  aria-label="Close selected plan"
                  className="flex h-8 w-8 items-center justify-center rounded-lg text-gray-400 transition hover:bg-gray-100 hover:text-gray-700 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  ✕
                </button>
              </div>

              <div className="rounded-xl bg-gray-50 p-4 dark:bg-white/[0.03]">
                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                  Content title
                </span>
                <h4 className="mt-2 text-lg font-bold leading-snug text-gray-900 dark:text-white">
                  {selectedPlan.title}
                </h4>
              </div>

              <div className="mt-5 space-y-4">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Planned date
                  </p>
                  <p className="mt-1.5 text-sm font-medium text-gray-800 dark:text-gray-200">
                    {selectedPlan.planned_date
                      ? formatDate(selectedPlan.planned_date)
                      : "Not scheduled"}
                  </p>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Status
                  </p>
                  <span className={`mt-2 inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[selectedPlan.status] || statusStyles.idea}`}>
                    {statusLabels[selectedPlan.status] || selectedPlan.status}
                  </span>
                </div>

                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                    Platforms
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedPlan.platforms.map((platform) => (
                      <span
                        key={platform}
                        className="rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-medium capitalize text-gray-600 dark:border-gray-700 dark:text-gray-300"
                      >
                        {platform}
                      </span>
                    ))}
                  </div>
                </div>

                {selectedPlan.brief && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Brief
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                      {selectedPlan.brief}
                    </p>
                  </div>
                )}

                {selectedPlan.content && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Caption / Content
                    </p>
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-gray-600 dark:text-gray-300">
                      {selectedPlan.content}
                    </p>
                  </div>
                )}

                {selectedPlan.hashtags && (
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                      Hashtags
                    </p>
                    <p className="mt-1.5 text-sm text-brand-600 dark:text-brand-400">
                      {selectedPlan.hashtags}
                    </p>
                  </div>
                )}
              </div>

              <button
                onClick={() => navigate("/manager/content-planning")}
                className="mt-6 w-full rounded-xl bg-brand-500 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-600"
              >
                Edit in Content Planning
              </button>
            </div>
          ) : (
            <div className="flex min-h-[300px] flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-2xl text-brand-600 dark:bg-brand-500/10 dark:text-brand-400">
                ▦
              </div>
              <h3 className="mt-4 text-sm font-bold text-gray-800 dark:text-white">
                Content details
              </h3>
              <p className="mt-2 max-w-[220px] text-xs leading-relaxed text-gray-500 dark:text-gray-400">
                Select a scheduled content item from the calendar to view its details here.
              </p>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
