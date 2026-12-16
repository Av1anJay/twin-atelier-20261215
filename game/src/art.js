// Twin Atelier's eight illustrated scenes, drawn entirely with canvas shapes —
// no image assets, so the game is fully offline and every picture is crisp.
//
// Each scene is authored once in a 580x492 local space. draw(g, alt) paints
// the original when `alt` is empty, and the "twin" when `alt` holds the ids
// of the live differences: every planted difference is a small conditional
// inside the painting (a colour swapped, an object vanished, a sign reworded),
// and its hotspot is declared beside the scene so clicks can be judged.
//
// Differences vary on purpose: a few are big and friendly (a lighthouse
// repainted), most are medium (a missing cat), and one or two per scene are
// small and mean (a single dark window, a changed clock hand).

// ---------- tiny drawing helpers ----------

function grad(g, x0, y0, x1, y1, stops) {
  const gr = g.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) gr.addColorStop(at, color);
  return gr;
}
function rect(g, x, y, w, h, fill) {
  g.fillStyle = fill;
  g.fillRect(x, y, w, h);
}
function rr(g, x, y, w, h, r, fill) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  g.fillStyle = fill;
  g.fill();
}
function circ(g, x, y, r, fill) {
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
function ell(g, x, y, rx, ry, fill, rot = 0) {
  g.beginPath();
  g.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  g.fillStyle = fill;
  g.fill();
}
function poly(g, pts, fill) {
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) g.lineTo(pts[i][0], pts[i][1]);
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function line(g, x0, y0, x1, y1, stroke, width = 2) {
  g.beginPath();
  g.moveTo(x0, y0);
  g.lineTo(x1, y1);
  g.strokeStyle = stroke;
  g.lineWidth = width;
  g.lineCap = 'round';
  g.stroke();
}
function text(g, str, x, y, size, fill, align = 'center', weight = 700, font = 'Georgia, serif') {
  g.fillStyle = fill;
  g.font = `${weight} ${size}px ${font}`;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(str, x, y);
}
function cloud(g, x, y, s, fill) {
  ell(g, x, y, 34 * s, 15 * s, fill);
  ell(g, x - 24 * s, y + 5 * s, 24 * s, 12 * s, fill);
  ell(g, x + 26 * s, y + 5 * s, 26 * s, 13 * s, fill);
  ell(g, x + 2 * s, y - 9 * s, 24 * s, 14 * s, fill);
}
function bird(g, x, y, s, stroke) {
  g.beginPath();
  g.arc(x - 7 * s, y, 7 * s, Math.PI * 1.15, Math.PI * 1.95);
  g.arc(x + 7 * s, y, 7 * s, Math.PI * 1.05, Math.PI * 1.85);
  g.strokeStyle = stroke;
  g.lineWidth = 2.2 * s;
  g.lineCap = 'round';
  g.stroke();
}
function star(g, x, y, r, fill) {
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = x + Math.cos(ang) * rad;
    const py = y + Math.sin(ang) * rad;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
}
function pine(g, x, y, s, dark = '#1e4d3b', light = '#2c6e52') {
  rect(g, x - 3 * s, y - 14 * s, 6 * s, 16 * s, '#5b3a29');
  poly(g, [[x, y - 78 * s], [x - 24 * s, y - 34 * s], [x + 24 * s, y - 34 * s]], dark);
  poly(g, [[x, y - 62 * s], [x - 28 * s, y - 14 * s], [x + 28 * s, y - 14 * s]], light);
  poly(g, [[x, y - 44 * s], [x - 31 * s, y + 2 * s], [x + 31 * s, y + 2 * s]], dark);
}
function roundTree(g, x, y, s, leaf = '#3e7d44', leaf2 = '#57a05a') {
  rect(g, x - 4 * s, y - 34 * s, 8 * s, 36 * s, '#6b4630');
  circ(g, x, y - 58 * s, 30 * s, leaf);
  circ(g, x - 24 * s, y - 40 * s, 21 * s, leaf2);
  circ(g, x + 24 * s, y - 40 * s, 21 * s, leaf);
  circ(g, x + 4 * s, y - 76 * s, 20 * s, leaf2);
}
function glow(g, x, y, r, color) {
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, color);
  gr.addColorStop(1, 'rgba(255,220,150,0)');
  g.fillStyle = gr;
  g.beginPath();
  g.arc(x, y, r, 0, Math.PI * 2);
  g.fill();
}
function litWindow(g, x, y, w, h, lit, frame = '#3a2c28') {
  rect(g, x - 2, y - 2, w + 4, h + 4, frame);
  rect(g, x, y, w, h, lit ? '#ffd97a' : '#33475e');
  line(g, x + w / 2, y, x + w / 2, y + h, frame, 2);
  line(g, x, y + h / 2, x + w, y + h / 2, frame, 2);
}
function cat(g, x, y, s, body = '#2e2a33') {
  ell(g, x, y, 16 * s, 10 * s, body);                       // loaf body
  circ(g, x + 14 * s, y - 8 * s, 8.5 * s, body);           // head
  poly(g, [[x + 8 * s, y - 14 * s], [x + 10 * s, y - 22 * s], [x + 14 * s, y - 15 * s]], body);
  poly(g, [[x + 15 * s, y - 15 * s], [x + 19 * s, y - 22 * s], [x + 21 * s, y - 13 * s]], body);
  g.beginPath();                                            // tail curl
  g.arc(x - 18 * s, y - 2 * s, 8 * s, Math.PI * 0.4, Math.PI * 1.5);
  g.strokeStyle = body;
  g.lineWidth = 4.5 * s;
  g.lineCap = 'round';
  g.stroke();
  circ(g, x + 17 * s, y - 9 * s, 1.4 * s, '#ffd97a');       // one visible eye
}

// ---------- scene 1: harbour at dusk ----------

function drawHarbor(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 300, grad(g, 0, 0, 0, 300, [[0, '#3b2d5e'], [0.45, '#9c4a6e'], [0.8, '#e8835a'], [1, '#f7b267']]));
  // early stars up top
  for (const [x, y, r] of [[40, 34, 2], [120, 20, 1.6], [210, 44, 1.8], [470, 26, 2], [540, 52, 1.6], [330, 18, 1.5]]) {
    circ(g, x, y, r, 'rgba(255,240,210,0.85)');
  }
  // the sun — in the twin it has already set into a pale moon
  if (d('sun')) {
    glow(g, 400, 118, 64, 'rgba(220,228,255,0.5)');
    circ(g, 400, 118, 30, '#e9edf7');
    circ(g, 388, 108, 6, '#cdd6ea');
    circ(g, 410, 130, 4.5, '#cdd6ea');
    circ(g, 402, 102, 3.5, '#d8e0f0');
  } else {
    glow(g, 400, 150, 110, 'rgba(255,190,110,0.55)');
    circ(g, 400, 150, 38, '#ffd98a');
    circ(g, 400, 150, 31, '#ffe9b0');
  }
  cloud(g, 110, 84, 1.05, 'rgba(255,190,160,0.75)');
  cloud(g, 300, 56, 0.8, 'rgba(255,205,175,0.6)');
  if (!d('cloud')) cloud(g, 505, 96, 0.9, 'rgba(255,190,160,0.7)');
  bird(g, 180, 120, 1, '#3b2d4e');
  bird(g, 222, 104, 0.8, '#3b2d4e');
  if (!d('gull')) bird(g, 262, 132, 0.7, '#3b2d4e');
  // far headland
  poly(g, [[0, 300], [0, 238], [90, 214], [190, 244], [260, 300]], '#4a3560');
  poly(g, [[580, 300], [580, 250], [500, 228], [440, 262], [410, 300]], '#543c66');
  // sea
  rect(g, 0, 298, 580, 194, grad(g, 0, 298, 0, 492, [[0, '#7c4a72'], [0.25, '#4e4a7d'], [1, '#232c52']]));
  // sun glitter path
  g.fillStyle = d('sun') ? 'rgba(200,214,245,0.35)' : 'rgba(255,205,130,0.5)';
  const glitter = [[372, 316, 56], [384, 338, 40], [366, 362, 66], [388, 388, 38], [374, 414, 52], [392, 442, 30]];
  for (const [x, y, w] of glitter) rr(g, x, y, w, 5, 2.5, g.fillStyle);
  for (let i = 0; i < 26; i++) {
    const x = (i * 67) % 560 + 8;
    const y = 312 + ((i * 41) % 160);
    rr(g, x, y, 14 + (i % 3) * 8, 3, 1.5, 'rgba(255,220,190,0.20)');
  }
  // lighthouse on its rock (left)
  poly(g, [[18, 392], [52, 340], [118, 336], [150, 392], [138, 412], [30, 412]], '#33284a');
  poly(g, [[52, 340], [118, 336], [106, 318], [64, 320]], '#453660');
  const stripe = d('lighthouse') ? '#1d7874' : '#d7263d';
  poly(g, [[72, 322], [98, 322], [95, 252], [75, 252]], '#f4ead8');
  poly(g, [[73.5, 300], [96.5, 300], [95.8, 278], [74.2, 278]], stripe);
  poly(g, [[74.6, 262], [95.4, 262], [95, 252], [75, 252]], stripe);
  rect(g, 70, 240, 30, 12, '#2b2135');
  rect(g, 76, 222, 18, 18, '#ffd97a');
  glow(g, 85, 231, 42, 'rgba(255,217,122,0.65)');
  poly(g, [[72, 222], [85, 206], [98, 222]], '#2b2135');
  litWindow(g, 80, 306, 10, 13, true);
  // harbour houses (right shore)
  const houses = [
    [452, 262, 44, 52, '#8a5a6e', '#5e3a52'],
    [500, 248, 48, 66, '#a06a5e', '#6e4438'],
    [540, 272, 40, 42, '#7a5a7e', '#4e3a5e'],
  ];
  for (const [x, y, w, h, wall, roof] of houses) {
    rect(g, x, y, w, h, wall);
    poly(g, [[x - 4, y], [x + w / 2, y - 20], [x + w + 4, y]], roof);
  }
  litWindow(g, 462, 276, 12, 15, true);
  litWindow(g, 480, 292, 12, 15, !d('window'));
  litWindow(g, 514, 264, 13, 16, true);
  litWindow(g, 528, 288, 13, 16, true);
  litWindow(g, 552, 284, 11, 14, true);
  // sailboats
  function boat(x, y, s, sail, hull, flag) {
    line(g, x, y - 64 * s, x, y, '#3a2c28', 3 * s);
    poly(g, [[x + 3 * s, y - 62 * s], [x + 3 * s, y - 6 * s], [x + 34 * s, y - 6 * s]], sail);
    poly(g, [[x - 3 * s, y - 54 * s], [x - 3 * s, y - 6 * s], [x - 26 * s, y - 6 * s]], '#f7efdd');
    if (flag) poly(g, [[x, y - 64 * s], [x + 15 * s, y - 59 * s], [x, y - 54 * s]], '#d7263d');
    poly(g, [[x - 34 * s, y], [x + 40 * s, y], [x + 28 * s, y + 13 * s], [x - 22 * s, y + 13 * s]], hull);
    ell(g, x + 2 * s, y + 20 * s, 36 * s, 4 * s, 'rgba(20,24,54,0.45)');
  }
  boat(215, 356, 1, d('sail') ? '#7fd1c0' : '#f2b33d', '#6e4438', true);
  boat(335, 398, 0.78, '#f7efdd', '#4a3560', !d('flag'));
  boat(478, 352, 0.62, '#e8835a', '#543c66', true);
  // foreground dock with lanterns and crates
  poly(g, [[0, 492], [0, 446], [580, 430], [580, 492]], '#4a3350');
  for (let i = 0; i < 9; i++) line(g, 10 + i * 68, 448 - i * 1.8, 26 + i * 68, 492, 'rgba(20,14,34,0.5)', 3);
  line(g, 0, 462, 580, 446, 'rgba(255,205,160,0.18)', 3);
  // string of lanterns between two posts
  rect(g, 128, 384, 7, 66, '#33284a');
  rect(g, 452, 374, 7, 62, '#33284a');
  g.beginPath();
  g.moveTo(132, 388);
  g.quadraticCurveTo(293, 430, 455, 378);
  g.strokeStyle = 'rgba(30,22,44,0.8)';
  g.lineWidth = 2;
  g.stroke();
  const lanternCols = ['#ffd97a', '#ff9e7a', '#ffd97a', '#9fe0d0', '#ffd97a', '#ff9e7a', '#ffd97a'];
  for (let i = 0; i < 7; i++) {
    if (i === 3 && d('lantern')) continue;
    const t = (i + 0.5) / 7;
    const x = (1 - t) * (1 - t) * 132 + 2 * (1 - t) * t * 293 + t * t * 455;
    const y = (1 - t) * (1 - t) * 388 + 2 * (1 - t) * t * 430 + t * t * 378;
    glow(g, x, y + 10, 20, 'rgba(255,210,130,0.5)');
    ell(g, x, y + 10, 7, 9, lanternCols[i]);
    line(g, x, y, x, y + 2, '#2b2135', 2);
  }
  // crates and a barrel, front left
  const crateCol = d('crate') ? '#1d7874' : '#b07a45';
  rect(g, 36, 430, 42, 38, crateCol);
  rect(g, 82, 438, 36, 32, '#96683a');
  rect(g, 52, 398, 36, 34, '#a5713f');
  for (const [x, y, w, h] of [[36, 430, 42, 38], [82, 438, 36, 32], [52, 398, 36, 34]]) {
    g.strokeStyle = 'rgba(60,38,20,0.65)';
    g.lineWidth = 2.5;
    g.strokeRect(x + 2, y + 2, w - 4, h - 4);
    line(g, x + 2, y + 2, x + w - 2, y + h - 2, 'rgba(60,38,20,0.4)', 2);
  }
  ell(g, 140, 440, 17, 8, '#7a5230');
  rect(g, 123, 440, 34, 34, '#8a5f36');
  ell(g, 140, 474, 17, 7, '#6e4a2a');
  line(g, 123, 452, 157, 452, '#4a3350', 3);
  line(g, 123, 464, 157, 464, '#4a3350', 3);
  if (!d('cat')) cat(g, 520, 446, 1, '#241f2e');
}

