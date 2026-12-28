// needs.mjs: does a problem really need the idea of the week?
//   tags(problem)          -> what it takes to solve it: '+', '-10' (a ten must be opened), 't7' (a 7 in a times fact), and the name of its maker
//   needs(id, problem)     -> true when one of the words for that week in NEEDS fits
// A plus story with 42 + 25 does not need the trade of "Trade Up!". This is how we find that out for every week.
import { facts, trades, opens } from '../js/school/gen/tips.js';

const int = Number.isInteger;
export function tags(p) {
  const t = new Set(),
    inner = /^(spot|blip)$/.test(p.gen) ? p.args.of : null;
  t.add(p.gen).add(`${p.sit}/${p.find}`);
  if (inner) t.add(inner);
  if (p.story || /^story_/.test(p.gen)) t.add('story');
  const args = { ...(p.args || {}), ...(p.args?.args || {}) };
  for (const k of [
    'form',
    'op',
    'ask',
    'kind',
    'of',
    'unlike',
    'both',
    'rem',
    'dec',
    'find',
    'g',
    'step',
    'type',
    'zeros',
    'partial',
    'improper',
    'unit',
  ])
    if (args[k] != null) t.add(`${inner || p.gen}/${k}=${args[k]}`);
  for (const f of sumsOf(p, inner)) sums(f, t);
  const words = `${p.ask}${[].concat(p.b?.list || [], p.b?.t || []).join(' ')}${typeof p.ans === 'object' ? '' : ` ${p.ans}`}`;
  const most = Math.max(
    0,
    ...(words.match(/\d[\d,]*/g) || []).map((v) => +v.replace(/,/g, '')),
    typeof p.b?.n === 'number' ? p.b.n : 0,
    ...(p.b?.sets || []).map((s) => s.n),
  );
  if (most > 5 && most <= 10) t.add('n6-10');
  if (most > 10 && most < 20) t.add('n11-19');
  if (most >= 90) t.add('n90');
  if (most >= 1000) t.add('n1000');
  if (/\d\.\d/.test(`${words}${JSON.stringify(p.b || '')}`)) t.add('dot');
  if (/\d\/\d/.test(`${words}${JSON.stringify(p.opts || '')}`)) t.add('fraction');
  return t;
}
// All sums of a problem: the one help lines talk about, the one on a column board or in a bar, and both steps of a two-step story.
const KIND = { '+': 'put', '-': 'take', x: 'times', '/': 'share' },
  solve = { '+': (a, b) => a + b, '-': (a, b) => a - b, x: (a, b) => a * b, '/': (a, b) => a / b };
const sum = (a, op, b) => ({ k: KIND[op], a, b, c: solve[op](a, b), ...(op === '/' ? { W: a, K: b } : {}) });
function sumsOf(p, inner) {
  const b = p.b || {};
  if (b.k === 'column') return [sum(b.a, b.op, b.b)];
  if (b.k === 'array' && b.as === 'area' && b.rows) return [sum(b.rows.reduce(plus), 'x', b.cols.reduce(plus))];
  if (p.gen === 'story_fit') return [ofBar(p.ans)];
  if (p.story && p.steps?.length > 1 && /^(two|multi|steps|two-areas|compare-total|profit|units)$/.test(p.sit))
    return p.steps.flatMap((s) => told(s.say));
  try {
    return [facts(p.blip ? { ...p, gen: inner } : p)].filter(Boolean);
  } catch {
    return [];
  }
}
const plus = (x, y) => x + y,
  OP = { plus: '+', 'take away': '-', times: 'x', 'divided by': '/' };
// "First: 7 times 38 is 266." The worked steps of a long story say every sum in it.
const told = (say = '') =>
  [...say.matchAll(/(\d[\d,.]*) (plus|take away|times|divided by) (\d[\d,.]*\d|\d)/g)].map((m) =>
    sum(+m[1].replace(/,/g, ''), OP[m[2]], +m[3].replace(/,/g, '')),
  );
