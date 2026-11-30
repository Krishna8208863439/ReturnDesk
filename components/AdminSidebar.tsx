'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Package,
  Clock,
  Eye,
  CheckCircle,
  XCircle,
  Archive,
  Plus,
  Menu,
  X,
  LucideIcon,
} from 'lucide-react';
import { useState, useEffect } from 'react';

interface Statistics {
  total: number;
  open: number;
  inReview: number;
  approved: number;
  completed: number;
  rejected: number;
}

type NavigationItem = {
  name: string;
  href: string;
  icon: LucideIcon;
  exact?: boolean;
  count?: number;
  statusColor?: string;
  highlight?: boolean;
  type?: never;
  label?: never;
} | {
  type: 'divider';
  label?: string;
  name?: never;
  href?: never;
  icon?: never;
  exact?: never;
  count?: never;
  statusColor?: never;
  highlight?: never;
};

export function AdminSidebar() {
  const pathname = usePathname();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [stats, setStats] = useState<Statistics | null>(null);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const response = await fetch('/api/stats');
      const data = await response.json();
      if (data.success) {
        setStats(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error);
    }
  };

  const isActive = (path: string) => {
    if (path === '/') {
      return pathname === '/';
    }
    return pathname.startsWith(path);
  };

  const isStatusActive = (status: string) => {
    return pathname.includes(`status=${status}`);
  };

  const navigationItems: NavigationItem[] = [
    {
      name: 'Dashboard',
      href: '/',
      icon: LayoutDashboard,
      exact: true,
    },
    {
      name: 'All Requests',
      href: '/requests',
      icon: Package,
      count: stats?.total,
    },
    {
      type: 'divider',
      label: 'BY STATUS',
    },
    {
      name: 'Open',
      href: '/requests?status=OPEN',
      icon: Clock,
      count: stats?.open,
      statusColor: 'text-blue-600',
    },
    {
      name: 'In Review',
      href: '/requests?status=IN_REVIEW',
      icon: Eye,
      count: stats?.inReview,
      statusColor: 'text-yellow-600',
    },
    {
      name: 'Approved',
      href: '/requests?status=APPROVED',
      icon: CheckCircle,
      count: stats?.approved,
      statusColor: 'text-green-600',
    },
    {
      name: 'Completed',
      href: '/requests?status=COMPLETED',
      icon: Archive,
      count: stats?.completed,
      statusColor: 'text-gray-600',
    },
    {
      name: 'Rejected',
      href: '/requests?status=REJECTED',
      icon: XCircle,
      count: stats?.rejected,
      statusColor: 'text-red-600',
    },
    {
      type: 'divider',
    },
    {
      name: 'Create Request',
      href: '/requests/new',
      icon: Plus,
      highlight: true,
    },
  ];

  const SidebarContent = () => (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="flex items-center px-6 py-5 border-b border-gray-200">
        <Package className="h-8 w-8 text-indigo-600" />
        <span className="ml-3 text-xl font-bold text-gray-900">ReturnDesk</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navigationItems.map((item, index) => {
          if (item.type === 'divider') {
            return (
              <div key={index} className="pt-4 pb-2">
                {item.label && (
                  <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                    {item.label}
                  </p>
                )}
              </div>
            );
          }

          const Icon = item.icon;
          const active = item.exact ? isActive(item.href) && pathname === item.href : isActive(item.href) || isStatusActive(item.href.split('=')[1] || '');

          return (
            <Link
              key={item.name}
              href={item.href}
              onClick={() => setIsMobileOpen(false)}
              className={`
                group flex items-center px-3 py-2 text-sm font-medium rounded-md transition-colors
                ${
                  active
                    ? 'bg-indigo-50 text-indigo-600'
                    : item.highlight
                    ? 'text-indigo-600 hover:bg-indigo-50'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                }
              `}
            >
              <Icon
                className={`
                  mr-3 flex-shrink-0 h-5 w-5
                  ${active ? 'text-indigo-600' : item.statusColor || 'text-gray-400 group-hover:text-gray-500'}
                `}
              />
              <span className="flex-1">{item.name}</span>
              {item.count !== undefined && (
                <span
                  className={`
                    ml-auto inline-block py-0.5 px-2 text-xs rounded-full
                    ${
                      active
                        ? 'bg-indigo-100 text-indigo-600'
                        : 'bg-gray-100 text-gray-600'
                    }
                  `}
                >
                  {item.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      <div className="flex-shrink-0 border-t border-gray-200 p-4">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
              <span className="text-sm font-medium text-indigo-600">AG</span>
            </div>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-gray-700">Agent</p>
            <p className="text-xs text-gray-500">Support Team</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-40 bg-white border-b border-gray-200 px-4 py-3 flex items-center justify-between">
        <div className="flex items-center">
          <Package className="h-7 w-7 text-indigo-600" />
          <span className="ml-2 text-lg font-bold text-gray-900">ReturnDesk</span>
        </div>
        <button
          onClick={() => setIsMobileOpen(!isMobileOpen)}
          className="p-2 rounded-md text-gray-600 hover:text-gray-900 hover:bg-gray-100"
        >
          {isMobileOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
        </button>
      </div>

      {/* Mobile sidebar */}
      {isMobileOpen && (
        <div className="lg:hidden fixed inset-0 z-30 bg-black bg-opacity-50" onClick={() => setIsMobileOpen(false)}>
          <div
            className="fixed inset-y-0 left-0 w-64 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <SidebarContent />
          </div>
        </div>
      )}

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow border-r border-gray-200 bg-white">
          <SidebarContent />
        </div>
      </div>
    </>
  );
}