// ---------- scene 2: mountain cabin ----------

function drawCabin(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 492, grad(g, 0, 0, 0, 492, [[0, '#a8c8e8'], [0.55, '#dcecf5'], [1, '#f4f8fb']]));
  if (d('moon')) {
    glow(g, 496, 66, 52, 'rgba(255,244,200,0.6)');
    circ(g, 496, 66, 26, '#fdf6d8');
    circ(g, 484, 58, 5, '#e8dcb4');
    circ(g, 504, 78, 4, '#e8dcb4');
  } else {
    glow(g, 496, 66, 66, 'rgba(255,226,150,0.65)');
    circ(g, 496, 66, 27, '#ffd97a');
    circ(g, 496, 66, 21, '#ffe9a8');
  }
  cloud(g, 110, 62, 1, 'rgba(255,255,255,0.92)');
  cloud(g, 320, 42, 0.75, 'rgba(255,255,255,0.85)');
  bird(g, 200, 96, 0.9, '#4a5a72');
  if (!d('bird')) bird(g, 242, 82, 0.7, '#4a5a72');
  // peaks with snow caps
  function peak(x, base, w, h, rock) {
    poly(g, [[x - w / 2, base], [x, base - h], [x + w / 2, base]], rock);
    poly(g, [[x - w * 0.16, base - h * 0.68], [x, base - h], [x + w * 0.16, base - h * 0.68],
             [x + w * 0.07, base - h * 0.76], [x, base - h * 0.66], [x - w * 0.07, base - h * 0.78]], '#ffffff');
  }
  peak(90, 300, 300, 210, '#7d94b4');
  peak(300, 306, 340, 250, '#8fa8c4');
  peak(510, 300, 290, 190, '#7d94b4');
  // snowy meadow
  poly(g, [[0, 492], [0, 330], [160, 306], [360, 322], [580, 306], [580, 492]], '#eef5fa');
  ell(g, 120, 430, 150, 34, 'rgba(190,214,235,0.5)');
  ell(g, 470, 462, 160, 30, 'rgba(190,214,235,0.45)');
  // pine forest edges
  pine(g, 34, 372, 1.25);
  pine(g, 78, 396, 1.5);
  if (!d('pine')) pine(g, 540, 388, 1.45);
  pine(g, 500, 360, 1.1);
  pine(g, 128, 352, 0.95);
  pine(g, 452, 344, 0.85);
  // cabin
  const roofCol = d('roof') ? '#1d7874' : '#a33b3b';
  rect(g, 196, 318, 188, 112, '#8a5f3d');
  for (let i = 0; i < 6; i++) line(g, 196, 334 + i * 17, 384, 334 + i * 17, 'rgba(70,44,24,0.55)', 2.5);
  poly(g, [[178, 322], [290, 252], [402, 322]], roofCol);
  poly(g, [[178, 322], [290, 252], [402, 322], [388, 322], [290, 264], [192, 322]], 'rgba(255,255,255,0.9)');
  // chimney and its smoke curls
  rect(g, 338, 238, 26, 44, '#7a6a66');
  rect(g, 334, 232, 34, 10, '#5e504c');
  if (!d('smoke')) {
    circ(g, 352, 216, 11, 'rgba(255,255,255,0.9)');
    circ(g, 364, 196, 14, 'rgba(255,255,255,0.8)');
    circ(g, 382, 172, 17, 'rgba(255,255,255,0.65)');
    circ(g, 404, 146, 20, 'rgba(255,255,255,0.45)');
  }
  // door with a wreath, windows either side
  rr(g, 272, 356, 38, 74, 4, '#5e3d26');
  circ(g, 302, 394, 3.5, '#f2b33d');
  if (!d('wreath')) {
    g.beginPath();
    g.arc(291, 378, 11, 0, Math.PI * 2);
    g.strokeStyle = '#2c6e52';
    g.lineWidth = 6;
    g.stroke();
    for (const [x, y] of [[283, 370], [299, 370], [291, 389], [281, 380], [301, 380]]) circ(g, x, y, 2.6, '#d7263d');
  }
  litWindow(g, 216, 348, 34, 38, true, '#5e3d26');
  litWindow(g, 330, 348, 34, 38, !d('window'), '#5e3d26');
  rect(g, 212, 390, 42, 7, '#6e4a2a');
  rect(g, 326, 390, 42, 7, '#6e4a2a');
  // woodpile and axe stump
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 4 - (row === 2 ? 1 : 0); i++) {
      const x = 404 + i * 21 + row * 6;
      const y = 414 - row * 17;
      circ(g, x, y, 9.5, '#c89a66');
      circ(g, x, y, 5.5, '#a5713f');
      circ(g, x, y, 2.2, '#7a5230');
    }
  }
  ell(g, 168, 438, 20, 9, '#c89a66');
  rect(g, 148, 438, 40, 22, '#8a5f3d');
  line(g, 176, 436, 196, 408, '#6e4a2a', 5);
  poly(g, [[190, 404], [208, 410], [198, 424], [186, 416]], '#9aa7b4');
  // path of stepping stones to the door
  for (const [x, y, rx] of [[291, 444, 26], [284, 464, 32], [296, 484, 38]]) {
    ell(g, x, y, rx, 9, '#c3d2de');
    ell(g, x, y - 2, rx - 5, 6, '#dbe7f0');
  }
  // fence run, front left and right
  function fence(x0, x1, y, brokenAt) {
    line(g, x0, y - 16, x1, y - 20, '#8a6a4a', 4);
    line(g, x0, y - 2, x1, y - 6, '#8a6a4a', 4);
    const n = Math.floor((x1 - x0) / 34);
    for (let i = 0; i <= n; i++) {
      const x = x0 + i * 34;
      const tilt = i === brokenAt ? 7 : 0;
      poly(g, [[x - 4, y + 8], [x - 4 + tilt, y - 28], [x + tilt, y - 34], [x + 4 + tilt, y - 28], [x + 4, y + 8]], '#a37c52');
    }
  }
  fence(16, 186, 466, d('fence') ? 2 : -1);
  fence(400, 566, 462, -1);
  // snowman with a scarf, front right
  circ(g, 508, 442, 26, '#ffffff');
  circ(g, 508, 402, 18, '#ffffff');
  circ(g, 508, 372, 13, '#ffffff');
  circ(g, 503, 369, 2, '#2b2135');
  circ(g, 513, 369, 2, '#2b2135');
  poly(g, [[508, 374], [526, 378], [508, 380]], '#e8835a');
  const scarf = d('scarf') ? '#7a4a9e' : '#d7263d';
  rr(g, 494, 382, 28, 9, 4, scarf);
  rr(g, 512, 388, 9, 24, 4, scarf);
  circ(g, 508, 406, 2.6, '#2b2135');
  circ(g, 508, 418, 2.6, '#2b2135');
  line(g, 492, 402, 466, 384, '#6e4a2a', 3.5);
  line(g, 524, 402, 548, 388, '#6e4a2a', 3.5);
  // a rabbit by the fence — or not
  if (!d('rabbit')) {
    ell(g, 96, 442, 15, 10, '#d8dee8');
    circ(g, 110, 434, 8, '#e6ecf4');
    ell(g, 106, 416, 3.6, 11, '#e6ecf4', -0.25);
    ell(g, 114, 416, 3.6, 11, '#d8dee8', 0.2);
    circ(g, 113, 433, 1.7, '#2b2135');
    circ(g, 82, 438, 5, '#ffffff');
  }
}

