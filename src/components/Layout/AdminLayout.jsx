import { Outlet } from 'react-router-dom';
import { useAuth } from '../../context/useAuth';
import { useIdleLogout } from '../../hooks/useIdleLogout';
import AdminHeader from './AdminHeader';

const AdminLayout = () => {
    const { expireSession } = useAuth();
    useIdleLogout(expireSession);

    return (
        <div className="min-h-screen bg-gray-100">
            <AdminHeader />
            <main className="py-6">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <Outlet />
                </div>
            </main>
        </div>
    );
};

export default AdminLayout;
