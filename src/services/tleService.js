// src/services/tleService.js

export const fetchTLEFromURL = async (url) => {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch TLE data");
  const text = await response.text();
  return text;
};

export const parseTLEToList = (rawText) => {
  const lines = rawText.split(/\r?\n/).filter((line) => line.trim() !== "");
  const satellites = [];

  for (let i = 0; i < lines.length; i += 3) {
    const name = lines[i].trim();
    const tle1 = lines[i + 1]?.trim();
    const tle2 = lines[i + 2]?.trim();

    if (name && tle1 && tle2) {
      satellites.push({ name, tle1, tle2 });
    }
  }

  return satellites;
};
