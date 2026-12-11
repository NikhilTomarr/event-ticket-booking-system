import { useState, useEffect } from 'react';
import { apiRequest } from '../api';
import { useAuth } from '../context/AuthContext';
import AdminEventModal from './AdminEventModal';

export default function EventsDashboard() {
  const { isAdmin } = useAuth();
  const [events, setEvents] = useState([]);
  const [filters, setFilters] = useState({
    name: '',
    venue: '',
    category: '',
    minPrice: '',
    maxPrice: '',
    startDate: '',
    endDate: '',
  });
  const [ticketCounts, setTicketCounts] = useState({});
  const [message, setMessage] = useState({ type: '', text: '' });
  const [loading, setLoading] = useState(true);
  const [modalEvent, setModalEvent] = useState(undefined); // undefined = closed, null = create, obj = edit

  const fetchEvents = async (activeFilters = null) => {
    setLoading(true);
    try {
      let endpoint = '/events';
      if (activeFilters) {
        const params = new URLSearchParams(
          Object.entries(activeFilters).filter(([, v]) => v !== '' && v !== null)
        );
        if (params.toString()) endpoint = `/events/search?${params.toString()}`;
      }
      const data = await apiRequest(endpoint);
      setEvents(data.events || []);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEvents();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    fetchEvents(filters);
  };

  const handleReset = () => {
    const empty = { name: '', venue: '', category: '', minPrice: '', maxPrice: '', startDate: '', endDate: '' };
    setFilters(empty);
    fetchEvents();
  };

  const handleBook = async (eventId) => {
    const tickets = Number(ticketCounts[eventId] || 1);
    setMessage({ type: '', text: '' });
    try {
      await apiRequest(`/events/${eventId}/book`, {
        method: 'POST',
        body: JSON.stringify({ tickets }),
      });
      setMessage({ type: 'success', text: `Successfully booked ${tickets} ticket(s)!` });
      fetchEvents(filters);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleAddSeats = async (eventId) => {
    const input = window.prompt('How many seats do you want to add?', '20');
    if (!input) return;
    const seats = Number(input);
    try {
      await apiRequest(`/events/${eventId}/add-seats`, {
        method: 'POST',
        body: JSON.stringify({ seats }),
      });
      setMessage({ type: 'success', text: `Added ${seats} seats successfully!` });
      fetchEvents(filters);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  const handleDelete = async (eventId) => {
    if (!window.confirm('Are you sure you want to delete this event?')) return;
    try {
      await apiRequest(`/events/${eventId}`, { method: 'DELETE' });
      setMessage({ type: 'success', text: 'Event deleted successfully!' });
      fetchEvents(filters);
    } catch (err) {
      setMessage({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap justify-between items-center gap-3">
        <h2 className="text-2xl font-bold text-slate-800">Upcoming Events</h2>
        {isAdmin && (
          <button
            onClick={() => setModalEvent(null)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm"
          >
            + Add Event
          </button>
        )}
      </div>

      {/* Search & Filter Bar */}
      <form
        onSubmit={handleSearch}
        className="bg-white p-4 rounded-xl shadow-sm border border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
      >
        <input
          placeholder="Search by name..."
          value={filters.name}
          onChange={(e) => setFilters({ ...filters, name: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <input
          placeholder="Venue..."
          value={filters.venue}
          onChange={(e) => setFilters({ ...filters, venue: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <select
          value={filters.category}
          onChange={(e) => setFilters({ ...filters, category: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm bg-white"
        >
          <option value="">All Categories</option>
          <option value="concert">Concert</option>
          <option value="conference">Conference</option>
          <option value="sports">Sports</option>
          <option value="theatre">Theatre</option>
        </select>
        <div className="flex gap-2">
          <input
            type="number"
            placeholder="Min ₹"
            value={filters.minPrice}
            onChange={(e) => setFilters({ ...filters, minPrice: e.target.value })}
            className="w-1/2 border rounded-lg px-2 py-2 text-sm"
          />
          <input
            type="number"
            placeholder="Max ₹"
            value={filters.maxPrice}
            onChange={(e) => setFilters({ ...filters, maxPrice: e.target.value })}
            className="w-1/2 border rounded-lg px-2 py-2 text-sm"
          />
        </div>
        <input
          type="date"
          value={filters.startDate}
          onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={filters.endDate}
          onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
          className="border rounded-lg px-3 py-2 text-sm"
        />
        <div className="sm:col-span-2 flex gap-2">
          <button
            type="submit"
            className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-2 rounded-lg"
          >
            Search & Filter
          </button>
          <button
            type="button"
            onClick={handleReset}
            className="px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-medium py-2 rounded-lg"
          >
            Reset
          </button>
        </div>
      </form>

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
        <p className="text-slate-500 text-center py-10">Loading events...</p>
      ) : events.length === 0 ? (
        <div className="bg-white rounded-xl p-10 text-center border border-slate-200 text-slate-500">
          No events found. {isAdmin ? 'Click "+ Add Event" to create one!' : ''}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {events.map((ev) => {
            const isPast = new Date(ev.date_time) <= new Date();
            const isSoldOut = ev.seats_available === 0;
            const isDisabled = isPast || isSoldOut;

            return (
              <div
                key={ev.id}
                className="bg-white rounded-xl shadow-sm border border-slate-200 p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start gap-2 mb-2">
                    <span className="text-xs font-semibold uppercase tracking-wide px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700">
                      {ev.category}
                    </span>
                    <span className="text-xs font-mono text-slate-400">{ev.event_code}</span>
                  </div>

                  <h3 className="text-lg font-bold text-slate-800">{ev.name}</h3>
                  <p className="text-sm text-slate-600 mt-1">Venue: {ev.venue}</p>
                  <p className="text-sm text-slate-600">
                    Date: {new Date(ev.date_time).toLocaleString()}
                  </p>

                  <div className="flex justify-between items-center mt-4 pt-3 border-t border-slate-100">
                    <span className="text-lg font-bold text-indigo-700">₹{ev.ticket_price}</span>
                    <span
                      className={`text-xs font-semibold px-2 py-1 rounded ${
                        isSoldOut
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isSoldOut ? 'Sold Out' : `${ev.seats_available} seats left`}
                    </span>
                  </div>
                </div>

                <div className="mt-4 space-y-2">
                  {/* Booking Controls */}
                  <div className="flex gap-2">
                    <input
                      type="number"
                      min="1"
                      max={ev.seats_available || 1}
                      disabled={isDisabled}
                      value={ticketCounts[ev.id] || 1}
                      onChange={(e) =>
                        setTicketCounts({ ...ticketCounts, [ev.id]: e.target.value })
                      }
                      className="w-20 border rounded-lg px-2 py-1.5 text-sm text-center disabled:bg-slate-100"
                    />
                    <button
                      onClick={() => handleBook(ev.id)}
                      disabled={isDisabled}
                      className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold py-1.5 rounded-lg transition disabled:bg-slate-300 disabled:cursor-not-allowed"
                    >
                      {isPast ? 'Event Started' : isSoldOut ? 'Sold Out' : 'Book Tickets'}
                    </button>
                  </div>

                  {/* Admin Actions */}
                  {isAdmin && (
                    <div className="flex gap-2 pt-2 border-t border-slate-100">
                      <button
                        onClick={() => handleAddSeats(ev.id)}
                        className="flex-1 text-xs bg-amber-50 hover:bg-amber-100 text-amber-800 font-semibold py-1.5 rounded-lg"
                      >
                        + Seats
                      </button>
                      <button
                        onClick={() => setModalEvent(ev)}
                        className="flex-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold py-1.5 rounded-lg"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(ev.id)}
                        className="flex-1 text-xs bg-red-50 hover:bg-red-100 text-red-700 font-semibold py-1.5 rounded-lg"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalEvent !== undefined && (
        <AdminEventModal
          event={modalEvent}
          onClose={() => setModalEvent(undefined)}
          onSaved={() => fetchEvents(filters)}
        />
      )}
    </div>
  );
}