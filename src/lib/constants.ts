// The API lives in this Next.js app (src/app/api), so requests are same-origin.
export const BASE_URL = "";

export const suggestedNames = [
  "Pull Day", "Push Day", "Leg Day", "Chest Day", "Back Day", "Arm Day",
  "Shoulder Day", "Core Day", "Glute Day", "Stretching", "Cardio",
  "Upper Body", "Lower Body", "Full Body", "Mobility", "PR Attempt",
];

/** The device's IANA timezone, e.g. "Asia/Ho_Chi_Minh". */
export const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * Sessions list URL. Sending the timezone lets the server create today's
 * weekly-plan sessions before answering.
 */
export const sessionsUrl = () =>
  `${BASE_URL}/api/database/workout-sessions?tz=${encodeURIComponent(localTimeZone())}`;
