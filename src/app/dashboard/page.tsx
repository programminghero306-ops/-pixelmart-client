"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "../../lib/auth-client";

export default function DashboardRedirect() {
  const router = useRouter();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (!isPending) {
      if (!session) {
        router.replace("/login?callbackUrl=%2Fdashboard");
      } else {
        const role = (session.user as any)?.role || "buyer";
        if (role === "admin") {
          router.replace("/dashboard/admin");
        } else if (role === "seller") {
          router.replace("/dashboard/seller");
        } else {
          router.replace("/dashboard/buyer");
        }
      }
    }
  }, [session, isPending, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
        <p className="mt-4 text-gray-600">Redirecting to your dashboard...</p>
      </div>
    </div>
  );
}
