/* Nối số (game-21): the four floors, one source for the design canvas, icon and cover (later ported to Art.ts).
 * cellArt(theme, state, dark) -> [[path, colour], ...] in a 100x100 box, y down.
 * state: 'lid' covered at the start | 'open' free | 'laid' the line passed | 'block' obstacle. All shapes are original. */
const RR = (x, y, w, h, r) => `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;
const OO = (x, y, r) => `M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`;
const ALL = 'M0 0H100V100H0Z';
const THEMES = [
  { id: 'tile', name: 'Gạch bông', bg: '#F2C230', ink: '#123C33', btn: '#123C33', btnLip: '#08241E', btnInk: '#FFD23F', panel: '#FFF6DC', panelInk: '#123C33', track: '#C99A12', warn: '#8E1B18', grout: '#7C857F', frame: '#123C33', line: '#FFD23F', edge: '#123C33', given: ['#123C33', '#FFFFFF', '#FFD23F'], dot: ['#FFFFFF', '#123C33'], cheer: ['#B8322B', '#FFF6DC'] },
  { id: 'key', name: 'Bàn phím', bg: '#1B4B50', ink: '#F7F0DF', btn: '#FFB347', btnLip: '#B8741B', btnInk: '#1B2A2C', panel: '#F1EADB', panelInk: '#1B2A2C', track: '#123539', warn: '#FFC2B3', grout: '#D9CFB8', frame: '#A3977A', line: '#FFB347', edge: '#10231C', given: ['#10231C', '#FFC46B', '#FFB347'], dot: ['#26383A', '#9BF0B1'], cheer: ['#FFB347', '#10231C'] },
  { id: 'ice', name: 'Sàn băng', bg: '#BFE3F2', ink: '#123A5C', btn: '#123A5C', btnLip: '#08233A', btnInk: '#FFFFFF', panel: '#F4FBFE', panelInk: '#123A5C', track: '#8FC4DB', warn: '#96201F', grout: '#6FB0CF', frame: '#123A5C', line: '#FFFFFF', edge: '#123A5C', given: ['#123A5C', '#FFFFFF', '#FFFFFF'], dot: ['#FFFFFF', '#123A5C'], cheer: ['#FFFFFF', '#123A5C'] },
  { id: 'chess', name: 'Cờ vua', bg: '#3A2620', ink: '#F6E7C8', btn: '#E3B04B', btnLip: '#9A7122', btnInk: '#2A1B14', panel: '#F1DFB9', panelInk: '#2A1B14', track: '#251713', warn: '#FFBFAE', grout: '#6B4530', frame: '#170E0B', line: '#F2C45A', edge: '#170E0B', given: ['#170E0B', '#F6E7C8', '#F2C45A'], dot: ['#F6E7C8', '#170E0B'], cheer: ['#F2C45A', '#170E0B'] }
];
const LOCK = ['M33 50V37a17 17 0 0 1 34 0V50H57V37a7 7 0 0 0-14 0V50Z', RR(27, 47, 46, 33, 6)];
const FLOWER = [['M0 0H36A36 36 0 0 1 0 36Z M100 0V36A36 36 0 0 1 64 0Z M100 100H64A36 36 0 0 1 100 64Z M0 100V64A36 36 0 0 1 36 100Z', '#2F55A4'], ['M50 50C30 35 35 15 50 6C65 15 70 35 50 50Z M50 50C30 65 35 85 50 94C65 85 70 65 50 50Z M50 50C35 30 15 35 6 50C15 65 35 70 50 50Z M50 50C65 30 85 35 94 50C85 65 65 70 50 50Z', '#B8433C']];
const ROOK = 'M26 90V78L35 72L38 44L28 38V16H40V24H45V16H55V24H60V16H72V38L62 44L65 72L74 78V90Z';
const PAWN = 'M26 90V78C34 74 41 66 42 52H34V44H40A17 17 0 1 1 60 44H66V52H58C59 66 66 74 74 78V90Z';
function cellArt(theme, state, dark) {
  if (theme === 0) {
    if (state === 'laid') return [[ALL, '#F6EEDB'], ...FLOWER];
    if (state === 'lid') return [[ALL, '#8C5B34'], ['M0 0H100V30H0Z M0 35H100V65H0Z M0 70H100V100H0Z', '#A97142'], [LOCK.join(' '), '#4A2D17']];
    const o = [[ALL, '#CDD1CA'], ['M0 0H100V6H0Z', '#A9B1AA']];
    return state === 'open' ? o : [...o, ['M50 60C20 62 8 44 12 26C32 26 46 38 50 60Z M50 60C80 62 92 44 88 26C68 26 54 38 50 60Z', '#2E7D4F'], ['M50 62C34 44 36 20 50 6C64 20 66 44 50 62Z', '#46A06A'], ['M28 62H72L66 94H34Z', '#B4532F'], [RR(23, 55, 54, 13, 3), '#D06A40']];
  }
  if (theme === 1) {
    if (state === 'laid') return [[RR(0, 0, 100, 100, 13), '#1C2B2D'], [RR(6, 9, 88, 86, 10), '#31484B']];
    if (state === 'lid') return [[RR(0, 0, 100, 100, 13), '#6E664F'], [RR(5, 2, 90, 82, 11), '#948A6E'], [LOCK.join(' '), '#4F4836']];
    if (state === 'block') return [[RR(0, 0, 100, 100, 13), '#1C2B2D'], [RR(18, 18, 64, 64, 8), '#0E1718'], [RR(24, 24, 52, 52, 6), '#5F7376'], ['M43 32H57V43H68V57H57V68H43V57H32V43H43Z', '#F0A03C'], [OO(12, 12, 4) + OO(88, 88, 4) + OO(88, 12, 4) + OO(12, 88, 4), '#5F7376']];
    return [[RR(0, 0, 100, 100, 13), '#A99D80'], [RR(5, 2, 90, 82, 11), dark ? '#E3D9C2' : '#FBF7EC']];
  }
  if (theme === 2) {
    if (state === 'laid') return [[ALL, '#3C9CCB'], ['M0 0H100V90H0Z', '#5DB9E2'], ['M46 8H54V22L64 14V24L54 32V43L64 37L74 31L76 18L84 23L81 28L94 36L90 43L82 39L80 45L70 41L58 50L70 59L80 55L82 61L90 57L94 64L81 72L84 77L76 82L74 69L64 63L54 57V68L64 76V86L54 78V92H46V78L36 86V76L46 68V57L36 63L26 69L24 82L16 77L19 72L6 64L10 57L18 61L20 55L30 59L42 50L30 41L20 45L18 39L10 43L6 36L19 28L16 23L24 18L26 31L36 37L46 43V32L36 24V14L46 22Z', '#A9DDF3']];
    if (state === 'lid') return [[ALL, '#C6DEEA'], ['M0 0H100V78C86 92 76 76 62 86C48 96 38 78 24 88C14 94 6 88 0 82Z', '#FFFFFF'], [LOCK.join(' '), '#7FAFC8']];
    const o = [[ALL, '#A5D5EA'], ['M0 0H100V91H0Z', '#E2F4FB'], ['M12 52L52 12H66L12 66Z M12 76L76 12H82L12 82Z', '#FFFFFF']];
    return state === 'open' ? o : [...o, ['M8 34L24 30L18 14L38 22L52 8L62 22L84 16L80 36L95 48L82 62L88 82L66 78L52 92L40 80L18 86L22 66L6 54L18 46Z', '#7DBBD8'], ['M24 38L40 30L58 28L74 38L80 52L72 68L54 76L36 72L24 58Z', '#123A5C'], ['M34 48C40 43 46 53 52 48C58 43 64 53 70 48V53C64 58 58 48 52 53C46 58 40 48 34 53Z', '#3C7FA8']];
  }
  const sq = dark ? '#8F5D3C' : '#EBD6AB';
  if (state === 'laid') return [[ALL, dark ? '#4F7F5A' : '#A9C98C'], [RR(5, 5, 90, 90, 3), dark ? '#5C8F67' : '#B9D69D']];
  if (state === 'lid') return [[ALL, '#4B2F22'], [RR(6, 6, 88, 88, 4), '#6B4530'], [LOCK.join(' '), '#2A1B14']];
  const o = [[ALL, sq], ['M0 22H60V24H0Z M30 50H100V52H30Z M0 78H74V80H0Z', dark ? '#825233' : '#DFC795']];
  return state === 'open' ? o : [...o, [dark ? ROOK : PAWN, '#170E0B'], [dark ? 'M31 21H36V34H31Z M43 48L41 70H45L46 48Z' : 'M44 24A9 9 0 0 1 51 20V24A6 6 0 0 0 47 27Z M46 56C45 66 42 72 37 77H42C47 71 49 64 50 56Z', '#8A6A58']];
}
if (typeof module !== 'undefined') module.exports = { THEMES, cellArt, RR };
