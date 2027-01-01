import { useEffect, useState } from 'react';
import CustomerPage from '@/pages/CustomerPage';
import AdminPage from '@/pages/AdminPage';

type Route = 'customer' | 'admin';

function getRoute(): Route {
  return window.location.pathname.startsWith('/admin') || window.location.hash === '#/admin'
    ? 'admin'
    : 'customer';
}

export default function App() {
  const [route, setRoute] = useState<Route>(getRoute);

  useEffect(() => {
    const onHashChange = () => setRoute(getRoute());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  return route === 'admin' ? <AdminPage /> : <CustomerPage />;
}
