import React from 'react';
import { useAuthStore } from '../../store/authStore';
import { BasicDashboard } from './BasicDashboard';
import { ProDashboard } from './ProDashboard';
import { EnterpriseDashboard } from './EnterpriseDashboard';

export const Dashboard: React.FC = () => {
  const { user } = useAuthStore();
  if (user?.plan === 'enterprise') return <EnterpriseDashboard />;
  if (user?.plan === 'pro') return <ProDashboard />;
  return <BasicDashboard />;
};
