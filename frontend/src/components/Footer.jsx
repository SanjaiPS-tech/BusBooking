import { Bus } from 'lucide-react';

function Footer() {
  return (
    <footer className="no-print mt-auto border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:px-6 lg:px-8">
        <div className="flex items-center gap-2 font-medium text-slate-700">
          <Bus className="h-4 w-4 text-blue-600" />
          <span>BusBooking System</span>
        </div>
        <p>MongoDB + Express + React + Tailwind CSS | Sandbox Payment Enabled</p>
      </div>
    </footer>
  );
}

export default Footer;

