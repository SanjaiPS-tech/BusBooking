import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  Smartphone,
  Building2,
  Wallet,
  CheckCircle2,
  ArrowLeft,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { apiRequest } from '../api/api';
import SeatMap from '../components/SeatMap';
import TicketModal from '../components/TicketModal';
import StatusBadge from '../components/StatusBadge';

function BookingFlowPage({ user, mode = 'schedule' }) {
  const { scheduleId, bookingId } = useParams();
  const navigate = useNavigate();

  const [step, setStep] = useState(mode === 'payment' ? 2 : 1);
  const [schedule, setSchedule] = useState(null);
  const [seats, setSeats] = useState([]);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [contactName, setContactName] = useState(user?.name || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');
  const [contactPhone, setContactPhone] = useState(user?.phone || '');

  const [booking, setBooking] = useState(null);
  const [ticket, setTicket] = useState(null);
  const [paymentResult, setPaymentResult] = useState(null);
  const [showTicketModal, setShowTicketModal] = useState(false);

  // Sandbox payment state
  const [paymentMethod, setPaymentMethod] = useState('Card');
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('Sandbox National Bank');
  const [walletProvider, setWalletProvider] = useState('PayDemo Wallet');

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadSeatData = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiRequest(`/schedules/${scheduleId}/seats`);
      setSchedule(data.schedule);
      setSeats(data.seats || []);
    } catch (err) {
      setError(err.message || 'Failed to load bus seat layout');
    } finally {
      setLoading(false);
    }
  };

  const loadExistingBooking = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await apiRequest(`/bookings/${bookingId}`);
      setBooking(data.booking);
      setSchedule(data.booking.schedule);
      if (data.ticket) {
        setTicket(data.ticket);
        setStep(3);
      } else {
        setStep(2);
      }
    } catch (err) {
      setError(err.message || 'Failed to load booking');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (mode === 'payment' && bookingId) {
      loadExistingBooking();
    } else if (scheduleId) {
      loadSeatData();
    }
  }, [scheduleId, bookingId, mode]);

  useEffect(() => {
    setPassengers((prev) => {
      return selectedSeats.map((seatNum, idx) => {
        const existing = prev.find((p) => p.seatNumber === seatNum);
        if (existing) return existing;
        return {
          seatNumber: seatNum,
          name: idx === 0 && user?.name ? user.name : '',
          age: '',
          gender: 'Male'
        };
      });
    });
  }, [selectedSeats, user]);

  const handleToggleSeat = (seatNumber) => {
    setError('');
    setSelectedSeats((prev) => {
      if (prev.includes(seatNumber)) {
        return prev.filter((s) => s !== seatNumber);
      }
      if (prev.length >= 6) {
        setError('You can select up to 6 seats per booking.');
        return prev;
      }
      return [...prev, seatNumber];
    });
  };

  const handlePassengerChange = (index, field, value) => {
    setPassengers((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const handleReserveSeats = async (e) => {
    e.preventDefault();
    setError('');

    if (selectedSeats.length === 0) {
      setError('Please select at least one seat.');
      return;
    }

    for (const p of passengers) {
      if (!p.name.trim() || !p.age || Number(p.age) < 1) {
        setError(`Please fill valid name and age for seat ${p.seatNumber}.`);
        return;
      }
    }

    if (!contactName.trim() || !contactEmail.trim() || !contactPhone.trim()) {
      setError('Contact name, email, and phone are required.');
      return;
    }

    try {
      setSubmitting(true);
      const data = await apiRequest('/bookings', {
        method: 'POST',
        body: JSON.stringify({
          scheduleId: schedule._id,
          seatNumbers: selectedSeats,
          passengers: passengers.map((p) => ({
            seatNumber: p.seatNumber,
            name: p.name.trim(),
            age: Number(p.age),
            gender: p.gender
          })),
          contactName: contactName.trim(),
          contactEmail: contactEmail.trim(),
          contactPhone: contactPhone.trim()
        })
      });
      setBooking(data.booking);
      setStep(2);
    } catch (err) {
      setError(err.message || 'Could not reserve seats');
      await loadSeatData();
    } finally {
      setSubmitting(false);
    }
  };

  const fillValidTestCard = () => {
    setPaymentMethod('Card');
    setCardNumber('4242 4242 4242 4242');
    setCardExpiry('12/29');
    setCardCvv('123');
    setError('');
  };

  const fillDeclinedTestCard = () => {
    setPaymentMethod('Card');
    setCardNumber('4000 0000 0000 0000');
    setCardExpiry('12/29');
    setCardCvv('999');
    setError('');
  };

  const handleProcessPayment = async (e) => {
    e.preventDefault();
    setError('');
    if (!booking) return;

    try {
      setSubmitting(true);
      const data = await apiRequest('/payments/sandbox', {
        method: 'POST',
        body: JSON.stringify({
          bookingId: booking._id,
          paymentMethod,
          cardNumber,
          cardExpiry,
          cardCvv,
          upiId,
          bankName,
          walletProvider
        })
      });

      setBooking(data.booking);
      setPaymentResult(data.payment);
      setTicket(data.ticket);
      setStep(3);
    } catch (err) {
      setError(err.message || 'Payment failed in SandboxPay');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelPendingBooking = async () => {
    if (!booking) return;
    try {
      setSubmitting(true);
      await apiRequest(`/bookings/${booking._id}/cancel`, {
        method: 'PUT',
        body: JSON.stringify({ reason: 'Cancelled before payment' })
      });
      navigate('/passenger/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      </div>
    );
  }

  const totalFare = booking
    ? booking.totalAmount
    : (schedule?.fare || 0) * selectedSeats.length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <Link
          to={mode === 'payment' ? '/passenger/dashboard' : '/'}
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-blue-600"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Link>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className={`rounded-full px-3 py-1 ${step === 1 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
            1. Select Seats
          </span>
          <span className="text-slate-400">→</span>
          <span className={`rounded-full px-3 py-1 ${step === 2 ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
            2. Sandbox Payment
          </span>
          <span className="text-slate-400">→</span>
          <span className={`rounded-full px-3 py-1 ${step === 3 ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-700'}`}>
            3. Ticket Issued
          </span>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Step 1: Seat Selection & Passenger Details */}
      {step === 1 && schedule && (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h1 className="text-xl font-bold text-slate-900">
                    {schedule.route?.source} → {schedule.route?.destination}
                  </h1>
                  <p className="text-sm text-slate-500">
                    {schedule.bus?.busName} ({schedule.bus?.busNumber}) • {schedule.bus?.busType} •{' '}
                    {schedule.journeyDate} at {schedule.departureTime}
                  </p>
                </div>
                <span className="rounded-xl bg-blue-50 px-3 py-1.5 text-sm font-bold text-blue-700">
                  ${schedule.fare} / seat
                </span>
              </div>

              <SeatMap
                seats={seats}
                selectedSeats={selectedSeats}
                onToggleSeat={handleToggleSeat}
                busType={schedule.bus?.busType}
              />
            </div>
          </div>

          <div className="lg:col-span-5">
            <form
              onSubmit={handleReserveSeats}
              className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
            >
              <div>
                <h2 className="text-lg font-bold text-slate-900">Booking Summary</h2>
                <p className="text-xs text-slate-500">
                  Selected Seats:{' '}
                  <span className="font-semibold text-blue-700">
                    {selectedSeats.length > 0 ? selectedSeats.join(', ') : 'None selected'}
                  </span>
                </p>
              </div>

              {passengers.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-800">Passenger Details</h3>
                  {passengers.map((p, index) => (
                    <div
                      key={p.seatNumber}
                      className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3"
                    >
                      <p className="text-xs font-bold text-blue-700">Seat {p.seatNumber}</p>
                      <input
                        type="text"
                        required
                        placeholder="Passenger Full Name"
                        value={p.name}
                        onChange={(e) => handlePassengerChange(index, 'name', e.target.value)}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="number"
                          min="1"
                          max="120"
                          required
                          placeholder="Age"
                          value={p.age}
                          onChange={(e) => handlePassengerChange(index, 'age', e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        />
                        <select
                          value={p.gender}
                          onChange={(e) => handlePassengerChange(index, 'gender', e.target.value)}
                          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
                        >
                          <option value="Male">Male</option>
                          <option value="Female">Female</option>
                          <option value="Other">Other</option>
                        </select>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-3 border-t border-slate-200 pt-4">
                <h3 className="text-sm font-semibold text-slate-800">Contact Information</h3>
                <input
                  type="text"
                  required
                  placeholder="Contact Name"
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="email"
                  required
                  placeholder="Contact Email"
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
                <input
                  type="tel"
                  required
                  placeholder="Contact Phone"
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-between border-t border-slate-200 pt-4">
                <span className="text-sm font-semibold text-slate-600">Total Amount</span>
                <span className="text-2xl font-extrabold text-blue-700">${totalFare}</span>
              </div>

              <button
                type="submit"
                disabled={submitting || selectedSeats.length === 0}
                className="w-full rounded-xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Reserving Seats...' : 'Proceed to Sandbox Payment'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Step 2: Sandbox Payment Gateway */}
      {step === 2 && booking && (
        <div className="mx-auto max-w-3xl">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-lg">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 bg-slate-900 px-6 py-4 text-white">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-emerald-400" />
                <div>
                  <h2 className="text-base font-bold">SandboxPay Test Checkout</h2>
                  <p className="text-xs text-slate-300">
                    Booking ID: {booking.bookingId} • Seats: {booking.seatNumbers.join(', ')}
                  </p>
                </div>
              </div>
              <div className="text-right">
                <span className="rounded-full bg-amber-400/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                  SANDBOX MODE
                </span>
                <p className="mt-1 text-xl font-extrabold">${booking.totalAmount}</p>
              </div>
            </div>

            <div className="p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-900">
                <span>
                  Use test card <strong>4242 4242 4242 4242</strong> for approval or{' '}
                  <strong>4000 0000 0000 0000</strong> to test payment failure.
                </span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={fillValidTestCard}
                    className="rounded-lg bg-blue-600 px-3 py-1.5 font-semibold text-white hover:bg-blue-700"
                  >
                    Fill Success Card
                  </button>
                  <button
                    type="button"
                    onClick={fillDeclinedTestCard}
                    className="rounded-lg border border-red-300 bg-white px-3 py-1.5 font-semibold text-red-600 hover:bg-red-50"
                  >
                    Test Decline
                  </button>
                </div>
              </div>

              <div className="mb-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  { id: 'Card', label: 'Card', icon: CreditCard },
                  { id: 'UPI', label: 'UPI', icon: Smartphone },
                  { id: 'NetBanking', label: 'NetBanking', icon: Building2 },
                  { id: 'Wallet', label: 'Wallet', icon: Wallet }
                ].map((item) => {
                  const Icon = item.icon;
                  const active = paymentMethod === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setPaymentMethod(item.id)}
                      className={`flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-semibold transition ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleProcessPayment} className="space-y-4">
                {paymentMethod === 'Card' && (
                  <div className="space-y-4">
                    <div>
                      <label className="mb-1 block text-sm font-semibold text-slate-700">
                        Test Card Number
                      </label>
                      <input
                        type="text"
                        required
                        value={cardNumber}
                        onChange={(e) => setCardNumber(e.target.value)}
                        placeholder="4242 4242 4242 4242"
                        className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">
                          Expiry (MM/YY)
                        </label>
                        <input
                          type="text"
                          required
                          value={cardExpiry}
                          onChange={(e) => setCardExpiry(e.target.value)}
                          placeholder="12/29"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                      </div>
                      <div>
                        <label className="mb-1 block text-sm font-semibold text-slate-700">CVV</label>
                        <input
                          type="password"
                          required
                          value={cardCvv}
                          onChange={(e) => setCardCvv(e.target.value)}
                          placeholder="123"
                          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'UPI' && (
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Sandbox UPI ID
                    </label>
                    <input
                      type="text"
                      required
                      value={upiId}
                      onChange={(e) => setUpiId(e.target.value)}
                      placeholder="alex@sandboxupi (use fail@upi to test decline)"
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    />
                  </div>
                )}

                {paymentMethod === 'NetBanking' && (
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Select Test Bank
                    </label>
                    <select
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    >
                      <option value="Sandbox National Bank">Sandbox National Bank</option>
                      <option value="Test Metro Bank">Test Metro Bank</option>
                      <option value="Demo Federal Bank">Demo Federal Bank</option>
                    </select>
                  </div>
                )}

                {paymentMethod === 'Wallet' && (
                  <div>
                    <label className="mb-1 block text-sm font-semibold text-slate-700">
                      Select Test Wallet
                    </label>
                    <select
                      value={walletProvider}
                      onChange={(e) => setWalletProvider(e.target.value)}
                      className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm"
                    >
                      <option value="PayDemo Wallet">PayDemo Wallet</option>
                      <option value="TransitCash Sandbox">TransitCash Sandbox</option>
                    </select>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                  <button
                    type="button"
                    onClick={handleCancelPendingBooking}
                    disabled={submitting}
                    className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Cancel & Release Seats
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="rounded-xl bg-emerald-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-60"
                  >
                    {submitting ? 'Processing Payment...' : `Pay $${booking.totalAmount} Now`}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Booking & Ticket Confirmation */}
      {step === 3 && booking && (
        <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-lg">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
            <CheckCircle2 className="h-9 w-9" />
          </div>
          <h2 className="mt-4 text-2xl font-extrabold text-slate-900">Booking Confirmed!</h2>
          <p className="mt-1 text-sm text-slate-600">
            Your payment was processed via SandboxPay and your digital ticket is ready.
          </p>

          <div className="mt-6 grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left text-sm">
            <div>
              <p className="text-xs text-slate-500">Booking ID</p>
              <p className="font-bold text-slate-900">{booking.bookingId}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Ticket Number</p>
              <p className="font-bold text-blue-700">{ticket?.ticketNumber}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Transaction ID</p>
              <p className="font-semibold text-slate-800">{paymentResult?.transactionId || 'Verified'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Status</p>
              <StatusBadge status={booking.bookingStatus} />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {ticket && (
              <button
                type="button"
                onClick={() => setShowTicketModal(true)}
                className="rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700"
              >
                View & Download Ticket
              </button>
            )}
            <Link
              to="/passenger/dashboard"
              className="rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              Go to My Bookings
            </Link>
          </div>
        </div>
      )}

      {showTicketModal && <TicketModal ticket={ticket} onClose={() => setShowTicketModal(false)} />}
    </div>
  );
}

export default BookingFlowPage;

