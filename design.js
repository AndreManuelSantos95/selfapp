"use strict";

// The four designs. Each one sets data-design on the page (see designs.css) and can add its own drawings.
const LINE = `stroke="#14332F" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`;
const iris = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size})" stroke="#14332F" stroke-width="${2.4 / size}" stroke-linejoin="round"><path d="M0 8 C-14 -8 -20 -34 0 -54 C20 -34 14 -8 0 8Z" fill="#7A62B3"/><path d="M-3 4 C-22 -6 -38 -26 -36 -44 C-18 -42 -6 -22 -3 4Z" fill="#A592D6"/><path d="M3 4 C22 -6 38 -26 36 -44 C18 -42 6 -22 3 4Z" fill="#A592D6"/><path d="M-2 4 C-20 -4 -46 0 -56 22 C-46 40 -26 36 -2 8Z" fill="#7A62B3"/><path d="M2 4 C20 -4 46 0 56 22 C46 40 26 36 2 8Z" fill="#7A62B3"/><path d="M0 6 C-12 14 -14 34 0 48 C14 34 12 14 0 6Z" fill="#A592D6"/><path d="M-8 8 C-20 8 -30 12 -38 20M8 8 C20 8 30 12 38 20M0 14V34" fill="none" stroke="#E0AE45" stroke-width="4" stroke-linecap="round"/></g>`;
const curls = (path) => `<g fill="none" stroke-linecap="round"><path d="${path}" stroke="#14332F" stroke-width="7"/><path d="${path}" stroke="#E0AE45" stroke-width="3"/></g>`;
const bothSides = (drawing) => `${drawing}<g transform="matrix(-1 0 0 1 390 0)">${drawing}</g>`;

const INKED = `stroke="#1B3F94" stroke-width="3.4" stroke-linejoin="round" stroke-linecap="round"`;
const ship = (x, y, size) => `<g transform="translate(${x} ${y}) scale(${size})" stroke="#1B3F94" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="M-6 -62V8M30 -44V8" fill="none"/><path d="M-10 -66 C-44 -46 -50 -20 -46 -6 C-28 -14 -8 -12 6 -4 C10 -26 4 -50 -10 -66Z" fill="#FAFCFF"/><path d="M28 -46 C10 -32 8 -14 12 -4 C24 -10 36 -8 46 -2 C48 -20 42 -36 28 -46Z" fill="#FAFCFF"/><path d="M-22 -44V-18M-34 -31H-10" stroke="#C4452F" stroke-width="6" stroke-linecap="butt"/><path d="M-54 2 C-44 10 30 12 58 -8 C56 14 46 28 34 32 H-34 C-46 26 -54 14 -54 2Z" fill="#1B3F94"/><path d="M-44 14 C-10 20 26 18 50 6" fill="none" stroke="#F0B429"/><path d="M-6 -66l12 -5l-12 -5" fill="#F0B429"/></g>`;

const picture = (box, drawing, className = "") => `<svg class="${className}" viewBox="${box}" aria-hidden="true">${drawing}</svg>`;
const room = (x, y, drawing) => picture(`${x} ${y} 150 154`, drawing);