// ---------- scene 3: market street ----------

function drawMarket(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 492, grad(g, 0, 0, 0, 492, [[0, '#ffe3b3'], [0.5, '#ffd9a0'], [1, '#f7c489']]));
  glow(g, 72, 60, 70, 'rgba(255,230,160,0.7)');
  circ(g, 72, 60, 28, '#ffdf8a');
  cloud(g, 250, 48, 0.85, 'rgba(255,246,230,0.9)');
  cloud(g, 470, 66, 0.7, 'rgba(255,246,230,0.85)');
  // rooftops behind
  poly(g, [[0, 150], [70, 96], [150, 150]], '#c46a5a');
  poly(g, [[420, 146], [500, 92], [580, 146]], '#b45a6e');
  // shopfronts
  const shops = [
    { x: 8, w: 178, wall: '#f2d5a7', trim: '#a35a3b' },
    { x: 196, w: 188, wall: '#f7e3c3', trim: '#7a5a8e' },
    { x: 394, w: 178, wall: '#efd0b0', trim: '#1d7874' },
  ];
  for (const s of shops) {
    rect(g, s.x, 138, s.w, 262, s.wall);
    rect(g, s.x, 138, s.w, 14, s.trim);
    rect(g, s.x, 386, s.w, 14, s.trim);
  }
  // upper windows with flower boxes
  for (const [x, flowers] of [[44, true], [116, true], [238, true], [312, !d('flowers')], [432, true], [502, true]]) {
    litWindow(g, x, 168, 34, 44, false, '#6e4a3a');
    rect(g, x - 4, 214, 42, 10, '#8a5f3d');
    if (flowers) {
      for (let i = 0; i < 5; i++) {
        circ(g, x + 3 + i * 8, 212, 5, '#3e7d44');
        circ(g, x + 3 + i * 8, 208, 3.4, ['#e4572e', '#f2b33d', '#e87aa1'][i % 3]);
      }
    }
  }
  // signs
  function sign(x, y, w, label, bg, fg) {
    rr(g, x, y, w, 34, 6, bg);
    g.strokeStyle = 'rgba(60,38,20,0.5)';
    g.lineWidth = 2;
    g.beginPath();
    g.roundRect(x, y, w, 34, 6);
    g.stroke();
    text(g, label, x + w / 2, y + 18, 19, fg);
  }
  sign(30, 240, 134, 'BAKERY', '#fff3da', '#8a4a2b');
  sign(226, 240, 128, d('sign') ? 'TEA ROOM' : 'BOOKS', '#efe6f7', '#5e3a7e');
  sign(420, 240, 126, 'CAFÉ', '#e0f2ef', '#14655f');
  // awnings — striped, middle one changes colour in the twin
  function awning(x, w, colA, colB) {
    const stripes = 7;
    for (let i = 0; i < stripes; i++) {
      const sx = x + (w / stripes) * i;
      poly(g, [[sx, 286], [sx + w / stripes, 286], [sx + w / stripes - 3, 316], [sx + 3, 316]], i % 2 ? colB : colA);
      ell(g, sx + w / stripes / 2, 316, w / stripes / 2, 6, i % 2 ? colB : colA);
    }
  }
  awning(18, 158, '#d7263d', '#fff3da');
  awning(206, 168, d('awning') ? '#1d7874' : '#7a4a9e', '#fff3da');
  awning(404, 158, '#e8835a', '#fff3da');
  // shop windows and doors under the awnings
  for (const s of shops) {
    rect(g, s.x + 14, 326, 84, 62, '#5a7a8e');
    rect(g, s.x + 18, 330, 36, 54, 'rgba(255,240,210,0.55)');
    rr(g, s.x + s.w - 52, 322, 38, 78, 4, s.trim);
    circ(g, s.x + s.w - 44, 362, 3.4, '#f2b33d');
  }
  // bread loaves in the bakery window
  for (let i = 0; i < 3; i++) {
    ell(g, 44 + i * 30, 372, 13, 8, '#d99a55');
    line(g, 38 + i * 30, 368, 44 + i * 30, 364, '#b07a3f', 2);
    line(g, 46 + i * 30, 368, 52 + i * 30, 364, '#b07a3f', 2);
  }
  // bunting across the street
  function bunting(x0, y0, x1, y1, sag, flipAt) {
    g.beginPath();
    g.moveTo(x0, y0);
    g.quadraticCurveTo((x0 + x1) / 2, Math.max(y0, y1) + sag, x1, y1);
    g.strokeStyle = 'rgba(90,60,40,0.7)';
    g.lineWidth = 2;
    g.stroke();
    const cols = ['#d7263d', '#f2b33d', '#1d7874', '#7a4a9e', '#e8835a'];
    for (let i = 0; i < 9; i++) {
      const t = (i + 0.5) / 9;
      const x = (1 - t) * (1 - t) * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2) + t * t * x1;
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (Math.max(y0, y1) + sag) + t * t * y1;
      const col = i === flipAt && d('bunting') ? '#2b2135' : cols[i % cols.length];
      poly(g, [[x - 9, y], [x + 9, y], [x, y + 20]], col);
    }
  }
  bunting(6, 118, 300, 104, 46, 4);
  bunting(300, 104, 576, 120, 46, -1);
  // cobbled street
  rect(g, 0, 400, 580, 92, '#c99b72');
  for (let row = 0; row < 3; row++) {
    for (let i = 0; i < 12; i++) {
      ell(g, 26 + i * 48 + (row % 2) * 22, 418 + row * 26, 20, 9, row % 2 ? '#bd8f64' : '#d4a87e');
    }
  }
  // fruit stall, front centre-left
  rect(g, 150, 408, 150, 12, '#8a5f3d');
  rect(g, 158, 420, 10, 44, '#6e4a2a');
  rect(g, 282, 420, 10, 44, '#6e4a2a');
  function fruitPile(cx, cy, col, leafCol) {
    for (const [dx, dy] of [[-22, 0], [0, 2], [22, 0], [-11, -13], [11, -13], [0, -25]]) {
      circ(g, cx + dx, cy + dy, 11, col);
      ell(g, cx + dx + 3, cy + dy - 10, 5, 3, leafCol, -0.6);
    }
  }
  fruitPile(186, 398, '#e4572e', '#3e7d44');                    // oranges
  fruitPile(240, 398, d('fruit') ? '#7a4a9e' : '#d7263d', '#2c6e52'); // apples -> plums
  // crates of greens beside the stall
  rect(g, 312, 428, 52, 34, '#a5713f');
  for (let i = 0; i < 4; i++) circ(g, 324 + i * 12, 426, 9, i % 2 ? '#57a05a' : '#3e7d44');
  // café table with umbrella, front right
  line(g, 470, 470, 470, 396, '#5e504c', 4);
  poly(g, [[404, 402], [470, 362], [536, 402], [504, 392], [470, 402], [436, 392]], '#1d7874');
  ell(g, 470, 448, 34, 8, '#fff3da');
  rect(g, 466, 448, 8, 26, '#5e504c');
  rr(g, 448, 432, 14, 11, 2, '#d7263d');
  rr(g, 484, 432, 14, 11, 2, '#f2b33d');
  // bicycle leaning by the bookshop
  g.beginPath(); g.arc(96, 452, 21, 0, Math.PI * 2);
  g.strokeStyle = '#33475e'; g.lineWidth = 3.5; g.stroke();
  g.beginPath(); g.arc(150, 452, 21, 0, Math.PI * 2); g.stroke();
  line(g, 96, 452, 122, 424, '#c0392b', 4);
  line(g, 122, 424, 146, 428, '#c0392b', 4);
  line(g, 146, 428, 150, 452, '#c0392b', 4);
  line(g, 122, 424, 118, 452, '#c0392b', 4);
  line(g, 118, 452, 96, 452, '#c0392b', 4);
  line(g, 116, 420, 128, 420, '#5e3d26', 5);
  if (!d('basket')) {
    poly(g, [[148, 424], [172, 424], [166, 444], [152, 444]], '#b07a45');
    circ(g, 156, 422, 6, '#e87aa1');
    circ(g, 166, 420, 6, '#f2b33d');
  }
  // balloons tied to the lamppost — one escapes in the twin
  rect(g, 372, 330, 6, 128, '#33475e');
  circ(g, 375, 322, 11, d('lamp') ? '#8fa3b8' : '#ffd97a');
  if (!d('lamp')) glow(g, 375, 322, 34, 'rgba(255,217,122,0.55)');
  poly(g, [[362, 314], [375, 300], [388, 314]], '#33475e');
  const balloons = [[352, 268, '#d7263d'], [378, 250, '#f2b33d'], [402, 270, '#1d7874']];
  balloons.forEach(([x, y, col], i) => {
    if (i === 1 && d('balloon')) return;
    line(g, 375, 336, x, y + 20, 'rgba(90,60,40,0.6)', 1.6);
    ell(g, x, y, 17, 21, col);
    ell(g, x - 6, y - 7, 5, 8, 'rgba(255,255,255,0.45)');
    poly(g, [[x - 4, y + 20], [x + 4, y + 20], [x, y + 26]], col);
  });
  if (!d('cat')) cat(g, 528, 464, 0.95, '#8a5a3b');
}

// ---------- scene 4: greenhouse garden ----------

