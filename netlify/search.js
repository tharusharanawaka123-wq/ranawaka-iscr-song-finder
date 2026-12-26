// Netlify Function: searches Spotify's catalogue and returns track metadata + ISRC.
// Configure SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in Netlify environment variables.
// Never put Spotify credentials in browser-side JavaScript or commit them to GitHub.
let cachedToken = null;
let tokenExpiresAt = 0;

async function getAccessToken() {
  if (cachedToken && Date.now() < tokenExpiresAt - 60000) return cachedToken;
  const id = process.env.SPOTIFY_CLIENT_ID;
  const secret = process.env.SPOTIFY_CLIENT_SECRET;
  if (!id || !secret) throw new Error("Spotify API is not configured yet. Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in Netlify environment variables.");
  const credentials = Buffer.from(`${id}:${secret}`).toString("base64");
  const response = await fetch("https://accounts.spotify.com/api/token", {
    method: "POST",
    headers: { Authorization: `Basic ${credentials}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials"
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error_description || "Could not authenticate with Spotify.");
  cachedToken = data.access_token;
  tokenExpiresAt = Date.now() + (data.expires_in || 3600) * 1000;
  return cachedToken;
}

exports.handler = async (event) => {
  const headers = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=60",
    "Access-Control-Allow-Origin": "*"
  };
  if (event.httpMethod !== "GET") return { statusCode: 405, headers, body: JSON.stringify({ error: "Method not allowed." }) };
  const q = (event.queryStringParameters?.q || "").trim().slice(0, 100);
  if (!q) return { statusCode: 400, headers, body: JSON.stringify({ error: "Enter a song or artist name." }) };
  try {
    const token = await getAccessToken();
    const url = new URL("https://api.spotify.com/v1/search");
    url.searchParams.set("q", q);
    url.searchParams.set("type", "track");
    url.searchParams.set("limit", "20");
    const response = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) {
      const message = data.error?.message || "Spotify search request failed.";
      return { statusCode: response.status, headers, body: JSON.stringify({ error: message }) };
    }
    const tracks = (data.tracks?.items || []).map(track => ({
      id: track.id,
      name: track.name,
      artists: (track.artists || []).map(a => a.name),
      album: track.album?.name || "",
      image: track.album?.images?.[1]?.url || track.album?.images?.[0]?.url || "",
      isrc: track.external_ids?.isrc || "",
      url: track.external_urls?.spotify || ""
    }));
    return { statusCode: 200, headers, body: JSON.stringify({ tracks }) };
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message || "Unexpected server error." }) };
  }
};