const DESIGNS = {
  minimal: {
    name: t("Minimalist"), bar: "#ffffff",
    head: ({ weekday, day, month }) => `<h1>${weekday}</h1><p class="day">${day}</p><p>${month}</p>`,
  },
  nouveau: {
    name: "Arte Nova", bar: "#DDE9DC",
    head: ({ date }) => `${picture("0 0 390 330", bothSides(curls("M14 330 C24 220 6 170 62 112 C96 78 146 92 140 124 C136 146 108 142 112 124")) + iris(195, 78, 0.92), "frame")}<h1>A nossa casa</h1><p>${date}</p>`,
    // The stems stretch to the height of the page.
    foot: `<svg class="stems" viewBox="0 330 390 520" preserveAspectRatio="none" aria-hidden="true">${bothSides(curls("M-6 850 C40 760 2 690 16 600 C30 510 4 430 14 330"))}</svg>`,
    apps: {
      groceries: picture("0 0 140 142", `<path d="M24 74 C40 6 100 6 116 74" fill="none" stroke="#14332F" stroke-width="9"/><path d="M24 74 C40 6 100 6 116 74" fill="none" stroke="#E0AE45" stroke-width="4"/><circle cx="50" cy="66" r="20" fill="#C8503C" ${LINE}/><circle cx="88" cy="62" r="22" fill="#E0AE45" ${LINE}/><path d="M66 74 C58 50 64 34 76 26 C82 44 80 60 72 74Z" fill="#1F5A50" ${LINE}/><path d="M16 74H124 C120 112 108 134 70 134 C32 134 20 112 16 74Z" fill="#B98546" ${LINE}/><path d="M18 92 C50 102 90 102 122 92M26 112 C54 122 86 122 114 112M46 76 C48 100 54 122 60 132M94 76 C92 100 86 122 80 132" fill="none" ${LINE}/>`),
      goals: picture("0 0 140 142", `<circle cx="70" cy="66" r="50" fill="#E0AE45" ${LINE}/><path d="M70 66 L120.0 66.0" ${LINE}/><path d="M70 66 L113.3 91.0" ${LINE}/><path d="M70 66 L95.0 109.3" ${LINE}/><path d="M70 66 L70.0 116.0" ${LINE}/><path d="M70 66 L45.0 109.3" ${LINE}/><path d="M70 66 L26.7 91.0" ${LINE}/><path d="M70 66 L20.0 66.0" ${LINE}/><path d="M70 66 L26.7 41.0" ${LINE}/><path d="M70 66 L45.0 22.7" ${LINE}/><path d="M70 66 L70.0 16.0" ${LINE}/><path d="M70 66 L95.0 22.7" ${LINE}/><path d="M70 66 L113.3 41.0" ${LINE}/><circle cx="70" cy="66" r="26" fill="#F6E3B0" ${LINE}/><path d="M6 136 C30 96 52 112 70 84 C88 112 110 96 134 136Z" fill="#1F5A50" ${LINE}/><path d="M70 84 V50 M70 52 C80 44 92 50 100 44 C96 58 84 62 70 62" fill="#C8503C" ${LINE}/>`),
      reading: picture("0 0 140 142", `<path d="M70 44 C52 26 28 26 10 34 V116 C28 108 52 108 70 126 C88 108 112 108 130 116 V34 C112 26 88 26 70 44Z" fill="#FBF6E6" ${LINE}/><path d="M70 44V126" ${LINE}/><path d="M24 52 C36 48 48 50 58 58M24 70 C36 66 48 68 58 76" fill="none" ${LINE}/>${iris(100, 78, 0.42)}<path d="M100 98 C100 106 96 108 92 110" fill="none" ${LINE}/>`),
      weight: picture("0 0 140 142", `<g transform="translate(12 16) scale(.83)"><path d="M70 20V116" stroke="#14332F" stroke-width="9" stroke-linecap="round"/><path d="M70 20V116" stroke="#E0AE45" stroke-width="4" stroke-linecap="round"/><path d="M14 44 C36 20 104 20 126 44" fill="none" stroke="#14332F" stroke-width="9" stroke-linecap="round"/><path d="M14 44 C36 20 104 20 126 44" fill="none" stroke="#E0AE45" stroke-width="4" stroke-linecap="round"/><path d="M14 44 L2 84 H34Z M126 44 L106 76 H138Z" fill="none" ${LINE}/><path d="M0 84 H36 C34 100 4 100 0 84Z M104 76 H140 C138 92 108 92 104 76Z" fill="#7A62B3" ${LINE}/><path d="M40 134 C46 112 94 112 100 134Z" fill="#1F5A50" ${LINE}/></g>`),
      medicines: picture("0 0 220 112", `<path d="M108 58 L148 8" stroke="#14332F" stroke-width="15" stroke-linecap="round"/><path d="M108 58 L148 8" stroke="#E0AE45" stroke-width="9" stroke-linecap="round"/><path d="M62 48H158C158 76 140 92 124 94V100H138V108H82V100H96V94C80 92 62 76 62 48Z" fill="#B98546" ${LINE}/><path d="M56 42H164V52H56Z" fill="#E0AE45" ${LINE}/><path d="M110 60V84M98 72H122" stroke="#FBF6E6" stroke-width="7" stroke-linecap="round"/>${iris(28, 68, 0.5)}<path d="M28 92C28 102 34 106 42 108" fill="none" ${LINE}/>${iris(192, 68, 0.5)}<path d="M192 92C192 102 186 106 178 108" fill="none" ${LINE}/>`),
    },
    hero: () => picture("0 0 390 262", `<g fill="none" stroke="#E0AE45" stroke-width="3" stroke-linecap="round"><circle cx="195" cy="124" r="112"/><circle cx="195" cy="124" r="103" stroke-width="1.5"/>${bothSides(`<path d="M-4 250 C60 250 60 160 40 120 C24 84 50 48 78 66 C96 80 78 102 66 90"/>`)}</g>${iris(195, 226, 0.6)}`),
    chart: ({ points, x, y }) => points.length > 26 ? "" : points.slice(0, -1).map(({ measured_on: date, kg }, index) => index % 2 && points.length > 8 ? "" :
      `<path d="M0 0 C8 -12 24 -12 32 0 C24 10 8 10 0 0Z" transform="translate(${x(date)} ${y(kg)}) rotate(${index % 4 ? 128 : -48}) scale(.7)" fill="#5E9A7D" stroke="#14332F" stroke-width="2"/>`).join(""),
    end: (x, y) => iris(x - 4, y - 4, 0.34),
  },
  azulejo: {
    name: "Azulejo", bar: "#1B3F94",
    head: ({ date, names }) => `<p class="log">Diário de bordo de</p><h1>${names}</h1><p>${date}</p>`,
    apps: {
      groceries: picture("0 0 140 124", `<path d="M30 62 C38 8 102 8 110 62" fill="none" ${INKED}/><circle cx="54" cy="56" r="15" fill="#F0B429" ${INKED}/><circle cx="82" cy="52" r="17" fill="#F0B429" ${INKED}/><path d="M66 60 C58 44 62 32 70 26 C78 34 78 48 72 60Z" fill="#6D92D2" ${INKED}/><path d="M20 62H120L108 116H32Z" fill="#6D92D2" ${INKED}/><path d="M26 80H114M30 98H110M46 62L52 116M70 62V116M94 62L88 116" ${INKED}/>`),
      goals: picture("0 0 140 124", `<circle cx="70" cy="62" r="42" fill="none" ${INKED}/><ellipse cx="70" cy="62" rx="42" ry="15" fill="none" ${INKED}/><ellipse cx="70" cy="62" rx="16" ry="42" fill="none" ${INKED}/><path d="M28 86 C40 60 96 36 112 38 L114 48 C96 52 50 74 34 96Z" fill="#F0B429" ${INKED}/><path d="M70 8V20M70 104V118M54 118H86" ${INKED}/>`),
      reading: picture("0 0 140 124", `<path d="M70 34 C54 20 32 20 14 26 V100 C32 94 54 94 70 108 C86 94 108 94 126 100 V26 C108 20 86 20 70 34Z" fill="#FAFCFF" ${INKED}/><path d="M70 34V108M28 44 C38 41 48 43 56 48M28 58 C38 55 48 57 56 62M28 72 C38 69 48 71 56 76" fill="none" ${INKED}/><path d="M84 48 C94 43 104 41 114 44M84 62 C94 57 104 55 114 58M84 76 C94 71 104 69 114 72" fill="none" ${INKED}/><path d="M64 28V92L70 85L76 92V28Z" fill="#F0B429" ${INKED}/>`),
      weight: picture("0 0 140 124", `${ship(68, 78, 0.86)}<path d="M4 112 q11 -9 22 0 t22 0 t22 0 t22 0 t22 0 t22 0" fill="none" stroke="#6D92D2" stroke-width="3.4"/>`),
      // Old pharmacy jars
      medicines: picture("0 0 240 116", `<path d="M92 30C92 40 86 44 86 56V88C86 98 92 100 92 108H148C148 100 154 98 154 88V56C154 44 148 40 148 30Z" fill="#FAFCFF" ${INKED}/><path d="M88 30H152L146 18H94ZM112 18C112 8 128 8 128 18Z" fill="#6D92D2" ${INKED}/><path d="M86 56H154M86 88H154" ${INKED}/><path d="M120 61V83M109 72H131" stroke="#C4452F" stroke-width="7"/><path d="M28 52C28 60 24 62 24 70V92C24 100 28 102 28 108H68C68 102 72 100 72 92V70C72 62 68 60 68 52Z" fill="#F0B429" ${INKED}/><path d="M24 52H72L66 42H30ZM24 72H72M24 90H72" fill="#FAFCFF" ${INKED}/><path d="M172 52C172 60 168 62 168 70V92C168 100 172 102 172 108H212C212 102 216 100 216 92V70C216 62 212 60 212 52Z" fill="#F0B429" ${INKED}/><path d="M168 52H216L210 42H174ZM168 72H216M168 90H216" fill="#FAFCFF" ${INKED}/>`),
    },
    goalName: t("Port, goal"),
    // Land below the goal line, but only while the whole route is above it.
    under: ({ points, goal, y, width, height }) => goal && points.every(({ kg }) => kg >= goal.kg)
      ? `<path d="M0 ${y(goal.kg)} q${width / 8} -9 ${width / 4} 0 t${width / 4} 0 t${width / 4} 0 t${width / 4} 0 V${height} H0Z" fill="#F8D98B"/>` : "",
    end: (x, y) => ship(x - 14, y - 15, 0.4),
  },
  house: {
    name: t("The house"), bar: "#5B56A8",
    head: ({ date, greeting }) => `<h1>${greeting}</h1><p>${date}</p>${picture("0 88 390 226", `<circle cx="322" cy="120" r="30" fill="#FFF1B8"/><circle cx="309" cy="112" r="27" fill="#5B56A8"/><g fill="#FFF1B8"><circle cx="52" cy="150" r="3"/><circle cx="106" cy="196" r="2.5"/><circle cx="250" cy="152" r="3"/><circle cx="360" cy="214" r="3"/><circle cx="24" cy="218" r="2.5"/></g><path d="M272 196h34v74h-34z" fill="#C8472F"/><rect x="266" y="188" width="46" height="14" rx="4" fill="#8F2F22"/><path d="M290 178C276 164 304 156 290 140C280 128 298 120 294 108" fill="none" stroke="#C9C6F0" stroke-width="7" stroke-linecap="round"/><path d="M195 178L380 308H10Z" fill="#E8583B" stroke="#E8583B" stroke-width="12" stroke-linejoin="round"/><path d="M42 296H348M80 268H310M118 240H272M156 212H234" stroke="#C8472F" stroke-width="5" stroke-linecap="round"/><circle cx="195" cy="258" r="25" fill="#FFE08A" stroke="#FFFDF6" stroke-width="7"/><path d="M195 233V283M170 258H220" stroke="#FFFDF6" stroke-width="5"/>`, "roof")}`,
    foot: picture("0 0 390 96", `<path d="M0 22C90 -2 200 38 390 4V96H0Z" fill="#2F6662"/><g transform="translate(300 58)"><path d="M-34 0C-38 -26 10 -30 24 -20L30 -40C48 -44 58 -34 60 -24L44 -16C40 0 36 8 34 20H24L20 2H-16L-20 20H-30Z" fill="#E9A15B"/><path d="M32 -40c-8 2-10 14-6 22 6-2 12-12 12-22Z" fill="#8A4F22"/><circle cx="46" cy="-31" r="2.6"/><circle cx="60" cy="-25" r="3.4"/><path d="M-34 0C-48 -6 -48 -20 -42 -26" fill="none" stroke="#E9A15B" stroke-width="8" stroke-linecap="round"/></g>`, "garden"),
    apps: {
      groceries: room(40, 322, `<g><path d="M40 350H190" stroke="#fff" stroke-width="6"/><path d="M56 350V344h16v6M84 350v-14h12v14M108 350v-10h20v10" fill="#2B2350"/><rect x="136" y="368" width="42" height="108" rx="7" fill="#FFFDF6"/><path d="M136 408H178M144 384v12M144 420v18" stroke="#2B2350" stroke-width="4" stroke-linecap="round"/><rect x="48" y="430" width="78" height="46" fill="#C98A2B"/><rect x="44" y="422" width="86" height="10" rx="3" fill="#2B2350"/><path d="M60 422C58 398 104 398 102 422Z" fill="#E8583B"/><path d="M81 402v-8" stroke="#2B2350" stroke-width="4" stroke-linecap="round"/><path d="M70 390c-5-7 5-9 0-17M90 390c-5-7 5-9 0-17" fill="none" stroke="#FFFDF6" stroke-width="4" stroke-linecap="round"/></g>`),
      goals: room(200, 322, `<g><path d="M200 476H350" stroke="#5FB39B" stroke-width="10"/><path d="M216 474V350" stroke="#2B2350" stroke-width="5"/><path d="M218 352h44l-10 12 10 12h-44Z" fill="#E8583B"/><circle cx="298" cy="386" r="15" fill="#F4B58A"/><path d="M284 380c4-14 26-14 29 1-9-3-20-3-29-1Z" fill="#2B2350"/><path d="M296 402L290 436" stroke="#5B56A8" stroke-width="20" stroke-linecap="round"/><path d="M292 438L310 452L306 472M288 438L270 450L256 442" fill="none" stroke="#2B2350" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/><path d="M298 406L320 418L334 406M292 408L274 416L268 404" fill="none" stroke="#F4B58A" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`),
      reading: room(40, 540, `<g><path d="M48 580H122M48 626H122" stroke="#2B2350" stroke-width="5"/><g><rect x="52" y="552" width="10" height="26" fill="#5B56A8"/><rect x="64" y="548" width="12" height="30" fill="#FFFDF6"/><rect x="78" y="556" width="9" height="22" fill="#E8583B"/><rect x="96" y="552" width="12" height="26" fill="#3E7F7A" transform="rotate(12 102 565)"/><rect x="54" y="596" width="12" height="28" fill="#FFD166"/><rect x="68" y="600" width="9" height="24" fill="#5B56A8"/><rect x="79" y="594" width="13" height="30" fill="#3E7F7A"/></g><path d="M150 556v86" stroke="#2B2350" stroke-width="4"/><path d="M134 580L142 554H164L172 580Z" fill="#FFE08A"/><path d="M104 694V658C104 640 146 640 146 658V672H176V694Z" fill="#C8472F"/><path d="M108 694v6M172 694v6" stroke="#2B2350" stroke-width="6"/><path d="M150 668l12-5 12 5v-14l-12-5-12 5Z" fill="#FFFDF6"/></g>`),
      weight: room(200, 540, `<g><path d="M200 640H350" stroke="#C7DBF7" stroke-width="3"/><rect x="214" y="560" width="50" height="60" rx="25" fill="#FFFDF6"/><path d="M226 606l22-34" stroke="#A9C7F2" stroke-width="5" stroke-linecap="round"/><rect x="286" y="560" width="50" height="30" rx="4" fill="#E8583B"/><path d="M294 560v44h34v-44" fill="#FFD166"/><path d="M200 680H350V694H200Z" fill="#7FA6DE"/><rect x="232" y="664" width="86" height="20" rx="8" fill="#FFFDF6"/><path d="M252 664a23 23 0 0 1 46 0Z" fill="#2B2350"/><path d="M275 661l9-13" stroke="#FFD166" stroke-width="4" stroke-linecap="round"/></g>`),
      medicines: picture("0 0 310 112", `<path d="M0 104H310V112H0Z" fill="#3E7F7A"/><rect x="24" y="16" width="92" height="74" rx="6" fill="#FFFDF6"/><path d="M70 30V58M56 44H84" stroke="#E8583B" stroke-width="10"/><path d="M24 74H116" stroke="#C9C6F0" stroke-width="4"/><circle cx="106" cy="82" r="3" fill="#2B2350"/><path d="M142 62H290" stroke="#2B2350" stroke-width="5"/><rect x="152" y="30" width="24" height="30" rx="4" fill="#5B56A8"/><rect x="155" y="22" width="18" height="8" rx="2" fill="#FFFDF6"/><rect x="155" y="40" width="18" height="10" fill="#FFFDF6"/><rect x="186" y="38" width="34" height="22" rx="3" fill="#E8583B"/><path d="M203 43V55M197 49H209" stroke="#FFFDF6" stroke-width="4"/><path d="M234 60V34L240 26V18H250V26L256 34V60Z" fill="#C98A2B"/><rect x="234" y="40" width="22" height="12" fill="#FFFDF6"/><rect x="266" y="34" width="18" height="26" rx="4" fill="#FFD166"/><g transform="translate(176 86) rotate(-14)"><rect x="-24" y="-9" width="48" height="18" rx="9" fill="#F4B58A"/><rect x="-8" y="-9" width="16" height="18" fill="#FFFDF6"/></g><rect x="224" y="78" width="46" height="18" rx="9" fill="#FFFDF6"/><path d="M247 78H261A9 9 0 0 1 261 96H247Z" fill="#E8583B"/>`),
    },
    // The needle runs from 40 to 120 kg.
    hero: (kg) => picture("70 130 250 136", `<path d="M75 262a120 120 0 0 1 240 0Z" fill="#FFE08A"/>${Array.from({ length: 13 }, (_, index) => `<path d="M0 -108V-${index % 2 ? 94 : 86}" stroke="#2B2350" stroke-width="${index % 2 ? 4 : 6}" stroke-linecap="round" transform="translate(195 262) rotate(${index * 12 - 72})"/>`).join("")}<path d="M0 0V-86" stroke="#E8583B" stroke-width="9" stroke-linecap="round" transform="translate(195 262) rotate(${Math.max(-72, Math.min(72, (kg - 80) * 1.8))})"/><path d="M179 262a16 16 0 0 1 32 0Z" fill="#E8583B"/>`),
    under: ({ points, x, y, height, bottom }) => `<path d="M${x(points[0].measured_on)} ${height - bottom} ${points.map(({ measured_on: date, kg }) => `L${x(date)} ${y(kg)}`).join(" ")} V${height - bottom}Z" fill="#9ED8C6"/>`,
    end: (x, y) => `<g transform="translate(${x} ${y})"><path d="M0 0V-34" stroke="#2B2350" stroke-width="4" stroke-linecap="round"/><path d="M-1 -34h-24l6 7-6 7h24Z" fill="#E8583B"/></g>`,
  },
};