function drawGreenhouse(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 492, grad(g, 0, 0, 0, 492, [[0, '#dff2e2'], [0.6, '#cdeccf'], [1, '#a8d8ae']]));
  // glasshouse arch and panes
  g.beginPath();
  g.moveTo(30, 492);
  g.lineTo(30, 210);
  g.quadraticCurveTo(30, 40, 290, 34);
  g.quadraticCurveTo(550, 40, 550, 210);
  g.lineTo(550, 492);
  g.closePath();
  g.fillStyle = 'rgba(220,245,240,0.55)';
  g.fill();
  g.save();
  g.clip();
  // sun rays through the glass
  g.fillStyle = 'rgba(255,244,190,0.35)';
  poly(g, [[120, 0], [210, 0], [330, 492], [210, 492]], g.fillStyle);
  poly(g, [[300, 0], [360, 0], [500, 492], [420, 492]], g.fillStyle);
  // distant trees outside the glass
  roundTree(g, 92, 330, 1.5, '#7fb98a', '#97cc9e');
  roundTree(g, 496, 322, 1.6, '#7fb98a', '#97cc9e');
  roundTree(g, 290, 300, 1.15, '#8fc496', '#a8d4ae');
  g.restore();
  g.beginPath();
  g.moveTo(30, 492);
  g.lineTo(30, 210);
  g.quadraticCurveTo(30, 40, 290, 34);
  g.quadraticCurveTo(550, 40, 550, 210);
  g.lineTo(550, 492);
  g.strokeStyle = '#3d6b5a';
  g.lineWidth = 7;
  g.stroke();
  for (const x of [120, 205, 290, 375, 460]) {
    g.beginPath();
    g.moveTo(x, 492);
    g.lineTo(x, x === 290 ? 36 : 78 + Math.abs(x - 290) * 0.32);
    g.strokeStyle = 'rgba(61,107,90,0.55)';
    g.lineWidth = 4;
    g.stroke();
  }
  for (const y of [150, 250, 350]) {
    line(g, 34, y, 546, y, 'rgba(61,107,90,0.4)', 3.5);
  }
  // floor tiles
  rect(g, 0, 438, 580, 54, '#cfe3c8');
  for (let i = 0; i < 10; i++) line(g, i * 64, 438, i * 64 - 18, 492, 'rgba(90,140,100,0.45)', 3);
  line(g, 0, 464, 580, 464, 'rgba(90,140,100,0.45)', 3);
  // hanging baskets
  function hanging(x, y, flowers) {
    line(g, x, y - 62, x, y, '#3d6b5a', 2.5);
    poly(g, [[x - 24, y], [x + 24, y], [x + 15, y + 22], [x - 15, y + 22]], '#b07a45');
    for (let i = 0; i < 6; i++) {
      const fx = x - 20 + i * 8;
      circ(g, fx, y - 4 - (i % 2) * 5, 8, i % 2 ? '#57a05a' : '#3e7d44');
      if (flowers) circ(g, fx, y - 10 - (i % 2) * 5, 4, ['#e87aa1', '#f2b33d', '#e4572e'][i % 3]);
    }
    line(g, x - 18, y + 8, x - 24, y + 34, '#3e7d44', 3);
    line(g, x + 16, y + 8, x + 24, y + 30, '#57a05a', 3);
  }
  hanging(110, 158, true);
  if (!d('hanging')) hanging(290, 128, true);
  hanging(470, 158, true);
  // potting bench with terracotta pots
  rect(g, 52, 356, 220, 14, '#8a5f3d');
  rect(g, 64, 370, 12, 72, '#6e4a2a');
  rect(g, 248, 370, 12, 72, '#6e4a2a');
  rect(g, 52, 404, 220, 10, '#7a5230');
  function pot(x, y, s, flowerCol) {
    poly(g, [[x - 17 * s, y], [x + 17 * s, y], [x + 12 * s, y + 26 * s], [x - 12 * s, y + 26 * s]], '#c46a4a');
    rect(g, x - 19 * s, y - 6 * s, 38 * s, 8 * s, '#a85638');
    for (let i = 0; i < 5; i++) {
      const ang = -Math.PI / 2 + (i - 2) * 0.5;
      ell(g, x + Math.cos(ang) * 16 * s, y - 8 * s + Math.sin(ang) * 16 * s, 6 * s, 11 * s,
          i % 2 ? '#57a05a' : '#3e7d44', ang + Math.PI / 2);
    }
    if (flowerCol) {
      circ(g, x - 10 * s, y - 26 * s, 6 * s, flowerCol);
      circ(g, x + 9 * s, y - 30 * s, 6 * s, flowerCol);
      circ(g, x, y - 36 * s, 6.5 * s, flowerCol);
      circ(g, x, y - 36 * s, 2.6 * s, '#fff3da');
    }
  }
  pot(92, 330, 1, d('flowers') ? '#7a4a9e' : '#e4572e');
  pot(152, 330, 0.9, '#f2b33d');
  if (!d('pot')) pot(212, 330, 1, '#e87aa1');
  pot(96, 378, 0.8, null);
  pot(160, 378, 0.8, '#e4572e');
  pot(224, 378, 0.8, null);
  // watering can on the bench
  const canCol = d('can') ? '#d7263d' : '#1d7874';
  rr(g, 236, 322, 34, 30, 6, canCol);
  poly(g, [[236, 330], [214, 312], [220, 304], [240, 320]], canCol);
  circ(g, 217, 307, 7, canCol);
  g.beginPath();
  g.arc(262, 330, 13, -Math.PI * 0.45, Math.PI * 0.55);
  g.strokeStyle = canCol;
  g.lineWidth = 5;
  g.stroke();
  // little sign among the pots
  rect(g, 132, 288, 5, 30, '#6e4a2a');
  rr(g, 92, 262, 86, 30, 5, '#fff7ea');
  g.strokeStyle = '#8a5f3d';
  g.lineWidth = 2.5;
  g.beginPath();
  g.roundRect(92, 262, 86, 30, 5);
  g.stroke();
  text(g, d('sign') ? 'ROSES' : 'FERNS', 135, 278, 17, '#3d6b5a');
  // fountain, right side
  ell(g, 448, 440, 86, 20, '#8fb8c9');
  ell(g, 448, 434, 86, 20, '#bfe0ec');
  poly(g, [[378, 434], [518, 434], [500, 462], [396, 462]], '#7a9eac');
  rect(g, 440, 372, 16, 58, '#8fb0bc');
  ell(g, 448, 372, 40, 11, '#a8c8d4');
  ell(g, 448, 368, 40, 11, '#cfeaf4');
  circ(g, 448, 352, 9, '#8fb0bc');
  if (!d('fountain')) {
    g.strokeStyle = 'rgba(120,190,225,0.85)';
    g.lineWidth = 3.5;
    for (const dir of [-1, 1]) {
      g.beginPath();
      g.moveTo(448, 346);
      g.quadraticCurveTo(448 + dir * 34, 330, 448 + dir * 40, 366);
      g.stroke();
      g.beginPath();
      g.moveTo(448 + dir * 30, 368);
      g.quadraticCurveTo(448 + dir * 62, 392, 448 + dir * 66, 430);
      g.stroke();
    }
    for (const [x, y] of [[414, 358], [482, 358], [392, 420], [504, 420], [448, 338]]) {
      circ(g, x, y, 3, 'rgba(160,215,245,0.9)');
    }
  }
  // tall monstera behind the fountain
  for (let i = 0; i < 6; i++) {
    const ang = -Math.PI / 2 + (i - 2.5) * 0.42;
    const lx = 540 + Math.cos(ang) * 52;
    const ly = 360 + Math.sin(ang) * 62;
    line(g, 540, 430, lx, ly, '#2c6e52', 4);
    ell(g, lx, ly, 17, 26, i % 2 ? '#2f8f5b' : '#257a4a', ang + Math.PI / 2);
  }
  poly(g, [[518, 428], [562, 428], [554, 468], [526, 468]], '#a85638');
  // butterflies and a bee
  function butterfly(x, y, col) {
    ell(g, x - 9, y - 5, 10, 7, col, -0.6);
    ell(g, x + 9, y - 5, 10, 7, col, 0.6);
    ell(g, x - 8, y + 6, 8, 6, col, 0.5);
    ell(g, x + 8, y + 6, 8, 6, col, -0.5);
    ell(g, x, y, 3, 10, '#2b2135');
  }
  butterfly(196, 196, d('butterfly') ? '#4a7fd4' : '#f2b33d');
  if (!d('butterfly2')) butterfly(392, 216, '#e87aa1');
  if (!d('bee')) {
    ell(g, 330, 292, 11, 8, '#f2b33d');
    line(g, 326, 285, 326, 299, '#2b2135', 4);
    line(g, 334, 285, 334, 299, '#2b2135', 4);
    ell(g, 328, 281, 8, 5, 'rgba(255,255,255,0.75)', -0.4);
  }
  // mushrooms by the bench leg
  function mushroom(x, y, s, cap) {
    rect(g, x - 4 * s, y - 12 * s, 8 * s, 12 * s, '#f4ead8');
    g.beginPath();
    g.arc(x, y - 12 * s, 13 * s, Math.PI, 0);
    g.closePath();
    g.fillStyle = cap;
    g.fill();
    circ(g, x - 5 * s, y - 18 * s, 2.4 * s, '#fff7ea');
    circ(g, x + 5 * s, y - 15 * s, 2 * s, '#fff7ea');
  }
  mushroom(306, 470, 1, '#d7263d');
  if (!d('mushroom')) mushroom(336, 474, 0.75, '#e8835a');
  if (!d('cat')) cat(g, 66, 470, 0.9, '#5a4a6e');
}

// ---------- scene 5: night train station ----------

