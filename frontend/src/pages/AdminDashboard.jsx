import { useState, useEffect } from 'react';
import {
  Users,
  Compass,
  Bus,
  Map,
  Calendar,
  BookOpen,
  Ticket,
  CreditCard,
  LayoutDashboard,
  Plus,
  Pencil,
  Trash2,
  X,
  RefreshCw
} from 'lucide-react';
import { apiRequest } from '../api/api';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import TicketModal from '../components/TicketModal';

const ADMIN_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'passengers', label: 'Passengers', icon: Users },
  { id: 'drivers', label: 'Drivers', icon: Compass },
  { id: 'buses', label: 'Buses', icon: Bus },
  { id: 'routes', label: 'Routes', icon: Map },
  { id: 'schedules', label: 'Schedules', icon: Calendar },
  { id: 'bookings', label: 'Bookings', icon: BookOpen },
  { id: 'tickets', label: 'Tickets', icon: Ticket },
  { id: 'payments', label: 'Payments', icon: CreditCard }
];

function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [stats, setStats] = useState({});
  const [recentBookings, setRecentBookings] = useState([]);
  const [passengers, setPassengers] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [payments, setPayments] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  // Modal state for Create/Edit
  const [modalType, setModalType] = useState(null); // 'passenger' | 'driver' | 'bus' | 'route' | 'schedule'
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});
  const [selectedTicket, setSelectedTicket] = useState(null);

  const loadAllAdminData = async () => {
    try {
      setLoading(true);
      setError('');
      const [
        statsRes,
        usersRes,
        driversRes,
        busesRes,
        routesRes,
        schedulesRes,
        bookingsRes,
        ticketsRes,
        paymentsRes
      ] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/users?role=passenger'),
        apiRequest('/admin/drivers'),
        apiRequest('/buses'),
        apiRequest('/routes'),
        apiRequest('/schedules?includeCancelled=true'),
        apiRequest('/bookings'),
        apiRequest('/tickets'),
        apiRequest('/payments')
      ]);

      setStats(statsRes.stats || {});
      setRecentBookings(statsRes.recentBookings || []);
      setPassengers(usersRes.users || []);
      setDrivers(driversRes.drivers || []);
      setBuses(busesRes.buses || []);
      setRoutes(routesRes.routes || []);
      setSchedules(schedulesRes.schedules || []);
      setBookings(bookingsRes.bookings || []);
      setTickets(ticketsRes.tickets || []);
      setPayments(paymentsRes.payments || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const openModal = (type, item = null) => {
    setModalType(type);
    setEditingItem(item);
    setError('');
    setMessage('');

    if (type === 'passenger') {
      setFormData(
        item
          ? { name: item.name, email: item.email, phone: item.phone, isActive: item.isActive, password: '' }
          : { name: '', email: '', phone: '', password: 'password123', isActive: true }
      );
    } else if (type === 'driver') {
      setFormData(
        item
          ? {
              name: item.user?.name || '',
              phone: item.user?.phone || '',
              licenseNumber: item.licenseNumber,
              licenseExpiry: item.licenseExpiry,
              experienceYears: item.experienceYears,
              address: item.address || '',
              status: item.status,
              assignedBus: item.assignedBus?._id || ''
            }
          : {
              name: '',
              email: '',
              password: 'password123',
              phone: '',
              licenseNumber: '',
              licenseExpiry: '2029-12-31',
              experienceYears: 2,
              address: '',
              status: 'Available',
              assignedBus: ''
            }
      );
    } else if (type === 'bus') {
      setFormData(
        item
          ? {
              busNumber: item.busNumber,
              busName: item.busName,
              busType: item.busType,
              totalSeats: item.totalSeats,
              amenities: (item.amenities || []).join(', '),
              driver: item.driver?._id || '',
              status: item.status
            }
          : {
              busNumber: '',
              busName: '',
              busType: 'AC Seater',
              totalSeats: 32,
              amenities: 'WiFi, AC, Charging Port',
              driver: '',
              status: 'Active'
            }
      );
    } else if (type === 'route') {
      setFormData(
        item
          ? {
              routeName: item.routeName,
              source: item.source,
              destination: item.destination,
              distanceKm: item.distanceKm,
              duration: item.duration,
              stops: (item.stops || []).join(', '),
              baseFare: item.baseFare
            }
          : {
              routeName: '',
              source: '',
              destination: '',
              distanceKm: 200,
              duration: '3h 30m',
              stops: '',
              baseFare: 40
            }
      );
    } else if (type === 'schedule') {
      const todayStr = new Date().toISOString().slice(0, 10);
      setFormData(
        item
          ? {
              bus: item.bus?._id || '',
              route: item.route?._id || '',
              driver: item.driver?._id || '',
              journeyDate: item.journeyDate,
              departureTime: item.departureTime,
              arrivalTime: item.arrivalTime,
              fare: item.fare,
              tripStatus: item.tripStatus
            }
          : {
              bus: buses[0]?._id || '',
              route: routes[0]?._id || '',
              driver: drivers[0]?._id || '',
              journeyDate: todayStr,
              departureTime: '09:00',
              arrivalTime: '13:30',
              fare: routes[0]?.baseFare || 45,
              tripStatus: 'Scheduled'
            }
      );
    }
  };

  const closeModal = () => {
    setModalType(null);
    setEditingItem(null);
    setFormData({});
  };

  const handleSaveModal = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');

    const endpointMap = {
      passenger: '/admin/users',
      driver: '/admin/drivers',
      bus: '/buses',
      route: '/routes',
      schedule: '/schedules'
    };

    try {
      const base = endpointMap[modalType];
      const payload = { ...formData };
      if (modalType === 'passenger' && editingItem && !payload.password) {
        delete payload.password;
      }

      if (editingItem) {
        await apiRequest(`${base}/${editingItem._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
        setMessage(`${modalType.charAt(0).toUpperCase() + modalType.slice(1)} updated successfully.`);
      } else {
        await apiRequest(base, {
          method: 'POST',
          body: JSON.stringify(payload)
        });
        setMessage(`${modalType.charAt(0).toUpperCase() + modalType.slice(1)} created successfully.`);
      }

      closeModal();
      await loadAllAdminData();
    } catch (err) {
      setError(err.message || 'Operation failed');
    }
  };

  const handleDeleteRecord = async (endpoint, id, label) => {
    if (!window.confirm(`Delete this ${label}? This action cannot be undone.`)) return;
    try {
      setError('');
      setMessage('');
      await apiRequest(`${endpoint}/${id}`, { method: 'DELETE' });
      setMessage(`${label} deleted successfully.`);
      await loadAllAdminData();
    } catch (err) {
      setError(err.message || `Failed to delete ${label}`);
    }
  };

  const handleCancelBooking = async (bookingId) => {
    if (!window.confirm('Cancel this booking, release seats, and refund payment if paid?')) return;
    try {
      setError('');
      const res = await apiRequest(`/bookings/${bookingId}/cancel`, {
        method: 'PUT',
        body: JSON.stringify({ reason: 'Cancelled by Admin' })
      });
      setMessage(res.message);
      await loadAllAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleTicketStatusChange = async (ticketId, status) => {
    try {
      setError('');
      await apiRequest(`/tickets/${ticketId}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status })
      });
      setMessage(`Ticket status updated to ${status}.`);
      await loadAllAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRefundPayment = async (paymentId) => {
    if (!window.confirm('Issue SandboxPay refund for this transaction?')) return;
    try {
      setError('');
      await apiRequest(`/payments/${paymentId}/refund`, { method: 'PUT' });
      setMessage('Payment refunded successfully.');
      await loadAllAdminData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">Admin Control Center</h1>
          <p className="text-sm text-slate-500">
            Complete CRUD management for users, fleet, routes, schedules, bookings, tickets & payments.
          </p>
        </div>
        <button
          type="button"
          onClick={loadAllAdminData}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh Data
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          {error}
        </div>
      )}
      {message && (
        <div className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700">
          {message}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="mb-6 flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-2 shadow-sm">
        {ADMIN_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                active ? 'bg-blue-600 text-white shadow-sm' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />
      ) : (
        <>
          {/* OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-8">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard title="Passengers" value={stats.totalPassengers || 0} icon={Users} colorClass="bg-blue-50 text-blue-600" />
                <StatCard title="Drivers" value={stats.totalDrivers || 0} icon={Compass} colorClass="bg-indigo-50 text-indigo-600" />
                <StatCard title="Buses" value={stats.totalBuses || 0} icon={Bus} colorClass="bg-sky-50 text-sky-600" />
                <StatCard title="Routes" value={stats.totalRoutes || 0} icon={Map} colorClass="bg-violet-50 text-violet-600" />
                <StatCard title="Schedules" value={stats.totalSchedules || 0} icon={Calendar} colorClass="bg-amber-50 text-amber-600" />
                <StatCard title="Confirmed Bookings" value={`${stats.confirmedBookings || 0} / ${stats.totalBookings || 0}`} icon={BookOpen} colorClass="bg-emerald-50 text-emerald-600" />
                <StatCard title="Tickets Issued" value={stats.totalTickets || 0} icon={Ticket} colorClass="bg-teal-50 text-teal-600" />
                <StatCard title="Total Revenue" value={`$${stats.totalRevenue || 0}`} icon={CreditCard} colorClass="bg-emerald-50 text-emerald-700" />
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="mb-4 text-lg font-bold text-slate-900">Recent Bookings</h2>
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                    <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                      <tr>
                        <th className="px-4 py-3">Booking ID</th>
                        <th className="px-4 py-3">Passenger</th>
                        <th className="px-4 py-3">Route</th>
                        <th className="px-4 py-3">Seats</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {recentBookings.map((b) => (
                        <tr key={b._id}>
                          <td className="px-4 py-3 font-mono text-xs font-bold">{b.bookingId}</td>
                          <td className="px-4 py-3 text-xs">{b.user?.name || b.contactName}</td>
                          <td className="px-4 py-3 text-xs">
                            {b.route?.source} → {b.route?.destination}
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold">{(b.seatNumbers || []).join(', ')}</td>
                          <td className="px-4 py-3 font-semibold">${b.totalAmount}</td>
                          <td className="px-4 py-3">
                            <StatusBadge status={b.bookingStatus} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PASSENGERS */}
          {activeTab === 'passengers' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Manage Passengers ({passengers.length})</h2>
                <button
                  type="button"
                  onClick={() => openModal('passenger')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" /> Add Passenger
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Name</th>
                      <th className="px-4 py-3">Email</th>
                      <th className="px-4 py-3">Phone</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {passengers.map((p) => (
                      <tr key={p._id}>
                        <td className="px-4 py-3 font-semibold text-slate-900">{p.name}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{p.email}</td>
                        <td className="px-4 py-3 text-xs text-slate-600">{p.phone}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={p.isActive ? 'Active' : 'Inactive'} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openModal('passenger', p)}
                            className="mr-2 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord('/admin/users', p._id, 'passenger')}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* DRIVERS */}
          {activeTab === 'drivers' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Manage Drivers ({drivers.length})</h2>
                <button
                  type="button"
                  onClick={() => openModal('driver')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" /> Add Driver
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Driver</th>
                      <th className="px-4 py-3">License</th>
                      <th className="px-4 py-3">Assigned Bus</th>
                      <th className="px-4 py-3">Experience</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {drivers.map((d) => (
                      <tr key={d._id}>
                        <td className="px-4 py-3">
                          <p className="font-semibold text-slate-900">{d.user?.name}</p>
                          <p className="text-xs text-slate-500">{d.user?.email}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-mono font-semibold">{d.licenseNumber}</p>
                          <p className="text-slate-400">Exp: {d.licenseExpiry}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {d.assignedBus ? `${d.assignedBus.busNumber} (${d.assignedBus.busName})` : 'Unassigned'}
                        </td>
                        <td className="px-4 py-3 text-xs">{d.experienceYears} yrs</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={d.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openModal('driver', d)}
                            className="mr-2 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord('/admin/drivers', d._id, 'driver')}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BUSES */}
          {activeTab === 'buses' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Manage Buses ({buses.length})</h2>
                <button
                  type="button"
                  onClick={() => openModal('bus')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" /> Add Bus
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Bus</th>
                      <th className="px-4 py-3">Type</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Driver</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {buses.map((bus) => (
                      <tr key={bus._id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">{bus.busNumber}</p>
                          <p className="text-xs text-slate-500">{bus.busName}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">{bus.busType}</td>
                        <td className="px-4 py-3 text-xs font-semibold">{bus.totalSeats}</td>
                        <td className="px-4 py-3 text-xs">{bus.driver?.user?.name || 'Unassigned'}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={bus.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openModal('bus', bus)}
                            className="mr-2 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord('/buses', bus._id, 'bus')}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ROUTES */}
          {activeTab === 'routes' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Manage Routes ({routes.length})</h2>
                <button
                  type="button"
                  onClick={() => openModal('route')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" /> Add Route
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Distance</th>
                      <th className="px-4 py-3">Duration</th>
                      <th className="px-4 py-3">Base Fare</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {routes.map((r) => (
                      <tr key={r._id}>
                        <td className="px-4 py-3">
                          <p className="font-bold text-slate-900">
                            {r.source} → {r.destination}
                          </p>
                          <p className="text-xs text-slate-500">{r.routeName}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">{r.distanceKm} km</td>
                        <td className="px-4 py-3 text-xs">{r.duration}</td>
                        <td className="px-4 py-3 font-semibold text-blue-700">${r.baseFare}</td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openModal('route', r)}
                            className="mr-2 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord('/routes', r._id, 'route')}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SCHEDULES */}
          {activeTab === 'schedules' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">Manage Schedules ({schedules.length})</h2>
                <button
                  type="button"
                  onClick={() => openModal('schedule')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4" /> Add Schedule
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Route</th>
                      <th className="px-4 py-3">Bus</th>
                      <th className="px-4 py-3">Date & Time</th>
                      <th className="px-4 py-3">Fare</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {schedules.map((s) => (
                      <tr key={s._id}>
                        <td className="px-4 py-3 text-xs font-bold text-slate-900">
                          {s.route?.source} → {s.route?.destination}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {s.bus?.busNumber} ({s.bus?.busName})
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <div>{s.journeyDate}</div>
                          <div className="text-slate-500">
                            {s.departureTime} - {s.arrivalTime}
                          </div>
                        </td>
                        <td className="px-4 py-3 font-semibold">${s.fare}</td>
                        <td className="px-4 py-3 text-xs">
                          {s.availableSeats} / {s.totalSeats}
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={s.tripStatus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => openModal('schedule', s)}
                            className="mr-2 rounded-lg p-1.5 text-slate-600 hover:bg-slate-100"
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteRecord('/schedules', s._id, 'schedule')}
                            className="rounded-lg p-1.5 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* BOOKINGS */}
          {activeTab === 'bookings' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-900">All Bookings ({bookings.length})</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Booking ID</th>
                      <th className="px-4 py-3">Passenger</th>
                      <th className="px-4 py-3">Route & Date</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Booking</th>
                      <th className="px-4 py-3">Payment</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {bookings.map((b) => (
                      <tr key={b._id}>
                        <td className="px-4 py-3 font-mono text-xs font-bold">{b.bookingId}</td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-semibold">{b.user?.name || b.contactName}</p>
                          <p className="text-slate-400">{b.contactEmail}</p>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          <p className="font-semibold">
                            {b.route?.source} → {b.route?.destination}
                          </p>
                          <p className="text-slate-400">{b.journeyDate}</p>
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">{(b.seatNumbers || []).join(', ')}</td>
                        <td className="px-4 py-3 font-semibold">${b.totalAmount}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.bookingStatus} />
                        </td>
                        <td className="px-4 py-3">
                          <StatusBadge status={b.paymentStatus} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {b.bookingStatus !== 'Cancelled' && (
                            <button
                              type="button"
                              onClick={() => handleCancelBooking(b._id)}
                              className="rounded-lg border border-red-200 px-2.5 py-1 text-xs font-semibold text-red-600 hover:bg-red-50"
                            >
                              Cancel
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* TICKETS */}
          {activeTab === 'tickets' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-900">All Tickets ({tickets.length})</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Ticket #</th>
                      <th className="px-4 py-3">Passenger</th>
                      <th className="px-4 py-3">Route & Date</th>
                      <th className="px-4 py-3">Seats</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tickets.map((t) => (
                      <tr key={t._id}>
                        <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700">
                          {t.ticketNumber}
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">{t.passengerName}</td>
                        <td className="px-4 py-3 text-xs">
                          {t.source} → {t.destination} ({t.journeyDate})
                        </td>
                        <td className="px-4 py-3 text-xs font-semibold">{(t.seatNumbers || []).join(', ')}</td>
                        <td className="px-4 py-3">
                          <select
                            value={t.status}
                            onChange={(e) => handleTicketStatusChange(t._id, e.target.value)}
                            className="rounded-lg border border-slate-300 px-2 py-1 text-xs font-semibold"
                          >
                            <option value="Valid">Valid</option>
                            <option value="Used">Used</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => setSelectedTicket(t)}
                            className="rounded-lg bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* PAYMENTS */}
          {activeTab === 'payments' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-lg font-bold text-slate-900">All Payments ({payments.length})</h2>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-slate-200 text-left text-sm">
                  <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3">Transaction ID</th>
                      <th className="px-4 py-3">User</th>
                      <th className="px-4 py-3">Booking ID</th>
                      <th className="px-4 py-3">Method</th>
                      <th className="px-4 py-3">Amount</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {payments.map((p) => (
                      <tr key={p._id}>
                        <td className="px-4 py-3 font-mono text-xs font-bold">{p.transactionId}</td>
                        <td className="px-4 py-3 text-xs">{p.user?.name || 'N/A'}</td>
                        <td className="px-4 py-3 font-mono text-xs">{p.booking?.bookingId || 'N/A'}</td>
                        <td className="px-4 py-3 text-xs">{p.paymentMethod}</td>
                        <td className="px-4 py-3 font-semibold">${p.amount}</td>
                        <td className="px-4 py-3">
                          <StatusBadge status={p.status} />
                        </td>
                        <td className="px-4 py-3 text-right">
                          {p.status === 'Success' && (
                            <button
                              type="button"
                              onClick={() => handleRefundPayment(p._id)}
                              className="rounded-lg border border-violet-200 px-2.5 py-1 text-xs font-semibold text-violet-700 hover:bg-violet-50"
                            >
                              Refund
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}

      {/* CREATE / EDIT MODAL */}
      {modalType && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-lg font-bold capitalize text-slate-900">
                {editingItem ? `Edit ${modalType}` : `Add New ${modalType}`}
              </h3>
              <button
                type="button"
                onClick={closeModal}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-4">
              {modalType === 'passenger' && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="Full Name"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="email"
                    required
                    placeholder="Email Address"
                    value={formData.email || ''}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <input
                    type="password"
                    required={!editingItem}
                    placeholder={editingItem ? 'New Password (optional)' : 'Password'}
                    value={formData.password || ''}
                    onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <label className="flex items-center gap-2 text-sm font-medium text-slate-700">
                    <input
                      type="checkbox"
                      checked={Boolean(formData.isActive)}
                      onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })}
                    />
                    Active Account
                  </label>
                </>
              )}

              {modalType === 'driver' && (
                <>
                  <input
                    type="text"
                    required
                    placeholder="Driver Full Name"
                    value={formData.name || ''}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  {!editingItem && (
                    <>
                      <input
                        type="email"
                        required
                        placeholder="Driver Email"
                        value={formData.email || ''}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                      <input
                        type="password"
                        required
                        placeholder="Password"
                        value={formData.password || ''}
                        onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                        className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                      />
                    </>
                  )}
                  <input
                    type="tel"
                    required
                    placeholder="Phone Number"
                    value={formData.phone || ''}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="License Number"
                      value={formData.licenseNumber || ''}
                      onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="date"
                      required
                      value={formData.licenseExpiry || ''}
                      onChange={(e) => setFormData({ ...formData, licenseExpiry: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min="0"
                      placeholder="Experience (yrs)"
                      value={formData.experienceYears || 0}
                      onChange={(e) => setFormData({ ...formData, experienceYears: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                      value={formData.status || 'Available'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="Available">Available</option>
                      <option value="On Trip">On Trip</option>
                      <option value="Off Duty">Off Duty</option>
                    </select>
                  </div>
                  <select
                    value={formData.assignedBus || ''}
                    onChange={(e) => setFormData({ ...formData, assignedBus: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">No Assigned Bus</option>
                    {buses.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.busNumber} - {b.busName}
                      </option>
                    ))}
                  </select>
                </>
              )}

              {modalType === 'bus' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Bus Number (e.g. BB-505)"
                      value={formData.busNumber || ''}
                      onChange={(e) => setFormData({ ...formData, busNumber: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Bus Name"
                      value={formData.busName || ''}
                      onChange={(e) => setFormData({ ...formData, busName: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={formData.busType || 'AC Seater'}
                      onChange={(e) => setFormData({ ...formData, busType: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="AC Sleeper">AC Sleeper</option>
                      <option value="Luxury Volvo">Luxury Volvo</option>
                      <option value="AC Seater">AC Seater</option>
                      <option value="Non-AC Seater">Non-AC Seater</option>
                      <option value="Mini Bus">Mini Bus</option>
                    </select>
                    <input
                      type="number"
                      min="8"
                      max="60"
                      required
                      placeholder="Total Seats"
                      value={formData.totalSeats || 32}
                      onChange={(e) => setFormData({ ...formData, totalSeats: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Amenities (comma-separated)"
                    value={formData.amenities || ''}
                    onChange={(e) => setFormData({ ...formData, amenities: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <select
                      value={formData.driver || ''}
                      onChange={(e) => setFormData({ ...formData, driver: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="">Unassigned Driver</option>
                      {drivers.map((d) => (
                        <option key={d._id} value={d._id}>
                          {d.user?.name} ({d.licenseNumber})
                        </option>
                      ))}
                    </select>
                    <select
                      value={formData.status || 'Active'}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="Active">Active</option>
                      <option value="Maintenance">Maintenance</option>
                      <option value="Inactive">Inactive</option>
                    </select>
                  </div>
                </>
              )}

              {modalType === 'route' && (
                <>
                  <input
                    type="text"
                    placeholder="Route Name (optional)"
                    value={formData.routeName || ''}
                    onChange={(e) => setFormData({ ...formData, routeName: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      placeholder="Source City"
                      value={formData.source || ''}
                      onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Destination City"
                      value={formData.destination || ''}
                      onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="Distance km"
                      value={formData.distanceKm || ''}
                      onChange={(e) => setFormData({ ...formData, distanceKm: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="text"
                      required
                      placeholder="Duration (e.g. 4h 30m)"
                      value={formData.duration || ''}
                      onChange={(e) => setFormData({ ...formData, duration: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="Base Fare ($)"
                      value={formData.baseFare || ''}
                      onChange={(e) => setFormData({ ...formData, baseFare: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <input
                    type="text"
                    placeholder="Stops (comma-separated)"
                    value={formData.stops || ''}
                    onChange={(e) => setFormData({ ...formData, stops: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </>
              )}

              {modalType === 'schedule' && (
                <>
                  <select
                    required
                    value={formData.route || ''}
                    onChange={(e) => setFormData({ ...formData, route: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Route</option>
                    {routes.map((r) => (
                      <option key={r._id} value={r._id}>
                        {r.source} → {r.destination} (${r.baseFare})
                      </option>
                    ))}
                  </select>
                  <select
                    required
                    value={formData.bus || ''}
                    onChange={(e) => setFormData({ ...formData, bus: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Select Bus</option>
                    {buses.map((b) => (
                      <option key={b._id} value={b._id}>
                        {b.busNumber} - {b.busName} ({b.totalSeats} seats)
                      </option>
                    ))}
                  </select>
                  <select
                    value={formData.driver || ''}
                    onChange={(e) => setFormData({ ...formData, driver: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">Auto / Bus Assigned Driver</option>
                    {drivers.map((d) => (
                      <option key={d._id} value={d._id}>
                        {d.user?.name} ({d.licenseNumber})
                      </option>
                    ))}
                  </select>
                  <div className="grid grid-cols-3 gap-3">
                    <input
                      type="date"
                      required
                      value={formData.journeyDate || ''}
                      onChange={(e) => setFormData({ ...formData, journeyDate: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="time"
                      required
                      value={formData.departureTime || ''}
                      onChange={(e) => setFormData({ ...formData, departureTime: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <input
                      type="time"
                      required
                      value={formData.arrivalTime || ''}
                      onChange={(e) => setFormData({ ...formData, arrivalTime: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="number"
                      min="1"
                      required
                      placeholder="Ticket Fare ($)"
                      value={formData.fare || ''}
                      onChange={(e) => setFormData({ ...formData, fare: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    />
                    <select
                      value={formData.tripStatus || 'Scheduled'}
                      onChange={(e) => setFormData({ ...formData, tripStatus: e.target.value })}
                      className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                    >
                      <option value="Scheduled">Scheduled</option>
                      <option value="Boarding">Boarding</option>
                      <option value="In Transit">In Transit</option>
                      <option value="Completed">Completed</option>
                      <option value="Delayed">Delayed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="rounded-xl border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-xl bg-blue-600 px-5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                >
                  {editingItem ? 'Save Changes' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedTicket && (
        <TicketModal ticket={selectedTicket} onClose={() => setSelectedTicket(null)} />
      )}
    </div>
  );
}

export default AdminDashboard;

