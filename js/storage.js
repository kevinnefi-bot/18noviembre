const STORAGE_KEY = 'nuestro_primer_mes_v1';
const PHOTOS6_VERSION = 1;
const PHOTOS4_VERSION = 2;

const DEFAULT_LETTER = `Booom Diaaaa, esto de hacerte paginas web o programas se me esta haciendo costumbre haha y es porque esta es forma de demostrarte mi Amor, crando todo esto en el unico lenguaje que entiendo (codigos) hshs, no sabes cuanto me encantasss, de verdad, conocerte ha sido la bendicion mas bonita que Dios pudo darme, porque fuiste esa luz en la oscuridad donde estaba, y eres ese impulso en mi vida a sacar lo mejor de mi, amo quien eres, amo tu forma tan bonita de siempre estar dispuesta a ayudar, amo esa vibra de felicidad que tienes, amo todo de tiii, y quiero mostrarte ese amor que tengo de todas las maneras posibles asi que puedes seguir bajandoo amorrr hshs`;

function placeholderSvg(label, hue) {
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="750"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="${hue}"/><stop offset="100%" stop-color="#43101d"/></linearGradient></defs><rect width="600" height="750" fill="url(#g)"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="#faf4ec" font-family="Georgia,serif" font-size="38">${label}</text></svg>`
  );
}

const defaultState = {
  greeting: 'Meu Amorr',
  letter: DEFAULT_LETTER,
  photos6Version: PHOTOS6_VERSION,
  photos6: [1, 2, 3, 4, 5, 6].map(i => `assets/photos/recuerdo-${i}.png`),
  photos4Version: PHOTOS4_VERSION,
  photos4: [1, 2, 4, 3].map(i => `assets/photos/favorite-${i}.png`),
  vouchers: [
    'Vale por un picnic',
    'Tarde de cocina y pelis',
    'Cena romántica',
    'Vale por 1 deseo cualquiera'
  ],
  claimedVouchers: [false, false, false, false]
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);

    const saved = JSON.parse(raw);
    const state = { ...defaultState, ...saved };
    delete state.videoUrl;
    if (saved.photos6Version !== PHOTOS6_VERSION) {
      state.photos6 = defaultState.photos6.slice();
      state.photos6Version = PHOTOS6_VERSION;
    }
    if (saved.photos4Version !== PHOTOS4_VERSION) {
      state.photos4 = defaultState.photos4.slice();
      state.photos4Version = PHOTOS4_VERSION;
    }
    return state;
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}