function drawStation(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 492, grad(g, 0, 0, 0, 492, [[0, '#141b38'], [0.55, '#26305c'], [1, '#3a4470']]));
  for (let i = 0; i < 46; i++) {
    const x = (i * 89) % 570 + 5;
    const y = (i * 47) % 190 + 8;
    circ(g, x, y, i % 5 === 0 ? 2 : 1.2, 'rgba(255,246,220,0.85)');
  }
  // moon — full, or a crescent in the twin
  glow(g, 66, 62, 58, 'rgba(240,240,210,0.4)');
  circ(g, 66, 62, 27, '#f4eed4');
  if (d('moon')) circ(g, 82, 54, 23, '#1a2145');
  else {
    circ(g, 56, 54, 5, '#ddd2ae');
    circ(g, 76, 72, 4, '#ddd2ae');
  }
  cloud(g, 240, 54, 0.9, 'rgba(70,84,140,0.8)');
  cloud(g, 470, 40, 0.75, 'rgba(70,84,140,0.7)');
  // station building
  rect(g, 120, 128, 340, 196, '#4a3a5e');
  poly(g, [[104, 132], [290, 84], [476, 132]], '#33284a');
  rect(g, 104, 128, 372, 10, '#241c38');
  // station name board
  rr(g, 196, 146, 188, 34, 6, '#f4ead8');
  text(g, d('sign') ? 'SOUTHFIELD' : 'NORTHFIELD', 290, 164, 21, '#33284a');
  // clock under the gable
  circ(g, 290, 112, 0.1, '#fff'); // (anchor, invisible)
  circ(g, 150, 168, 24, '#f4ead8');
  g.beginPath();
  g.arc(150, 168, 24, 0, Math.PI * 2);
  g.strokeStyle = '#241c38';
  g.lineWidth = 4;
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    circ(g, 150 + Math.sin(a) * 18, 168 - Math.cos(a) * 18, 1.8, '#33284a');
  }
  const hourA = d('clock') ? (11.85 / 12) * Math.PI * 2 : (9.15 / 12) * Math.PI * 2;
  const minA = d('clock') ? (58 / 60) * Math.PI * 2 : (9 / 60) * Math.PI * 2;
  line(g, 150, 168, 150 + Math.sin(hourA) * 11, 168 - Math.cos(hourA) * 11, '#241c38', 4);
  line(g, 150, 168, 150 + Math.sin(minA) * 17, 168 - Math.cos(minA) * 17, '#241c38', 3);
  circ(g, 150, 168, 3, '#d7263d');
  // arched windows and door
  for (const x of [196, 252, 330, 386]) {
    g.beginPath();
    g.moveTo(x, 300);
    g.lineTo(x, 232);
    g.arc(x + 19, 232, 19, Math.PI, 0);
    g.lineTo(x + 38, 300);
    g.closePath();
    g.fillStyle = '#ffd97a';
    g.fill();
    g.strokeStyle = '#241c38';
    g.lineWidth = 3;
    g.stroke();
    line(g, x + 19, 214, x + 19, 300, '#241c38', 2.5);
  }
  rr(g, 428, 240, 40, 84, 4, '#33284a');
  circ(g, 460, 284, 3.4, '#f2b33d');
  // poster on the wall
  rr(g, 132, 222, 44, 60, 3, d('poster') ? '#1d7874' : '#e4572e');
  circ(g, 154, 244, 13, '#ffd97a');
  poly(g, [[136, 278], [154, 254], [172, 278]], '#33284a');
  text(g, 'SEASIDE', 154, 292, 9, '#fff7ea', 'center', 700, 'Verdana, sans-serif');
  // platform
  rect(g, 0, 324, 580, 62, '#5a5470');
  rect(g, 0, 324, 580, 8, '#f2b33d');
  for (let i = 0; i < 12; i++) rect(g, 8 + i * 49, 352, 30, 5, 'rgba(20,16,40,0.35)');
  // platform lamps
  function lamp(x, lit) {
    rect(g, x - 3, 246, 6, 82, '#241c38');
    if (lit) glow(g, x, 236, 44, 'rgba(255,217,122,0.55)');
    circ(g, x, 236, 12, lit ? '#ffd97a' : '#5a6484');
    poly(g, [[x - 16, 230], [x, 214], [x + 16, 230]], '#241c38');
  }
  lamp(52, true);
  lamp(528, !d('lamp'));
  // bench with suitcases and a cat
  rect(g, 210, 300, 120, 9, '#8a5f3d');
  rect(g, 210, 282, 120, 8, '#96683a');
  rect(g, 218, 309, 9, 20, '#5e3d26');
  rect(g, 313, 309, 9, 20, '#5e3d26');
  const caseCol = d('suitcase') ? '#7a4a9e' : '#c0392b';
  rr(g, 344, 292, 44, 34, 5, caseCol);
  line(g, 344, 309, 388, 309, 'rgba(40,20,20,0.5)', 3);
  g.beginPath();
  g.arc(366, 292, 10, Math.PI, 0);
  g.strokeStyle = '#5e3d26';
  g.lineWidth = 4;
  g.stroke();
  rr(g, 352, 266, 32, 26, 5, '#1d7874');
  line(g, 352, 279, 384, 279, 'rgba(20,40,40,0.5)', 3);
  if (!d('cat')) cat(g, 252, 292, 0.85, '#1c1826');
  // signal gantry, right
  rect(g, 486, 196, 7, 132, '#241c38');
  rr(g, 472, 158, 36, 62, 8, '#1c1826');
  const signalRed = !d('signal');
  circ(g, 490, 176, 10, signalRed ? '#ff4757' : '#5a2430');
  if (signalRed) glow(g, 490, 176, 26, 'rgba(255,71,87,0.5)');
  circ(g, 490, 202, 10, signalRed ? '#1e4634' : '#2fbf71');
  if (!signalRed) glow(g, 490, 202, 26, 'rgba(47,191,113,0.5)');
  // the train, front and low
  rect(g, 0, 452, 580, 40, '#2c3352');
  for (let i = 0; i < 14; i++) rect(g, 6 + i * 42, 466, 24, 6, '#4a5478');
  line(g, 0, 458, 580, 458, '#9aa7c4', 3);
  line(g, 0, 482, 580, 482, '#9aa7c4', 3);
  rr(g, 58, 386, 400, 66, 12, '#7a2e4a');
  rr(g, 58, 386, 400, 16, 8, '#93395c');
  rect(g, 58, 434, 400, 8, '#f2b33d');
  for (let i = 0; i < 6; i++) {
    const x = 82 + i * 62;
    const dark = i === 3 && d('trainwindow');
    rr(g, x, 404, 42, 26, 5, dark ? '#2c3352' : '#ffd97a');
    if (!dark) {
      circ(g, x + 14, 420, 6, 'rgba(90,58,40,0.8)');
      ell(g, x + 14, 432, 9, 6, 'rgba(90,58,40,0.8)');
    }
  }
  // locomotive nose and headlamp
  poly(g, [[458, 392], [528, 404], [540, 452], [458, 452]], '#5e2440');
  rr(g, 466, 402, 40, 24, 5, '#bfe0ec');
  glow(g, 532, 434, 40, 'rgba(255,230,160,0.65)');
  circ(g, 532, 434, 9, '#ffe9a8');
  poly(g, [[540, 426], [580, 414], [580, 456], [540, 444]], 'rgba(255,233,168,0.20)');
  for (const x of [110, 190, 300, 410, 492]) {
    circ(g, x, 458, 13, '#1c1826');
    circ(g, x, 458, 5.5, '#5a6484');
  }
  // steam puffs
  circ(g, 486, 384, 12, 'rgba(240,242,250,0.85)');
  circ(g, 466, 364, 16, 'rgba(240,242,250,0.7)');
  circ(g, 438, 342, 20, 'rgba(240,242,250,0.5)');
  circ(g, 402, 322, 24, 'rgba(240,242,250,0.35)');
}

// ---------- scene 6: bakery interior ----------

function drawBakery(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 492, grad(g, 0, 0, 0, 492, [[0, '#f7e3c8'], [1, '#eecfa8']]));
  // wallpaper stripes and wainscot
  for (let i = 0; i < 12; i++) rect(g, i * 50 + 12, 0, 22, 330, 'rgba(220,170,120,0.35)');
  rect(g, 0, 330, 580, 162, '#b07a52');
  rect(g, 0, 330, 580, 10, '#8a5f3d');
  for (let i = 0; i < 8; i++) {
    g.strokeStyle = 'rgba(110,74,42,0.6)';
    g.lineWidth = 3;
    g.strokeRect(18 + i * 72, 356, 54, 108);
  }
  // window with curtains, left
  rr(g, 36, 52, 132, 168, 10, '#bfe0ec');
  circ(g, 76, 92, 18, '#ffd97a');
  cloud(g, 128, 84, 0.55, 'rgba(255,255,255,0.95)');
  poly(g, [[36, 220], [36, 178], [96, 150], [168, 186], [168, 220]], '#8fc496');
  g.strokeStyle = '#8a5f3d';
  g.lineWidth = 7;
  g.beginPath();
  g.roundRect(36, 52, 132, 168, 10);
  g.stroke();
  line(g, 102, 52, 102, 220, '#8a5f3d', 5);
  line(g, 36, 136, 168, 136, '#8a5f3d', 5);
  const curtain = d('curtain') ? '#1d7874' : '#d7263d';
  poly(g, [[30, 44], [66, 44], [54, 150], [66, 226], [34, 226]], curtain);
  poly(g, [[174, 44], [138, 44], [150, 150], [138, 226], [170, 226]], curtain);
  rect(g, 26, 38, 152, 9, '#6e4a2a');
  // plant on the sill
  poly(g, [[86, 222], [118, 222], [112, 246], [92, 246]], '#c46a4a');
  for (let i = 0; i < 5; i++) {
    const ang = -Math.PI / 2 + (i - 2) * 0.55;
    ell(g, 102 + Math.cos(ang) * 20, 220 + Math.sin(ang) * 20, 6, 12, i % 2 ? '#57a05a' : '#3e7d44', ang + Math.PI / 2);
  }
  if (!d('plantflower')) {
    circ(g, 88, 196, 6, '#e87aa1');
    circ(g, 116, 192, 6, '#e87aa1');
    circ(g, 102, 184, 6.5, '#e4572e');
  }
  // menu board, centre
  rr(g, 216, 48, 168, 118, 8, '#33473f');
  g.strokeStyle = '#8a5f3d';
  g.lineWidth = 6;
  g.beginPath();
  g.roundRect(216, 48, 168, 118, 8);
  g.stroke();
  text(g, '— MENU —', 300, 70, 17, '#f2b33d');
  const menu = [
    ['Sourdough', d('menu') ? '9' : '6'],
    ['Croissant', '4'],
    ['Berry tart', '5'],
    ['Cinnamon bun', '4'],
  ];
  menu.forEach(([item, price], i) => {
    text(g, item, 234, 94 + i * 19, 14.5, '#f4ead8', 'left', 600, 'Verdana, sans-serif');
    text(g, price, 366, 94 + i * 19, 14.5, '#ffd97a', 'right', 700, 'Verdana, sans-serif');
  });
  // wall clock, right of the menu
  circ(g, 452, 92, 30, '#fff7ea');
  g.beginPath();
  g.arc(452, 92, 30, 0, Math.PI * 2);
  g.strokeStyle = '#8a5f3d';
  g.lineWidth = 5;
  g.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    circ(g, 452 + Math.sin(a) * 23, 92 - Math.cos(a) * 23, 2.2, '#6e4a2a');
  }
  const hA = ((d('clock') ? 4.0 : 7.5) / 12) * Math.PI * 2;
  const mA = ((d('clock') ? 0 : 30) / 60) * Math.PI * 2;
  line(g, 452, 92, 452 + Math.sin(hA) * 15, 92 - Math.cos(hA) * 15, '#4a3350', 4.5);
  line(g, 452, 92, 452 + Math.sin(mA) * 21, 92 - Math.cos(mA) * 21, '#4a3350', 3.5);
  // shelves of bread and jars, right wall
  function shelf(y) {
    rect(g, 404, y, 162, 9, '#8a5f3d');
    poly(g, [[416, y + 9], [416, y + 26], [432, y + 9]], '#6e4a2a');
    poly(g, [[538, y + 9], [538, y + 26], [554, y + 9]], '#6e4a2a');
  }
  shelf(196);
  shelf(272);
  const loaves = d('bread') ? 3 : 4;
  for (let i = 0; i < loaves; i++) {
    const x = 428 + i * 38;
    ell(g, x, 184, 17, 12, '#d99a55');
    line(g, x - 8, 178, x - 2, 172, '#b07a3f', 2.5);
    line(g, x + 2, 178, x + 8, 172, '#b07a3f', 2.5);
  }
  const jars = [
    [428, '#e4572e'], [466, '#f2b33d'], [504, '#7a4a9e'], [542, '#1d7874'],
  ];
  jars.forEach(([x, col], i) => {
    if (i === 2 && d('jar')) return;
    rr(g, x - 13, 232, 26, 40, 5, 'rgba(230,242,245,0.85)');
    rr(g, x - 11, 244, 22, 26, 4, col);
    rect(g, x - 14, 226, 28, 8, '#8a5f3d');
  });
  // hanging lamps
  function pendant(x, shade) {
    line(g, x, 0, x, 40, '#5e504c', 3);
    glow(g, x, 66, 46, 'rgba(255,217,122,0.5)');
    poly(g, [[x - 26, 64], [x + 26, 64], [x + 12, 38], [x - 12, 38]], shade);
    circ(g, x, 68, 8, '#ffd97a');
  }
  pendant(120, '#1d7874');
  pendant(300, d('lamp') ? '#7a4a9e' : '#d7263d');
  pendant(480, '#e8835a');
  // glass display counter
  rr(g, 64, 330, 380, 96, 8, '#8a5f3d');
  rr(g, 76, 300, 356, 58, 8, 'rgba(205,235,242,0.75)');
  g.strokeStyle = '#6e4a2a';
  g.lineWidth = 4;
  g.beginPath();
  g.roundRect(76, 300, 356, 58, 8);
  g.stroke();
  line(g, 76, 330, 432, 330, 'rgba(110,74,42,0.6)', 3);
  // cakes inside the case
  function cake(x, y, col, top) {
    rr(g, x - 24, y - 18, 48, 20, 4, col);
    rr(g, x - 24, y - 24, 48, 9, 4, top);
    circ(g, x - 12, y - 28, 5, '#d7263d');
    circ(g, x + 2, y - 30, 5, '#d7263d');
    circ(g, x + 15, y - 28, 5, '#d7263d');
    ell(g, x, y + 4, 30, 5, '#e8dcc4');
  }
  cake(128, 322, '#f7d9c4', d('cake') ? '#4a7fd4' : '#e87aa1');
  cake(212, 322, '#6e4438', '#f4ead8');
  cake(296, 322, '#f2e3b3', '#f2b33d');
  cake(380, 322, '#cfe3c8', '#57a05a');
  // croissants on the lower shelf of the case
  for (let i = 0; i < 5; i++) {
    const x = 108 + i * 66;
    g.beginPath();
    g.arc(x, 348, 13, Math.PI * 0.15, Math.PI * 0.85, true);
    g.strokeStyle = '#d99a55';
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.stroke();
  }
  // till and a stack of cups on the counter
  rr(g, 452, 356, 74, 52, 6, '#33473f');
  rr(g, 462, 330, 54, 30, 4, '#2b3a34');
  text(g, '$', 489, 346, 18, '#ffd97a');
  for (let i = 0; i < 4; i++) rr(g, 468 + (i % 2) * 26, 386 + Math.floor(i / 2) * 0, 20, 14, 3, '#f4ead8');
  const cups = d('cups') ? 2 : 3;
  for (let i = 0; i < cups; i++) {
    poly(g, [[486, 322 - i * 13], [512, 322 - i * 13], [508, 308 - i * 13], [490, 308 - i * 13]], '#fff7ea');
    rect(g, 486, 318 - i * 13, 26, 5, '#e4572e');
  }
  // bistro table and stools, front right
  ell(g, 516, 448, 46, 12, '#fff7ea');
  rect(g, 512, 448, 8, 36, '#5e504c');
  rr(g, 492, 426, 18, 14, 3, '#d7263d');
  ell(g, 532, 436, 13, 5, '#e8dcc4');
  circ(g, 532, 432, 8, '#d99a55');
  for (const x of [452, 566]) {
    ell(g, x, 462, 20, 7, '#a5713f');
    line(g, x - 12, 466, x - 16, 490, '#6e4a2a', 4);
    line(g, x + 12, 466, x + 16, 490, '#6e4a2a', 4);
  }
  if (!d('cat')) cat(g, 150, 462, 1, '#c97e4a');
  // floorboards
  for (let i = 0; i < 9; i++) line(g, i * 72, 492, i * 72 + 40, 438, 'rgba(90,58,32,0.35)', 3);
}

