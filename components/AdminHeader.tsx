'use client';

import { usePathname } from 'next/navigation';
import { ChevronRight } from 'lucide-react';

export function AdminHeader() {
  const pathname = usePathname();

  const getPageTitle = () => {
    if (pathname === '/') return 'Dashboard';
    if (pathname === '/requests/new') return 'Create Return Request';
    if (pathname.startsWith('/requests/') && pathname.split('/').length === 3) return 'Request Details';
    if (pathname === '/requests') return 'All Requests';
    return 'ReturnDesk';
  };

  const getBreadcrumbs = () => {
    if (pathname === '/') return [{ label: 'Dashboard', href: '/' }];
    if (pathname === '/requests/new') return [
      { label: 'Requests', href: '/requests' },
      { label: 'Create New', href: '/requests/new' },
    ];
    if (pathname.startsWith('/requests/') && pathname.split('/').length === 3) return [
      { label: 'Requests', href: '/requests' },
      { label: 'Details', href: pathname },
    ];
    if (pathname === '/requests') return [{ label: 'Requests', href: '/requests' }];
    return [];
  };

  const breadcrumbs = getBreadcrumbs();

  return (
    <div className="bg-white border-b border-gray-200 px-4 sm:px-6 lg:px-8 py-4">
      <div className="flex flex-col">
        {/* Breadcrumbs */}
        {breadcrumbs.length > 1 && (
          <div className="flex items-center space-x-2 text-sm text-gray-500 mb-2">
            {breadcrumbs.map((crumb, index) => (
              <div key={crumb.href} className="flex items-center">
                {index > 0 && <ChevronRight className="h-4 w-4 mx-2 text-gray-400" />}
                <span className={index === breadcrumbs.length - 1 ? 'text-gray-900 font-medium' : ''}>
                  {crumb.label}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* Page Title */}
        <h1 className="text-2xl font-bold text-gray-900">{getPageTitle()}</h1>
      </div>
    </div>
  );
}
