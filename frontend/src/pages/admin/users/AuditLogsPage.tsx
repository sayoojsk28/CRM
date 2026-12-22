
import { useCallback, useEffect, useState } from "react";

import {
  getAuditLogs,
  type AuditLog,
} from "@/services/userService";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(1);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);

  const PAGE_SIZE = 20;

  const loadLogs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const data = await getAuditLogs(page);

      setLogs(data.results);
      setCount(data.count);
      setHasNext(Boolean(data.next));
      setHasPrevious(Boolean(data.previous));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load audit logs."
      );
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const totalPages = Math.ceil(count / PAGE_SIZE);

  function formatDate(date: string) {
    return new Date(date).toLocaleString();
  }

  function getActionStyle(action: string) {
    switch (action.toLowerCase()) {
      case "create":
        return "bg-green-50 text-green-700";
      case "update":
        return "bg-blue-50 text-blue-700";
      case "delete":
        return "bg-red-50 text-red-700";
      case "login":
        return "bg-purple-50 text-purple-700";
      case "logout":
        return "bg-gray-100 text-gray-700";
      case "approve":
        return "bg-emerald-50 text-emerald-700";
      case "decline":
        return "bg-orange-50 text-orange-700";
      case "publish":
        return "bg-indigo-50 text-indigo-700";
      default:
        return "bg-gray-100 text-gray-700";
    }
  }

  if (loading) {
    return <div className="p-6 text-base">Loading audit logs...</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold text-gray-800 dark:text-white">
          Audit Logs
        </h1>

        <p className="mt-2 text-base text-gray-500">
          Track user activities, approvals, login history and system changes.
        </p>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-700">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <table className="w-full min-w-[1100px] text-left text-base">
          <thead className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]">
            <tr>
              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                Date & Time
              </th>

              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                User
              </th>

              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                Role
              </th>

              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                Workspace
              </th>

              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                Action
              </th>

              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                Target
              </th>

              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                Description
              </th>

              <th className="px-5 py-4 text-sm font-semibold text-gray-600 dark:text-gray-300">
                IP Address
              </th>
            </tr>
          </thead>

          <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
            {logs.length === 0 ? (
              <tr>
                <td
                  colSpan={8}
                  className="px-5 py-10 text-center text-base text-gray-500"
                >
                  No audit logs found.
                </td>
              </tr>
            ) : (
              logs.map((log) => (
                <tr key={log.id}>
                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {formatDate(log.created_at)}
                  </td>

                  <td className="px-5 py-4 text-sm font-medium text-gray-800 dark:text-white">
                    {log.actor_name || "System"}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {log.actor_role || "-"}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {log.client_name || "-"}
                  </td>

                  <td className="px-5 py-4">
                    <span
                      className={`rounded-full px-3 py-1.5 text-sm font-medium capitalize ${getActionStyle(
                        log.action
                      )}`}
                    >
                      {log.action}
                    </span>
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    <span className="capitalize">
                      {log.target_type || "-"}
                    </span>
                    {log.target_id && (
                      <span className="ml-1 text-sm text-gray-400">
                        #{log.target_id}
                      </span>
                    )}
                  </td>

                  <td className="max-w-xs px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {log.description}
                  </td>

                  <td className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {log.ip_address || "-"}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-base text-gray-500">
          Showing{" "}
          {count === 0 ? 0 : (page - 1) * PAGE_SIZE + 1}
          {" - "}
          {Math.min(page * PAGE_SIZE, count)}
          {" of "}
          {count} logs
        </p>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setPage((current) => current - 1)}
            disabled={!hasPrevious}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-base font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
          >
            Previous
          </button>

          <span className="text-base text-gray-600 dark:text-gray-400">
            Page {page} of {Math.max(totalPages, 1)}
          </span>

          <button
            type="button"
            onClick={() => setPage((current) => current + 1)}
            disabled={!hasNext}
            className="rounded-lg border border-gray-300 px-5 py-2.5 text-base font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-40 dark:border-gray-700 dark:text-gray-300"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}
