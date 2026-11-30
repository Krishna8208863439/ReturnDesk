'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Package, Clock, Eye, CheckCircle, XCircle, Archive } from 'lucide-react';
import { LoadingSpinner } from '@/components/LoadingSpinner';
import { ErrorMessage } from '@/components/ErrorMessage';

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
      <div className="flex justify-center items-center min-h-96">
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
      name: 'Total Requests',
      value: stats.total,
      icon: Package,
      color: 'text-indigo-600 bg-indigo-100',
      link: '/requests',
    },
    {
      name: 'Open',
      value: stats.open,
      icon: Clock,
      color: 'text-blue-600 bg-blue-100',
      link: '/requests?status=OPEN',
    },
    {
      name: 'In Review',
      value: stats.inReview,
      icon: Eye,
      color: 'text-yellow-600 bg-yellow-100',
      link: '/requests?status=IN_REVIEW',
    },
    {
      name: 'Approved',
      value: stats.approved,
      icon: CheckCircle,
      color: 'text-green-600 bg-green-100',
      link: '/requests?status=APPROVED',
    },
    {
      name: 'Completed',
      value: stats.completed,
      icon: Archive,
      color: 'text-gray-600 bg-gray-100',
      link: '/requests?status=COMPLETED',
    },
    {
      name: 'Rejected',
      value: stats.rejected,
      icon: XCircle,
      color: 'text-red-600 bg-red-100',
      link: '/requests?status=REJECTED',
    },
  ];

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="mt-2 text-sm text-gray-600">
          Overview of all return and replacement requests
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.name}
              href={stat.link}
              className="bg-white overflow-hidden rounded-lg border border-gray-200 hover:border-indigo-300 hover:shadow-md transition-all"
            >
              <div className="p-5">
                <div className="flex items-center">
                  <div className={`flex-shrink-0 rounded-md p-3 ${stat.color}`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <div className="ml-5 w-0 flex-1">
                    <dl>
                      <dt className="text-sm font-medium text-gray-500 truncate">
                        {stat.name}
                      </dt>
                      <dd className="flex items-baseline">
                        <div className="text-2xl font-semibold text-gray-900">
                          {stat.value}
                        </div>
                      </dd>
                    </dl>
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      <div className="mt-8 bg-white rounded-lg border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/requests/new"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-indigo-300 hover:shadow-sm transition-all"
          >
            <Package className="h-8 w-8 text-indigo-600" />
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-900">Create New Request</h3>
              <p className="text-sm text-gray-500">Start a new return or replacement</p>
            </div>
          </Link>
          <Link
            href="/requests"
            className="flex items-center p-4 border border-gray-200 rounded-lg hover:border-indigo-300 hover:shadow-sm transition-all"
          >
            <Eye className="h-8 w-8 text-indigo-600" />
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-900">View All Requests</h3>
              <p className="text-sm text-gray-500">Search and filter all requests</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
