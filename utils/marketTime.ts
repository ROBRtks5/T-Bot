/**
 * Checks if the Moscow Exchange is currently open for trading.
 * Timezone is hardcoded to 'Europe/Moscow'.
 *
 * Trading Sessions (MSK):
 * - Morning: 07:00 - 09:50
 * - Main:    10:00 - 18:40
 * - Evening: 19:00 - 23:50
 */
export const isMarketOpen = (): boolean => {
  const now = new Date();
  const moscowTime = new Date(now.toLocaleString('en-US', { timeZone: 'Europe/Moscow' }));

  const dayOfWeek = moscowTime.getDay(); // Sunday = 0, Saturday = 6
  if (dayOfWeek === 0 || dayOfWeek === 6) {
    return false; // Market is closed on weekends
  }

  const hours = moscowTime.getHours();
  const minutes = moscowTime.getMinutes();
  const currentTimeInMinutes = hours * 60 + minutes;

  // Trading windows in minutes from midnight
  const morningSessionStart = 7 * 60; // 07:00
  const morningSessionEnd = 9 * 60 + 50; // 09:50

  const mainSessionStart = 10 * 60; // 10:00
  const mainSessionEnd = 18 * 60 + 40; // 18:40

  const eveningSessionStart = 19 * 60; // 19:00
  const eveningSessionEnd = 23 * 60 + 50; // 23:50

  const isMorningSession = currentTimeInMinutes >= morningSessionStart && currentTimeInMinutes <= morningSessionEnd;
  const isMainSession = currentTimeInMinutes >= mainSessionStart && currentTimeInMinutes <= mainSessionEnd;
  const isEveningSession = currentTimeInMinutes >= eveningSessionStart && currentTimeInMinutes <= eveningSessionEnd;

  return isMorningSession || isMainSession || isEveningSession;
};
