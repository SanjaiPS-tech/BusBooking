import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Bus, Menu, X, LogOut, UserCircle, Shield, Compass } from 'lucide-react';

function Navbar({ user, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogoutClick = () => {
    setMenuOpen(false);
    onLogout();
    navigate('/login');
  };

  const getDashboardPath = () => {
    if (!user) return '/login';
    if (user.role === 'admin') return '/admin/dashboard';
    if (user.role === 'driver') return '/driver/dashboard';
    return '/passenger/dashboard';
  };

  return (
    <nav className="no-print sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-600 text-white shadow-sm">
              <Bus className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">BusBooking</span>
              <span className="block text-[11px] font-medium text-slate-500">Smart Transit Platform</span>
            </div>
          </Link>

          <div className="hidden items-center gap-6 md:flex">
            <Link to="/" className="text-sm font-medium text-slate-600 transition hover:text-blue-600">
              Search Buses
            </Link>

            {!user && (
              <>
                <Link
                  to="/login/passenger"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
                >
                  Passenger Login
                </Link>
                <Link
                  to="/login/driver"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
                >
                  Driver Login
                </Link>
                <Link
                  to="/login/admin"
                  className="text-sm font-medium text-slate-600 transition hover:text-blue-600"
                >
                  Admin Login
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
                >
                  Register
                </Link>
              </>
            )}

            {user && (
              <div className="flex items-center gap-4">
                <Link
                  to={getDashboardPath()}
                  className="flex items-center gap-1.5 rounded-lg bg-blue-50 px-3.5 py-2 text-sm font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  {user.role === 'admin' && <Shield className="h-4 w-4" />}
                  {user.role === 'driver' && <Compass className="h-4 w-4" />}
                  {user.role === 'passenger' && <UserCircle className="h-4 w-4" />}
                  <span>
                    {user.role === 'admin'
                      ? 'Admin Panel'
                      : user.role === 'driver'
                        ? 'Driver Portal'
                        : 'My Bookings'}
                  </span>
                </Link>

                <div className="flex items-center gap-2 border-l border-slate-200 pl-4">
                  <div className="text-right">
                    <p className="text-sm font-semibold text-slate-800">{user.name}</p>
                    <p className="text-xs capitalize text-slate-500">{user.role}</p>
                  </div>
                  <button
                    type="button"
                    onClick={handleLogoutClick}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-red-50 hover:text-red-600 hover:border-red-200"
                  >
                    <LogOut className="h-4 w-4" />
                    Logout
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            aria-label="Toggle Menu"
          >
            {menuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 md:hidden">
          <div className="flex flex-col gap-3">
            <Link
              to="/"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
            >
              Search Buses
            </Link>
            {!user ? (
              <>
                <Link
                  to="/login/passenger"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Passenger Login
                </Link>
                <Link
                  to="/login/driver"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Driver Login
                </Link>
                <Link
                  to="/login/admin"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
                >
                  Admin Login
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-blue-600 px-3 py-2 text-center text-sm font-semibold text-white"
                >
                  Register as Passenger
                </Link>
              </>
            ) : (
              <>
                <Link
                  to={getDashboardPath()}
                  onClick={() => setMenuOpen(false)}
                  className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-semibold text-blue-700"
                >
                  Go to Dashboard ({user.role})
                </Link>
                <button
                  type="button"
                  onClick={handleLogoutClick}
                  className="rounded-lg border border-red-200 px-3 py-2 text-left text-sm font-medium text-red-600"
                >
                  Logout ({user.name})
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </nav>
  );
}

export default Navbar;

