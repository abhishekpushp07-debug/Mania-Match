// Tickets are local collectibles. Only the engine awards points and stars.
export function tally(ticket, before, events) {
  let hits = 0, first = -1;
  if (events.some(event => event.type === 'power')) ticket.powers++;
  for (const event of events) {
    if (['merge', 'blast', 'pair'].includes(event.type)) {
      if (!hits) first = before[event.indices[0]].group;
      hits++;
    }
    before = event.cells;
  }
  ticket.turns++;
  if (ticket.turns === 1) ticket.first = first;
  ticket.run = hits ? ticket.run + 1 : 0;
  ticket.best = Math.max(ticket.run, ticket.best);
  ticket.chain = Math.max(hits, ticket.chain);
}

export function newTicket() {
  return { turns:0, powers:0, run:0, best:0, chain:0, first:-1 };
}

// Only set challenges that the reference route actually achieved on this deal.
export function mission(level, route) {
  const [, moves, best, chain, first, powers] = route;
  const step = (level - 1) % 10;
  const slack = level < 21 ? 4 : level < 201 ? 3 : 2;
  if (step === 9) return { type:'finale', goal:moves + Math.floor(slack / 2) };
  if ([0, 5].includes(step) && powers) return { type:'power', goal:level >= 51 ? Math.min(powers,2) : 1 };
  if ([1, 6].includes(step) && first >= 0) return { type:'first', goal:first };
  if ([3, 7].includes(step) && chain >= 2) return { type:'chain', goal:Math.min(chain, level > 50 ? 3 : 2) };
  if (step !== 4 && best >= 2) return { type:'run', goal:Math.min(best, level > 50 ? 4 : level > 10 ? 3 : 2) };
  return { type:'par', goal:moves + slack };
}

export function onTarget({type, goal}, record) {
  if (type === 'power') return record.powers >= goal;
  if (type === 'first') return record.first === goal;
  if (type === 'chain') return record.chain >= goal;
  if (type === 'run') return record.best >= goal;
  return record.turns <= goal;
}