/* ---------- Choosing and remembering ---------- */

const currentDesign = () => DESIGNS[document.documentElement.dataset.design];

function setDesign(id) {
  document.documentElement.dataset.design = id;
  document.querySelector("meta[name=theme-color]").content = DESIGNS[id].bar;
}
// Runs before the page is drawn, so the right design shows from the first moment.
setDesign(DESIGNS[localStorage.getItem("design")] ? localStorage.getItem("design") : "minimal");

function renderHome() {
  const now = new Date(), part = (options) => capital(now.toLocaleDateString(LOCALE, options));
  const names = el("span", "", familyView().people.sort((a, b) => a.position - b.position).map(({ name }) => name).join(" & ") || "Família").innerHTML;
  $("home-head").innerHTML = currentDesign().head({
    names, weekday: part({ weekday: "long" }), day: now.getDate(), month: part({ month: "long" }),
    date: part({ weekday: "long", day: "numeric", month: "long" }),
    greeting: now.getHours() < 12 ? t("Good morning") : now.getHours() < 18 ? t("Good afternoon") : t("Good evening"),
  });
  $("home-foot").innerHTML = currentDesign().foot ?? "";
  for (const art of document.querySelectorAll("[data-art]")) art.innerHTML = currentDesign().apps?.[art.dataset.art] ?? "";
  $("design").value = document.documentElement.dataset.design;
}

