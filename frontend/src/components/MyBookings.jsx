import { useState, useEffect } from 'react';
import { apiRequest } from '../api';

export default function MyBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState({ type: '', text: '' });

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const data = await apiRequest('/bookings/me');
      setBookings(data.bookings || []);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Cancel this booking and release seats?')) return;
    setMessage({ type: '', text: '' });
    try {
      await apiRequest(`/bookings/${bookingId}/cancel`, { method: 'POST' });
      setMessage({ type: 'success', text: 'Booking cancelled and seats restored!' });
      fetchBookings();
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold text-slate-800">My Bookings</h2>

      {message.text && (
        <div
          className={`p-3 rounded-lg text-sm font-medium ${
            message.type === 'success'
              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
              : 'bg-red-50 text-red-700 border border-red-200'
          }`}
        >
          {message.text}
        </div>
      )}

      {loading ? (
        <p className="text-slate-500 text-center py-10">Loading your bookings...</p>
      ) : bookings.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center border border-slate-200 text-slate-500">
          You have not booked any tickets yet.
        </div>
      ) : (
        <div className="space-y-3">
          {bookings.map((b) => {
            const eventStarted = new Date(b.event_date_time) <= new Date();
            const canCancel = b.status === 'confirmed' && !eventStarted;

            return (
              <div
                key={b.id}
                className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-wrap justify-between items-center gap-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-slate-800">{b.event_name}</h3>
                    <span
                      className={`text-xs font-semibold uppercase px-2.5 py-0.5 rounded-full ${
                        b.status === 'confirmed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {b.status}
                    </span>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">
                    {b.venue} &bull; {new Date(b.event_date_time).toLocaleString()}
                  </p>
                  <p className="text-sm text-slate-700 mt-1 font-medium">
                    Tickets: {b.tickets} &bull; Total Paid: ₹{b.total_price}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Booked on: {new Date(b.booked_at).toLocaleString()}
                  </p>
                </div>

                {canCancel && (
                  <button
                    onClick={() => handleCancel(b.id)}
                    className="px-4 py-2 text-sm font-semibold rounded-lg bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
                  >
                    Cancel Booking
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}