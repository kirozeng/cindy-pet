// The local wall clock, nothing else. Late at night the cat tires sooner, in
// the morning it stretches once.
const hour = () => new Date().getHours()
export const late = () => hour() >= 23 || hour() < 5
export const early = () => hour() >= 5 && hour() < 11
export const today = () => new Date().toDateString()
