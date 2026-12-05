// Singkatan yang harus tetap huruf besar semua
const ACRONYMS = ["KJRI", "KBRI", "WNI"];

// "rendi sanjana" menjadi "Rendi Sanjana", "admin kjri" menjadi "Admin KJRI"
export function formatName(name) {
  return (name || "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|[\s\-(.])(\p{L})/gu, (_, before, letter) => before + letter.toUpperCase())
    .replace(/\p{L}+/gu, (word) =>
      ACRONYMS.includes(word.toUpperCase()) ? word.toUpperCase() : word,
    );
}