// ---------- scene 7: the aquarium ----------

function fishShape(g, x, y, s, body, fin, flip = 1) {
  ell(g, x, y, 30 * s, 16 * s, body);
  poly(g, [[x - 26 * s * flip, y], [x - 46 * s * flip, y - 16 * s], [x - 46 * s * flip, y + 16 * s]], fin);
  poly(g, [[x - 2 * s, y - 13 * s], [x + 8 * s, y - 26 * s], [x + 14 * s, y - 11 * s]], fin);
  circ(g, x + 17 * s * flip, y - 3 * s, 3.4 * s, '#17303e');
  g.beginPath();
  g.arc(x + 6 * s * flip, y, 11 * s, -1.1, 1.1);
  g.strokeStyle = 'rgba(23,48,62,0.45)';
  g.lineWidth = 2.4 * s;
  g.stroke();
}

function drawAquarium(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 492, grad(g, 0, 0, 0, 492, [[0, '#2e7fa8'], [0.45, '#1d5f86'], [1, '#123c5c']]));
  // sun rays slanting down through the water
  g.fillStyle = 'rgba(190,235,255,0.13)';
  for (const [x, w] of [[70, 46], [190, 30], [330, 58], [470, 34]]) {
    poly(g, [[x, 0], [x + w, 0], [x + w + 90, 380], [x + 40, 380]], 'rgba(190,235,255,0.10)');
  }
  // drifting plankton sparkle
  for (let i = 0; i < 40; i++) {
    const x = (i * 83) % 566 + 7;
    const y = (i * 57) % 420 + 14;
    circ(g, x, y, 1.6, 'rgba(220,245,255,0.5)');
  }
  // distant reef silhouettes
  poly(g, [[0, 492], [0, 380], [90, 340], [180, 392], [260, 492]], 'rgba(16,58,84,0.75)');
  poly(g, [[580, 492], [580, 366], [492, 330], [410, 396], [360, 492]], 'rgba(16,58,84,0.65)');
  // sandy floor
  poly(g, [[0, 492], [0, 448], [150, 432], [330, 444], [470, 430], [580, 446], [580, 492]], '#e6cf9e');
  poly(g, [[0, 492], [0, 466], [200, 454], [420, 462], [580, 452], [580, 492]], '#d9bd83');
  for (let i = 0; i < 22; i++) ell(g, (i * 61) % 566 + 8, 458 + ((i * 29) % 26), 7, 2.4, 'rgba(160,128,74,0.5)');

  // sea turtle cruising top-left; its shell is repainted in the twin
  const shell = d('turtle') ? '#7a5fa8' : '#3e8e6e';
  ell(g, 118, 128, 30, 11, '#57a887', 0.5);
  ell(g, 196, 128, 30, 11, '#57a887', -0.5);
  ell(g, 157, 118, 52, 34, shell);
  ell(g, 157, 112, 40, 25, d('turtle') ? '#9378c4' : '#55b08a');
  for (const [x, y] of [[132, 104], [160, 96], [184, 108], [146, 124], [174, 126]]) {
    poly(g, [[x, y - 9], [x + 9, y], [x, y + 9], [x - 9, y]], 'rgba(20,60,44,0.35)');
  }
  circ(g, 216, 108, 15, '#6fc49b');
  circ(g, 221, 104, 3, '#17303e');
  ell(g, 108, 148, 24, 9, '#4c9a78', -0.4);

  // jellyfish, top right — gone in the twin
  if (!d('jelly')) {
    glow(g, 472, 104, 58, 'rgba(255,170,220,0.45)');
    g.beginPath();
    g.arc(472, 108, 34, Math.PI, 0);
    g.fillStyle = 'rgba(255,158,205,0.9)';
    g.fill();
    ell(g, 472, 108, 34, 9, '#ff8fc0');
    circ(g, 458, 88, 5, 'rgba(255,255,255,0.75)');
    circ(g, 484, 80, 4, 'rgba(255,255,255,0.6)');
    for (let i = 0; i < 5; i++) {
      const x = 448 + i * 12;
      g.beginPath();
      g.moveTo(x, 112);
      g.bezierCurveTo(x - 8, 136, x + 8, 152, x - 4, 178);
      g.strokeStyle = 'rgba(255,158,205,0.85)';
      g.lineWidth = 4;
      g.lineCap = 'round';
      g.stroke();
    }
  }

  // a school of little fish; one straggler is missing in the twin
  const school = [[352, 74], [388, 92], [420, 70], [378, 122], [414, 116], [446, 96]];
  school.forEach(([x, y], i) => {
    if (i === 1 && d('school')) return;
    fishShape(g, x, y, 0.42, i % 2 ? '#ffd166' : '#7fd1c0', '#e8835a');
  });
  // the big resident fish, centre stage
  fishShape(g, 292, 216, 1.25, d('bigfish') ? '#9b6dd6' : '#ff8c5a', d('bigfish') ? '#6e4aa8' : '#d7263d');
  for (const dx of [-8, 8, 24]) {
    g.beginPath();
    g.arc(292 + dx * 1.25, 216, 15, -1.15, 1.15);
    g.strokeStyle = 'rgba(255,255,255,0.55)';
    g.lineWidth = 5;
    g.stroke();
  }
  fishShape(g, 96, 252, 0.7, '#ffd166', '#e4572e', -1);
  fishShape(g, 492, 258, 0.62, '#7fd1c0', '#1d7874');

  // bubble column rising from the reef, right side
  if (!d('bubbles')) {
    for (let i = 0; i < 7; i++) {
      const x = 524 + Math.sin(i * 1.7) * 9;
      const y = 392 - i * 34;
      g.beginPath();
      g.arc(x, y, 5 + (i % 3) * 2.2, 0, Math.PI * 2);
      g.strokeStyle = 'rgba(225,248,255,0.9)';
      g.lineWidth = 2;
      g.stroke();
      circ(g, x - 2, y - 2, 1.8, 'rgba(255,255,255,0.9)');
    }
  }

  // coral garden, front left
  const coral = d('coral') ? '#57b8d6' : '#ff7d9c';
  for (const [x, h, w] of [[52, 74, 13], [78, 98, 15], [104, 62, 11]]) {
    rr(g, x - w / 2, 452 - h, w, h, w / 2, coral);
    circ(g, x, 452 - h, w * 0.62, coral);
    circ(g, x - w * 0.8, 452 - h * 0.62, w * 0.45, coral);
    circ(g, x + w * 0.8, 452 - h * 0.45, w * 0.45, coral);
  }
  for (const [x, y] of [[44, 462], [96, 470], [128, 460]]) {
    ell(g, x, y, 15, 9, '#ffb3c6');
    ell(g, x, y - 4, 9, 6, '#ff8fab');
  }
  // seaweed fronds; the tall middle one is cropped in the twin
  function weed(x, h, col) {
    g.beginPath();
    g.moveTo(x, 458);
    g.bezierCurveTo(x - 14, 458 - h * 0.4, x + 14, 458 - h * 0.7, x - 4, 458 - h);
    g.strokeStyle = col;
    g.lineWidth = 9;
    g.lineCap = 'round';
    g.stroke();
  }
  weed(178, 92, '#2c8a5e');
  weed(206, d('weed') ? 44 : 122, '#37a86e');
  weed(234, 80, '#2c8a5e');
  weed(420, 96, '#37a86e');
  weed(448, 70, '#2c8a5e');

  // treasure chest, front right — open and glittering, or shut in the twin
  rect(g, 452, 428, 86, 40, '#7a4a2a');
  rect(g, 452, 428, 86, 10, '#96603a');
  for (const x of [464, 495, 526]) rect(g, x, 428, 7, 40, '#5e3a20');
  if (d('chest')) {
    g.beginPath();
    g.arc(495, 428, 43, Math.PI, 0);
    g.fillStyle = '#8a5632';
    g.fill();
    rect(g, 486, 414, 18, 20, '#f2b33d');
    circ(g, 495, 424, 4, '#7a4a2a');
  } else {
    g.save();
    g.translate(452, 428);
    g.rotate(-0.62);
    g.beginPath();
    g.arc(43, 0, 43, Math.PI, 0);
    g.fillStyle = '#8a5632';
    g.fill();
    g.restore();
    glow(g, 495, 420, 46, 'rgba(255,220,130,0.65)');
    for (const [x, y, c] of [[468, 424, '#ffd166'], [488, 416, '#ff8fab'], [508, 422, '#7fd1c0'], [522, 428, '#ffd166'], [478, 430, '#c39bff']]) {
      circ(g, x, y, 7, c);
    }
    star(g, 495, 402, 9, '#ffe9a8');
  }
  // clam with its pearl, centre floor
  ell(g, 330, 466, 30, 13, '#b089c9');
  g.beginPath();
  g.arc(330, 462, 29, Math.PI * 1.08, Math.PI * 1.92);
  g.fillStyle = '#c9a6dd';
  g.fill();
  if (!d('pearl')) {
    glow(g, 330, 448, 26, 'rgba(255,240,250,0.7)');
    circ(g, 330, 450, 9, '#fff5f8');
    circ(g, 327, 447, 3, '#ffffff');
  }
  // starfish and shells
  if (!d('starfish')) star(g, 138, 466, 17, '#ff9e57');
  ell(g, 262, 474, 12, 7, '#f4c6d8');
  ell(g, 392, 472, 10, 6, '#f7e3b0');
  // the aquarium cat, in its diving helmet, watching the fish
  if (!d('cat')) {
    cat(g, 250, 452, 0.95, '#3a4a5e');
    g.beginPath();
    g.arc(263, 442, 17, 0, Math.PI * 2);
    g.fillStyle = 'rgba(200,240,255,0.28)';
    g.fill();
    g.strokeStyle = '#c9a45c';
    g.lineWidth = 3.5;
    g.stroke();
    circ(g, 256, 434, 4, 'rgba(255,255,255,0.85)');
  }
}

