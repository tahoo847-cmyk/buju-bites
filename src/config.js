// Where the early-access form POSTs to. Set it in a `.env` file:
//   VITE_WAITLIST_ENDPOINT=https://your-backend.example/api/waitlist
// The endpoint receives JSON: { email, role: "foodie" | "vendor", lang: "en" | "es", source }
// and should answer with a 2xx status on success.
// While it is empty the form validates input but clearly tells visitors that
// registration is not connected yet — it never fakes a successful sign-up.
export const WAITLIST_ENDPOINT = (import.meta.env.VITE_WAITLIST_ENDPOINT || '').trim();
