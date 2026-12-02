import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Ticket, CreditCard, CalendarCheck, XCircle, PlusCircle, Receipt } from 'lucide-react';
import { apiRequest } from '../api/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import TicketModal from '../components/TicketModal';

function PassengerDashboard({ user }) {
  const navigate = useNavigate();
  const [bookings, setBookings] = useState([]);
  const [payments, setPayments] = useState([]);
  const [activeTab, setActiveTab] = useState('bookings');
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  const loadPassengerData = async () => {
    try {
      setLoading(true);
      setError('');
      const [bookingsRes, paymentsRes] = await Promise.all([
        apiRequest('/bookings/my'),
        apiRequest('/payments/my')
      ]);
      setBookings(bookingsRes.bookings || []);
      setPayments(paymentsRes.payments || []);
    } catch (err) {
      setError(err.message || 'Failed to load booking history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPassengerData();
  }, []);

  const handleCancelBooking = async (booking) => {
    if (!window.confirm(`Cancel booking ${booking.bookingId} and release seats ${booking.seatNumbers.join(', ')}?`)) {
      return;
    }

    try {
      setError('');
      setActionMessage('');
      const data = await apiRequest(`/bookings/${booking._id}/cancel`, {
        method: 'PUT',
        body: JSON.stringify({ reason: 'Cancelled by passenger from dashboard' })
      });
      setActionMessage(data.message || 'Booking cancelled');
      await loadPassengerData();
    } catch (err) {
      setError(err.message || 'Unable to cancel booking');
    }
  };

  const confirmedCount = bookings.filter((b) => b.bookingStatus === 'Confirmed').length;
  const cancelledCount = bookings.filter((b) => b.bookingStatus === 'Cancelled').length;
  const totalSpent = payments
    .filter((p) => p.status === 'Success')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Welcome back, {user?.name}
          </h1>
          <p className="text-sm text-slate-500">
            Manage your bus bookings, download tickets, and review payments.
          </p>
        </div>
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-blue-700"
        >
          <PlusCircle className="h-4 w-4" />
          Book New Ticket
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Bookings"
          value={bookings.length}
          subtitle="All-time reservations"
          icon={CalendarCheck}
          colorClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Confirmed Trips"
          value={confirmedCount}
          subtitle="Active e-tickets"
          icon={Ticket}
          colorClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title="Total Paid"
          value={`$${totalSpent}`}
          subtitle="Completed SandboxPay"
          icon={CreditCard}
          colorClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          title="Cancelled"
          value={cancelledCount}
          subtitle="Seats released"
          icon={XCircle}
          colorClass="bg-amber-50 text-amber-600"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      {actionMessage && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {actionMessage}
        </div>
      )}

      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('bookings')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'bookings'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Booking History ({bookings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('payments')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'payments'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Payment Transactions ({payments.length})
        </button>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : activeTab === 'bookings' ? (
        bookings.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <Ticket className="mx-auto h-10 w-10 text-slate-300" />
            <h3 className="mt-3 text-lg font-bold text-slate-900">No bookings yet</h3>
            <p className="mt-1 text-sm text-slate-500">
              Search available bus routes and reserve your first seat.
            </p>
            <Link
              to="/"
              className="mt-4 inline-block rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white"
            >
              Search Buses
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {bookings.map((booking) => (
              <div
                key={booking._id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {booking.bookingId}
                    </span>
                    <StatusBadge status={booking.bookingStatus} />
                    <StatusBadge status={booking.paymentStatus} />
                  </div>
                  <p className="text-base font-bold text-slate-900">
                    {booking.route?.source} → {booking.route?.destination}
                  </p>
                  <p className="text-xs text-slate-500">
                    {booking.bus?.busName} ({booking.bus?.busNumber}) • Date: {booking.journeyDate} •
                    Departure: {booking.schedule?.departureTime}
                  </p>
                  <p className="text-xs font-medium text-blue-700">
                    Seats: {(booking.seatNumbers || []).join(', ')} • Total: ${booking.totalAmount}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {booking.ticket && booking.bookingStatus === 'Confirmed' && (
                    <button
                      type="button"
                      onClick={() => setSelectedTicket(booking.ticket)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Ticket className="h-4 w-4" />
                      View / Download Ticket
                    </button>
                  )}

                  {booking.bookingStatus === 'Pending' && booking.paymentStatus !== 'Paid' && (
                    <button
                      type="button"
                      onClick={() => navigate(`/pay/${booking._id}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                    >
                      <CreditCard className="h-4 w-4" />
                      Complete Payment
                    </button>
                  )}

                  {booking.bookingStatus !== 'Cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleCancelBooking(booking)}
                      className="rounded-xl border border-red-200 px-4 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
            <thead className="bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Transaction ID</th>
                <th className="px-4 py-3">Booking ID</th>
                <th className="px-4 py-3">Method</th>
                <th className="px-4 py-3">Amount</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-4 py-8 text-center text-slate-500">
                    <Receipt className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                    No payment transactions recorded yet.
                  </td>
                </tr>
              ) : (
                payments.map((payment) => (
                  <tr key={payment._id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                      {payment.transactionId}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">
                      {payment.booking?.bookingId || 'N/A'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">
                      {payment.paymentMethod}
                      {payment.cardLast4 ? ` (•••• ${payment.cardLast4})` : ''}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900">${payment.amount}</td>
                    <td className="px-4 py-3">
                      <StatusBadge status={payment.status} />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {new Date(payment.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {selectedTicket && (
        <TicketModal ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />
      )}
    </div>
  );
}

export default PassengerDashboard;

