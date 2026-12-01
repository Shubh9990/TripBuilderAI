/* TripBuilderAI mark: map pin with an AI sparkle and a dashed route.
   Drawn in currentColor so it sits on the gradient tile in the top bar. */
export function Logo({ className }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M3.5 19.5c2.2-.8 3.3-2.6 5.6-2.6"
        fill="none"
        stroke="currentColor"
        strokeOpacity=".6"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeDasharray=".4 2.4"
      />
      <circle cx="3.2" cy="19.7" r="1.1" fill="currentColor" fillOpacity=".85" />
      <path d="M14 21s-5.5-4.5-5.5-9a5.5 5.5 0 0 1 11 0c0 4.5-5.5 9-5.5 9Z" fill="currentColor" />
      <path
        d="M14 8.6l.8 2.1 2.1.8-2.1.8-.8 2.1-.8-2.1-2.1-.8 2.1-.8.8-2.1Z"
        fill="#0e7490"
      />
    </svg>
  );
}
