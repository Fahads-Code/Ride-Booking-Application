export const calculateDistanceKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

export const truncateTwoLines = (text, maxChars = 55) => {
  if (text == null) return text;
  const str = String(text).trim();
  if (str.length <= maxChars) return str;

  const words = str.split(/\s+/);
  let result = "";

  for (const word of words) {
    const candidate = result ? `${result} ${word}` : word;
    if (candidate.length <= maxChars) {
      result = candidate;
    } else if (!result) {
      return word.slice(0, maxChars);
    } else {
      break;
    }
  }

  return result;
};
