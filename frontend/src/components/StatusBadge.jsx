const STATUS_STYLES = {
  Confirmed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Success: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Valid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Available: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-blue-50 text-blue-700 border-blue-200',
  Scheduled: 'bg-sky-50 text-sky-700 border-sky-200',
  Boarding: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'In Transit': 'bg-purple-50 text-purple-700 border-purple-200',
  'On Trip': 'bg-purple-50 text-purple-700 border-purple-200',
  Pending: 'bg-amber-50 text-amber-700 border-amber-200',
  Delayed: 'bg-amber-50 text-amber-700 border-amber-200',
  Maintenance: 'bg-amber-50 text-amber-700 border-amber-200',
  Used: 'bg-slate-100 text-slate-700 border-slate-200',
  'Off Duty': 'bg-slate-100 text-slate-700 border-slate-200',
  Inactive: 'bg-slate-100 text-slate-700 border-slate-200',
  Refunded: 'bg-violet-50 text-violet-700 border-violet-200',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
  Failed: 'bg-red-50 text-red-700 border-red-200'
};

function StatusBadge({ status }) {
  const style = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${style}`}>
      {status}
    </span>
  );
}

export default StatusBadge;

