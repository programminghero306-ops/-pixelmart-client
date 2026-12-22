"use client";

import { useSession } from "../../../lib/auth-client";
import DashboardShell from "../DashboardShell";

export default function AdminDashboard() {
  const { data: session } = useSession();
  const user = session?.user as any;

  return (
    <DashboardShell allowedRole="admin">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Admin Dashboard</h1>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-xl font-semibold mb-2">Welcome, {user?.name}!</h2>
          <p className="text-gray-600">You have full administrative access to PixelMart.</p>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-indigo-50 p-4 rounded-md">
              <h3 className="font-medium text-indigo-900">Total Users</h3>
              <p className="text-2xl font-bold text-indigo-600 mt-1">--</p>
            </div>
            <div className="bg-green-50 p-4 rounded-md">
              <h3 className="font-medium text-green-900">Total Products</h3>
              <p className="text-2xl font-bold text-green-600 mt-1">--</p>
            </div>
            <div className="bg-yellow-50 p-4 rounded-md">
              <h3 className="font-medium text-yellow-900">Pending Seller Applications</h3>
              <p className="text-2xl font-bold text-yellow-600 mt-1">--</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
