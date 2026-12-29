export function seatStatus(registeredCount: number, capacity: number | null | undefined) {
  const percent =
    capacity && capacity > 0 ? Math.min(100, Math.floor((100 * registeredCount) / capacity)) : 0;
  if (percent >= 100) return { percent, level: 'full', label: 'Full' } as const;
  if (percent >= 80) return { percent, level: 'almost', label: 'Almost full' } as const;
  return { percent, level: 'open', label: '' } as const;
}