// ---------- scene 8: the fairground ----------

function drawFairground(g, alt) {
  const d = (id) => alt.has(id);
  rect(g, 0, 0, 580, 492, grad(g, 0, 0, 0, 492, [[0, '#2e2a5e'], [0.5, '#7a4470'], [0.78, '#d97b5a'], [1, '#8a5a4a']]));
  for (let i = 0; i < 26; i++) {
    circ(g, (i * 97) % 566 + 7, (i * 43) % 150 + 10, 1.7, 'rgba(255,240,210,0.8)');
  }
  if (!d('star')) star(g, 66, 58, 10, '#ffe9a8');
  cloud(g, 150, 66, 0.85, 'rgba(90,60,110,0.75)');
  cloud(g, 516, 44, 0.7, 'rgba(90,60,110,0.7)');

  // ferris wheel, back right
  const fx = 408;
  const fy = 196;
  const fr = 118;
  line(g, fx - 62, 420, fx, fy, '#3a2c50', 9);
  line(g, fx + 62, 420, fx, fy, '#3a2c50', 9);
  g.beginPath();
  g.arc(fx, fy, fr, 0, Math.PI * 2);
  g.strokeStyle = '#f2d5a7';
  g.lineWidth = 5;
  g.stroke();
  g.beginPath();
  g.arc(fx, fy, fr - 26, 0, Math.PI * 2);
  g.strokeStyle = 'rgba(242,213,167,0.55)';
  g.lineWidth = 3;
  g.stroke();
  const cabinCols = ['#e4572e', '#f2b33d', '#1d7874', '#e87aa1', '#7a5fa8', '#2fbf71', '#d7263d', '#57b8d6'];
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2 - Math.PI / 2;
    const cx = fx + Math.cos(ang) * fr;
    const cy = fy + Math.sin(ang) * fr;
    line(g, fx, fy, cx, cy, 'rgba(242,213,167,0.7)', 3);
    const col = i === 0 && d('cabin') ? '#2b2135' : cabinCols[i];
    line(g, cx, cy, cx, cy + 10, '#3a2c50', 3);
    rr(g, cx - 17, cy + 10, 34, 26, 7, col);
    rr(g, cx - 17, cy + 10, 34, 9, 4, 'rgba(255,255,255,0.35)');
    circ(g, cx, cy + 26, 5, '#fff3da');
  }
  circ(g, fx, fy, 15, '#f2b33d');
  star(g, fx, fy, 10, '#e4572e');
  for (let i = 0; i < 16; i++) {
    const ang = (i / 16) * Math.PI * 2;
    circ(g, fx + Math.cos(ang) * fr, fy + Math.sin(ang) * fr, 3.4, i % 2 ? '#ffd97a' : '#ff9e7a');
  }

  // big-top tent, left
  poly(g, [[18, 420], [58, 268], [238, 268], [278, 420]], '#f4ead8');
  for (let i = 0; i < 5; i++) {
    const x0 = 58 + i * 36;
    poly(g, [[x0 + 8, 420], [x0, 268], [x0 + 18, 268], [x0 + 26, 420]], i % 2 ? '#d7263d' : '#e4572e');
  }
  poly(g, [[34, 272], [148, 176], [262, 272]], '#f4ead8');
  for (let i = 0; i < 6; i++) {
    const t0 = i / 6;
    const t1 = (i + 0.5) / 6;
    poly(g, [
      [34 + 114 * t0, 272 - 96 * t0], [148, 176],
      [34 + 114 * t1, 272 - 96 * t1],
    ], i % 2 ? '#d7263d' : '#e4572e');
    poly(g, [
      [262 - 114 * t0, 272 - 96 * t0], [148, 176],
      [262 - 114 * t1, 272 - 96 * t1],
    ], i % 2 ? '#e4572e' : '#d7263d');
  }
  line(g, 148, 176, 148, 138, '#3a2c28', 4);
  if (!d('flag')) poly(g, [[148, 138], [182, 146], [148, 156]], '#f2b33d');
  // tent doorway with warm light and a sign
  poly(g, [[116, 420], [126, 344], [170, 344], [180, 420]], '#5e3a52');
  poly(g, [[126, 420], [134, 356], [162, 356], [170, 420]], '#ffd97a');
  rr(g, 92, 300, 112, 34, 8, '#2b2135');
  text(g, d('sign') ? 'FARE' : 'FAIR', 148, 318, 24, '#ffd97a');
  // prize teddy on the counter, gone in the twin
  rect(g, 30, 404, 84, 16, '#7a4a2a');
  if (!d('teddy')) {
    circ(g, 62, 372, 13, '#b07a45');
    circ(g, 51, 361, 6, '#b07a45');
    circ(g, 73, 361, 6, '#b07a45');
    ell(g, 62, 396, 15, 13, '#c98d54');
    ell(g, 62, 398, 8, 8, '#f0d9b5');
    circ(g, 57, 370, 2.2, '#2b2135');
    circ(g, 67, 370, 2.2, '#2b2135');
    ell(g, 62, 377, 4.5, 3.2, '#f0d9b5');
  }

  // carousel horses, front right of the tent
  rect(g, 296, 300, 10, 122, '#8a6a3b');
  rect(g, 452, 300, 10, 122, '#8a6a3b');
  poly(g, [[282, 304], [379, 252], [476, 304]], d('canopy') ? '#1d7874' : '#7a5fa8');
  for (let i = 0; i < 7; i++) circ(g, 296 + i * 28, 304 - Math.abs(i - 3) * -2, 6, i % 2 ? '#ffd97a' : '#ff9e7a');
  function horse(x, y, col, saddle) {
    line(g, x, 304, x, y - 16, '#c9a45c', 4);
    ell(g, x, y, 30, 15, col);
    poly(g, [[x + 20, y - 8], [x + 38, y - 30], [x + 46, y - 22], [x + 30, y + 2]], col);
    poly(g, [[x + 24, y - 24], [x + 30, y - 38], [x + 36, y - 26]], saddle);
    for (const [lx, ly] of [[-20, 22], [-8, 26], [14, 26], [24, 18]]) {
      line(g, x + lx, y + 10, x + lx + (lx < 0 ? -6 : 6), y + ly + 14, col, 6);
    }
    rr(g, x - 13, y - 20, 27, 15, 5, saddle);
    circ(g, x + 40, y - 26, 2.6, '#2b2135');
    g.beginPath();
    g.arc(x - 32, y - 4, 12, Math.PI * 0.5, Math.PI * 1.6);
    g.strokeStyle = saddle;
    g.lineWidth = 6;
    g.stroke();
  }
  horse(340, 368, '#f4ead8', '#d7263d');
  horse(428, 380, d('horse') ? '#57b8d6' : '#e8b4c8', '#1d7874');
  ell(g, 379, 432, 104, 13, '#5e3a52');
  ell(g, 379, 428, 104, 12, '#7a4a6e');

  // string lights sagging across the fairground
  g.beginPath();
  g.moveTo(6, 226);
  g.quadraticCurveTo(290, 300, 574, 214);
  g.strokeStyle = 'rgba(30,22,44,0.85)';
  g.lineWidth = 2.5;
  g.stroke();
  const bulbCols = ['#ffd97a', '#ff9e7a', '#9fe0d0', '#e87aa1'];
  for (let i = 0; i < 13; i++) {
    if (i === 6 && d('bulb')) continue;
    const t = (i + 0.5) / 13;
    const x = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 290 + t * t * 574;
    const y = (1 - t) * (1 - t) * 226 + 2 * (1 - t) * t * 300 + t * t * 214;
    glow(g, x, y + 9, 17, 'rgba(255,210,130,0.45)');
    ell(g, x, y + 9, 5.5, 7.5, bulbCols[i % 4]);
  }

  // balloon bunch tied to a post, right edge
  rect(g, 540, 356, 7, 76, '#3a2c50');
  const balloons = [[522, 300, '#d7263d'], [548, 282, '#f2b33d'], [566, 308, '#1d7874'], [534, 326, '#e87aa1']];
  balloons.forEach(([x, y, c], i) => {
    if (i === 1 && d('balloon')) return;
    line(g, 543, 360, x, y + 20, 'rgba(255,243,218,0.6)', 1.6);
    ell(g, x, y, 17, 21, c);
    ell(g, x - 6, y - 8, 5, 8, 'rgba(255,255,255,0.45)');
  });

  // popcorn cart, front right
  rect(g, 486, 414, 76, 42, '#d7263d');
  rect(g, 492, 420, 64, 20, '#ffe9d6');
  for (let i = 0; i < 8; i++) circ(g, 498 + i * 8, 424 + (i % 2) * 5, 5, '#fff3da');
  circ(g, 500, 462, 11, '#2b2135');
  circ(g, 548, 462, 11, '#2b2135');
  circ(g, 500, 462, 4, '#c9a45c');
  circ(g, 548, 462, 4, '#c9a45c');
  line(g, 524, 414, 524, 372, '#3a2c28', 4);
  poly(g, [[478, 376], [524, 344], [570, 376]], d('umbrella') ? '#2fbf71' : '#f2b33d');
  poly(g, [[501, 360], [524, 344], [547, 360], [524, 376]], 'rgba(255,255,255,0.4)');

  // fairground ground + scattered confetti
  poly(g, [[0, 492], [0, 440], [580, 428], [580, 492]], '#4a3350');
  for (let i = 0; i < 30; i++) {
    const x = (i * 71) % 566 + 7;
    const y = 446 + ((i * 23) % 38);
    rect(g, x, y, 7, 3, bulbCols[i % 4]);
  }
  if (!d('cat')) cat(g, 238, 458, 1, '#241f2e');
}

