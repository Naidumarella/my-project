const configuredApiUrl = import.meta.env.VITE_API_URL?.trim();
const defaultApiUrl = import.meta.env.DEV ? "http://localhost:5000" : "";
const apiBaseUrl = (configuredApiUrl || defaultApiUrl).replace(/\/+$/, "");

export const apiUrl = (path) => {
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(path)) {
    return path;
  }

  return `${apiBaseUrl}${path.startsWith("/") ? path : `/${path}`}`;
};

export const fetchPlayerId = async () => {
  const response = await fetch(apiUrl("/api/auth/player-id"));
  const data = await response.json();

  if (!response.ok || !data.playerId) {
    throw new Error(data.message || "Unable to generate player ID");
  }

  return data.playerId;
};
