export function youtubeEmbed(source) {
  if (!source) return null;
  let url;
  try {
    url = new URL(source);
  } catch {
    return null;
  }
  if (!["https:", "http:"].includes(url.protocol)) return null;

  const host = url.hostname.replace(/^www\./, "");
  const [, route, video] = url.pathname.split("/");
  let id;
  if (host === "youtu.be") {
    id = route;
  } else if (["youtube.com", "m.youtube.com", "music.youtube.com", "youtube-nocookie.com"].includes(host)) {
    if (route === "watch") id = url.searchParams.get("v");
    if (["embed", "shorts", "live"].includes(route)) id = video;
  }

  if (!id || !/^[\w-]{11}$/.test(id)) return null;
  return "https://www.youtube-nocookie.com/embed/" + id + "?playsinline=1";
}
