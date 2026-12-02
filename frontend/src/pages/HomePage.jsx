import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Calendar, Clock, Bus, ArrowRight, Sparkles, Users } from 'lucide-react';
import { apiRequest } from '../api/api';
import StatusBadge from '../components/StatusBadge';

function HomePage({ user }) {
  const navigate = useNavigate();
  const [cities, setCities] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [schedules, setSchedules] = useState([]);
  const [source, setSource] = useState('');
  const [destination, setDestination] = useState('');
  const [journeyDate, setJourneyDate] = useState('');
  const [busType, setBusType] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchInitialData = async () => {
    try {
      setLoading(true);
      setError('');
      const [citiesRes, routesRes, schedulesRes] = await Promise.all([
        apiRequest('/routes/cities'),
        apiRequest('/routes'),
        apiRequest('/schedules')
      ]);
      setCities(citiesRes.allCities || []);
      setRoutes(routesRes.routes || []);
      setSchedules(schedulesRes.schedules || []);
    } catch (err) {
      setError(err.message || 'Unable to load bus schedules');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    try {
      setLoading(true);
      setError('');
      const params = new URLSearchParams();
      if (source.trim()) params.append('source', source.trim());
      if (destination.trim()) params.append('destination', destination.trim());
      if (journeyDate) params.append('date', journeyDate);
      if (busType) params.append('busType', busType);

      const data = await apiRequest(`/schedules?${params.toString()}`);
      setSchedules(data.schedules || []);
    } catch (err) {
      setError(err.message || 'Failed to search buses');
    } finally {
      setLoading(false);
    }
  };

  const handleResetFilters = async () => {
    setSource('');
    setDestination('');
    setJourneyDate('');
    setBusType('');
    try {
      setLoading(true);
      const data = await apiRequest('/schedules');
      setSchedules(data.schedules || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickRoute = async (route) => {
    setSource(route.source);
    setDestination(route.destination);
    try {
      setLoading(true);
      const params = new URLSearchParams({
        source: route.source,
        destination: route.destination
      });
      if (journeyDate) params.append('date', journeyDate);
      const data = await apiRequest(`/schedules?${params.toString()}`);
      setSchedules(data.schedules || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBookClick = (scheduleId) => {
    if (!user) {
      navigate('/login/passenger', { state: { redirectTo: `/book/${scheduleId}` } });
      return;
    }
    navigate(`/book/${scheduleId}`);
  };

  return (
    <div>
      {/* Hero & Search Section */}
      <section className="bg-gradient-to-br from-blue-900 via-blue-800 to-indigo-900 text-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
          <div className="max-w-3xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-blue-700/60 px-3 py-1 text-xs font-semibold text-blue-100 ring-1 ring-blue-400/30">
              <Sparkles className="h-3.5 w-3.5" /> Real-time Seat Selection & Instant E-Tickets
            </span>
            <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl lg:text-5xl">
              Book Intercity Bus Tickets Effortlessly
            </h1>
            <p className="mt-3 text-base text-blue-100 sm:text-lg">
              Search verified routes, choose your exact seat, pay securely in SandboxPay mode, and download your boarding pass immediately.
            </p>
          </div>

          <form
            onSubmit={handleSearch}
            className="mt-8 grid gap-4 rounded-2xl bg-white p-4 text-slate-900 shadow-xl sm:p-6 md:grid-cols-2 lg:grid-cols-5"
          >
            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                From (Source)
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  list="city-options"
                  value={source}
                  onChange={(e) => setSource(e.target.value)}
                  placeholder="e.g. New York"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                To (Destination)
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  list="city-options"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                  placeholder="e.g. Boston"
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Journey Date
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input
                  type="date"
                  value={journeyDate}
                  onChange={(e) => setJourneyDate(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 py-2.5 pl-9 pr-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-slate-500">
                Bus Type
              </label>
              <select
                value={busType}
                onChange={(e) => setBusType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 py-2.5 px-3 text-sm focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-200"
              >
                <option value="">All Coach Types</option>
                <option value="AC Sleeper">AC Sleeper</option>
                <option value="Luxury Volvo">Luxury Volvo</option>
                <option value="AC Seater">AC Seater</option>
                <option value="Non-AC Seater">Non-AC Seater</option>
                <option value="Mini Bus">Mini Bus</option>
              </select>
            </div>

            <div className="flex items-end gap-2">
              <button
                type="submit"
                className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                <Search className="h-4 w-4" />
                Search Buses
              </button>
              <button
                type="button"
                onClick={handleResetFilters}
                className="rounded-xl border border-slate-300 px-3 py-2.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
              >
                Reset
              </button>
            </div>

            <datalist id="city-options">
              {cities.map((city) => (
                <option key={city} value={city} />
              ))}
            </datalist>
          </form>

          {routes.length > 0 && (
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-200">
                Popular Routes:
              </span>
              {routes.slice(0, 4).map((route) => (
                <button
                  key={route._id}
                  type="button"
                  onClick={() => handleQuickRoute(route)}
                  className="inline-flex items-center gap-1 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white transition hover:bg-white/20"
                >
                  {route.source} <ArrowRight className="h-3 w-3" /> {route.destination}
                </button>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Results Section */}
      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Available Bus Schedules</h2>
            <p className="text-sm text-slate-500">
              {loading
                ? 'Searching schedules...'
                : `Showing ${schedules.length} available trip${schedules.length === 1 ? '' : 's'}`}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid gap-4 md:grid-cols-2">
            {[1, 2, 3, 4].map((item) => (
              <div key={item} className="h-44 animate-pulse rounded-2xl border border-slate-200 bg-white p-6" />
            ))}
          </div>
        ) : schedules.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Bus className="mx-auto h-12 w-12 text-slate-300" />
            <h3 className="mt-3 text-lg font-bold text-slate-900">No Buses Found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try clearing your filters or selecting a different journey date.
            </p>
            <button
              type="button"
              onClick={handleResetFilters}
              className="mt-4 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              Show All Available Schedules
            </button>
          </div>
        ) : (
          <div className="grid gap-5">
            {schedules.map((sched) => {
              const isSoldOut = sched.availableSeats <= 0;
              return (
                <div
                  key={sched._id}
                  className="flex flex-col justify-between gap-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-blue-300 hover:shadow-md lg:flex-row lg:items-center"
                >
                  <div className="space-y-3 lg:w-1/3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-xs font-bold text-blue-700">
                        {sched.bus?.busNumber}
                      </span>
                      <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700">
                        {sched.bus?.busType}
                      </span>
                      <StatusBadge status={sched.tripStatus} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-slate-900">{sched.bus?.busName}</h3>
                      <p className="text-sm text-slate-500">{sched.route?.routeName}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {(sched.bus?.amenities || []).map((amenity) => (
                        <span
                          key={amenity}
                          className="rounded-md bg-slate-50 px-2 py-0.5 text-xs text-slate-600 ring-1 ring-slate-200"
                        >
                          {amenity}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-1 flex-wrap items-center justify-between gap-4 border-y border-slate-100 py-4 lg:border-x lg:border-y-0 lg:px-6 lg:py-0">
                    <div>
                      <p className="text-xl font-extrabold text-slate-900">{sched.departureTime}</p>
                      <p className="text-sm font-semibold text-slate-700">{sched.route?.source}</p>
                      <p className="text-xs text-slate-400">{sched.journeyDate}</p>
                    </div>

                    <div className="flex flex-col items-center px-2 text-center">
                      <span className="flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Clock className="h-3.5 w-3.5" /> {sched.route?.duration}
                      </span>
                      <div className="my-1.5 flex items-center gap-1 text-slate-300">
                        <span className="h-2 w-2 rounded-full bg-blue-500" />
                        <span className="h-0.5 w-16 bg-slate-300" />
                        <span className="h-2 w-2 rounded-full bg-indigo-500" />
                      </div>
                      <span className="text-[11px] text-slate-400">{sched.route?.distanceKm} km</span>
                    </div>

                    <div className="text-right">
                      <p className="text-xl font-extrabold text-slate-900">{sched.arrivalTime}</p>
                      <p className="text-sm font-semibold text-slate-700">{sched.route?.destination}</p>
                      <p className="text-xs text-slate-400">
                        {sched.driver?.user?.name ? `Driver: ${sched.driver.user.name}` : 'Assigned Driver'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 lg:w-52 lg:flex-col lg:items-end">
                    <div className="lg:text-right">
                      <p className="text-2xl font-extrabold text-blue-700">${sched.fare}</p>
                      <p className="flex items-center gap-1 text-xs font-semibold text-slate-500 lg:justify-end">
                        <Users className="h-3.5 w-3.5 text-emerald-600" />
                        {sched.availableSeats} of {sched.totalSeats} seats left
                      </p>
                    </div>

                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => handleBookClick(sched._id)}
                      className={`rounded-xl px-5 py-2.5 text-sm font-semibold shadow-sm transition ${
                        isSoldOut
                          ? 'cursor-not-allowed bg-slate-200 text-slate-500'
                          : 'bg-blue-600 text-white hover:bg-blue-700'
                      }`}
                    >
                      {isSoldOut ? 'Sold Out' : 'Select Seats'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

export default HomePage;

