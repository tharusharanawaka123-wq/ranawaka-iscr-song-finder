// Netlify Function: searches Deezer's public catalogue and returns track metadata + ISRC.
// Deezer's search needs no API key, so there are no credentials to configure.
const headers = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*"
};

function reply(statusCode, body) {
  // Only successful searches are cached, so a temporary error is never served again.
  const cacheControl = statusCode === 200 ? "public, max-age=60" : "no-store";
  return { statusCode, headers: { ...headers, "Cache-Control": cacheControl }, body: JSON.stringify(body) };
}

exports.handler = async (event) => {
  if (event.httpMethod !== "GET") return reply(405, { error: "Method not allowed." });
  const q = (event.queryStringParameters?.q || "").trim().slice(0, 100);
  if (!q) return reply(400, { error: "Enter a song or artist name." });

  try {
    const url = new URL("https://api.deezer.com/search");
    url.searchParams.set("q", q);
    url.searchParams.set("limit", "25");
    const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!response.ok) throw new Error(`Deezer responded with status ${response.status}`);
    const data = await response.json();

    // Deezer reports errors inside a 200 response. Code 4 means too many requests.
    if (data.error) {
      console.error("Deezer search error:", data.error);
      if (data.error.code === 4) return reply(429, { error: "Too many searches right now. Please wait a few seconds and try again." });
      return reply(502, { error: "The music catalogue could not complete this search. Please try again." });
    }

    // The same recording can appear on several albums; keep the first match for each ISRC.
    const seen = new Set();
    const tracks = [];
    for (const track of data.data || []) {
      if (track.isrc && seen.has(track.isrc)) continue;
      seen.add(track.isrc);
      tracks.push({
        id: track.id,
        name: track.title || "",
        artists: track.artist?.name ? [track.artist.name] : [],
        album: track.album?.title || "",
        image: track.album?.cover_medium || "",
        isrc: track.isrc || "",
        url: track.link || ""
      });
    }
    return reply(200, { tracks });
  } catch (error) {
    console.error("Search failed:", error);
    return reply(502, { error: "The music catalogue is not responding. Please try again in a moment." });
  }
};
