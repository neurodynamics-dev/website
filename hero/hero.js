/* ============================================================
   NeuroDynamics · Hero em glifos
   Os clipes do hero passam por um shader WebGL2: o vídeo desfocado
   vira fundo, mapeado na família de cor do clipe, e por cima corre
   uma grade de glifos em Obel Mono (N R O · U F M G · 1 3 6 e sinais).
   Cada visita mostra três clipes de 8 s, troca por dissolução de
   glifos e fecha com o símbolo da marca desenhado pelo mesmo efeito.

   Uso: NDHero.montar(secao, textos) devolve nada; NDHero.desmontar()
   solta tudo (vídeos, GL, ouvintes). O site chama os dois a cada rota.

   Vídeos: fora do git. Base em window.ND_HERO_MEDIA, ou ?midia=local
   (pasta media/hero/, ignorada pelo git), ou o padrão no R2.
   Pôsteres (480×270, webp) ficam no repositório, em hero/posters/,
   para o primeiro quadro já sair com o efeito.
   ============================================================ */
(function () {
  'use strict';

  const AQUI = (document.currentScript && document.currentScript.src)
    ? new URL('.', document.currentScript.src).href : 'hero/';
  const MIDIA_PADRAO = 'https://media.neurodynamics.dev/hero/v1/';

  function baseMidia() {
    const q = new URLSearchParams(location.search).get('midia');
    if (q === 'local' || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return new URL('../media/hero/', AQUI).href;
    return window.ND_HERO_MEDIA || MIDIA_PADRAO;
  }

  /* ---- catálogo ------------------------------------------------
     fam: família de cor (uma por superfície). foco: onde o recorte
     "cover" se apoia (0 = borda esquerda/topo, 1 = direita/base).
     grupo: clipes que só passam juntos e nessa ordem. */
  const CLIPES = [
    { id: '01',  fam: 'cortex',   chave: 'gait',     foco: [0.62, 0.34] },
    { id: '04a', fam: 'lumen',    chave: 'prosth',   foco: [1, 0.50], ex: 0.85 },
    { id: '04b', fam: 'lumen',    chave: 'emg',      foco: [0.78, 0.45] },
    { id: '05',  fam: 'dendrito', chave: 'eeg',      foco: [0.55, 0.42] },
    { id: '06',  fam: 'nexo',     chave: 'gaze',     foco: [1, 1], zoom: 0.7, ex: 0.85, mask: [0.69, 0.69, 0.42, 0.75], olhar: true },
    { id: '07',  fam: 'ion',      chave: 'breath',   foco: [0.80, 0.50] },
    { id: '08',  fam: 'cortex',   chave: 'surgery',  foco: [0.60, 0.40] },
    { id: '09a', fam: 'impulso',  chave: 'imaging',  foco: [0.75, 0.50], grupo: 'img' },
    { id: '09b', fam: 'impulso',  chave: 'ct',       foco: [0.95, 0.50], zoom: 0.76, ex: 0.62, grupo: 'img' },
    { id: '13',  fam: 'iris',     chave: 'cells',    foco: [0.75, 0.50], grupo: 'img' },
    { id: '10',  fam: 'plexo',    chave: 'lab',      foco: [0.75, 0.45] },
    { id: '11',  fam: 'retina',   chave: 'fill',     foco: [0.55, 0.50] }
  ];
  const POR_VISITA = 3;
  const DUR_CLIPE = 7.9;     // s, os clipes têm 7,9 a 8 s
  const DUR_LOGO = 6.5;      // s, o fechamento
  const TRANS = 1.4;         // s, dissolução entre um e outro
  const CHAVE_VISTOS = 'nd-hero-vistos';

  /* glifos: os da marca e os sinais. A rampa é ordenada pela tinta
     medida de cada glifo, então a ordem aqui não importa. */
  const MARCA = ['N', 'R', 'O', 'U', 'F', 'M', 'G', '1', '3', '6'];
  const SINAIS = ['·', ':', '+', '×', '/', '◇', '▫', '▪', '◆', '∴'];

  /* o símbolo do imagotipo (brand/assets/logo-imagotipo-*.svg), 264×264 */
  const SIMBOLO = 'M186.349 264C198.326 263.712 208.917 256.308 217.105 248.136C218.662 246.582 220.161 244.969 221.603 243.307C224.732 239.703 227.591 235.871 230.144 231.838C240.517 215.446 246.145 195.801 248.115 176.605C248.614 171.741 248.832 167.055 248.934 162.171C249.123 153.188 248.594 144.333 243.914 136.392C243.036 134.901 242.029 133.486 240.907 132.168C239.496 130.512 237.904 129.011 236.172 127.695C234.026 126.063 231.667 124.721 229.185 123.672C225.88 122.276 222.371 121.402 218.819 120.933C213.104 120.18 207.289 120.447 201.592 121.224C198.358 121.665 195.149 122.277 191.967 122.996C183.21 124.974 175.169 127.712 166.971 131.36L166.971 131.36C165.567 131.985 164.172 132.63 162.785 133.294L162.785 133.294C159.038 135.089 155.386 137.053 151.731 139.028C148.514 140.766 145.296 142.505 142.079 144.243C139.454 137.705 136.859 131.154 134.308 124.587C132.831 120.784 131.361 116.979 129.931 113.159C127.867 107.649 125.89 102.107 123.927 96.561C120.09 85.725 116.298 74.87 112.041 64.19C110.01 59.093 107.892 54.024 105.568 49.053C102.992 43.545 100.17 38.149 97.111 32.894C90.009 20.694 80.769 8.581 67.346 3.013C65.405 2.207 63.401 1.552 61.357 1.064C58.615 0.409 55.805 0.055 52.986 0C102.732 0 152.477 0 202.223 0C211.668 0 221.112 0 230.557 0C232.807 0 235.057 0 237.307 0C239.284 0 241.11 -0.037 243.081 0.245C248.634 1.039 253.827 3.781 257.613 7.921C260.925 11.542 263.092 16.15 263.768 21.011C264.031 22.902 264 24.666 264 26.563C264 28.69 264 30.816 264 32.942C264 43.252 264 53.562 264 63.872C264 110.132 264 156.391 264 202.651C264 212.17 264 221.688 264 231.207C264 233.309 264 235.411 264 237.512C264 239.39 264.028 241.117 263.768 242.99C263.098 247.802 260.969 252.366 257.712 255.97C253.934 260.151 248.729 262.93 243.153 263.744C241.122 264.041 239.268 264 237.232 264C234.883 264 232.534 264 230.185 264C215.573 264 200.961 264 186.349 264ZM150.976 166.151C154.717 164.13 158.458 162.108 162.199 160.087C164.613 158.782 167.019 157.461 169.463 156.212C173.536 154.132 177.699 152.224 181.962 150.564C187.258 148.502 192.512 146.925 198.066 145.718C202.142 144.831 206.291 144.143 210.467 144.013C213.048 143.933 215.689 144.048 218.198 144.706C219.672 145.092 221.137 145.685 222.301 146.692C224.07 148.222 224.724 150.535 225.073 152.766C225.429 155.037 225.477 157.351 225.465 159.645C225.453 161.77 225.397 163.898 225.314 166.022C224.895 176.731 223.19 187.437 220.019 197.681C217.63 205.395 214.383 212.889 210.012 219.693C207.514 223.582 204.631 227.227 201.426 230.558C198.981 233.1 196.332 235.493 193.387 237.445C191.63 238.611 189.723 239.673 187.672 240.216C186.638 240.49 185.495 240.649 184.45 240.336C183.691 240.109 183.028 239.626 182.446 239.101C181.4 238.159 180.547 237.008 179.794 235.824C178.64 234.009 177.723 232.051 176.855 230.087C175.617 227.282 174.519 224.418 173.417 221.558C172.234 218.49 171.024 215.432 169.815 212.375C168.096 208.03 166.366 203.689 164.61 199.359C162.901 195.143 161.164 190.938 159.434 186.731C156.613 179.872 153.788 173.014 150.976 166.151ZM19.802 263.569C22.61 262.165 25.365 260.657 28.094 259.105C29.877 258.09 31.654 257.063 33.408 255.998C36.048 254.393 38.644 252.715 41.204 250.984C48.515 246.037 55.518 240.658 62.534 235.307C68.038 231.109 73.525 226.89 78.966 222.611C89.071 214.664 99.066 206.58 109.084 198.526C111.608 196.497 114.134 194.47 116.663 192.447C117.223 191.999 117.783 191.552 118.343 191.105C118.884 190.672 119.43 190.248 119.925 189.762C120.789 188.912 121.521 187.929 122.085 186.857C124.618 182.049 123.51 176.102 119.417 172.528C118.448 171.682 117.341 170.998 116.151 170.509C114.87 169.983 113.497 169.686 112.113 169.636C109.985 169.559 107.849 170.071 105.987 171.104C104.986 171.659 104.115 172.388 103.225 173.099C102.124 173.978 101.024 174.858 99.924 175.739C93.191 181.134 86.48 186.556 79.75 191.954C73.541 196.935 67.316 201.896 61.043 206.796C56.874 210.053 52.673 213.268 48.466 216.476C45.754 218.545 43.045 220.619 40.319 222.67C35.322 226.429 30.263 230.115 25.014 233.517C22.046 235.441 19.007 237.243 15.928 238.984C11.096 241.717 6.144 244.33 0.894 246.173C0.442 244.553 0.16 242.887 0.051 241.209C-0.047 239.703 0 238.059 0 236.538C0 233.423 0 230.308 0 227.193C0 215.895 0 204.597 0 193.3C0 156.242 0 119.184 0 82.125C4.484 73.174 9.45 64.461 14.827 56.016C19.84 48.142 25.645 39.964 32.45 33.543C36.065 30.132 40.127 27.04 44.751 25.136C48.228 23.705 51.588 23.052 55.328 23.8C61.341 25.003 66.215 29.773 69.902 34.408C73.136 38.472 75.835 42.936 78.362 47.465C80.542 51.373 82.582 55.359 84.467 59.417C85.748 62.175 86.952 64.969 88.122 67.775C92.72 78.798 96.699 90.065 100.68 101.321C103.498 109.293 106.327 117.261 109.343 125.161C116.282 143.339 123.604 161.368 130.992 179.367C133.433 185.314 135.882 191.257 138.326 197.202C140 201.272 141.678 205.341 143.327 209.421C145.068 213.73 146.785 218.049 148.493 222.372C149.429 224.74 150.366 227.108 151.282 229.484C155.265 239.81 159.342 250.851 168.334 257.93C169.577 258.909 170.895 259.792 172.279 260.56C173.987 261.507 175.795 262.275 177.665 262.839C180.057 263.56 182.546 263.942 185.043 264C148.119 264 111.195 264 74.271 264C62.506 264 50.742 264 38.978 264C35.345 264 31.712 264 28.079 264C27.164 264 26.25 264 25.335 264C24.569 264 23.803 264.006 23.037 263.964C21.952 263.904 20.869 263.774 19.802 263.569ZM51.445 0C49.494 0.038 47.543 0.209 45.617 0.529C42.593 1.032 39.636 1.899 36.782 3.01C26.419 7.045 17.733 14.333 10.402 22.556C8.724 24.438 7.111 26.376 5.551 28.357C3.624 30.803 1.78 33.314 0 35.869C0 33.003 0 30.137 0 27.272C0 25.964 -0.033 24.651 0.021 23.344C0.092 21.665 0.337 19.995 0.75 18.366C1.328 16.091 2.237 13.902 3.439 11.886C7.101 5.746 13.356 1.485 20.409 0.324C22.565 -0.031 24.312 0 26.469 0C28.618 0 30.768 0 32.917 0C39.093 0 45.269 0 51.445 0Z';

  /* ---- shaders -------------------------------------------------- */
  const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0.0, 1.0); }`;

  /* O efeito roda em três passadas, para caber em qualquer GPU:
     1. fundo difuso numa textura pequena; 2. uma amostra por célula da grade
     (glifo, cor, contorno); 3. por pixel, só juntar fundo e letra. */
  const COMUM = `precision highp float;
out vec4 o;
uniform vec2 uRes, uCell, uMouse, uShake, uAtlasGrid;
uniform float uTime, uDpr, uMix, uMouseAmt, uSweep, uDarkMin, uDarkMax, uIntro;
uniform sampler2D uA, uB, uLogo, uAtlas, uUI, uBg, uCel;
uniform vec2 uOut;                   // tamanho do alvo desta passada
uniform float uUiA, uUiB;             // a interface do Zéfiro entra na imagem do clipe 06
uniform float uKindA, uKindB, uAspA, uAspB, uZoomA, uZoomB, uExA, uExB, uRampN;
uniform vec2 uFocA, uFocB;
uniform vec4 uMaskA, uMaskB;         // máscara radial na textura: cx, cy, raio, maciez (raio 0 = sem)
uniform vec4 uLogoRect;              // cx, cy, lado (px do dispositivo), presença
uniform vec3 uPalA[5], uPalB[5];     // dark, primary, medium, light, acento
uniform vec4 uRip[4];                // x, y, início, força

float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float luma(vec3 c){ return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
float ruido(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float fbm(vec2 p){ return 0.55*ruido(p) + 0.3*ruido(p*2.03+7.1) + 0.15*ruido(p*4.1+3.3); }

vec2 cover(vec2 s, float asp, vec2 foc, float zoom){
  float R = uRes.x / uRes.y;
  vec2 sc = R > asp ? vec2(1.0, asp / R) : vec2(R / asp, 1.0);
  sc /= zoom;
  return (1.0 - sc) * foc + s * sc;
}
float logoAt(vec2 px, float lod){
  vec2 l = (px - (uLogoRect.xy - uLogoRect.z*0.5)) / uLogoRect.z;
  if (l.x < 0.0 || l.y < 0.0 || l.x > 1.0 || l.y > 1.0) return 0.0;
  return textureLod(uLogo, l, lod).r;
}
/* a mídia nunca termina em borda: as margens e, quando há, o recorte
   do clipe (o olho) se dissolvem em preto antes de chegar na tela */
float macio(vec2 uv, float asp, vec4 mk){
  float w = smoothstep(0.0, 0.16, uv.x) * smoothstep(0.0, 0.16, 1.0 - uv.x)
          * smoothstep(0.0, 0.2, uv.y) * smoothstep(0.0, 0.2, 1.0 - uv.y);
  if (mk.z > 0.0){
    float d = length(vec2((uv.x - mk.x) * asp, uv.y - mk.y));
    w *= 1.0 - smoothstep(mk.z * (1.0 - mk.w), mk.z, d);
  }
  return w;
}
vec3 fonte(sampler2D t, float kind, float asp, vec2 foc, float zoom, vec4 mk, float ui, vec2 s, float blur){
  if (kind > 0.5){
    float lodL = log2(max(1.0, 512.0 * uCell.x / uLogoRect.z)) + blur;
    return vec3(logoAt(s * uRes, lodL));
  }
  float R = uRes.x / uRes.y;
  float vis = (R > asp ? 1.0 : R / asp) / zoom;
  float tw = float(textureSize(t, 0).x);
  float lod = log2(max(1.0, tw * vis * uCell.x / uRes.x)) + blur;
  vec2 uv = cover(s, asp, foc, zoom) + uShake;
  vec3 c = textureLod(t, uv, lod).rgb * macio(uv, asp, mk);
  if (ui > 0.0){
    /* a interface vive atrás do mesmo filtro: desfoque, cor e glifos */
    /* um desfoque mais curto que o do vídeo: a interface fica fosca, não some */
    float lodU = max(0.0, log2(max(1.0, float(textureSize(uUI, 0).x) * uCell.x / uRes.x)) - 1.2 + blur * 0.5);
    vec4 u = textureLod(uUI, s + uShake * 0.6, lodU);
    c = c * (1.0 - u.a * ui * 0.8) + u.rgb * ui * 0.8;
  }
  return c;
}
vec3 rampa(vec3 P[5], float t){
  t = clamp(t, 0.0, 1.0);
  vec3 a = P[0]*0.18;
  vec3 c = mix(a, P[0], smoothstep(0.0, 0.28, t));
  c = mix(c, P[1], smoothstep(0.24, 0.55, t));
  c = mix(c, P[2], smoothstep(0.52, 0.80, t));
  c = mix(c, P[3], smoothstep(0.78, 1.0, t));
  return c;
}
vec3 palMix(int i, float m){ return mix(uPalA[i], uPalB[i], m); }

#define FA(q, b) (fonte(uA, uKindA, uAspA, uFocA, uZoomA, uMaskA, uUiA, q, b) * uExA)
#define FB(q, b) (fonte(uB, uKindB, uAspB, uFocB, uZoomB, uMaskB, uUiB, q, b) * uExB)

/* contorno: gradiente da luminância em duas escalas; a escala larga
   faz o glifo esmaecer aos poucos conforme se afasta da borda */
float contorno(float m, vec2 q){
  vec2 d1 = uCell / uRes * 1.6, d2 = uCell / uRes * 4.5;
  float gx1 = luma(mix(FA(q + vec2(d1.x, 0.0), 1.0), FB(q + vec2(d1.x, 0.0), 1.0), m)) - luma(mix(FA(q - vec2(d1.x, 0.0), 1.0), FB(q - vec2(d1.x, 0.0), 1.0), m));
  float gy1 = luma(mix(FA(q + vec2(0.0, d1.y), 1.0), FB(q + vec2(0.0, d1.y), 1.0), m)) - luma(mix(FA(q - vec2(0.0, d1.y), 1.0), FB(q - vec2(0.0, d1.y), 1.0), m));
  float gx2 = luma(mix(FA(q + vec2(d2.x, 0.0), 2.6), FB(q + vec2(d2.x, 0.0), 2.6), m)) - luma(mix(FA(q - vec2(d2.x, 0.0), 2.6), FB(q - vec2(d2.x, 0.0), 2.6), m));
  float gy2 = luma(mix(FA(q + vec2(0.0, d2.y), 2.6), FB(q + vec2(0.0, d2.y), 2.6), m)) - luma(mix(FA(q - vec2(0.0, d2.y), 2.6), FB(q - vec2(0.0, d2.y), 2.6), m));
  float perto = length(vec2(gx1, gy1)) * 3.2;
  float longe = length(vec2(gx2, gy2)) * 2.2;
  return clamp(max(perto, longe * 0.55), 0.0, 1.0);
}

/* compartilhado pelas passadas de fundo e de células */
float escurece(vec2 s){
  float esc = min(uDarkMax, mix(uDarkMin, 1.0, smoothstep(0.1, 0.72, s.x)));
  return esc * mix(1.0, 0.45, smoothstep(0.76, 0.93, s.y));
}
float bolhas(vec2 s){
  float R = uRes.x / uRes.y, t = uTime; vec2 fq = vec2(s.x * R, s.y);
  float bol = 0.0;
  for (int i = 0; i < 4; i++){
    float fi = float(i);
    vec2 c = vec2(0.55 + 0.38 * sin(t * (0.05 + fi * 0.013) + fi * 2.1), 0.5 + 0.38 * cos(t * (0.04 + fi * 0.011) + fi * 1.7));
    float r = 0.22 + 0.08 * sin(t * 0.07 + fi);
    vec2 d = (s - c) * vec2(R, 1.0);
    bol += exp(-dot(d, d) / (r * r));
  }
  return bol * (0.5 + 0.5 * fbm(fq * 1.2 - t * 0.02));
}
`;
  const V = '#version 300 es\n';
  const FS_FUNDO = V + COMUM + `/* passada 1, em resolução baixa: o fundo é difuso, não precisa de cada pixel */
void main(){
  vec2 s = vec2(gl_FragCoord.x, uOut.y - gl_FragCoord.y) / uOut;
  float R = uRes.x / uRes.y, t = uTime;
  float mf = smoothstep(0.0, 1.0, uMix);
  float esc = escurece(s);
  vec2 fq = vec2(s.x * R, s.y);
  float nb = fbm(fq * 1.6 + vec2(t * 0.045, -t * 0.03));
  float lodF = 0.7 + 2.0 * smoothstep(0.35, 0.75, nb);
  vec2 deriva = (vec2(fbm(fq * 2.0 + t * 0.06), fbm(fq * 2.0 - t * 0.05 + 4.0)) - 0.5) * 0.018;
  vec3 fA = vec3(0.0), fB = vec3(0.0);
  for (int i = 0; i < 5; i++){
    float an = float(i) * 1.2566 + t * 0.05;
    vec2 o2 = (i == 0) ? vec2(0.0) : vec2(cos(an), sin(an)) * 0.011;
    fA += FA(s + deriva + o2, lodF);
    fB += FB(s + deriva + o2, lodF);
  }
  vec3 fr = mix(fA, fB, mf) / 5.0;
  vec3 P[5];
  for (int i = 0; i < 5; i++) P[i] = palMix(i, mf);
  vec3 fundo = mix(rampa(P, pow(luma(fr), 0.8) * 1.5), fr * 1.2, 0.3);
  float bol = bolhas(s);
  float luzF = luma(fr);
  fundo += mix(P[1], P[2], 0.35) * bol * (0.10 + 0.35 * luzF);
  fundo = mix(fundo, rampa(P, 0.42) * bol, 0.18 * (1.0 - smoothstep(0.0, 0.25, luzF)));
  fundo *= 0.95 * esc * mix(1.0, 0.4, mix(uKindA, uKindB, mf));
  o = vec4(clamp(fundo, 0.0, 1.0), 1.0);
}`;
  const FS_CEL = V + COMUM + `/* passada 2, uma vez por célula: tudo o que decide o glifo e a cor dele */
void main(){
  vec2 cell = vec2(floor(gl_FragCoord.x), floor(uOut.y - gl_FragCoord.y));
  vec2 cc = (cell + 0.5) * uCell;
  vec2 px = cc, s = cc / uRes;
  float h = hash(cell), h2 = hash(cell + 17.3);
  float R = uRes.x / uRes.y;
  float t = uTime;
  /* lente do cursor: puxa a amostra para o ponteiro */
  float dM = length(cc - uMouse) / (150.0 * uDpr);
  float lente = uMouseAmt * exp(-dM*dM*2.2);
  vec2 sc = mix(cc, uMouse, 0.22 * lente) / uRes;

  /* ondas de clique */
  float onda = 0.0;
  for (int i = 0; i < 4; i++){
    float idade = t - uRip[i].z;
    if (idade < 0.0 || idade > 2.5 || uRip[i].w <= 0.0) continue;
    float r = idade * 520.0 * uDpr;
    float d = length(cc - uRip[i].xy);
    onda += exp(-pow((d - r) / (34.0 * uDpr), 2.0)) * exp(-idade * 1.5) * uRip[i].w;
  }

  /* transição: cada célula vira em seu momento, da esquerda para a direita */
  float borda = h * 0.55 + sc.x * 0.45;
  float m = smoothstep(borda - 0.08, borda + 0.08, uMix * 1.16 - 0.08);
  float frente = (1.0 - abs(m * 2.0 - 1.0)) * step(0.001, uMix) * step(uMix, 0.999);
  float mf = smoothstep(0.0, 1.0, uMix);
  float logoness = mix(uKindA, uKindB, m);

  /* impulso: faixa diagonal que atravessa a tela */
  float faixa = exp(-pow((s.x + (s.y - 0.5) * 0.35 - uSweep) / 0.055, 2.0));

  float esc = escurece(s);
  vec3 P[5];
  for (int i = 0; i < 5; i++) P[i] = palMix(i, smoothstep(0.0, 1.0, uMix));
  float bol = bolhas(s);

  /* ---- glifos: camada de cima, mais difusa, presa aos contornos ---- */
  vec3 cr = mix(FA(sc, 0.6), FB(sc, 0.6), m);
  float L = luma(cr);
  float ct = contorno(m, sc);
  if (logoness > 0.5) ct = max(ct, 0.4 * smoothstep(0.3, 0.7, L));   // o símbolo: contorno forte, miolo leve
  float presenca = smoothstep(0.03, 0.42, ct);
  presenca = max(presenca, 0.06 + 0.1 * bol * smoothstep(0.02, 0.2, L));   // um véu fraco fora das bordas
  presenca = max(presenca, lente * 0.9 + onda * 0.8 + faixa * 0.5 * step(0.05, L));

  float Lg = smoothstep(0.03, 0.8, pow(L, 0.72)) * 0.7 + ct * 0.45;
  Lg += (h2 - 0.5) * 0.05;
  Lg = mix(Lg, sqrt(max(Lg, 0.0)) + 0.12, lente * 0.8);
  Lg += faixa * 0.22 * step(0.06, L) + onda * 0.25;
  Lg *= mix(0.6, 1.0, esc);

  /* entrada: as células aparecem da direita para a esquerda */
  float ent = smoothstep(h * 0.6 + (1.0 - s.x) * 0.4, h * 0.6 + (1.0 - s.x) * 0.4 + 0.1, uIntro * 1.15);

  float N = uRampN;
  float gi = floor(clamp(Lg, 0.0, 0.999) * N);
  float row = 0.0;

  /* embaralhado: de vez em quando a célula vira uma letra da marca */
  float k = floor(t * (0.9 + h * 2.2) + h * 31.0);
  float r1 = hash(cell + k * 0.731);
  float taxa = 0.03 + ct * 0.12 + lente * 0.45 + frente * 0.9 + faixa * 0.55 + onda * 0.8;
  bool emb = r1 < taxa && (L > 0.1 || ct > 0.2);
  float glifoMarca = floor(hash(cell * 1.31 + k) * 10.0);
  if (logoness > 0.5 && L > 0.35){
    float kl = floor(t * 0.6 + h * 9.0);
    glifoMarca = floor(hash(cell + kl) * 10.0);
    emb = true;
  }
  if (emb){ row = 1.0; gi = glifoMarca; }
  else if (hash(cell + k * 0.17) < 0.08) gi = clamp(gi + 1.0, 0.0, N - 1.0);

  vec3 cg = rampa(P, clamp(Lg * 1.15 + 0.2, 0.0, 1.0));
  vec3 acento = palMix(4, m);
  if (emb && logoness < 0.5) cg = mix(cg, acento, 0.5);
  if (logoness > 0.5) cg = mix(cg, mix(P[3], acento, 0.35 + 0.65 * faixa), 0.6);
  cg = mix(cg, P[3], lente * 0.5 + onda * 0.5);
  cg = mix(cg, acento, faixa * 0.7 + frente * 0.6);
  float brilho = (0.45 + 0.55 * clamp(Lg, 0.0, 1.0) + frente * 0.5 + faixa * 0.4) * presenca;

  vec3 g = cg * brilho * ent * mix(0.3, 1.0, esc) * mix(0.35, 1.0, uIntro);
  o = vec4(clamp(g * 0.5, 0.0, 1.0), (gi + row * 32.0 + 0.5) / 255.0);
}`;
  const FS = V + COMUM + `/* passada 3, por pixel: só o fundo pronto, a letra do atlas, vinheta e grão */
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 s = px / uRes;
  vec2 cell = floor(px / uCell);
  vec2 inC = fract(px / uCell);
  ivec2 nc = textureSize(uCel, 0);
  vec4 cd = texelFetch(uCel, ivec2(min(int(cell.x), nc.x - 1), clamp(nc.y - 1 - int(cell.y), 0, nc.y - 1)), 0);
  float code = floor(cd.a * 255.0 + 0.5);
  float row = code >= 32.0 ? 1.0 : 0.0;
  float gi = code - row * 32.0;
  vec2 tuv = (vec2(gi, row) + inC) / uAtlasGrid;
  float lodG = log2(max(1.0, (float(textureSize(uAtlas, 0).x) / uAtlasGrid.x) / uCell.x));
  float nit = textureLod(uAtlas, tuv, lodG).r;
  float halo = textureLod(uAtlas, (vec2(gi, row) + 0.5 + (inC - 0.5) * 0.8) / uAtlasGrid, lodG + 2.2).r;
  float a = nit * 0.78 + halo * 0.9;
  vec3 fundo = texture(uBg, gl_FragCoord.xy / uRes).rgb;
  vec3 col = fundo * mix(0.35, 1.0, uIntro) + cd.rgb * 2.0 * a;
  vec2 v = (s - 0.5) * vec2(1.0, 1.15);
  col *= 1.0 - 0.42 * pow(length(v) * 1.25, 2.4);
  col += (hash(px + fract(uTime * 7.13) * 91.0) - 0.5) * 0.03;
  o = vec4(max(col, 0.0), 1.0);
}`;

  /* ---- utilidades ---------------------------------------------- */
  const reduzido = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  function hex(v) {
    v = (v || '').trim().replace('#', '');
    if (v.length === 3) v = v.split('').map(c => c + c).join('');
    const n = parseInt(v || '000000', 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function paleta(fam) {
    const cs = getComputedStyle(document.documentElement);
    const g = t => hex(cs.getPropertyValue(`--${fam}-${t}`));
    const acento = fam === 'cortex' ? g('accent') : g('light');
    return [g('dark'), g('primary'), g('medium'), g('light'), acento].flat();
  }
  function embaralhar(a) {
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }

  /* três clipes por visita, os não vistos primeiro */
  function escolher() {
    /* ?hero=06,09b força uma sequência (para revisar um clipe) */
    const forca = new URLSearchParams(location.search).get('hero');
    if (forca) { const l = forca.split(',').map(id => CLIPES.find(c => c.id === id)).filter(Boolean); if (l.length) return l; }
    let vistos = [];
    try { vistos = JSON.parse(localStorage.getItem(CHAVE_VISTOS) || '[]'); } catch (_) {}
    const grupos = {}, unidades = [];
    CLIPES.forEach(c => {
      if (!c.grupo) return unidades.push([c]);
      if (!grupos[c.grupo]) unidades.push(grupos[c.grupo] = []);
      grupos[c.grupo].push(c);
    });
    const idade = u => Math.max(...u.map(c => { const i = vistos.indexOf(c.id); return i < 0 ? 1e3 : vistos.length - i; }));
    const ordem = embaralhar(unidades.slice()).sort((a, b) => idade(b) - idade(a));
    const escolha = [];
    for (const u of ordem) {
      if (escolha.length + u.length <= POR_VISITA) escolha.push(u);
      if (escolha.flat().length === POR_VISITA) break;
    }
    const clipes = embaralhar(escolha).flat();
    try {
      const novo = vistos.filter(id => !clipes.some(c => c.id === id)).concat(clipes.map(c => c.id)).slice(-8);
      localStorage.setItem(CHAVE_VISTOS, JSON.stringify(novo));
    } catch (_) {}
    return clipes;
  }

  /* atlas: linha 0 = rampa por densidade, linha 1 = letras da marca */
  async function atlas() {
    try {
      await Promise.race([
        document.fonts.load('500 64px "Obel Mono"', MARCA.join('') + SINAIS.join('')),
        new Promise(r => setTimeout(r, 2500))
      ]);
    } catch (_) {}
    const TW = 60, TH = 96;
    const todos = [' '].concat(SINAIS, MARCA);
    const fonte = '500 ' + Math.round(TH * 0.7) + 'px "Obel Mono", ui-monospace, monospace';
    const med = document.createElement('canvas'); med.width = TW; med.height = TH;
    const mx = med.getContext('2d', { willReadFrequently: true });
    const tinta = g => {
      mx.clearRect(0, 0, TW, TH); mx.fillStyle = '#fff'; mx.font = fonte;
      mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.fillText(g, TW / 2, TH / 2 + TH * 0.04);
      const d = mx.getImageData(0, 0, TW, TH).data; let s = 0;
      for (let i = 3; i < d.length; i += 4) s += d[i];
      return s;
    };
    const rampa = todos.map(g => [g, tinta(g)]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
    const cols = Math.max(rampa.length, MARCA.length);
    const c = document.createElement('canvas'); c.width = TW * cols; c.height = TH * 2;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height);
    x.fillStyle = '#fff'; x.font = fonte; x.textAlign = 'center'; x.textBaseline = 'middle';
    rampa.forEach((g, i) => x.fillText(g, TW * i + TW / 2, TH / 2 + TH * 0.04));
    MARCA.forEach((g, i) => x.fillText(g, TW * i + TW / 2, TH + TH / 2 + TH * 0.04));
    return { canvas: c, cols, n: rampa.length };
  }

  function mascaraLogo() {
    const c = document.createElement('canvas'); c.width = c.height = 512;
    const x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512);
    /* margem larga: os mipmaps mais altos (o fundo desfocado) precisam de borda preta */
    x.translate(512 * 0.15, 512 * 0.15); x.scale(512 * 0.7 / 264, 512 * 0.7 / 264);
    x.fillStyle = '#fff'; x.fill(new Path2D(SIMBOLO));
    return c;
  }

  /* ---- estado ---------------------------------------------------- */
  let E = null;           // instância montada
  let guardado = null;    // para continuar a sequência ao trocar de idioma
  let escolha = null;     // pausa ou play pedidos pela pessoa nesta visita

  function montar(secao, tx) {
    desmontar();
    if (!secao) return;
    const fx = secao.querySelector('.hx-fx');
    const cv = fx && fx.querySelector('canvas');
    const gl = cv && cv.getContext('webgl2', { antialias: false, alpha: false, premultipliedAlpha: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    secao.classList.add('hx');
    decodificar(secao.querySelector('.eyebrow'));
    if (!gl) { secao.classList.add('hx-estatico'); return; }

    const e = E = {
      secao, fx, cv, gl, tx, vivo: true, pausado: escolha === null ? reduzido() : escolha === 'pausa', visivel: true, aba: !document.hidden,
      relogio: 0, ultimo: 0, semVideo: reduzido() && escolha !== 'play', t0: performance.now(), intro: reduzido() ? 1 : 0,
      seq: [], i: 0, item: 0, trans: -1, varredura: -1, proxVarredura: 2.2,
      mouse: [-9999, -9999], mouseAlvo: [-9999, -9999], mouseAmt: 0, mouseDentro: false,
      ondas: [[0, 0, -9, 0], [0, 0, -9, 0], [0, 0, -9, 0], [0, 0, -9, 0]], onda: 0,
      slots: [null, null], ouvintes: [], raf: 0, dprMax: 1.25   /* é fundo, a 1/3 de opacidade: não precisa da nitidez toda */
    };

    /* programa */
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
    const programa = (fs) => {
      const pr = gl.createProgram();
      gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
      gl.bindAttribLocation(pr, 0, 'p'); gl.linkProgram(pr);
      if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
      const U = {}; const n = gl.getProgramParameter(pr, gl.ACTIVE_UNIFORMS);
      for (let i = 0; i < n; i++) { const nm = gl.getActiveUniform(pr, i).name.replace(/\[0\]$/, ''); U[nm] = gl.getUniformLocation(pr, nm); }
      return { pr, U };
    };
    try {
      e.passes = [programa(FS_FUNDO), programa(FS_CEL), programa(FS)];
    } catch (err) {
      console.warn('[hero]', err); secao.classList.add('hx-estatico'); E = null; return;
    }
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);

    const tex = (unid) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unid); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255]));
      return t;
    };
    e.texSlot = [tex(0), tex(1)];
    e.texLogo = tex(2);
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, mascaraLogo());
    gl.generateMipmap(gl.TEXTURE_2D);
    e.texAtlas = tex(3);
    e.texUI = tex(4);
    /* alvos das passadas 1 e 2 */
    const alvo = (unid, filtro) => {
      const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unid); gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filtro); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filtro);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const fb = gl.createFramebuffer(); return { t, fb, unid, w: 0, h: 0 };
    };
    e.alvoFundo = alvo(5, gl.LINEAR); e.alvoCel = alvo(6, gl.NEAREST);
    e.passes.forEach(({ pr, U }) => {
      gl.useProgram(pr);
      gl.uniform1i(U.uA, 0); gl.uniform1i(U.uB, 1); gl.uniform1i(U.uLogo, 2); gl.uniform1i(U.uAtlas, 3); gl.uniform1i(U.uUI, 4);
      gl.uniform1i(U.uBg, 5); gl.uniform1i(U.uCel, 6);
    });
    e.atlasPronto = atlas().then(a => {
      if (!e.vivo) return;
      gl.activeTexture(gl.TEXTURE3); gl.bindTexture(gl.TEXTURE_2D, e.texAtlas);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, a.canvas);
      gl.generateMipmap(gl.TEXTURE_2D);
      e.passes.forEach(({ pr, U }) => { gl.useProgram(pr); gl.uniform2f(U.uAtlasGrid, a.cols, 2); gl.uniform1f(U.uRampN, a.n); });
      e.pronto = true; fx.classList.add('on');
      desenhar(performance.now());
    });

    /* sequência: continua de onde parou se o hero acabou de ser remontado */
    if (guardado && performance.now() - guardado.quando < 60000) {
      e.seq = guardado.seq; e.i = guardado.i; e.relogio = guardado.relogio; e.item = guardado.item; e.intro = 1;
    } else {
      e.seq = novaSeq();
    }
    pronto(e, 0, e.seq[e.i]);
    preparar(e, e.seq[e.i + 1]);

    /* hud e o painel do clipe 06 */
    hud(e);
    e.ui = document.createElement('canvas');
    e.uiTx = e.ui.getContext('2d');
    e.olharSel = 0;
    ligar(e);
    medir(e);
    if (e.pausado) secao.classList.add('hx-pausado');
    e.raf = requestAnimationFrame(t => passo(e, t));
  }

  function novaSeq() {
    return escolher().map(c => ({ tipo: 'clipe', c })).concat([{ tipo: 'logo' }]);
  }

  /* um item da sequência ganha mídia: pôster na hora, vídeo quando der */
  function preparar(e, it) {
    if (!it || it.tipo !== 'clipe' || it.video) return;
    const c = it.c;
    const img = new Image(); img.decoding = 'async';
    img.src = embutido('posters', c.id) || AQUI + 'posters/' + c.id + '.webp';
    it.img = img;
    img.onload = () => { if (E === e) { it.subido = it.subido === 'video' ? 'video' : false; desenhar(performance.now()); } };
    if (e.semVideo) return;
    const v = document.createElement('video');
    v.muted = true; v.defaultMuted = true; v.playsInline = true; v.setAttribute('playsinline', '');
    v.preload = 'auto'; v.crossOrigin = 'anonymous'; v.loop = false;
    v.src = embutido('videos', c.id) || baseMidia() + c.id + formato(v);
    v.addEventListener('error', () => { it.falhou = true; });
    v.load();
    it.video = v;
  }

  /* pacote para abrir direto do disco (file://): vídeos e pôsteres vêm
     embutidos em window.ND_HERO_EMBED e viram blob, que o WebGL aceita */
  const blobs = {};
  function embutido(tipo, id) {
    const em = window.ND_HERO_EMBED;
    if (!em || !em[tipo] || !em[tipo][id]) return null;
    if (tipo === 'posters') return em.posters[id];
    if (!blobs[id]) {
      /* H.264 onde houver; VP9 (em em.webm) nos navegadores sem ele */
      const mp4 = document.createElement('video').canPlayType('video/mp4; codecs="avc1.640028"');
      const usaWebm = !mp4 && em.webm && em.webm[id];
      const bin = atob(usaWebm ? em.webm[id] : em.videos[id]), u = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      blobs[id] = URL.createObjectURL(new Blob([u], { type: usaWebm ? 'video/webm' : 'video/mp4' }));
    }
    return blobs[id];
  }

  /* H.264 onde houver (Safari, Chrome, Edge); VP9 nos navegadores sem ele */
  function formato(v) {
    return v.canPlayType('video/mp4; codecs="avc1.640028"') ? '.mp4' : '.webm';
  }

  function pronto(e, slot, it) {
    preparar(e, it);
    e.slots[slot] = it;
    if (it.tipo === 'clipe') {
      it.pal = it.pal || paleta(it.c.fam);
      if (it.video && !e.pausado) { try { it.video.currentTime = 0; } catch (_) {} it.video.play().catch(() => {}); }
    } else {
      it.pal = paleta('cortex');
    }
    it.subido = false;
  }

  function soltar(it) {
    if (it && it.video) { it.video.pause(); it.video.removeAttribute('src'); it.video.load(); it.video = null; }
  }

  function duracao(it) { return it.tipo === 'logo' ? DUR_LOGO : Math.min(DUR_CLIPE, (it.video && it.video.duration) || DUR_CLIPE) ; }

  /* sobe o quadro do slot para a textura dele */
  function subir(e, slot) {
    const gl = e.gl, it = e.slots[slot];
    if (!it || it.tipo !== 'clipe') return;
    gl.activeTexture(gl.TEXTURE0 + slot); gl.bindTexture(gl.TEXTURE_2D, e.texSlot[slot]);
    const v = it.video;
    if (v && !it.falhou && v.readyState >= 2 && v.videoWidth) {
      if (it.ultimoQuadro === v.currentTime && it.subido === 'video') return;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, v);
      gl.generateMipmap(gl.TEXTURE_2D);
      it.ultimoQuadro = v.currentTime; it.subido = 'video'; it.asp = v.videoWidth / v.videoHeight;
    } else if (it.subido !== 'video' && it.subido !== 'img' && it.img && it.img.complete && it.img.naturalWidth) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, it.img);
      gl.generateMipmap(gl.TEXTURE_2D);
      it.subido = 'img'; it.asp = it.img.naturalWidth / it.img.naturalHeight;
    }
  }

  function medir(e) {
    const r = e.fx.getBoundingClientRect();
    const movel = r.width < 720;
    /* teto de pixels (telas 4K/5K não pagam 4x mais) e o teto que o próprio laço baixa se ficar lento */
    const teto = Math.sqrt(4.2e6 / Math.max(1, r.width * r.height));
    const dpr = Math.max(0.75, Math.min(window.devicePixelRatio || 1, 2, teto, e.dprMax || 2));
    e.dpr = dpr; e.movel = movel;
    e.cv.width = Math.max(2, Math.round(r.width * dpr)); e.cv.height = Math.max(2, Math.round(r.height * dpr));
    const cw = movel ? 11 : Math.max(9, Math.min(12, r.width / 160));
    e.cell = [cw * dpr, cw * 1.6 * dpr];
    const gl = e.gl;
    const dim = (a, w, h) => {
      if (a.w === w && a.h === h) return;
      a.w = w; a.h = h;
      gl.activeTexture(gl.TEXTURE0 + a.unid); gl.bindTexture(gl.TEXTURE_2D, a.t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.bindFramebuffer(gl.FRAMEBUFFER, a.fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, a.t, 0);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    };
    /* o fundo é borrado em escala de célula: um texel a cada ~3 px de CSS basta */
    const fs = e.fundoEsc || 1 / 3;
    dim(e.alvoFundo, Math.max(2, Math.round(r.width * fs)), Math.max(2, Math.round(r.height * fs)));
    dim(e.alvoCel, Math.ceil(e.cv.width / e.cell[0]), Math.ceil(e.cv.height / e.cell[1]));
    /* o símbolo fica à direita, longe do texto; no celular, no alto */
    const W = e.cv.width, H = e.cv.height;
    const lado = movel ? Math.min(W * 0.5, H * 0.3) : Math.min(H * 0.44, W * 0.3);
    e.logo = [movel ? W * 0.5 : W * 0.72, movel ? H * 0.26 : H * 0.46, lado / 0.7];
    if (!e.rodando) desenhar(performance.now());
  }

  /* ---- laço ------------------------------------------------------ */
  function passo(e, agora) {
    if (!e.vivo) return;
    e.raf = 0;
    const dt = Math.min(0.25, (agora - (e.ultimo || agora)) / 1000); e.ultimo = agora;
    /* quadros lentos por 2 s seguidos: baixa a densidade de pixels (uma vez por degrau) */
    if (dt > 0 && e.intro >= 1 && !e.manual) {
      e.lento = (e.lento || 0) * 0.95 + (dt > 0.034 ? 1 : 0) * 0.05;
      if (e.lento > 0.6 && (e.dprMax || 2) > 0.75) {
        e.dprMax = Math.max(0.75, e.dpr - 0.5); e.fundoEsc = 1 / 4; e.lento = 0; medir(e);
      }
    }
    const anda = !e.pausado && e.visivel && e.aba && !e.manual;
    if (anda && e.pronto) avancar(e, dt);
    desenhar(agora);
    if (anda || e.mouseAmt > 0.01 || e.intro < 1) e.raf = requestAnimationFrame(t => passo(e, t));
    else e.ultimo = 0;
  }
  function acordar(e) { if (e && e.vivo && !e.raf) e.raf = requestAnimationFrame(t => passo(e, t)); }

  function avancar(e, dt) {
    e.relogio += dt;
    e.intro = Math.min(1, e.intro + dt / 1.6);
    e.item += dt;
    const atual = e.seq[e.i];
    const dur = duracao(atual);
    /* começa a dissolução para o próximo */
    if (e.trans < 0 && e.item >= dur - TRANS) {
      if (e.i + 1 >= e.seq.length) { e.seq = e.seq.concat(novaSeq()); }
      const prox = e.seq[e.i + 1];
      pronto(e, 1, prox);
      e.trans = 0;
    }
    if (e.trans >= 0) {
      e.trans += dt / TRANS;
      if (e.trans >= 1) {
        /* o próximo vira atual: troca as texturas de lugar */
        soltar(e.slots[0]);
        e.slots[0] = e.slots[1]; e.slots[1] = null;
        e.texSlot.reverse();
        const gl = e.gl;
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.texSlot[0]);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.texSlot[1]);
        e.i += 1; e.item = TRANS; e.trans = -1;
        if (e.i > 6) { e.seq = e.seq.slice(e.i); e.i = 0; }
        preparar(e, e.seq[e.i + 1]);
        if (e.seq[e.i].tipo === 'logo') e.proxVarredura = e.relogio + 1.2;
      }
    }
    /* impulso periódico */
    if (e.varredura < 0 && e.relogio >= e.proxVarredura) e.varredura = -0.3;
    if (e.varredura >= -0.3) {
      e.varredura += dt * 0.55;
      if (e.varredura > 1.5) { e.varredura = -1; e.proxVarredura = e.relogio + 4.5 + Math.random() * 3; }
    }
    progresso(e);
  }

  function desenhar(agora) {
    const e = E; if (!e || !e.vivo || !e.pronto) return;
    const gl = e.gl;
    /* o cursor desliza até o alvo */
    const k = 0.18;
    e.mouse[0] += (e.mouseAlvo[0] - e.mouse[0]) * k; e.mouse[1] += (e.mouseAlvo[1] - e.mouse[1]) * k;
    e.mouseAmt += ((e.mouseDentro && !reduzido() ? 1 : 0) - e.mouseAmt) * 0.08;

    subir(e, 0); if (e.slots[1]) subir(e, 1);
    const pesos = olhar(e);
    const sA = e.slots[0], sB = e.slots[1] || e.slots[0];
    const t = e.relogio;
    const zoom = (it, tl) => it && it.tipo === 'clipe'
      ? (it.c.zoom || 1) * (1.02 + 0.05 * Math.min(1, tl / 9) + (it.subido === 'img' ? 0.03 * Math.min(1, tl / 9) : 0)) : 1;
    const ex = it => (it && it.c && it.c.ex) || 1;
    const asp = it => (it && it.asp) || 16 / 9;
    const foco = it => (it && it.c && it.c.foco) || [0.7, 0.5];
    const kind = it => (it && it.tipo === 'logo') ? 1 : 0;
    const trans = e.trans >= 0 ? e.trans : 0;
    const ease = x => x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;

    const comuns = (U) => {
      gl.uniform2f(U.uRes, e.cv.width, e.cv.height);
      gl.uniform2f(U.uCell, e.cell[0], e.cell[1]);
      gl.uniform1f(U.uTime, t);
      gl.uniform1f(U.uDpr, e.dpr);
      gl.uniform1f(U.uMix, e.slots[1] ? ease(trans) : 0);
      gl.uniform1f(U.uKindA, kind(sA)); gl.uniform1f(U.uKindB, kind(sB));
      gl.uniform1f(U.uAspA, asp(sA)); gl.uniform1f(U.uAspB, asp(sB));
      gl.uniform1f(U.uZoomA, zoom(sA, e.item)); gl.uniform1f(U.uZoomB, zoom(sB, trans * TRANS));
      gl.uniform2fv(U.uFocA, foco(sA)); gl.uniform2fv(U.uFocB, foco(sB));
      gl.uniform1f(U.uExA, ex(sA)); gl.uniform1f(U.uExB, ex(sB));
      const mk = it => (it && it.c && it.c.mask) || [0, 0, 0, 0];
      gl.uniform4fv(U.uMaskA, mk(sA)); gl.uniform4fv(U.uMaskB, mk(sB));
      gl.uniform1f(U.uUiA, pesos[0]); gl.uniform1f(U.uUiB, e.slots[1] ? pesos[1] : 0);
      gl.uniform3fv(U.uPalA, sA.pal); gl.uniform3fv(U.uPalB, sB.pal);
      gl.uniform4f(U.uLogoRect, e.logo[0], e.logo[1], e.logo[2], 1);
      gl.uniform2f(U.uMouse, e.mouse[0] * e.dpr, e.mouse[1] * e.dpr);
      gl.uniform1f(U.uMouseAmt, e.mouseAmt);
      gl.uniform1f(U.uSweep, e.varredura);
      gl.uniform1f(U.uDarkMin, e.movel ? 0.34 : 0.15);
      gl.uniform1f(U.uDarkMax, e.movel ? 0.3 : 1);
      gl.uniform1f(U.uIntro, e.intro);
      gl.uniform4fv(U.uRip, e.ondas.map(o => [o[0] * e.dpr, o[1] * e.dpr, o[2], o[3]]).flat());
      /* tremor de câmera leve no clipe do olhar */
      const pesoOlhar = (sA.c && sA.c.olhar ? 1 - trans : 0) + (e.slots[1] && sB.c && sB.c.olhar ? trans : 0);
      gl.uniform2f(U.uShake, Math.sin(t * 2.3) * 0.0016 * pesoOlhar + Math.sin(t * 5.7) * 0.0007 * pesoOlhar,
        Math.cos(t * 1.9) * 0.0014 * pesoOlhar);
    };
    const passa = (i, alvo) => {
      const P = e.passes[i]; gl.useProgram(P.pr); comuns(P.U);
      if (alvo) { gl.bindFramebuffer(gl.FRAMEBUFFER, alvo.fb); gl.viewport(0, 0, alvo.w, alvo.h); gl.uniform2f(P.U.uOut, alvo.w, alvo.h); }
      else { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, e.cv.width, e.cv.height); gl.uniform2f(P.U.uOut, e.cv.width, e.cv.height); }
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    passa(0, e.alvoFundo); passa(1, e.alvoCel); passa(2, null);
  }

  /* ---- interface: hud, pausa, cursor ---------------------------- */
  function hud(e) {
    const h = e.secao.querySelector('.hx-hud');
    if (!h) return;
    e.hud = h;
    e.hudRot = h.querySelector('.hx-rot');
    e.hudN = h.querySelector('.hx-n');
    e.hudBarras = h.querySelector('.hx-barras');
    e.btn = h.querySelector('.hx-pausa');
    const atual = () => {
      e.btn.setAttribute('aria-pressed', String(e.pausado));
      e.btn.setAttribute('aria-label', e.pausado ? e.tx.play : e.tx.pause);
      e.btn.title = e.pausado ? e.tx.play : e.tx.pause;
    };
    atual();
    on(e, e.btn, 'click', () => {
      e.pausado = !e.pausado; escolha = e.pausado ? 'pausa' : 'play';
      e.secao.classList.toggle('hx-pausado', e.pausado);
      if (!e.pausado && e.semVideo) {
        /* pediu movimento reduzido e apertou play: os vídeos entram agora */
        e.semVideo = false;
        e.slots.forEach(it => it && it.tipo === 'clipe' && preparar(e, it));
        preparar(e, e.seq[e.i + 1]);
      }
      e.slots.forEach(it => {
        if (!it || !it.video) return;
        if (e.pausado) it.video.pause(); else it.video.play().catch(() => {});
      });
      atual(); acordar(e);
    });
    progresso(e, true);
  }

  function progresso(e, forca) {
    if (!e.hud) return;
    /* a volta atual: do último logo (exclusive) até o próximo (inclusive) */
    let ini = e.i; while (ini > 0 && e.seq[ini - 1].tipo !== 'logo') ini--;
    let fim = e.i; while (fim < e.seq.length - 1 && e.seq[fim].tipo !== 'logo') fim++;
    const volta = e.seq.slice(ini, fim + 1);
    const pos = e.i - ini;
    const chave = volta.map(it => it.tipo === 'logo' ? 'L' : it.c.id).join(',');
    if (forca || chave !== e.hudChave) {
      e.hudChave = chave;
      e.hudBarras.innerHTML = volta.map(() => '<i><b></b></i>').join('');
    }
    if (forca || e.hudPos !== e.i) {
      e.hudPos = e.i;
      const it = e.seq[e.i];
      const rot = it.tipo === 'logo' ? e.tx.end : (e.tx.clips[it.c.chave] || '');
      e.hudRot.textContent = rot;
      e.hudN.textContent = String(pos + 1).padStart(2, '0') + ' / ' + String(volta.length).padStart(2, '0');
      e.hud.style.setProperty('--hx-cor', 'var(--' + (it.tipo === 'logo' ? 'cortex-accent' : it.c.fam + '-medium') + ')');
    }
    const barras = e.hudBarras.children;
    for (let j = 0; j < barras.length; j++) {
      const f = j < pos ? 1 : j > pos ? 0 : Math.min(1, e.item / duracao(e.seq[e.i]));
      barras[j].firstChild.style.transform = 'scaleX(' + f.toFixed(3) + ')';
    }
  }

  /* ---- clipe 06: o Zéfiro, controle do ambiente pelo olhar -------
     A interface é desenhada num canvas e entra na imagem do clipe, atrás
     do filtro: ganha o mesmo desfoque, a mesma cor e glifos nos seus
     contornos, como se fosse filmada junto com o olho. Vidro líquido:
     preenchimentos translúcidos, borda de luz e brilho especular. */
  const ICONE = [
    'M5.5 5h13A2.5 2.5 0 0 1 21 7.5v6a2.5 2.5 0 0 1-2.5 2.5h-13A2.5 2.5 0 0 1 3 13.5v-6A2.5 2.5 0 0 1 5.5 5zM9 20h6M12 16v4',
    'M9 17h6M10 20h4M12 3a6 6 0 0 0-3.6 10.8c.6.5 1 1.2 1 2V17h5.2v-1.2c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z',
    'M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5 12 6l2.5-1.5M9.5 19.5 12 18l2.5 1.5',
    'M12 10.4C11 6 13 3 16 4.5c2 1 1 4-4 5.9M13.4 12.8c3.4 3 3.2 6.6-.2 6.9-2.2.2-2.7-2.9.8-6.9M10.6 12.8c-4.3 1.4-7.4-.6-5.6-3.4 1.2-1.9 4.2-.7 5.6 3.4'
  ].map(d => new Path2D(d));
  const ANG = [-90, 0, 90, 180];
  const ROTEIRO_OLHAR = [
    // t (s no clipe), alvo (0..3 = aparelhos, -1 = centro), 'sel' = escolha feita
    [0.0, -1], [0.7, 2], [2.3, 2, 'sel'], [2.6, 1], [4.1, 1, 'sel'], [4.5, -1], [6, -1]
  ];

  /* peso da interface em cada slot e, se aparece, o desenho do quadro */
  function olhar(e) {
    const a = e.slots[0], b = e.slots[1];
    const tr = e.trans >= 0 ? e.trans : 0;
    const pa = a && a.c && a.c.olhar ? 1 : 0, pb = b && b.c && b.c.olhar ? 1 : 0;
    if (!pa && !pb) { e.olharSel = 0; return [0, 0]; }
    const tl = pa ? e.item : tr * TRANS;
    desenharOlhar(e, tl);
    const gl = e.gl;
    gl.activeTexture(gl.TEXTURE4); gl.bindTexture(gl.TEXTURE_2D, e.texUI);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, e.ui);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.generateMipmap(gl.TEXTURE_2D);
    /* surge devagar no começo do clipe; na saída, a dissolução cuida dela */
    const v = Math.min(1, tl / 0.9);
    return [pa * v, pb * v];
  }

  function desenharOlhar(e, tl) {
    const r = e.fx.getBoundingClientRect();
    /* desenhada maior do que seria na tela: atrás do filtro, os traços
       finos somem; em escala, a roda e o cartão continuam legíveis */
    const z = r.width >= 1200 ? 1.35 : 1.15;
    const W = r.width / z, H = r.height / z, k = 0.75;
    const cv = e.ui, x = e.uiTx;
    const cw = Math.round(r.width * k), ch = Math.round(r.height * k);
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height);
    if (e.movel) return;
    x.setTransform(k * z, 0, 0, k * z, 0, 0);
    const cs = getComputedStyle(document.documentElement);
    const cor = n => cs.getPropertyValue('--nexo-' + n).trim() || '#fff';
    const luz = cor('light'), med = cor('medium');
    const tx = e.tx;

    /* posição: alto à direita, longe do texto e acima do olho */
    const dir = Math.min(W - 30, W / 2 + 610 / z);
    const comCartao = r.width >= 1100;
    const R0 = 64, R1 = 112;
    const cx = dir - (comCartao ? 184 + 22 : 0) - R1, cy = H * 0.12 + R1;
    const alvo = i => i < 0 ? [cx, cy] : [cx + 87 * Math.cos(ANG[i] * Math.PI / 180), cy + 87 * Math.sin(ANG[i] * Math.PI / 180)];

    /* roteiro do olhar */
    let k2 = 0; while (k2 < ROTEIRO_OLHAR.length - 1 && ROTEIRO_OLHAR[k2 + 1][0] <= tl) k2++;
    const A = ROTEIRO_OLHAR[k2], B = ROTEIRO_OLHAR[Math.min(k2 + 1, ROTEIRO_OLHAR.length - 1)];
    const seg = Math.max(0.001, B[0] - A[0]);
    const u = Math.min(1, Math.max(0, (tl - A[0]) / Math.min(0.45, seg)));
    const sm = u * u * (3 - 2 * u);
    const qa = alvo(A[1]), qb = alvo(B[1]);
    const gx = qa[0] + (qb[0] - qa[0]) * sm + Math.sin(tl * 13.1) * 1.6 + Math.sin(tl * 29.7) * 0.9;
    const gy = qa[1] + (qb[1] - qa[1]) * sm + Math.cos(tl * 11.3) * 1.4;
    const fixando = A[1] >= 0 && B[1] === A[1] && !A[2];
    const f = fixando ? Math.min(1, Math.max(0, (tl - A[0] - 0.35) / (seg - 0.35))) : 0;
    if (tl < 0.2) e.olharSel = 0;
    if (A[2] === 'sel' && A[1] >= 0) { if (e.olharSel !== A[1]) e.olharPulso = tl; e.olharSel = A[1]; }
    const sel = e.olharSel, mira = fixando ? A[1] : -1;
    const pulso = Math.max(0, 1 - (tl - (e.olharPulso || -9)) / 0.8);

    /* anel de vidro */
    x.save();
    const anel = new Path2D();
    anel.arc(cx, cy, R1, 0, Math.PI * 2); anel.arc(cx, cy, R0, 0, Math.PI * 2, true);
    let g = x.createLinearGradient(cx - R1, cy - R1, cx + R1, cy + R1);
    g.addColorStop(0, 'rgba(255,255,255,.26)'); g.addColorStop(.5, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,.14)');
    x.fillStyle = g; x.fill(anel, 'evenodd');
    /* segmentos: a mira acende, a escolha fica cheia */
    ANG.forEach((an, i) => {
      const a0 = (an - 41) * Math.PI / 180, a1 = (an + 41) * Math.PI / 180;
      const sp = new Path2D(); sp.arc(cx, cy, R1 - 3, a0, a1); sp.arc(cx, cy, R0 + 3, a1, a0, true); sp.closePath();
      const alfa = i === sel ? 0.42 + 0.3 * pulso : i === mira ? 0.16 + 0.2 * f : 0.03;
      x.fillStyle = i === sel ? med : 'rgba(255,255,255,1)';
      x.globalAlpha = alfa; x.fill(sp); x.globalAlpha = 1;
      x.strokeStyle = `rgba(255,255,255,${i === sel || i === mira ? 0.55 : 0.16})`; x.lineWidth = 1; x.stroke(sp);
    });
    /* borda de luz e brilho especular no alto à esquerda */
    x.lineWidth = 1.4; x.strokeStyle = 'rgba(255,255,255,.4)';
    x.beginPath(); x.arc(cx, cy, R1, 0, Math.PI * 2); x.stroke();
    x.lineWidth = 3; x.strokeStyle = 'rgba(255,255,255,.55)';
    x.beginPath(); x.arc(cx, cy, R1 - 2, Math.PI * 1.05, Math.PI * 1.45); x.stroke();
    x.restore();

    /* ícones e nomes */
    x.textAlign = 'center'; x.textBaseline = 'top'; x.font = '600 11px Archivo, sans-serif';
    ANG.forEach((an, i) => {
      const [px, py] = alvo(i);
      const forte = i === sel || i === mira;
      x.save(); x.translate(px - 10, py - 18); x.scale(20 / 24, 20 / 24);
      x.strokeStyle = forte ? '#fff' : luz; x.globalAlpha = forte ? 1 : 0.75;
      x.lineWidth = 1.6; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(ICONE[i]); x.restore();
      x.fillStyle = forte ? '#fff' : luz; x.globalAlpha = forte ? 1 : 0.75;
      x.fillText(tx.gaze[i], px, py + 6); x.globalAlpha = 1;
    });

    /* miolo: disco de vidro com a luz no centro */
    g = x.createRadialGradient(cx - 14, cy - 18, 4, cx, cy, 46);
    g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,.06)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 46, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.stroke();
    const pul = 1 + 0.08 * Math.sin(tl * 2);
    x.save(); x.shadowColor = med; x.shadowBlur = 26;
    g = x.createRadialGradient(cx - 5, cy - 6, 1, cx, cy, 16 * pul);
    g.addColorStop(0, '#fff'); g.addColorStop(.35, luz); g.addColorStop(1, med);
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy, 15 * pul, 0, Math.PI * 2); x.fill(); x.restore();

    /* cartão do aparelho escolhido */
    if (comCartao) {
      const bx = dir - 184, by = H * 0.12 + 34, bw = 184, bh = 150;
      const rr = new Path2D(); rr.roundRect(bx, by, bw, bh, 22);
      g = x.createLinearGradient(bx, by, bx + bw, by + bh);
      g.addColorStop(0, `rgba(255,255,255,${0.24 + 0.12 * pulso})`); g.addColorStop(.55, 'rgba(255,255,255,.06)'); g.addColorStop(1, 'rgba(255,255,255,.12)');
      x.fillStyle = g; x.fill(rr);
      x.strokeStyle = 'rgba(255,255,255,.38)'; x.lineWidth = 1; x.stroke(rr);
      x.save(); x.clip(rr);
      const sx = bx - 60 + ((tl * 40) % (bw + 160));
      g = x.createLinearGradient(sx - 30, by, sx + 30, by + bh);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.16)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(bx, by, bw, bh); x.restore();
      x.textAlign = 'left'; x.textBaseline = 'alphabetic';
      x.fillStyle = luz; x.beginPath(); x.arc(bx + 20, by + 24, 3, 0, Math.PI * 2); x.fill();
      x.font = '600 11px Archivo, sans-serif'; x.globalAlpha = 0.85;
      x.fillText(tx.gaze[sel].toUpperCase(), bx + 30, by + 28); x.globalAlpha = 1;
      x.fillStyle = '#fff'; x.font = '500 36px Archivo, sans-serif';
      x.fillText(tx.gazeVal[sel], bx + 18, by + 72 + 6 * pulso);
      x.strokeStyle = luz; x.lineWidth = 1.2; x.globalAlpha = 0.7; x.beginPath();
      for (let i = 0; i <= 40; i++) { const xx = bx + 18 + i * (bw - 36) / 40; const yy = by + 102 + 8 * Math.sin(i * 0.5 + tl * 2.2); i ? x.lineTo(xx, yy) : x.moveTo(xx, yy); }
      x.stroke(); x.globalAlpha = 1;
      x.fillStyle = luz; x.globalAlpha = 0.6; x.font = '500 11px Archivo, sans-serif';
      x.fillText(tx.gazeSent, bx + 18, by + 134); x.globalAlpha = 1;
    }

    /* cursor do olhar: anel de vidro que enche na fixação */
    x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(gx, gy, 22, 0, Math.PI * 2); x.fill();
    x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 2.5; x.stroke();
    if (f > 0) { x.strokeStyle = luz; x.lineWidth = 3; x.beginPath(); x.arc(gx, gy, 22, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); x.stroke(); }
    x.save(); x.shadowColor = luz; x.shadowBlur = 12; x.fillStyle = '#fff';
    x.beginPath(); x.arc(gx, gy, 3.2, 0, Math.PI * 2); x.fill(); x.restore();
  }

  function ligar(e) {
    const s = e.secao;
    const pos = ev => {
      const r = e.fx.getBoundingClientRect();
      return [ev.clientX - r.left, ev.clientY - r.top];
    };
    on(e, s, 'pointermove', ev => {
      if (ev.pointerType === 'touch') return;
      e.mouseAlvo = pos(ev);
      if (!e.mouseDentro) { e.mouse = e.mouseAlvo.slice(); }
      e.mouseDentro = true; acordar(e);
    });
    on(e, s, 'pointerleave', () => { e.mouseDentro = false; acordar(e); });
    on(e, s, 'pointerdown', ev => {
      if (reduzido() || ev.target.closest('a,button')) return;
      const p = pos(ev);
      e.ondas[e.onda++ % 4] = [p[0], p[1], e.relogio, 1];
      acordar(e);
    });
    if ('ResizeObserver' in window) {
      e.ro = new ResizeObserver(() => medir(e)); e.ro.observe(e.fx);
    } else on(e, window, 'resize', () => medir(e));
    e.io = new IntersectionObserver(es => {
      e.visivel = es[0].isIntersecting;
      e.slots.forEach(it => it && it.video && (e.visivel && !e.pausado ? it.video.play().catch(() => {}) : it.video.pause()));
      acordar(e);
    }, { threshold: 0.02 });
    e.io.observe(e.fx);
    on(e, document, 'visibilitychange', () => {
      e.aba = !document.hidden;
      e.slots.forEach(it => it && it.video && (e.aba && e.visivel && !e.pausado ? it.video.play().catch(() => {}) : it.video.pause()));
      acordar(e);
    });
    on(e, e.cv, 'webglcontextlost', ev => { ev.preventDefault(); s.classList.add('hx-estatico'); desmontar(); });
  }

  function on(e, alvo, tipo, fn) { alvo.addEventListener(tipo, fn); e.ouvintes.push([alvo, tipo, fn]); }

  /* o sobretítulo se decifra: glifos da marca em Obel Mono até assentar */
  function decodificar(el) {
    if (!el || reduzido() || el.dataset.hx) return;
    const final = el.textContent; el.dataset.hx = '1';
    const pool = MARCA.concat(SINAIS.slice(1));
    const t0 = performance.now(), dur = 900;
    el.setAttribute('aria-label', final);
    const f = () => {
      if (!el.isConnected) return;
      const p = Math.min(1, (performance.now() - t0 - 250) / dur);
      const n = Math.max(0, Math.floor(p * final.length));
      let resto = '';
      for (let i = n; i < final.length; i++) resto += final[i] === ' ' ? ' ' : pool[(Math.random() * pool.length) | 0];
      el.innerHTML = '';
      el.append(final.slice(0, n));
      if (resto) { const sp = document.createElement('span'); sp.className = 'hx-scr'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = resto; el.append(sp); }
      if (p < 1) requestAnimationFrame(f); else { el.textContent = final; el.removeAttribute('aria-label'); }
    };
    f();
  }

  function desmontar() {
    const e = E; if (!e) return;
    e.vivo = false;
    if (e.raf) cancelAnimationFrame(e.raf);
    e.ouvintes.forEach(([a, t, f]) => a.removeEventListener(t, f));
    e.ro && e.ro.disconnect(); e.io && e.io.disconnect();
    guardado = e.seq.length ? { seq: e.seq.map(it => ({ tipo: it.tipo, c: it.c })), i: e.i, relogio: e.relogio, item: e.item, quando: performance.now() } : null;
    e.seq.forEach(soltar);
    const ext = e.gl.getExtension('WEBGL_lose_context');
    ext && ext.loseContext();
    E = null;
  }

  /* gravação quadro a quadro (scripts de prévia): o relógio anda dt por
     chamada e os vídeos são posicionados no tempo exato antes do desenho */
  async function _quadro(dt, pular) {
    const e = E; if (!e || !e.pronto) return false;
    if (!e.manual) { e.manual = true; e.slots.forEach(it => it && it.video && it.video.pause()); }
    avancar(e, dt);
    if (pular) { e.slots.forEach(it => it && it.video && it.video.pause()); return true; }
    const tempos = [e.item, e.trans >= 0 ? e.trans * TRANS : 0];
    await Promise.all(e.slots.map((it, k) => {
      const v = it && it.video;
      if (!v || it.falhou) return null;
      v.pause();
      return new Promise(res => {
        const go = () => {
          const alvo = Math.min(tempos[k], (v.duration || DUR_CLIPE) - 0.04);
          if (Math.abs(v.currentTime - alvo) < 0.001 && v.readyState >= 2) return res();
          const to = setTimeout(res, 3000);
          v.addEventListener('seeked', () => { clearTimeout(to); res(); }, { once: true });
          v.currentTime = alvo;
        };
        if (v.readyState >= 1) go(); else v.addEventListener('loadedmetadata', go, { once: true });
      });
    }));
    e.slots.forEach(it => { if (it) it.ultimoQuadro = -1; });
    desenhar(performance.now());
    return true;
  }

  window.NDHero = { montar, desmontar, _estado: () => E, _quadro };
})();