// A bar with one ? in it: the story_fit problems have no answer to type, so the sum is read off the bar.
function ofBar({ total, parts, sorted, rows, diff, each, g }) {
  if (rows)
    return diff === '?'
      ? { ...sum(Math.max(...rows), '-', Math.min(...rows)), k: 'gap' }
      : sum(
          rows.find((v) => v !== '?'),
          rows[0] === '?' ? '+' : '-',
          diff,
        );
  if (each != null) return total === '?' ? sum(g, 'x', each) : sum(total, '/', each === '?' ? g : each);
  const two = (parts || sorted).filter((v) => v !== '?').map(Number);
  return total === '?' ? sum(two[0], '+', two[1]) : { k: 'part', W: total, K: two[0] };
}
// The sum behind it, in words: which way, how big, is there a trade, which facts.
function sums(f, t) {
  let { k, a, b, c } = f,
    x,
    y,
    w;
  if (k === 'put') [x, y, w] = [a, b, c];
  else if (k === 'start') [x, y, w] = [a, b, a + b];
  else if (k === 'take' || k === 'gap') [w, x, y] = [a, b, a - b];
  else if (k === 'part') [w, x, y] = [f.W, f.K, f.W - f.K];
  if (w != null && ![x, y, w].some(Number.isNaN)) {
    const plus = k === 'put' || k === 'start';
    t.add(plus ? '+' : '-');
    t.add(k);
    if (plus && trades(x, y).length) t.add('+10');
    if (!plus && opens(w, x).length) t.add('-10');
    if (int(x) && int(y)) {
      const [lo, hi] = [Math.min(x, y), Math.max(x, y)];
      if (w <= 5) t.add('to5');
      if (w <= 20) t.add('to20');
      if (w > 10 && w <= 20 && hi < 10) t.add('past10');
      if (w === 10) t.add('ten');
      if (w === 6 || w === 7) t.add('w67');
      if (w === 8 || w === 9) t.add('w89');
      if (lo <= 3) t.add('small');
      if (hi - lo < 2) t.add('double');
      if (hi === 9 || lo === 9) t.add('nine');
      if (w >= 20) t.add(plus ? '+2d' : '-2d');
      if (w >= 100) t.add(plus ? '+3d' : '-3d');
      if (w >= 1000) t.add(plus ? '+4d' : '-4d');
      if (w % 10 === 0 && x % 10) t.add('zero');
      if (x % 10 === 0 && y % 10 === 0) t.add('tens');
    }
    return;
  }
  const [m, n] = k === 'times' ? [a, b] : ['share', 'fit', 'factor'].includes(k) ? [f.K, f.W / f.K] : [];
  if (m == null || Number.isNaN(m) || Number.isNaN(n)) return;
  t.add(k === 'times' ? 'x' : '/');
  t.add(`t${m}`).add(`t${n}`);
  if (Math.max(m, n) > 12) t.add(k === 'times' ? 'xbig' : '/big');
  if (Math.min(m, n) > 10) t.add('2dx2d');
  if ((m % 10 === 0 && m > 10) || (n % 10 === 0 && n > 10)) t.add('xtens');
  if (k !== 'times' && m > 10) t.add('/2d');
}

// The words for every week: names of makers (count_* fits all that start with count_), or tags from above. ANY: warm-ups and projects.
// a&b: both. a&!b: the first and not the second.
const ANY = '*',
  TIME = 'clock_* time_* story_time am_pm',
  MONEY = 'money_* pay_price coin_name story_money',
  SHAPES = 'shape_* flat_solid solid_faces puzzle_count right_angles quad_family';
const PLACE = 'tens_ones build_num digit_value make_digits expanded num_words hear_num story_place',
  AREA = 'area_* story_area side_missing',
  LEN = 'ruler_* story_length len_* lay_blocks measure_blocks order_len longer unit_size';
const FRAC = 'equal_parts part_words parts_in_whole cut_* frac_* story_frac_part story_frac story_shares',
  DATA = 'graph_* bins_count sort_count plot_*';
