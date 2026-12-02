import { X, Printer, Download, CheckCircle2, Bus, MapPin, Calendar, Clock } from 'lucide-react';
import StatusBadge from './StatusBadge';

function TicketModal({ ticket, onClose }) {
  if (!ticket) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadTicket = () => {
    const content = [
      '============================================',
      '           BUSBOOKING E-TICKET              ',
      '============================================',
      `Ticket Number     : ${ticket.ticketNumber}`,
      `Booking ID        : ${ticket.bookingId}`,
      `Verification Code : ${ticket.verificationCode}`,
      `Status            : ${ticket.status}`,
      '--------------------------------------------',
      `Passenger Name    : ${ticket.passengerName}`,
      `Seats             : ${(ticket.seatNumbers || []).join(', ')}`,
      `Route             : ${ticket.source} -> ${ticket.destination}`,
      `Journey Date      : ${ticket.journeyDate}`,
      `Departure / Arr.  : ${ticket.departureTime} - ${ticket.arrivalTime}`,
      `Bus               : ${ticket.busName} (${ticket.busNumber})`,
      `Total Fare Paid   : $${ticket.totalFare}`,
      '--------------------------------------------',
      `Issued At         : ${new Date(ticket.issuedAt || ticket.createdAt).toLocaleString()}`,
      '============================================',
      'Please present this ticket & ID at boarding.'
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${ticket.ticketNumber}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
      <div className="w-full max-w-xl overflow-hidden rounded-2xl bg-white shadow-2xl">
        <div className="no-print flex items-center justify-between border-b border-slate-200 bg-slate-50 px-6 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <h3 className="text-lg font-bold text-slate-900">Digital Bus Ticket</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6">
          <div className="rounded-2xl border-2 border-dashed border-blue-200 bg-gradient-to-br from-blue-50/60 to-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-blue-100 pb-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                  Ticket Number
                </p>
                <p className="text-xl font-extrabold text-slate-900">{ticket.ticketNumber}</p>
                <p className="text-xs text-slate-500">Booking ID: {ticket.bookingId}</p>
              </div>
              <div className="text-right">
                <StatusBadge status={ticket.status} />
                <p className="mt-2 text-xs font-mono font-semibold text-slate-600">
                  Code: {ticket.verificationCode}
                </p>
              </div>
            </div>

            <div className="my-5 flex items-center justify-between gap-3 rounded-xl bg-white p-4 shadow-sm">
              <div>
                <p className="text-xs text-slate-400">From</p>
                <p className="flex items-center gap-1 text-base font-bold text-slate-900">
                  <MapPin className="h-4 w-4 text-blue-600" />
                  {ticket.source}
                </p>
              </div>
              <div className="flex-1 border-t-2 border-dotted border-slate-300 text-center">
                <span className="inline-block -translate-y-3 bg-white px-2 text-xs font-semibold text-blue-600">
                  {ticket.busNumber}
                </span>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-400">To</p>
                <p className="text-base font-bold text-slate-900">{ticket.destination}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-3">
              <div>
                <p className="text-xs text-slate-500">Passenger</p>
                <p className="font-semibold text-slate-900">{ticket.passengerName}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Seats</p>
                <p className="font-semibold text-blue-700">{(ticket.seatNumbers || []).join(', ')}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Total Fare</p>
                <p className="font-bold text-emerald-700">${ticket.totalFare}</p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Journey Date
                </p>
                <p className="font-semibold text-slate-900">{ticket.journeyDate}</p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" /> Timing
                </p>
                <p className="font-semibold text-slate-900">
                  {ticket.departureTime} - {ticket.arrivalTime}
                </p>
              </div>
              <div>
                <p className="flex items-center gap-1 text-xs text-slate-500">
                  <Bus className="h-3.5 w-3.5" /> Coach
                </p>
                <p className="font-semibold text-slate-900">{ticket.busName}</p>
              </div>
            </div>
          </div>

          <div className="no-print mt-6 flex flex-wrap items-center justify-end gap-3">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Printer className="h-4 w-4" />
              Print / Save PDF
            </button>
            <button
              type="button"
              onClick={handleDownloadTicket}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
            >
              <Download className="h-4 w-4" />
              Download Ticket
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default TicketModal;

