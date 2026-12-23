"use client";

import { useEffect, ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "../../lib/auth-client";

interface DashboardShellProps {
  children: ReactNode;
  allowedRole?: string;
}

export default function DashboardShell({
  children,
  allowedRole,
}: DashboardShellProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, isPending } = useSession();

  useEffect(() => {
    if (isPending) return;
    if (!session) {
      router.replace(`/login?callbackUrl=${encodeURIComponent(pathname || "/dashboard")}`);
      return;
    }
    if (allowedRole) {
      const role = (session.user as any)?.role || "buyer";
      if (role !== allowedRole) {
        router.replace("/unauthorized");
      }
    }
  }, [session, isPending, allowedRole, router, pathname]);

  if (isPending) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading session...</p>
        </div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Redirecting to login...</p>
        </div>
      </div>
    );
  }

  const user = session.user as any;
  const role = user?.role || "buyer";

  if (allowedRole && role !== allowedRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Redirecting...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-100 flex">
      <aside className="w-64 bg-white shadow-md hidden md:block">
        <div className="p-6">
          <h1 className="text-2xl font-bold text-indigo-600">PixelMart</h1>
          <p className="text-xs text-gray-500 uppercase tracking-wider mt-1">
            {role} Dashboard
          </p>
        </div>
        <nav className="mt-6 px-6 space-y-2">
          <a
            href={`/dashboard/${role}`}
            className="block py-2.5 px-4 rounded transition duration-200 text-indigo-600 bg-indigo-50 font-medium"
          >
            Overview
          </a>
          <button
            onClick={() => signOut({ fetchOptions: { onSuccess: () => router.push("/login") } })}
            className="w-full text-left block py-2.5 px-4 rounded transition duration-200 text-red-600 hover:bg-red-50 mt-8 font-medium"
          >
            Sign Out
          </button>
        </nav>
      </aside>

      <div className="flex-1 flex flex-col">
        <header className="bg-white shadow-sm h-16 flex items-center justify-between px-8">
          <div className="flex items-center space-x-4">
            {user?.image ? (
              <img
                src={user.image}
                alt={user.name || "User"}
                className="h-10 w-10 rounded-full object-cover border"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                {user?.name?.[0] || "U"}
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-gray-900">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>
          <button
            onClick={() => signOut({ fetchOptions: { onSuccess: () => router.push("/login") } })}
            className="md:hidden text-sm text-red-600 font-medium"
          >
            Sign Out
          </button>
        </header>

        <main className="flex-1 p-8">{children}</main>
      </div>
    </div>
  );
}