// ---------- the catalogue ----------

export const SCENES = [
  {
    id: 'harbor', name: 'Harbour at Dusk', sub: 'lighthouse, lanterns & three sailboats',
    draw: drawHarbor,
    diffs: [
      { id: 'sun', x: 400, y: 140, r: 44, label: 'the sun has set into a moon' },
      { id: 'lighthouse', x: 85, y: 290, r: 34, label: 'the lighthouse stripes changed colour' },
      { id: 'sail', x: 232, y: 326, r: 34, label: 'a sail changed colour' },
      { id: 'flag', x: 342, y: 348, r: 24, label: 'a pennant vanished' },
      { id: 'cloud', x: 505, y: 96, r: 36, label: 'a cloud drifted away' },
      { id: 'gull', x: 262, y: 132, r: 22, label: 'a gull flew off' },
      { id: 'window', x: 486, y: 300, r: 22, label: 'a harbour window went dark' },
      { id: 'lantern', x: 293, y: 420, r: 26, label: 'a lantern is missing from the string' },
      { id: 'crate', x: 57, y: 449, r: 30, label: 'a crate was repainted' },
      { id: 'cat', x: 520, y: 446, r: 26, label: 'the dock cat slipped away' },
    ],
  },
  {
    id: 'cabin', name: 'Mountain Cabin', sub: 'snow, woodsmoke & a snowman',
    draw: drawCabin,
    diffs: [
      { id: 'smoke', x: 378, y: 182, r: 40, label: 'the chimney smoke stopped' },
      { id: 'roof', x: 290, y: 288, r: 44, label: 'the roof changed colour' },
      { id: 'wreath', x: 291, y: 378, r: 24, label: 'the door wreath is gone' },
      { id: 'window', x: 347, y: 367, r: 28, label: 'a cabin window went dark' },
      { id: 'pine', x: 540, y: 330, r: 40, label: 'a pine tree vanished' },
      { id: 'scarf', x: 508, y: 396, r: 26, label: "the snowman's scarf changed colour" },
      { id: 'moon', x: 496, y: 66, r: 36, label: 'the sun became a moon' },
      { id: 'fence', x: 84, y: 446, r: 26, label: 'a fence post broke' },
      { id: 'rabbit', x: 100, y: 434, r: 28, label: 'the rabbit hopped away' },
      { id: 'bird', x: 242, y: 82, r: 22, label: 'a bird flew off' },
    ],
  },
  {
    id: 'market', name: 'Market Street', sub: 'awnings, bunting & balloons',
    draw: drawMarket,
    diffs: [
      { id: 'sign', x: 290, y: 257, r: 40, label: 'the bookshop became a tea room' },
      { id: 'awning', x: 290, y: 300, r: 42, label: 'an awning changed colour' },
      { id: 'balloon', x: 378, y: 250, r: 30, label: 'a balloon escaped' },
      { id: 'fruit', x: 240, y: 386, r: 34, label: 'the apples became plums' },
      { id: 'flowers', x: 329, y: 196, r: 30, label: 'a flower box emptied' },
      { id: 'bunting', x: 153, y: 140, r: 26, label: 'a bunting flag turned black' },
      { id: 'basket', x: 160, y: 432, r: 26, label: "the bicycle basket vanished" },
      { id: 'lamp', x: 375, y: 322, r: 26, label: 'the street lamp went out' },
      { id: 'cat', x: 528, y: 464, r: 26, label: 'the market cat wandered off' },
    ],
  },
  {
    id: 'greenhouse', name: 'The Greenhouse', sub: 'ferns, a fountain & butterflies',
    draw: drawGreenhouse,
    diffs: [
      { id: 'sign', x: 135, y: 277, r: 38, label: 'the plant sign was reworded' },
      { id: 'flowers', x: 92, y: 306, r: 32, label: 'the orange blooms turned purple' },
      { id: 'pot', x: 212, y: 314, r: 32, label: 'a potted plant vanished' },
      { id: 'can', x: 240, y: 322, r: 30, label: 'the watering can changed colour' },
      { id: 'hanging', x: 290, y: 140, r: 40, label: 'a hanging basket is missing' },
      { id: 'fountain', x: 448, y: 380, r: 44, label: 'the fountain stopped flowing' },
      { id: 'butterfly', x: 196, y: 196, r: 26, label: 'a butterfly changed colour' },
      { id: 'butterfly2', x: 392, y: 216, r: 26, label: 'a butterfly fluttered away' },
      { id: 'bee', x: 330, y: 292, r: 24, label: 'the bee buzzed off' },
      { id: 'mushroom', x: 336, y: 462, r: 24, label: 'a mushroom disappeared' },
      { id: 'cat', x: 66, y: 470, r: 26, label: 'the greenhouse cat slipped out' },
    ],
  },
  {
    id: 'station', name: 'Night Train', sub: 'the 9:09 from Northfield',
    draw: drawStation,
    diffs: [
      { id: 'sign', x: 290, y: 163, r: 44, label: 'the station was renamed' },
      { id: 'clock', x: 150, y: 168, r: 32, label: 'the station clock jumped' },
      { id: 'signal', x: 490, y: 189, r: 34, label: 'the signal turned green' },
      { id: 'trainwindow', x: 289, y: 417, r: 30, label: 'a carriage window went dark' },
      { id: 'moon', x: 66, y: 62, r: 36, label: 'the moon waned to a crescent' },
      { id: 'lamp', x: 528, y: 236, r: 30, label: 'a platform lamp went out' },
      { id: 'suitcase', x: 366, y: 309, r: 30, label: 'a suitcase changed colour' },
      { id: 'poster', x: 154, y: 252, r: 34, label: 'the travel poster changed colour' },
      { id: 'cat', x: 252, y: 292, r: 26, label: 'the station cat left the bench' },
    ],
  },
  {
    id: 'bakery', name: 'The Bakery', sub: 'cakes, croissants & a menu board',
    draw: drawBakery,
    diffs: [
      { id: 'menu', x: 352, y: 94, r: 30, label: 'the sourdough price went up' },
      { id: 'cake', x: 128, y: 306, r: 34, label: 'a cake icing changed colour' },
      { id: 'jar', x: 504, y: 250, r: 28, label: 'a jam jar vanished' },
      { id: 'lamp', x: 300, y: 54, r: 32, label: 'a pendant lamp changed colour' },
      { id: 'bread', x: 542, y: 184, r: 28, label: 'a loaf was sold' },
      { id: 'clock', x: 452, y: 92, r: 36, label: 'the bakery clock jumped' },
      { id: 'curtain', x: 50, y: 136, r: 36, label: 'the curtains changed colour' },
      { id: 'cups', x: 499, y: 300, r: 26, label: 'a cup left the stack' },
      { id: 'plantflower', x: 102, y: 194, r: 28, label: "the sill plant's flowers fell" },
      { id: 'cat', x: 150, y: 462, r: 28, label: 'the bakery cat padded away' },
    ],
  },
  {
    id: 'aquarium', name: 'The Aquarium', sub: 'a turtle, a jellyfish & sunken treasure',
    draw: drawAquarium,
    diffs: [
      { id: 'turtle', x: 157, y: 118, r: 42, label: "the turtle's shell changed colour" },
      { id: 'jelly', x: 472, y: 122, r: 38, label: 'the jellyfish drifted away' },
      { id: 'school', x: 388, y: 92, r: 24, label: 'a little fish left the school' },
      { id: 'bigfish', x: 292, y: 216, r: 40, label: 'the big fish changed colour' },
      { id: 'bubbles', x: 524, y: 300, r: 34, label: 'the bubble column stopped' },
      { id: 'coral', x: 78, y: 400, r: 36, label: 'the coral changed colour' },
      { id: 'weed', x: 206, y: 410, r: 32, label: 'the tall seaweed was cropped' },
      { id: 'chest', x: 495, y: 425, r: 40, label: 'the treasure chest slammed shut' },
      { id: 'pearl', x: 330, y: 455, r: 26, label: "the clam's pearl is gone" },
      { id: 'starfish', x: 138, y: 466, r: 24, label: 'the starfish crawled off' },
      { id: 'cat', x: 255, y: 450, r: 28, label: 'the diving cat surfaced' },
    ],
  },
  {
    id: 'fairground', name: 'The Fairground', sub: 'a ferris wheel, carousel & popcorn',
    draw: drawFairground,
    diffs: [
      { id: 'cabin', x: 408, y: 96, r: 30, label: 'the top ferris cabin went dark' },
      { id: 'flag', x: 165, y: 146, r: 26, label: 'the big-top flag vanished' },
      { id: 'star', x: 66, y: 58, r: 24, label: 'the brightest star went out' },
      { id: 'sign', x: 148, y: 318, r: 36, label: 'the tent sign was reworded' },
      { id: 'teddy', x: 62, y: 385, r: 30, label: 'the prize teddy was won' },
      { id: 'bulb', x: 290, y: 272, r: 24, label: 'a string-light bulb is missing' },
      { id: 'canopy', x: 379, y: 278, r: 38, label: 'the carousel canopy changed colour' },
      { id: 'horse', x: 428, y: 380, r: 36, label: 'a carousel horse changed colour' },
      { id: 'balloon', x: 548, y: 282, r: 28, label: 'a balloon escaped the bunch' },
      { id: 'umbrella', x: 524, y: 360, r: 32, label: "the popcorn umbrella changed colour" },
      { id: 'cat', x: 238, y: 458, r: 26, label: 'the fairground cat slipped away' },
    ],
  },
];
