// These values are also what the API stores.
export const SEVERITY_COLORS = {
  Leve: '#10b981',
  Media: '#f59e0b',
  Severa: '#ef4444',
};
export const SEVERITIES = Object.keys(SEVERITY_COLORS);
export const AUTO_COLOR = '#3b82f6';

export const eventColor = (event) => SEVERITY_COLORS[event.severity] ?? AUTO_COLOR;
