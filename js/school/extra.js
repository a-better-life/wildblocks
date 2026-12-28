// extra.js: the doors to two things that live in their own files: the weekly Monster Puzzle (puzzles.js) and the paper pages (paper.js).
// When a file is missing its door stays hidden. How often a puzzle was solved is kept in S.pz[week]; the second time it is one size up.
let P = null, asked = null;
export const findPuzzles = () => (asked ||= import('./puzzles.js').then((m) => { P = m; }, () => {}));
export const puzzleOf = (id, solved = 0) => P?.puzzleFor(id) && ((solved && P.harderFor?.(id)) || P.puzzleFor(id));
export const older = (id, n = 3) => P?.puzzleShelf?.(id, n) || []; // [{ week, gen, name }] puzzles of earlier weeks, every kind once
export const puzzleTitle = (id) => (P?.puzzleFor(id) ? P.puzzleName(P.puzzleFor(id)[0]) : 'Monster Puzzle');

// paper.js: export async function openPaper('2-13', { S, name, facts, onClose })
let paper = null, looked = null;
export const paperDoor = () => (looked ||= import('./paper.js').then((m) => (paper = m.openPaper || null), () => null));
export const openPaper = (week, o) => paper?.(week, o);
