import Attendance from './models/Attendance.js';

// en-CA formats dates as YYYY-MM-DD
export const colomboDate = (date = new Date()) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Colombo' }).format(date);

// Group one month of sessions by day; open sessions are not counted in totals
export async function monthReport(employee, month) {
  const sessions = await Attendance.find({ employee, workDate: { $regex: `^${month}-` } }).sort({ checkIn: 1 });
  const days = {};
  let totalMs = 0;
  for (const s of sessions) {
    const ms = s.checkOut ? s.checkOut - s.checkIn : 0;
    const day = (days[s.workDate] ??= { date: s.workDate, sessions: [], ms: 0 });
    day.sessions.push({ checkIn: s.checkIn, checkOut: s.checkOut });
    day.ms += ms;
    totalMs += ms;
  }
  const hours = (ms) => Math.round(ms / 36000) / 100;
  return {
    month,
    days: Object.values(days).map(({ ms, ...d }) => ({ ...d, totalHours: hours(ms) })),
    totalHours: hours(totalMs),
  };
}
