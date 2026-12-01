/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Layout } from './components/Layout';
import { RegistryProvider, useRegistry } from './context/RegistryContext';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminLoginPage } from './pages/AdminLoginPage';
import { GroupManagementPage } from './pages/GroupManagementPage';
import { ReportsPage } from './pages/ReportsPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';
import { StudentManagementPage } from './pages/StudentManagementPage';
import { StudentRegistrationPage } from './pages/StudentRegistrationPage';

function PageRouter() {
  const { currentPage } = useRegistry();

  switch (currentPage) {
    case 'register':
      return <StudentRegistrationPage />;
    case 'student-dashboard':
      return <StudentDashboardPage />;
    case 'admin-login':
      return <AdminLoginPage />;
    case 'admin-dashboard':
      return <AdminDashboardPage />;
    case 'student-management':
      return <StudentManagementPage />;
    case 'group-management':
      return <GroupManagementPage />;
    case 'reports':
      return <ReportsPage />;
    default:
      return <StudentRegistrationPage />;
  }
}

export default function App() {
  return (
    <RegistryProvider>
      <Layout>
        <PageRouter />
      </Layout>
    </RegistryProvider>
  );
}
