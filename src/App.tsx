import { useEffect, useState } from 'react';
import PublicLayout from './components/PublicLayout';
import { fetchAuthStatus, fetchAuthorProfile } from './lib/api';
import { ReadingProvider } from './lib/readingState';
import { RouterProvider, useRouter } from './lib/router';
import AboutPage from './pages/AboutPage';
import CatalogPage from './pages/CatalogPage';
import HomePage from './pages/HomePage';
import ReaderPage from './pages/ReaderPage';
import ReadingListPage from './pages/ReadingListPage';
import AdminAccountPage from './pages/admin/AdminAccountPage';
import AdminCategoriesPage from './pages/admin/AdminCategoriesPage';
import AdminCollectionFormPage from './pages/admin/AdminCollectionFormPage';
import AdminCollectionsPage from './pages/admin/AdminCollectionsPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminLoginPage from './pages/admin/AdminLoginPage';
import AdminProfilePage from './pages/admin/AdminProfilePage';
import type { AdminUser } from './types';

function AppRoutes() {
  const { pathname, navigate } = useRouter();
  const [siteTitle, setSiteTitle] = useState('Dr. H. Muhammad Fakih Khusni');
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [checkingAdmin, setCheckingAdmin] = useState(false);

  useEffect(() => {
    fetchAuthorProfile()
      .then((res) => {
        if (res.profile?.site_title) setSiteTitle(res.profile.site_title);
      })
      .catch(() => {});
  }, [pathname]);

  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/');
  const isLoginRoute = pathname === '/admin/login';

  useEffect(() => {
    if (!isAdminRoute || isLoginRoute) return;
    let active = true;
    setCheckingAdmin(true);
    fetchAuthStatus()
      .then((status) => {
        if (!active) return;
        if (!status.authenticated || !status.admin) {
          setAdminUser(null);
          navigate('/admin/login', { replace: true });
        } else {
          setAdminUser(status.admin);
        }
        setCheckingAdmin(false);
      })
      .catch(() => {
        if (!active) return;
        setCheckingAdmin(false);
        navigate('/admin/login', { replace: true });
      });
    return () => {
      active = false;
    };
  }, [isAdminRoute, isLoginRoute, navigate]);

  if (isLoginRoute) {
    return <AdminLoginPage onAuthSuccess={(u) => setAdminUser(u)} />;
  }

  if (isAdminRoute) {
    if (checkingAdmin || !adminUser) {
      return (
        <div className="flex min-h-screen items-center justify-center">
          <div className="glass-surface h-12 w-48 animate-pulse rounded-xl" />
        </div>
      );
    }

    const editMatch = pathname.match(/^\/admin\/koleksi\/([^/]+)\/edit$/);

    let adminView = <AdminDashboardPage admin={adminUser} />;
    if (pathname === '/admin/koleksi') {
      adminView = <AdminCollectionsPage />;
    } else if (pathname === '/admin/koleksi/baru') {
      adminView = <AdminCollectionFormPage />;
    } else if (editMatch) {
      adminView = <AdminCollectionFormPage collectionId={decodeURIComponent(editMatch[1])} />;
    } else if (pathname === '/admin/kategori') {
      adminView = <AdminCategoriesPage />;
    } else if (pathname === '/admin/halaman-penulis') {
      adminView = <AdminProfilePage />;
    } else if (pathname === '/admin/akun') {
      adminView = (
        <AdminAccountPage admin={adminUser} onAdminUpdated={(next) => setAdminUser(next)} />
      );
    }

    return (
      <AdminLayout admin={adminUser} onLogout={() => setAdminUser(null)}>
        {adminView}
      </AdminLayout>
    );
  }

  const readerMatch = pathname.match(/^\/koleksi\/([^/]+)$/);
  let publicView = <HomePage />;
  if (pathname === '/koleksi') {
    publicView = <CatalogPage />;
  } else if (readerMatch) {
    publicView = <ReaderPage slug={decodeURIComponent(readerMatch[1])} />;
  } else if (pathname === '/daftar-baca') {
    publicView = <ReadingListPage />;
  } else if (pathname === '/tentang') {
    publicView = <AboutPage />;
  }

  return <PublicLayout siteTitle={siteTitle}>{publicView}</PublicLayout>;
}

export default function App() {
  return (
    <RouterProvider>
      <ReadingProvider>
        <AppRoutes />
      </ReadingProvider>
    </RouterProvider>
  );
}
