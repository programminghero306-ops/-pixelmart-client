"use client";

import { useSession } from "../../../lib/auth-client";
import DashboardShell from "../DashboardShell";

export default function SellerDashboard() {
  const { data: session } = useSession();
  const user = session?.user as any;

  return (
    <DashboardShell allowedRole="seller">
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-gray-900">Seller Dashboard</h1>
        <div className="bg-white p-6 rounded-lg shadow-sm border border-gray-200">
          <h2 className="text-xl font-semibold mb-2">Welcome, {user?.name}!</h2>
          <p className="text-gray-600">Manage your products, shop profile, and sales here.</p>
          <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-indigo-50 p-4 rounded-md">
              <h3 className="font-medium text-indigo-900">Active Products</h3>
              <p className="text-2xl font-bold text-indigo-600 mt-1">--</p>
            </div>
            <div className="bg-green-50 p-4 rounded-md">
              <h3 className="font-medium text-green-900">Total Sales</h3>
              <p className="text-2xl font-bold text-green-600 mt-1">$0.00</p>
            </div>
            <div className="bg-blue-50 p-4 rounded-md">
              <h3 className="font-medium text-blue-900">Shop Status</h3>
              <p className="text-2xl font-bold text-blue-600 mt-1 capitalize">{user?.status || "Active"}</p>
            </div>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
