/* A 5 x 7 bitmap alphabet: each number is one row, the high bit on the left. */
const GLYPHS: Record<string, number[]> = {
  A: [14, 17, 17, 31, 17, 17, 17],
  B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14],
  D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31],
  F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15],
  H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14],
  J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17],
  L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17],
  N: [17, 17, 25, 21, 19, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14],
  P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13],
  R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30],
  T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14],
  V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 21, 10],
  X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 17, 10, 4, 4, 4],
  Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14],
  "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 2, 4, 8, 31],
  "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2],
  "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [6, 8, 16, 30, 17, 17, 14],
  "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14],
  "9": [14, 17, 17, 15, 1, 2, 12],
  ".": [0, 0, 0, 0, 0, 12, 12],
  "!": [4, 4, 4, 4, 4, 0, 4],
  "?": [14, 17, 1, 2, 4, 0, 4],
  "-": [0, 0, 0, 31, 0, 0, 0],
  "&": [12, 18, 20, 8, 21, 18, 13],
  " ": [0, 0, 0, 0, 0, 0, 0],
};

export const MAX_LENGTH = 10;

/** Upper case, supported characters only. */
export const clean = (text: string) =>
  [...text.toUpperCase()].filter((letter) => letter in GLYPHS).join("").slice(0, MAX_LENGTH);

/** Which cells of a cols x rows grid the word covers, wrapped and centred. */
export function raster(text: string, cols: number, rows: number) {
  const cells = new Uint8Array(cols * rows);
  const word = clean(text).trim();
  if (!word) return cells;

  const perLine = Math.floor((cols + 1) / 6);
  const lines: string[] = [];
  for (let i = 0; i < word.length; i += perLine) lines.push(word.slice(i, i + perLine).trim());

  const widest = Math.max(...lines.map((line) => line.length)) * 6 - 1;
  const tall = lines.length * 8 - 1;
  const scale = Math.max(1, Math.floor(Math.min((cols - 2) / widest, (rows - 2) / tall)));
  const top = Math.floor((rows - tall * scale) / 2);

  lines.forEach((line, row) => {
    const left = Math.floor((cols - (line.length * 6 - 1) * scale) / 2);
    [...line].forEach((letter, index) => {
      GLYPHS[letter].forEach((bits, y) => {
        for (let x = 0; x < 5; x++) {
          if (!(bits & (16 >> x))) continue;
          for (let dy = 0; dy < scale; dy++) {
            for (let dx = 0; dx < scale; dx++) {
              const column = left + (index * 6 + x) * scale + dx;
              const line = top + (row * 8 + y) * scale + dy;
              if (column >= 0 && column < cols && line >= 0 && line < rows) cells[line * cols + column] = 1;
            }
          }
        }
      });
    });
  });

  return cells;
}
