// Built-in presets — converted from the Android BuiltInPresets (same names & values).
import { defaultParams } from './engine.js';
const CurvePt = (x, y) => [x, y];
const fade = (v) => [[0, v], [0.5, 0.5], [1, 1 - v / 2]];
const sCurve = (k) => [[0, 0], [0.25, 0.25 - k], [0.75, 0.75 + k], [1, 1]];
const LocalAdj = (o = {}) => ({ exposure: 0, contrast: 0, highlights: 0, shadows: 0, temp: 0, tint: 0, saturation: 0, clarity: 0, dehaze: 0, ...o });
const Grading = (o = {}) => ({ ...defaultParams().grading, ...o });
const Retouch = (o = {}) => ({ smoothSkin: 0, brightenSkin: 0, evenTone: 0, ...o });
const LensBlur = (o = {}) => ({ ...defaultParams().lensBlur, ...o });
let mid = 1;
const m = (type, name, adj, invert = false) => ({ id: 'pm' + (mid++), type: type === 'person' ? 'subject' : type, name, invert, amount: 100, cx: 0.5, cy: 0.5, rx: 0.3, ry: 0.3, feather: 50, angle: 90, position: 0.5, width: 0.4, adj, strokes: [] });
function p(o) {
  const q = defaultParams();
  const L = q.light, C = q.color, E = q.effects;
  if (o.exp != null) L.exposure = o.exp; if (o.con != null) L.contrast = o.con; if (o.hi != null) L.highlights = o.hi; if (o.sh != null) L.shadows = o.sh;
  if (o.wh != null) L.whites = o.wh; if (o.bl != null) L.blacks = o.bl;
  if (o.temp != null) C.temp = o.temp; if (o.tint != null) C.tint = o.tint; if (o.vib != null) C.vibrance = o.vib; if (o.sat != null) C.saturation = o.sat; if (o.bw) C.bw = true;
  if (o.tex != null) E.texture = o.tex; if (o.clar != null) E.clarity = o.clar; if (o.dehaze != null) E.dehaze = o.dehaze; if (o.vig != null) E.vigAmount = o.vig;
  if (o.grain != null) E.grainAmount = o.grain; if (o.glow != null) E.glowAmount = o.glow;
  if (o.curve) q.curves.master = o.curve; if (o.grade) q.grading = o.grade;
  if (o.mixSat) q.mix.sat = o.mixSat; if (o.mixLum) q.mix.lum = o.mixLum; if (o.mixHue) q.mix.hue = o.mixHue;
  if (o.masks) q.masks = o.masks; if (o.retouch) q.retouch = o.retouch; if (o.sharpen != null) q.detail.sharpen = o.sharpen;
  Object.defineProperty(q, 'lens', { enumerable: false, value: (lb) => { q.lensBlur = lb; return q; } });
  return q;
}
const P = (id, en, ar, params) => ({ id, en, ar, params });
const C = (id, en, ar, presets) => ({ id, en, ar, presets });
export const PRESET_CATEGORIES = [
        C("pro_filters", "Pro filters", "فلاتر احترافية", [
            P("pf1", "Film", "فيلم", p({con: 8, curve: fade(0.07), sat: -8, grain: 22, temp: 6, grade: Grading({shadowHue: 200, shadowSat: 12, highHue: 42, highSat: 14}), vig: -12})),
            P("pf2", "HDR", "HDR", p({hi: -70, sh: 60, wh: 15, bl: -15, clar: 35, tex: 25, vib: 22, dehaze: 10})),
            P("pf3", "4K Ultra", "4K فائق الوضوح", p({tex: 40, clar: 22, sharpen: 55, dehaze: 8, vib: 12, con: 6})),
            P("pf4", "Enhance", "تحسين", p({exp: 0.1, hi: -30, sh: 30, vib: 18, clar: 10, tex: 10, sharpen: 25})),
            P("pf5", "Cool", "بارد", p({temp: -22, tint: -4, con: 8, grade: Grading({shadowHue: 215, shadowSat: 20, highHue: 200, highSat: 8})})),
            P("pf6", "Black & Orange", "أسود وبرتقالي", p({con: 22, bl: -25, sat: -10, mixSat: [10, 40, -30, -100, -100, -100, -100, -60], mixHue: [0, 0, -20, 0, 0, 0, 0, 0], grade: Grading({shadowHue: 25, shadowSat: 10, highHue: 32, highSat: 20})})),
            P("pf7", "Teal & Orange", "تيل وبرتقالي", p({con: 15, vib: 15, grade: Grading({shadowHue: 190, shadowSat: 28, highHue: 32, highSat: 26}), mixHue: [0, -6, -10, 25, 15, -10, 0, 0], mixSat: [5, 15, -10, -20, 10, 15, 0, 0]})),
            P("pf8", "Cinematic", "سينمائي", p({exp: -0.1, con: 18, hi: -35, curve: fade(0.06), sat: -12, vig: -25, grade: Grading({shadowHue: 200, shadowSat: 22, highHue: 38, highSat: 18})})),
            P("pf9", "Moody dark", "داكن درامي", p({exp: -0.35, con: 20, hi: -40, sh: -10, sat: -25, clar: 15, vig: -35, temp: -5})),
            P("pf10", "Golden", "ذهبي", p({temp: 22, tint: 6, vib: 15, glow: 12, grade: Grading({highHue: 40, highSat: 28, midHue: 35, midSat: 10})})),
            P("pf11", "Matte", "مطفي", p({curve: fade(0.12), con: -12, sat: -10, clar: 5})),
            P("pf12", "Vintage", "قديم", p({curve: fade(0.1), temp: 15, tint: 8, sat: -25, grain: 30, vig: -30, grade: Grading({shadowHue: 40, shadowSat: 15})})),
            P("pf13", "Noir", "نوار", p({bw: true, con: 40, bl: -30, clar: 25, grain: 15, vig: -30})),
            P("pf14", "Soft B&W", "أبيض وأسود ناعم", p({bw: true, con: -5, curve: fade(0.06), sh: 20})),
            P("pf15", "Vivid", "ألوان حية", p({vib: 45, sat: 12, con: 12, clar: 10, dehaze: 6})),
            P("pf16", "Pastel", "باستيل", p({exp: 0.2, con: -20, sat: -18, tint: 8, curve: fade(0.08), hi: -20})),
            P("pf17", "Night city", "ليل المدينة", p({temp: -15, tint: 10, con: 18, vib: 25, clar: 15, grade: Grading({shadowHue: 230, shadowSat: 25, highHue: 300, highSat: 12})})),
            P("pf18", "Bright airy", "مشرق وخفيف", p({exp: 0.35, hi: -25, sh: 35, con: -10, vib: 8, temp: 4})),
            P("pf19", "Portrait glow", "توهج البورتريه", p({retouch: Retouch({smoothSkin: 30, brightenSkin: 12}), glow: 15, temp: 6, hi: -20})),
            P("pf20", "Sharp detail", "تفاصيل حادة", p({tex: 45, clar: 30, sharpen: 60, con: 8})),
        ]),
        C("adaptive_portrait", "Adaptive: Portrait", "تكيفي: بورتريه", [
            P("ap1", "Polished", "مصقول", p({retouch: Retouch({smoothSkin: 35, evenTone: 20}), masks: [m("person", "Subject", LocalAdj({exposure: 0.15, shadows: 15}))]})),
            P("ap2", "Glow skin", "بشرة متوهجة", p({retouch: Retouch({smoothSkin: 40, brightenSkin: 20}), glow: 12, temp: 4})),
            P("ap3", "Pop subject", "إبراز الشخص", p({masks: [m("person", "Subject", LocalAdj({exposure: 0.25, clarity: 15, saturation: 8})), m("person", "Background", LocalAdj({exposure: -0.35, saturation: -15}), true)]})),
            P("ap4", "Darken background", "تعتيم الخلفية", p({masks: [m("person", "Background", LocalAdj({exposure: -0.7, saturation: -10}), true)]})),
            P("ap5", "Blur background", "تمويه الخلفية", p({}).lens(LensBlur({amount: 55}))),
            P("ap6", "Warm portrait", "بورتريه دافئ", p({temp: 10, vib: 10, con: 6, retouch: Retouch({smoothSkin: 20}), grade: Grading({highHue: 40, highSat: 12})})),
            P("ap7", "Studio B&W", "استوديو أبيض وأسود", p({bw: true, con: 25, clar: 10, masks: [m("person", "Background", LocalAdj({exposure: -0.5}), true)]})),
            P("ap8", "Soft matte", "مطفي ناعم", p({curve: fade(0.08), con: -8, sat: -10, retouch: Retouch({smoothSkin: 25})})),
            P("ap9", "Moody portrait", "بورتريه درامي", p({exp: -0.2, con: 18, hi: -30, sat: -15, vig: -30, grade: Grading({shadowHue: 210, shadowSat: 15})})),
            P("ap10", "Bright & clean", "مشرق ونظيف", p({exp: 0.25, sh: 25, hi: -20, vib: 10, retouch: Retouch({smoothSkin: 25, brightenSkin: 10})})),
            P("ap11", "Golden hour", "الساعة الذهبية", p({temp: 18, tint: 5, glow: 15, grade: Grading({highHue: 35, highSat: 25})})),
            P("ap12", "Cool editorial", "تحريري بارد", p({temp: -10, con: 12, sat: -8, grade: Grading({shadowHue: 200, shadowSat: 20}), clar: 8})),
        ]),
        C("adaptive_sky", "Adaptive: Sky", "تكيفي: السماء", [
            P("as1", "Deep blue", "أزرق عميق", p({masks: [m("sky", "Sky", LocalAdj({exposure: -0.4, saturation: 25, temp: -15, dehaze: 15}))]})),
            P("as2", "Dramatic", "درامي", p({masks: [m("sky", "Sky", LocalAdj({exposure: -0.6, contrast: 35, highlights: -50, clarity: 30, dehaze: 25}))]})),
            P("as3", "Sunset", "غروب", p({masks: [m("sky", "Sky", LocalAdj({temp: 45, tint: 15, saturation: 30, highlights: -30}))]})),
            P("as4", "Recover sky", "استعادة السماء", p({masks: [m("sky", "Sky", LocalAdj({highlights: -70, exposure: -0.3, dehaze: 20}))]})),
            P("as5", "Soft pastel", "باستيل ناعم", p({masks: [m("sky", "Sky", LocalAdj({exposure: 0.2, saturation: -20, tint: 15, contrast: -20}))]})),
            P("as6", "Stormy", "عاصف", p({masks: [m("sky", "Sky", LocalAdj({exposure: -0.8, saturation: -40, clarity: 40, contrast: 25}))]})),
            P("as7", "Golden sky", "سماء ذهبية", p({masks: [m("sky", "Sky", LocalAdj({temp: 30, saturation: 15, exposure: -0.15}))]})),
            P("as8", "Teal sky", "سماء فيروزية", p({masks: [m("sky", "Sky", LocalAdj({temp: -30, tint: -15, saturation: 15}))]})),
            P("as9", "Brighten land", "إضاءة الأرض", p({masks: [m("sky", "Land", LocalAdj({exposure: 0.35, shadows: 25}), true)]})),
        ]),
        C("adaptive_subject", "Adaptive: Subject", "تكيفي: العنصر", [
            P("au1", "Pop", "إبراز", p({masks: [m("subject", "Subject", LocalAdj({exposure: 0.2, clarity: 20, saturation: 12}))]})),
            P("au2", "Spotlight", "تسليط الضوء", p({masks: [m("subject", "Subject", LocalAdj({exposure: 0.3})), m("subject", "Background", LocalAdj({exposure: -0.8}), true)]})),
            P("au3", "Color pop", "لون منتقى", p({masks: [m("subject", "Background", LocalAdj({saturation: -100}), true)]})),
            P("au4", "Bokeh", "بوكيه", p({}).lens(LensBlur({amount: 60}))),
            P("au5", "Warm subject", "عنصر دافئ", p({masks: [m("subject", "Subject", LocalAdj({temp: 20, saturation: 10}))]})),
            P("au6", "Crisp detail", "تفاصيل حادة", p({masks: [m("subject", "Subject", LocalAdj({clarity: 35, contrast: 10}))], sharpen: 40})),
            P("au7", "Mute background", "تهدئة الخلفية", p({masks: [m("subject", "Background", LocalAdj({saturation: -45, contrast: -20}), true)]})),
            P("au8", "Night pop", "إبراز ليلي", p({exp: -0.3, masks: [m("subject", "Subject", LocalAdj({exposure: 0.5, shadows: 30}))]})),
            P("au9", "Glow subject", "توهج العنصر", p({glow: 20, masks: [m("subject", "Subject", LocalAdj({exposure: 0.15, highlights: 10}))]})),
        ]),
        C("adaptive_landscape", "Adaptive: Landscape", "تكيفي: الطبيعة", [
            P("al1", "Vivid nature", "طبيعة حيوية", p({vib: 35, clar: 15, dehaze: 10, mixSat: [0, 5, 10, 20, 15, 20, 0, 0]})),
            P("al2", "Lush green", "أخضر غني", p({mixSat: [0, 0, 10, 35, 15, 0, 0, 0], mixLum: [0, 0, 5, 10, 0, 0, 0, 0], mixHue: [0, 0, 0, -10, 0, 0, 0, 0]})),
            P("al3", "Desert warm", "صحراء دافئة", p({temp: 20, con: 12, mixSat: [10, 25, 15, -20, 0, 0, 0, 0], clar: 12})),
            P("al4", "Misty", "ضبابي", p({dehaze: -25, con: -15, sat: -15, curve: fade(0.08)})),
            P("al5", "HDR look", "مظهر HDR", p({hi: -80, sh: 70, clar: 35, tex: 20, vib: 20, wh: 15, bl: -15})),
            P("al6", "Clear water", "مياه صافية", p({mixSat: [0, 0, 0, 0, 35, 25, 0, 0], mixHue: [0, 0, 0, 0, 10, 0, 0, 0], dehaze: 15})),
            P("al7", "Autumn", "خريف", p({temp: 12, mixHue: [0, -10, -20, -50, 0, 0, 0, 0], mixSat: [10, 25, 20, 0, 0, 0, 0, 0]})),
            P("al8", "Blue hour", "الساعة الزرقاء", p({temp: -25, tint: 8, con: 10, vib: 20, grade: Grading({shadowHue: 230, shadowSat: 20})})),
        ]),
        C("cinematic", "Cinematic", "سينمائي", [
            P("c1", "Teal & orange", "فيروزي وبرتقالي", p({con: 15, grade: Grading({shadowHue: 190, shadowSat: 35, highHue: 33, highSat: 28}), sat: -5})),
            P("c2", "Blockbuster", "فيلم ضخم", p({con: 25, hi: -20, clar: 10, vig: -20, grade: Grading({shadowHue: 200, shadowSat: 30, highHue: 40, highSat: 15})})),
            P("c3", "Noir", "نوار", p({bw: true, con: 40, hi: -20, bl: -25, vig: -40, grain: 20})),
            P("c4", "Faded film", "فيلم باهت", p({curve: fade(0.1), sat: -18, temp: 6, grain: 18, grade: Grading({shadowHue: 170, shadowSat: 12})})),
            P("c5", "Night city", "مدينة ليلية", p({temp: -15, tint: 10, con: 18, glow: 25, grade: Grading({shadowHue: 260, shadowSat: 25, highHue: 320, highSat: 15})})),
            P("c6", "Desert film", "فيلم صحراوي", p({temp: 18, con: 10, curve: fade(0.06), grade: Grading({highHue: 38, highSat: 25}), sat: -8})),
            P("c7", "Cold thriller", "إثارة باردة", p({temp: -20, sat: -30, con: 22, grade: Grading({shadowHue: 180, shadowSat: 25}), vig: -25})),
            P("c8", "Dreamy", "حالم", p({exp: 0.2, con: -15, glow: 30, curve: fade(0.06), grade: Grading({highHue: 330, highSat: 15})})),
        ]),
        C("vintage", "Vintage", "عتيق", [
            P("v1", "Kodak-like warm", "فيلم دافئ", p({temp: 14, curve: fade(0.08), grain: 22, sat: -10, grade: Grading({highHue: 45, highSat: 18})})),
            P("v2", "Polaroid", "بولارويد", p({curve: fade(0.12), tint: 8, sat: -20, vig: -25, grain: 15})),
            P("v3", "Sepia", "بني قديم", p({bw: true, grade: Grading({globalHue: 35, globalSat: 35}), curve: fade(0.07), grain: 20})),
            P("v4", "70s", "السبعينات", p({temp: 20, tint: 10, sat: -10, con: -10, curve: fade(0.1), grade: Grading({shadowHue: 30, shadowSat: 20})})),
            P("v5", "Faded green", "أخضر باهت", p({curve: fade(0.1), tint: -10, sat: -15, grade: Grading({shadowHue: 150, shadowSat: 20})})),
            P("v6", "Retro pop", "ريترو", p({con: 20, sat: 15, temp: 10, vig: -30, grain: 15})),
        ]),
        C("bw", "Black & White", "أبيض وأسود", [
            P("b1", "Classic", "كلاسيكي", p({bw: true, con: 15})),
            P("b2", "High contrast", "تباين عالٍ", p({bw: true, con: 45, clar: 20, bl: -20, wh: 20})),
            P("b3", "Soft", "ناعم", p({bw: true, con: -20, curve: fade(0.06)})),
            P("b4", "Dark sky", "سماء داكنة", p({bw: true, con: 20, mixLum: [10, 15, 10, 0, -30, -60, 0, 0]})),
            P("b5", "Grainy", "محبب", p({bw: true, con: 25, grain: 40})),
            P("b6", "Silver", "فضي", p({bw: true, hi: -40, sh: 30, clar: 25, tex: 15})),
            P("b7", "Selenium", "سيلينيوم", p({bw: true, con: 18, grade: Grading({shadowHue: 260, shadowSat: 15, highHue: 40, highSat: 8})})),
        ]),
        C("color", "Warm & Cool", "دافئ وبارد", [
            P("w1", "Sunny", "مشمس", p({temp: 18, vib: 15, exp: 0.1})),
            P("w2", "Cozy", "دافئ ومريح", p({temp: 25, tint: 6, curve: fade(0.05), sat: -5})),
            P("w3", "Crisp cool", "بارد ونقي", p({temp: -18, clar: 12, vib: 10})),
            P("w4", "Arctic", "قطبي", p({temp: -30, sat: -20, exp: 0.15, con: 10})),
            P("w5", "Pastel", "باستيل", p({exp: 0.2, con: -20, sat: -15, tint: 8, curve: fade(0.07)})),
            P("w6", "Vibrant", "حيوي", p({vib: 40, sat: 10, con: 12})),
        ]),
        C("food", "Food", "طعام", [
            P("f1", "Fresh", "طازج", p({exp: 0.2, vib: 25, tex: 20, clar: 10, temp: 5})),
            P("f2", "Dark & moody", "داكن ودرامي", p({exp: -0.3, hi: -30, con: 15, vig: -35, sat: -5})),
            P("f3", "Warm cafe", "مقهى دافئ", p({temp: 15, curve: fade(0.05), tex: 15})),
        ]),
        C("travel", "Travel", "سفر", [
            P("t1", "Postcard", "بطاقة بريدية", p({vib: 30, dehaze: 12, con: 10, clar: 10})),
            P("t2", "Tropical", "استوائي", p({temp: 8, mixSat: [0, 10, 10, 20, 40, 30, 0, 0], vib: 15})),
            P("t3", "Urban", "حضري", p({sat: -20, con: 20, clar: 20, temp: -8})),
            P("t4", "Old town", "المدينة القديمة", p({temp: 12, con: 12, curve: sCurve(0.04), grade: Grading({highHue: 40, highSat: 15})})),
        ]),
    ];
