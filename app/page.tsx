'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, Clock, Eye, CheckCircle, XCircle, Archive, Plus, List } from 'lucide-react';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';
import { StatCard } from '@/components/StatCard';

interface Statistics {
  total: number;
  open: number;
  inReview: number;
  approved: number;
  completed: number;
  rejected: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Statistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('/api/stats');
      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error?.message || 'Failed to fetch statistics');
      }

      setStats(data.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-[calc(100vh-200px)]">
        <LoadingSpinner size={48} />
      </div>
    );
  }

  if (error) {
    return <ErrorMessage message={error} />;
  }

  if (!stats) {
    return <ErrorMessage message="No data available" />;
  }

  const statCards = [
    {
      title: 'Total Requests',
      value: stats.total,
      icon: Package,
      iconColor: 'text-indigo-600',
      iconBgColor: 'bg-indigo-50',
      href: '/requests',
    },
    {
      title: 'Open',
      value: stats.open,
      icon: Clock,
      iconColor: 'text-blue-600',
      iconBgColor: 'bg-blue-50',
      href: '/requests?status=OPEN',
    },
    {
      title: 'In Review',
      value: stats.inReview,
      icon: Eye,
      iconColor: 'text-yellow-600',
      iconBgColor: 'bg-yellow-50',
      href: '/requests?status=IN_REVIEW',
    },
    {
      title: 'Approved',
      value: stats.approved,
      icon: CheckCircle,
      iconColor: 'text-green-600',
      iconBgColor: 'bg-green-50',
      href: '/requests?status=APPROVED',
    },
    {
      title: 'Completed',
      value: stats.completed,
      icon: Archive,
      iconColor: 'text-gray-600',
      iconBgColor: 'bg-gray-50',
      href: '/requests?status=COMPLETED',
    },
    {
      title: 'Rejected',
      value: stats.rejected,
      icon: XCircle,
      iconColor: 'text-red-600',
      iconBgColor: 'bg-red-50',
      href: '/requests?status=REJECTED',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => (
          <StatCard
            key={stat.title}
            title={stat.title}
            value={stat.value}
            icon={stat.icon}
            iconColor={stat.iconColor}
            iconBgColor={stat.iconBgColor}
            href={stat.href}
          />
        ))}
      </div>

      {/* Quick Actions Section */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Quick Actions</h2>
          <p className="mt-1 text-sm text-gray-500">
            Common tasks and shortcuts
          </p>
        </div>
        <div className="p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Link
              href="/requests/new"
              className="group flex items-start p-5 bg-gradient-to-br from-indigo-50 to-white border border-indigo-100 rounded-lg hover:border-indigo-300 hover:shadow-md transition-all duration-200"
            >
              <div className="flex-shrink-0 p-3 bg-indigo-600 rounded-lg group-hover:bg-indigo-700 transition-colors">
                <Plus className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-indigo-600 transition-colors">
                  Create New Request
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Start a new return or replacement request
                </p>
              </div>
            </Link>
            <Link
              href="/requests"
              className="group flex items-start p-5 bg-gradient-to-br from-gray-50 to-white border border-gray-200 rounded-lg hover:border-gray-300 hover:shadow-md transition-all duration-200"
            >
              <div className="flex-shrink-0 p-3 bg-gray-600 rounded-lg group-hover:bg-gray-700 transition-colors">
                <List className="h-6 w-6 text-white" />
              </div>
              <div className="ml-4">
                <h3 className="text-base font-semibold text-gray-900 group-hover:text-gray-600 transition-colors">
                  View All Requests
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  Search, filter, and manage all requests
                </p>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {/* Activity Overview Section (placeholder for future enhancement) */}
      <div className="bg-white rounded-lg border border-gray-200 shadow-sm">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900">Recent Activity</h2>
          <p className="mt-1 text-sm text-gray-500">
            Latest updates and changes
          </p>
        </div>
        <div className="p-6">
          <div className="text-center py-12 text-gray-500">
            <Package className="mx-auto h-12 w-12 text-gray-400" />
            <p className="mt-2 text-sm">No recent activity to display</p>
            <p className="mt-1 text-xs text-gray-400">
              Activity tracking coming soon
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