export const NEEDS = {
  '0-01': 'sort_things bins_count odd_one sort_count shape_sort shape_pick',
  '0-02': 'count_* sort_count write_frame',
  '0-03': 'count_* sort_count write_frame',
  '0-04': 'count_* sort_count write_frame hear_num order_nums explain',
  '0-05': SHAPES,
  '0-06': 'where_*',
  '0-07': 'n6-10 quick_look write_frame',
  '0-08': 'n6-10 write_frame hear_num order_nums',
  '0-09': 'one_more count_next order_nums line_find story_ten_more',
  '0-10': LEN,
  '0-11': 'compare_groups make_same match_more',
  '0-12': 'compare_* order_nums line_find one_more count_next',
  '0-13': 'quick_look write_frame',
  '0-14': 'split_num bond_missing story_parts make_ten',
  '0-15': '+ add_* story_join',
  '0-16': '- sub_*',
  '0-17': '+ - pick_op balance_it add_* sub_* explain',
  '0-18': 'flat_solid shape_*',
  '0-19': 'count_next chart_find line_find hear_num story_ten_more',
  '0-20': 'w67 split_num bond_missing balance_it',
  '0-21': 'w89 split_num bond_missing balance_it',
  '0-22': 'ten make_ten write_frame',
  '0-23': '+ add_* make_ten line_find',
  '0-24': 'heavier balance_it holds_more jug_*',
  '0-25': '- sub_* split_num',
  '0-26': 'story pick_op add_* sub_*',
  '0-27': 'count_next chart_mark skip_count line_find story_hops',
  '0-28': 'n11-19 teen_build',
  '0-29': 'n11-19 teen_build explain',
  '0-30': 'money_* pay_price story_money hear_num&n11-19 write_frame&n11-19 compare_nums',
  '0-31': 'sort_count graph_* bins_count compare_groups order_nums sort_things',
  '0-32': 'shape_*',
  '0-33': 'shape_puzzle puzzle_count',
  '0-34': 'count_next chart_find line_find skip_count story_ten_more',
  '0-35': 'to5 make_ten split_num balance_it',
  '0-36': ANY,

  '1-01': ANY,
  '1-02': ANY,
  '1-03': '+&small one_more add_*',
  '1-04': '+ add_flip missing split_num balance_it explain part',
  '1-05': '-&small sub_* one_more',
  '1-06': SHAPES + ' explain',
  '1-07': 'part - fact_family bond_missing missing sub_as_add how_far',
  '1-08': 'balance_* eq_true add_flip missing explain part story_compare',
  '1-09': 'graph_* match_more story_compare gap',
  '1-10': 'double doubles even_double share_out',
  '1-11': LEN,
  '1-12': LEN + ' explain',
  '1-13': 'n11-19 teen_build build_num tens_ones story_place explain',
  '1-14': 'nine&+ fill_ten explain how_far make_ten',
  '1-15': 'past10&+ fill_ten split_num bond_missing',
  '1-16': 'past10&- sub_fact',
  '1-17': 'past10&- past10&part sub_as_add fact_family bond_missing missing how_far explain',
  '1-18': TIME,
  '1-19': 'story_three add_three make_ten doubles graph_read/ask=total',
  '1-20': 'part start leave/start missing story_fit&!story_fit/find=result balance_eq',
  '1-21': 'n90',
  '1-22': PLACE + ' explain',
  '1-23': MONEY,
  '1-24': TIME,
  '1-25': 'compare_* order_nums sort_nums story_who explain',
  '1-26': 'one_more story_ten_more count_next chart_*',
  '1-27': 'tens add_tens sub_tens one_more count_next chart_mark',
  '1-28': FRAC + ' share_out explain',
  '1-29': '+2d add_2d1d add_tens one_more',
  '1-30': DATA,
  '1-31': '+10 explain',
  '1-32': 'gap story_compare how_far match_more graph_read/ask=more story_fit/kind=compare',
  '1-33': SHAPES,
  '1-34': '+2d',
  '1-35': 'to20 bond_missing doubles balance_it add_three fact_family missing story_three eq_true balance_eq',
  '1-36': ANY,

  '2-01': ANY,
  '2-02': ANY,
  '2-03': 'past10&- past10&part bond_missing sub_as_add missing how_far explain fact_family',
  '2-04': 'story how_far graph_read',
  '2-05': PLACE,
  '2-06': SHAPES + ' explain',
  '2-07': PLACE,
  '2-08': 'skip_count count_next chart_mark story_hops story_ten_more money_count line_find line_read',
  '2-09': 'compare_* order_nums sort_nums make_digits story_who line_find explain',
  '2-10': 'one_more story_ten_more count_next skip_count money_count',
  '2-11': '+2d hop_add',
  '2-12': TIME + ' skip_count story_hops explain',
  '2-13': '+10 explain',
  '2-14': '+10 explain',
  '2-15': 'add_three add_many story_three story_many make_ten column_add',
  '2-16': '- how_far hop_add/op=-',
  '2-17': 'graph_*',
  '2-18': LEN + ' explain',
  '2-19': '-10 explain',
  '2-20': '-10',
  '2-21': '-10 explain',
  '2-22': 'story_two hop_two',
  '2-23': LEN + ' explain',
  '2-24': TIME,
  '2-25': LEN,
  '2-26': MONEY + ' explain',
  '2-27': MONEY,
  '2-28': '+3d explain story_fit&+3d',
  '2-29': '+3d&+10 explain estimate',
  '2-30': FRAC + ' share_out explain',
  '2-31': '-3d&-10',
  '2-32': '-3d explain money_change how_far hop_add/op=-',
  '2-33': 'plot_* ruler_* story_length',
  '2-34': 'odd_even even_double story_pairs sort_nums doubles explain chart_mark skip_count',
  '2-35': 'array_* story_array equal_groups partition',
  '2-36': ANY,

  '3-01': ANY,
  '3-02': ANY,
  '3-03': 'x array_* equal_groups skip_count share_out story_fit',
  '3-04': 'x array_* mul_flip area_build equal_groups story_fit',
  '3-05': 't0 t1 t2 t5 t10 skip_count money_count chart_mark io_table array_build explain',
  '3-06': SHAPES + ' explain',
  '3-07': '/ share_* story_fit',
  '3-08': '/ share_* group_fact fact_family_mul mul_missing story_fit',
  '3-09': 't3 t4 skip_count chart_mark mul_split mul_assoc',
  '3-10': '/ mul_missing fact_family_mul factor_pair side_missing io_table story_fit',
  '3-11': 'x / pick_op story_fit share_out',
  '3-12': TIME,
  '3-13': 'round_* story_round line_find line_read',
  '3-14': '+3d comp_add round_num estimate',
  '3-15': '-3d how_far explain',
  '3-16': 't9 skip_count chart_mark mul_split',
  '3-17': 't6 mul_split area_split skip_count chart_mark',
  '3-18': 'graph_* explain',
  '3-19': 't7 t8 square_fact mul_split area_split skip_count chart_mark',
  '3-20': AREA + ' explain',
  '3-21': AREA,
  '3-22': 'two-areas/area area_ell area_split mul_split explain',
  '3-23': FRAC + ' compare_sign explain',
  '3-24': 'perimeter area_or_perimeter fence_* side_missing/of=perimeter story_area/of=perimeter story_area/of=any explain',
  '3-25': FRAC,
  '3-26': 'line_* frac_* story_frac_part parts_in_whole',
  '3-27': 'line_* frac_* parts_in_whole story_pieces',
  '3-28': 'story_two story_multi story_letter order_ops letter_eq',
  '3-29': 'frac_equiv* story_frac_same line_* frac_shade',
  '3-30': TIME,
  '3-31': 'story_frac_compare compare_sign&fraction order_nums&fraction frac_*',
  '3-32': 'xtens mul_tens mul_assoc t10 skip_count',
  '3-33': 'story_measure jug_* scale_* best_unit',
  '3-34': 'plot_* ruler_*',
  '3-35': 'x / factor_pair mul_split io_table chart_mark',
  '3-36': ANY,

  '4-01': ANY,
  '4-02': ANY,
  '4-03': 'ten_times story_ten_times digit_value power_ten explain xtens',
  '4-04': 'n1000 num_words expanded make_digits order_nums digit_value compare_sign',
  '4-05': 'round_* story_round line_find line_read explain',
  '4-06': 'lines_* line_riddle angle_* right_angles shape_pick shape_sort explain',
  '4-07': '+4d&+10 explain',
  '4-08': '-4d&-10 explain',
  '4-09': 'factor_* factors_all prime_which multiple_which sort_nums story_factors area_build chart_mark explain',
  '4-10': 'xbig mul_tens mul_area mul_big',
  '4-11': 'xbig mul_area column_mul',
  '4-12': 'rule_* story_rule shape_repeat shape_grow io_table two_rules',
  '4-13': '2dx2d mul_area&2dx2d mul_tens mul_area',
  '4-14': '2dx2d mul_area column_mul mul_big',
  '4-15': 'times_as_many story_times story_compare',
  '4-16': 'story_left div_big share_out explain',
  '4-17': '/big div_* column_div story_left explain',
  '4-18': AREA + ' perimeter area_or_perimeter fence_* explain',
  '4-19': '/big div_* column_div',
  '4-20': 'story_multi story_steps story_two story_letter order_ops write_expr',
  '4-21': 'frac_equiv* frac_simplify story_frac_same frac_shade explain',
  '4-22': 'story_frac_compare compare_sign order_nums&fraction frac_equiv* explain',
  '4-23': 'frac_* story_frac story_frac_part explain',
  '4-24': 'convert* story_units best_unit io_table explain',
  '4-25': 'frac_whole improper_to_mixed mixed_to_improper story_mixed explain frac_shade line_find story_pieces line_read',
  '4-26': 'mixed_* story_mixed improper_to_mixed',
  '4-27': 'frac_times_whole story_frac_mul frac_of frac_split line_find/improper=true',
  '4-28': 'frac_times_whole story_frac_mul frac_of line_find',
  '4-29': 'dot dec_* tenths_hundredths explain story_crumbs',
  '4-30': 'sym_* mirror_half lines_pick ' + SHAPES + ' explain',
  '4-31': 'compare_sign&dot order_nums&dot story_who&dot line_* dec_*',
  '4-32': 'plot_* ruler_*',
  '4-33': 'angle_* story_angle',
  '4-34': 'angle_* story_angle',
  '4-35': 'money_change story_money story_time story_units convert* time_* story_measure',
  '4-36': ANY,

  '5-01': ANY,
  '5-02': 'order_ops write_expr expr_compare explain story_multi story_steps',
  '5-03': 'ten_times story_ten_times digit_value power_ten explain dec_*',
  '5-04': 'dec_* digit_value num_words expanded convert story_crumbs',
  '5-05': 'compare_sign order_nums story_who line_* explain',
  '5-06': 'round_* story_round line_find line_read explain',
  '5-07': 'power_* convert* story_ten_times',
  '5-08': 'dot&+ dot&- dec_add dec_sub money_change story_money explain',
  '5-09': '2dx2d column_mul mul_area story_area&2dx2d',
  '5-10': '2dx2d column_mul mul_big mul_area',
  '5-11': '/2d div_* column_div story_divide explain',
  '5-12': 'volume_* story_volume explain',
  '5-13': 'volume_* story_volume',
  '5-14': '/2d div_big column_div story_divide',
  '5-15': 'story_frac frac_add_unlike frac_sub_unlike frac_equiv* explain',
  '5-16': 'mixed_* story_mixed improper_to_mixed story_frac/unlike=true frac_whole',
  '5-17': 'estimate_frac compare_sign order_nums story_frac frac_add_unlike frac_sub_unlike line_find',
  '5-18': 'grid_* io_table explain',
  '5-19': 'frac_as_div improper_to_mixed mixed_to_improper frac_whole line_find story_pieces',
  '5-20': 'frac_of frac_times_whole story_frac_mul share_out frac_shade',
  '5-21': 'frac_times_frac frac_area story_frac_mul/form=piece frac_shade frac_simplify',
  '5-22': 'frac_scale story_frac_mul explain expr_compare compare_sign frac_of frac_times_whole',
  '5-23': 'unit_div story_frac_div frac_times_frac/unit=true frac_shade',
  '5-24': SHAPES + ' explain',
  '5-25': 'unit_div story_frac_div frac_whole explain',
  '5-26': 'dec_mul story_dec/op=x story_money&x explain',
  '5-27': 'dec_mul story_dec/op=x column_mul&2dx2d mul_area estimate',
  '5-28': 'dec_div story_dec/op=/ column_div',
  '5-29': 'dec_div story_dec/op=/ line_find',
  '5-30': 'two_rules grid_* io_table rule_next story_rule',
  '5-31': 'mixed_* story_mixed_mul improper_to_mixed frac_area frac_times_frac story_frac_mul',
  '5-32': 'convert* story_units explain',
  '5-33': 'plot_* jug_pour frac_as_div',
  '5-34': 'volume_* area_ell story_volume',
  '5-35': 'story_money story_profit money_* dot',
  '5-36': ANY,
};
const one = (word, T) =>
  word === '*'
    ? true
    : word.startsWith('!')
      ? !one(word.slice(1), T)
      : word.endsWith('*')
        ? [...T].some((t) => t.startsWith(word.slice(0, -1)))
        : T.has(word);
export function needs(id, p) {
  const T = tags(p);
  return NEEDS[id].split(' ').some((alt) => alt.split('&').every((w) => one(w, T)));
}