function setSummary(app, value, text) {
  $(`home-${app}-value`).textContent = value;
  $(`home-${app}`).textContent = text;
}

function choose(name, value) {
  localStorage.setItem(name, value);
  localStorage.setItem(`${name}.unsent`, "true");
}

// Design and language are kept on this phone and in the login, so they follow the person to a new phone.
async function shareChoices() {
  if (!db || !load("signedIn", false)) return;
  const unsent = ["design", "language"].filter((name) => localStorage.getItem(`${name}.unsent`));
  if (unsent.length) {
    const data = Object.fromEntries(unsent.map((name) => [name, localStorage.getItem(name)]));
    const { error } = await db.auth.updateUser({ data });
    if (!error) for (const name of unsent) if (localStorage.getItem(name) === data[name]) localStorage.removeItem(`${name}.unsent`);
    return;
  }
  const { data } = await db.auth.getUser(), saved = data.user?.user_metadata ?? {};
  if (DESIGNS[saved.design] && saved.design !== localStorage.getItem("design") && !localStorage.getItem("design.unsent")) {
    localStorage.setItem("design", saved.design);
    setDesign(saved.design);
    renderHome();
    renderFamily();
  }
  if (LANGUAGES[saved.language] && saved.language !== language && !localStorage.getItem("language.unsent")) {
    localStorage.setItem("language", saved.language);
    location.reload();
  }
}
