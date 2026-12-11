import { useState } from 'react';
import { useAuth } from './context/AuthContext';
import AuthForm from './components/AuthForm';
import EventsDashboard from './components/EventsDashboard';
import MyBookings from './components/MyBookings';

export default function App() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [activeTab, setActiveTab] = useState('events');

  if (!isAuthenticated) {
    return <AuthForm />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <nav className="bg-white border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap justify-between items-center gap-3">
          <div className="flex items-center gap-6">
            <span className="text-lg font-bold text-indigo-700">EventTicket</span>
            <div className="flex gap-2">
              <button
                onClick={() => setActiveTab('events')}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                  activeTab === 'events'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Events
              </button>
              <button
                onClick={() => setActiveTab('bookings')}
                className={`px-3 py-1.5 rounded-lg text-sm font-semibold ${
                  activeTab === 'bookings'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                My Bookings
              </button>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-sm text-slate-600">
              {user.name}{' '}
              <span className="text-xs font-semibold uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                {isAdmin ? 'Admin' : 'User'}
              </span>
            </span>
            <button
              onClick={logout}
              className="text-sm font-semibold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg"
            >
              Logout
            </button>
          </div>
        </div>
      </nav>

      <main className="max-w-6xl mx-auto px-4 py-8">
        {activeTab === 'events' ? <EventsDashboard /> : <MyBookings />}
      </main>
    </div>
  );
}