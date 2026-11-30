
import AppHeader from "@/components/layout/app-layout/header";
import AppSidebar from "@/components/layout/app-layout/sidebar";
import { ScrollToTop } from "@/components/shared/scroll-to-top";
import { SidebarProvider } from "@/components/ui/sidebar";
import { cn } from "@/utils";
import React from "react";
import { Outlet, useLocation } from "react-router";

export default function AppLayout({
  children,
}: {
  children?: React.ReactNode;
}) {
  const { pathname } = useLocation();

  const isAiRoute =
    pathname.startsWith("/ai-chat") || pathname.startsWith("/ai-settings");

  const getRouteSpecificStyles = () => {
    if (isAiRoute) {
      return "flex-1 min-h-0 flex flex-col";
    }

    return "p-4 w-full md:p-6";
  };

  return (
    <SidebarProvider className={cn(isAiRoute && "h-svh overflow-hidden")}>
      <AppSidebar />

      <div className={cn("w-full min-w-0", isAiRoute && "h-svh overflow-hidden")}>
        <AppHeader />

        <main className={getRouteSpecificStyles()}>
          {children ?? <Outlet />}
        </main>
      </div>

      <ScrollToTop />
    </SidebarProvider>
  );
}
