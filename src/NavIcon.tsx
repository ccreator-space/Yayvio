// A compact, two-tone icon family drawn for Yayvio's navigation destinations.
export function NavIcon({ name }: { name: 'dashboard' | 'calendar' | 'sponsors' | 'finance' | 'accounts' | 'mail' }) {
  const paths = {
    dashboard: { tone: 'M3 3h8v11H3zM15 13h6v8h-6z', line: 'M5 3h4a2 2 0 0 1 2 2v9H3V5a2 2 0 0 1 2-2ZM15 3h6v6h-6zM3 18h8v3H3zM15 13h6v6a2 2 0 0 1-2 2h-4z' },
    calendar: { tone: 'M3 8h18v4H3zM7 15h3v3H7z', line: 'M7 3v4M17 3v4M3 10h18M6 5h12a3 3 0 0 1 3 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a3 3 0 0 1 3-3ZM7 15h3v3H7zM15 15h2' },
    sponsors: { tone: 'M3 12l6-7 6 4 6 3-8 9z', line: 'M3 12l5-7 5 1 3-1 5 7-8 9-5-4zM8 5l5 1-4 5 3 2 3-3 4 5M5 14l3-3M8 17l3-3M11 20l3-3' },
    finance: { tone: 'M3 13h5v8H3zM10 9h5v12h-5zM17 4h4v17h-4z', line: 'M3 13h5v8H3zM10 9h5v12h-5zM17 4h4v17h-4zM3 7l5-4 4 1' },
    mail: { tone: 'M3 6h18v12H3z', line: 'M5 5h14a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 7 9-7' },
    accounts: { tone: 'M3 8h18v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z', line: 'M3 8l13-5v5M5 8h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-9a2 2 0 0 1 2-2ZM21 12h-6v5h6M17 14.5h.1' },
  }[name];
  return <svg className="yayvio-nav-icon" width="21" height="21" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d={paths.tone} fill="currentColor" opacity=".12"/><path d={paths.line} stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"/></svg>;
}
