import { useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import ConfirmDialog from '../ui/ConfirmDialog';
import Sidebar from './Sidebar';
import TopBar from './TopBar';

const PAGE_META = {
  '/dashboard': {
    title: 'Dashboard',
    subtitle: 'Overview of your income, expenses, budgets, and savings',
  },
  '/expenses': {
    title: 'Expenses',
    subtitle: 'Track, search, filter, and manage every expense',
  },
  '/income': {
    title: 'Income',
    subtitle: 'Manage salary, business, freelancing, and other income streams',
  },
  '/budgets': {
    title: 'Budgets',
    subtitle: 'Plan monthly and category budgets with smart threshold alerts',
  },
  '/analytics': {
    title: 'Analytics & Reports',
    subtitle: 'Deep dive into spending patterns and export CSV reports',
  },
  '/profile': {
    title: 'Profile & Settings',
    subtitle: 'Manage your account details and security preferences',
  },
};

export default function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout } = useAuth();
  const toast = useToast();

  const meta = PAGE_META[location.pathname] || {
    title: 'SpendWise',
    subtitle: 'Personal Expense & Budget Tracker',
  };

  const handleLogout = async () => {
    setLoggingOut(true);
    await logout();
    setLoggingOut(false);
    setLogoutDialogOpen(false);
    toast.success('You have been signed out.');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#F6F8FB]">
      <Sidebar
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
        onRequestLogout={() => {
          setMobileOpen(false);
          setLogoutDialogOpen(true);
        }}
      />

      <div className="lg:pl-64 flex min-h-screen flex-col">
        <TopBar
          title={meta.title}
          subtitle={meta.subtitle}
          onMenuClick={() => setMobileOpen(true)}
        />
        <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 max-w-[1440px] w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ConfirmDialog
        isOpen={logoutDialogOpen}
        onClose={() => setLogoutDialogOpen(false)}
        onConfirm={handleLogout}
        loading={loggingOut}
        danger={false}
        title="Sign out"
        message="Are you sure you want to sign out of your SpendWise account?"
        confirmLabel="Sign out"
      />
    </div>
  );
}
