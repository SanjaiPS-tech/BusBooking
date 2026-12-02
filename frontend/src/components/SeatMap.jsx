function SeatMap({ seats, selectedSeats, onToggleSeat, busType }) {
  const isSleeper = busType === 'AC Sleeper';

  const renderSeatButton = (seat) => {
    const isBooked = seat.status !== 'Available';
    const isSelected = selectedSeats.includes(seat.seatNumber);

    let buttonStyle = 'border-slate-300 bg-white text-slate-800 hover:border-blue-500 hover:bg-blue-50';
    if (isBooked) {
      buttonStyle = 'cursor-not-allowed border-slate-200 bg-slate-200 text-slate-400';
    } else if (isSelected) {
      buttonStyle = 'border-blue-600 bg-blue-600 text-white shadow-sm';
    }

    return (
      <button
        key={seat._id || seat.seatNumber}
        type="button"
        disabled={isBooked}
        onClick={() => onToggleSeat(seat.seatNumber)}
        title={`Seat ${seat.seatNumber} (${seat.seatType}) - ${seat.status}`}
        className={`flex flex-col items-center justify-center rounded-lg border text-xs font-semibold transition ${
          isSleeper ? 'h-14 w-16' : 'h-12 w-12'
        } ${buttonStyle}`}
      >
        <span>{seat.seatNumber}</span>
        <span className={`text-[10px] font-normal ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
          {seat.seatType === 'Window' ? 'WIN' : seat.seatType === 'Sleeper' ? 'SLP' : 'AIS'}
        </span>
      </button>
    );
  };

  const renderDeck = (deckName, deckSeats) => {
    const rowsMap = {};
    for (const seat of deckSeats) {
      if (!rowsMap[seat.row]) rowsMap[seat.row] = [];
      rowsMap[seat.row].push(seat);
    }

    const rowNumbers = Object.keys(rowsMap)
      .map(Number)
      .sort((a, b) => a - b);

    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
        <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-2">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
            {deckName} Deck
          </span>
          <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
            Driver Front
          </span>
        </div>

        <div className="flex flex-col gap-3">
          {rowNumbers.map((rowNum) => {
            const rowSeats = rowsMap[rowNum].sort((a, b) => a.column - b.column);
            const leftSeats = isSleeper ? rowSeats.slice(0, 1) : rowSeats.slice(0, 2);
            const rightSeats = isSleeper ? rowSeats.slice(1) : rowSeats.slice(2);

            return (
              <div key={rowNum} className="flex items-center justify-between gap-4">
                <div className="flex gap-2">{leftSeats.map(renderSeatButton)}</div>
                <div className="h-8 w-6 border-x border-dashed border-slate-200" />
                <div className="flex gap-2">{rightSeats.map(renderSeatButton)}</div>
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const lowerSeats = seats.filter((s) => s.deck !== 'Upper');
  const upperSeats = seats.filter((s) => s.deck === 'Upper');

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-600">
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-slate-300 bg-white" />
          <span>Available</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-blue-600 bg-blue-600" />
          <span>Selected</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-4 w-4 rounded border border-slate-200 bg-slate-200" />
          <span>Booked</span>
        </div>
      </div>

      <div className={`grid gap-4 ${upperSeats.length > 0 ? 'md:grid-cols-2' : 'grid-cols-1 max-w-md'}`}>
        {lowerSeats.length > 0 && renderDeck('Lower', lowerSeats)}
        {upperSeats.length > 0 && renderDeck('Upper', upperSeats)}
      </div>
    </div>
  );
}

export default SeatMap;

