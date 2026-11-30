import {
  UsersIcon,
  UserCircleIcon,
  InstagramIcon,
  CalendarIcon,
} from "@/icons";

import MetricCard from "./metric-card";

export default function EcommerceMetrics() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:gap-6">
      <MetricCard
        icon={<UsersIcon />}
        title="Total Clients"
        value="12"
      />

      <MetricCard
        icon={<UserCircleIcon />}
        title="Active Team Members"
        value="8"
      />

      <MetricCard
        icon={<InstagramIcon />}
        title="Connected Social Accounts"
        value="24"
      />

      <MetricCard
        icon={<CalendarIcon />}
        title="Scheduled Posts"
        value="36"
      />
    </div>
  );
}