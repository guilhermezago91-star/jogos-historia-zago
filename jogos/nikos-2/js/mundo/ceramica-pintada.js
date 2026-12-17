// Pintura de figuras vermelhas do Nikos 1.0, usada nas hídrias carregadas.
function figuraDoVaso(c, x, base, h, tipo, frente, fundo) {
  const d = h * .09;
  const alto = base - h;
  c.fillStyle = frente;
  c.strokeStyle = fundo;
  c.lineWidth = Math.max(1, h * .03);
  c.beginPath();
  c.arc(x, alto + d, d, 0, 7);
  c.fill();

  if (tipo === 'mulher') {
    c.beginPath();
    c.moveTo(x - d * .8, alto + d * 2);
    c.lineTo(x + d * .8, alto + d * 2);
    c.lineTo(x + d * 2.2, base);
    c.lineTo(x - d * 2.2, base);
    c.closePath();
    c.fill();
    c.beginPath();
    c.moveTo(x - d * 1.2, alto + d * 1.6);
    c.lineTo(x, alto - d * .2);
    c.lineTo(x + d * 1.2, alto + d * 1.6);
    c.fill();
    c.beginPath();
    for (let k = 1; k < 5; k++) {
      c.moveTo(x - d * (.6 + k * .3), base - h * .6 + k * h * .1);
      c.lineTo(x - d * (.6 + k * .3) + d * .2, base);
    }
    c.stroke();
    c.beginPath();
    c.moveTo(x + d * .6, base - h * .62);
    c.lineTo(x + d * 3, base - h * .7);
    c.lineWidth = h * .05;
    c.strokeStyle = frente;
    c.stroke();
    c.beginPath();
    c.ellipse(x + d * 3.6, base - h * .74, d * 1.2, d * 1.5, 0, 0, 7);
    c.fill();
    return;
  }

  c.fillRect(x - d * .9, alto + d * 2, d * 1.8, h * .38);
  c.lineWidth = h * .06;
  c.strokeStyle = frente;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - d * .4, base - h * .45);
  c.lineTo(x - d * 1.6, base - h * .2);
  c.lineTo(x - d * 2.2, base);
  c.moveTo(x + d * .4, base - h * .45);
  c.lineTo(x + d * 1.4, base - h * .2);
  c.lineTo(x + d * 2.4, base);
  c.stroke();

  if (tipo === 'guerreiro') {
    c.beginPath();
    c.moveTo(x, base - h * .75);
    c.lineTo(x + d * 2.6, base - h * .95);
    c.stroke();
    c.lineWidth = h * .025;
    c.beginPath();
    c.moveTo(x + d * 2.4, base - h * .45);
    c.lineTo(x + d * 3.4, base - h * 1.25);
    c.stroke();
    c.beginPath();
    c.arc(x - d * 2, base - h * .6, d * 2.6, 0, 7);
    c.fill();
    c.strokeStyle = fundo;
    c.lineWidth = h * .02;
    c.beginPath();
    c.arc(x - d * 2, base - h * .6, d * 1.5, 0, 7);
    c.stroke();
    c.fillStyle = fundo;
    c.fillRect(x - d * .2, alto - d * .3, d * 1.4, d * .5);
  } else {
    c.beginPath();
    c.moveTo(x - d * 2.4, base - h);
    c.lineTo(x, base - h * .75);
    c.lineTo(x + d * 2.4, base - h * .55);
    c.stroke();
  }
}

function texturaDoVaso(negras) {
  const cv = document.createElement('canvas');
  cv.width = 512;
  cv.height = 256;
  const c = cv.getContext('2d');
  const fundo = '#17110d', frente = negras ? '#c8703f' : '#d0794a';
  c.fillStyle = fundo;
  c.fillRect(0, 0, 512, 256);
  c.fillStyle = frente;
  c.fillRect(0, 78, 512, 4);
  c.fillRect(0, 196, 512, 4);

  if (negras) c.fillRect(0, 80, 512, 118);
  const passo = 14, y = 62;
  c.strokeStyle = frente;
  c.lineWidth = passo * .18;
  c.beginPath();
  for (let x = 0; x < cv.width; x += passo) {
    c.moveTo(x, y + passo * .9);
    c.lineTo(x + passo * .9, y + passo * .9);
    c.lineTo(x + passo * .9, y);
    c.lineTo(x + passo * .25, y);
    c.lineTo(x + passo * .25, y + passo * .6);
    c.lineTo(x + passo * .6, y + passo * .6);
    c.lineTo(x + passo * .6, y + passo * .3);
  }
  c.stroke();

  for (let i = 0; i < (negras ? 0 : 32); i++) {
    const x = i * 16;
    c.beginPath();
    c.moveTo(x, 206);
    c.lineTo(x + 8, 226);
    c.lineTo(x + 16, 206);
    c.fill();
  }
  const tipos = negras ? ['atleta', 'guerreiro', 'atleta', 'guerreiro', 'mulher', 'atleta']
    : ['guerreiro', 'atleta', 'mulher', 'guerreiro', 'atleta', 'mulher'];
  tipos.forEach((tipo, i) => figuraDoVaso(c, 40 + i * 86, negras ? 192 : 190, negras ? 98 : 96, tipo, negras ? fundo : frente, negras ? frente : fundo));
  return new THREE.CanvasTexture(cv);
}

const materiais = new Map();
export function ceramicaPintada(negras = false) {
  if (!materiais.has(negras)) materiais.set(negras, new THREE.MeshStandardMaterial({ map: texturaDoVaso(negras) }));
  return materiais.get(negras);
}
