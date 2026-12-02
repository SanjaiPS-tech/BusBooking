import { useState, useEffect } from 'react';
import { Bus, Calendar, Users, Compass, Edit3, X } from 'lucide-react';
import { apiRequest } from '../api/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';

function DriverDashboard({ user }) {
  const [driver, setDriver] = useState(null);
  const [buses, setBuses] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [activeTab, setActiveTab] = useState('schedules');

  const [editingBus, setEditingBus] = useState(null);
  const [busForm, setBusForm] = useState({ status: 'Active', amenities: '', notes: '' });

  const [passengerModalData, setPassengerModalData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const loadDriverPortal = async () => {
    try {
      setLoading(true);
      setError('');
      const [busesRes, schedulesRes] = await Promise.all([
        apiRequest('/driver/buses'),
        apiRequest('/driver/schedules')
      ]);
      setDriver(busesRes.driver || schedulesRes.driver);
      setBuses(busesRes.buses || []);
      setSchedules(schedulesRes.schedules || []);
    } catch (err) {
      setError(err.message || 'Failed to load driver portal');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDriverPortal();
  }, []);

  const handleTripStatusChange = async (scheduleId, newStatus) => {
    try {
      setError('');
      setSuccessMsg('');
      await apiRequest(`/driver/schedules/${scheduleId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ tripStatus: newStatus })
      });
      setSuccessMsg(`Trip status updated to "${newStatus}".`);
      await loadDriverPortal();
    } catch (err) {
      setError(err.message || 'Failed to update trip status');
    }
  };

  const handleViewPassengers = async (scheduleId) => {
    try {
      setError('');
      const data = await apiRequest(`/driver/schedules/${scheduleId}/passengers`);
      setPassengerModalData(data);
    } catch (err) {
      setError(err.message || 'Could not load passenger list');
    }
  };

  const openBusEditor = (bus) => {
    setEditingBus(bus);
    setBusForm({
      status: bus.status,
      amenities: (bus.amenities || []).join(', '),
      notes: bus.notes || ''
    });
  };

  const handleSaveBusDetails = async (e) => {
    e.preventDefault();
    if (!editingBus) return;

    try {
      setError('');
      setSuccessMsg('');
      await apiRequest(`/driver/buses/${editingBus._id}`, {
        method: 'PUT',
        body: JSON.stringify(busForm)
      });
      setEditingBus(null);
      setSuccessMsg('Bus details updated successfully.');
      await loadDriverPortal();
    } catch (err) {
      setError(err.message || 'Failed to update bus details');
    }
  };

  const activeTripsCount = schedules.filter((s) =>
    ['Scheduled', 'Boarding', 'In Transit'].includes(s.tripStatus)
  ).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Driver Operations Portal</h1>
          <p className="text-sm text-slate-500">
            Driver: <span className="font-semibold text-slate-800">{user?.name}</span> • License:{' '}
            <span className="font-mono font-semibold">{driver?.licenseNumber || 'N/A'}</span>
          </p>
        </div>
        {driver && <StatusBadge status={driver.status} />}
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Assigned Buses"
          value={buses.length}
          subtitle="Active fleet vehicles"
          icon={Bus}
          colorClass="bg-blue-50 text-blue-600"
        />
        <StatCard
          title="Assigned Schedules"
          value={schedules.length}
          subtitle="Total trips"
          icon={Calendar}
          colorClass="bg-indigo-50 text-indigo-600"
        />
        <StatCard
          title="Upcoming / Live"
          value={activeTripsCount}
          subtitle="Scheduled or in transit"
          icon={Compass}
          colorClass="bg-emerald-50 text-emerald-600"
        />
        <StatCard
          title="Experience"
          value={`${driver?.experienceYears || 0} yrs`}
          subtitle={`Expires ${driver?.licenseExpiry || 'N/A'}`}
          icon={Users}
          colorClass="bg-amber-50 text-amber-600"
        />
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {successMsg}
        </div>
      )}

      <div className="mb-6 flex gap-2 border-b border-slate-200">
        <button
          type="button"
          onClick={() => setActiveTab('schedules')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'schedules'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Assigned Trips & Passenger Lists ({schedules.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('buses')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            activeTab === 'buses'
              ? 'border-blue-600 text-blue-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          Assigned Buses ({buses.length})
        </button>
      </div>

      {loading ? (
        <div className="h-48 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : activeTab === 'schedules' ? (
        <div className="space-y-4">
          {schedules.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
              No trips assigned to you yet.
            </div>
          ) : (
            schedules.map((sched) => {
              const bookedCount = sched.totalSeats - sched.availableSeats;
              return (
                <div
                  key={sched._id}
                  className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-0.5 text-xs font-bold text-blue-700">
                        {sched.bus?.busNumber}
                      </span>
                      <StatusBadge status={sched.tripStatus} />
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">
                      {sched.route?.source} → {sched.route?.destination}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Date: {sched.journeyDate} • {sched.departureTime} - {sched.arrivalTime} •{' '}
                      Booked Seats: <strong>{bookedCount}</strong> / {sched.totalSeats}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <div>
                      <label className="mr-2 text-xs font-semibold text-slate-500">
                        Trip Status:
                      </label>
                      <select
                        value={sched.tripStatus}
                        onChange={(e) => handleTripStatusChange(sched._id, e.target.value)}
                        className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
                      >
                        <option value="Scheduled">Scheduled</option>
                        <option value="Boarding">Boarding</option>
                        <option value="In Transit">In Transit</option>
                        <option value="Completed">Completed</option>
                        <option value="Delayed">Delayed</option>
                        <option value="Cancelled">Cancelled</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleViewPassengers(sched._id)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                    >
                      <Users className="h-4 w-4" />
                      Passengers & Bookings ({bookedCount})
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {buses.map((bus) => (
            <div key={bus._id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <span className="rounded bg-blue-50 px-2 py-0.5 text-xs font-bold text-blue-700">
                    {bus.busNumber}
                  </span>
                  <h3 className="mt-2 text-lg font-bold text-slate-900">{bus.busName}</h3>
                  <p className="text-xs text-slate-500">
                    {bus.busType} • {bus.totalSeats} Seats
                  </p>
                </div>
                <StatusBadge status={bus.status} />
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {(bus.amenities || []).map((item) => (
                  <span
                    key={item}
                    className="rounded-md bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                  >
                    {item}
                  </span>
                ))}
              </div>

              {bus.notes && (
                <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600">
                  Notes: {bus.notes}
                </p>
              )}

              <button
                type="button"
                onClick={() => openBusEditor(bus)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Edit3 className="h-3.5 w-3.5" />
                Manage Bus Details
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Edit Bus Details Modal */}
      {editingBus && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                Manage {editingBus.busName} ({editingBus.busNumber})
              </h3>
              <button
                type="button"
                onClick={() => setEditingBus(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveBusDetails} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Bus Status</label>
                <select
                  value={busForm.status}
                  onChange={(e) => setBusForm({ ...busForm, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Active">Active</option>
                  <option value="Maintenance">Maintenance</option>
                  <option value="Inactive">Inactive</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Amenities (comma-separated)
                </label>
                <input
                  type="text"
                  value={busForm.amenities}
                  onChange={(e) => setBusForm({ ...busForm, amenities: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">
                  Driver Inspection / Condition Notes
                </label>
                <textarea
                  rows="3"
                  value={busForm.notes}
                  onChange={(e) => setBusForm({ ...busForm, notes: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingBus(null)}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  Save Details
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Passenger Manifest Modal */}
      {passengerModalData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[85vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">Passenger Manifest</h3>
                <p className="text-xs text-slate-500">
                  {passengerModalData.schedule?.route?.source} →{' '}
                  {passengerModalData.schedule?.route?.destination} •{' '}
                  {passengerModalData.schedule?.journeyDate} ({passengerModalData.schedule?.departureTime})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPassengerModalData(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {passengerModalData.bookings?.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-500">
                No passengers booked for this schedule yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2">Booking ID</th>
                      <th className="px-3 py-2">Passengers & Seats</th>
                      <th className="px-3 py-2">Contact</th>
                      <th className="px-3 py-2">Booking</th>
                      <th className="px-3 py-2">Payment</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {passengerModalData.bookings.map((b) => (
                      <tr key={b._id}>
                        <td className="px-3 py-2.5 font-mono text-xs font-bold">{b.bookingId}</td>
                        <td className="px-3 py-2.5 text-xs">
                          {(b.passengers || []).map((p, idx) => (
                            <div key={idx}>
                              <span className="font-bold text-blue-700">{p.seatNumber}:</span> {p.name} ({p.age}, {p.gender})
                            </div>
                          ))}
                        </td>
                        <td className="px-3 py-2.5 text-xs text-slate-600">
                          <div>{b.contactPhone}</div>
                          <div className="text-slate-400">{b.contactEmail}</div>
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={b.bookingStatus} />
                        </td>
                        <td className="px-3 py-2.5">
                          <StatusBadge status={b.paymentStatus} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default DriverDashboard;

