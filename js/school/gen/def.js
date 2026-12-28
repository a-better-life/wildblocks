// gen/def.js: the list every problem maker signs up on.
export const GENS = {};
// file: which heading it goes under in GENS.md. c: the Common Core codes it can serve. args: what each argument means. ex: examples.
export const section = (file) => (name, o) => {
  if (GENS[name]) throw new Error('two makers called ' + name);
  GENS[name] = { file, c: [], args: {}, ex: [{}], about: '', ...o };
};
