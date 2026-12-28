// options.js: two parts that are OFF in the public copy. Read README.md before you turn one on.
export const OPTIONS = {
  aiTeacher: false,  // Grown-ups > AI teacher: talks with Claude through your own API key. Still experimental, see README.
  familySave: false, // "Play on all our devices": one game on many devices. Needs your own server and storage, see README.
  ...(globalThis.WB_OPTIONS || {}), // the tests turn both on
};
