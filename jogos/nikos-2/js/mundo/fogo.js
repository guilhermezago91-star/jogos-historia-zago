// Fogo e fumaça de altar (D-114): línguas de fogo que tremem e fumaça que sobe, abre e some com o vento. Tudo calculado no próprio jogo, sem arquivo.
// Duas chamadas de desenho: uma para as línguas, outra para os rolos de fumaça. Só aparência, sem colisão.
// criarFogo({ lx, lz, alt, linguas, rolos, subida, abre }) devolve um grupo: pôr no nível das brasas e chamar atualizar(t) a cada quadro.
import { hash2 } from '../util.js';

const RUIDO = `float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1., 0.)), f.x), mix(h(i + vec2(0., 1.)), h(i + vec2(1., 1.)), f.x), f.y); }
  float fbm(vec2 p){ return n(p) * .55 + n(p * 2.1 + 7.) * .3 + n(p * 4.3 + 3.) * .15; }`;

function quadros(lista, mat, nome) {   // um quadrado por peça, todos na mesma malha: dados = (x, y, z, semente) e (largura, altura)
  const g = new THREE.InstancedBufferGeometry(), dados = [], tam = [];
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
  lista.forEach(q => { dados.push(q[0], q[1], q[2], q[3]); tam.push(q[4], q[5]); });
  g.setAttribute('dados', new THREE.InstancedBufferAttribute(new Float32Array(dados), 4)); g.setAttribute('tam', new THREE.InstancedBufferAttribute(new Float32Array(tam), 2));
  const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.name = nome; return m;
}

export function criarFogo({ lx = 1.4, lz = .6, alt = 1.3, linguas = 11, rolos = 26, subida = 7, abre = 1.5 } = {}) {
  const tempo = { value: 0 }, F = [], R = [];
  for (let i = 0; i < linguas; i++) {   // mais altas no meio, baixas nas pontas
    const r = Math.sqrt((i + .3) / linguas), a = i * 2.39996, k = (1 - r * .62) * (.8 + .4 * hash2(i, 3)); F.push([Math.cos(a) * r * lx, 0, Math.sin(a) * r * lz, i * 3.7, alt * .36 * (.7 + .5 * k), alt * k]);
  }
  for (let i = 0; i < rolos; i++) R.push([(hash2(i, 1) - .5) * lx * 1.1, 0, (hash2(i, 2) - .5) * lz * 1.1, (i + hash2(i, 4) * .6) / rolos, abre, subida]);
  const chama = new THREE.ShaderMaterial({ uniforms: { tempo }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `attribute vec4 dados; attribute vec2 tam; varying vec2 vq; varying float vs;
      void main(){ vq = position.xy; vs = dados.w; vec4 c = modelMatrix * vec4(dados.xyz, 1.); vec3 d = normalize(vec3(viewMatrix[0][0], 0., viewMatrix[2][0]));
        c.xyz += d * position.x * tam.x; c.y += position.y * tam.y - .06; gl_Position = projectionMatrix * viewMatrix * c; }`,   // gira só no eixo de pé, de frente para quem olha
    fragmentShader: `uniform float tempo; varying vec2 vq; varying float vs; ${RUIDO}
      void main(){ float y = vq.y, t = tempo * 1.5 + vs, x = vq.x + (fbm(vec2(vs, y * 1.7 - t)) - .5) * y * 1.5;
        float larg = mix(.62, .02, pow(y, .85)) * (1. - .45 * (1. - smoothstep(0., .16, y))), d = abs(x) / larg + (fbm(vec2(x * 2.6 + vs, y * 2.8 - t * 1.7)) - .45) * 1.5 * y;
        float corpo = 1. - smoothstep(.55, 1., d), miolo = (1. - smoothstep(.0, .8, d)) * (1. - y * .95);
        vec3 c = mix(vec3(.86, .20, .04), vec3(1., .50, .09), smoothstep(.05, .45, miolo)); c = mix(c, vec3(1., .86, .42), smoothstep(.42, .85, miolo));
        float a = corpo * (1. - smoothstep(.72, 1., y)) * .92; if (a < .02) discard; gl_FragColor = vec4(c, a); }` });
  const fumo = new THREE.ShaderMaterial({ uniforms: { tempo }, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `uniform float tempo; attribute vec4 dados; attribute vec2 tam; varying vec2 vq; varying float vs, vida;
      void main(){ vida = fract(tempo * .085 + dados.w); vs = dados.w * 40.; vq = vec2(position.x, position.y * 2. - 1.);
        vec3 o = dados.xyz * (1. - vida * .4); o.y += .4 + pow(vida, .85) * tam.y; o.x += vida * vida * tam.y * .42 + sin(tempo * .5 + vs) * .22 * vida; o.z += sin(tempo * .37 + vs * 2.) * .2 * vida;   // o vento leva para leste
        float r = tam.x * (.26 + .95 * vida); vec4 v = viewMatrix * modelMatrix * vec4(o, 1.); v.xy += vq * r; gl_Position = projectionMatrix * v; }`,
    fragmentShader: `uniform float tempo; varying vec2 vq; varying float vs, vida; ${RUIDO}
      void main(){ float r = length(vq), f = fbm(vq * 1.7 + vec2(vs, -tempo * .16 + vs)); float a = (1. - smoothstep(.15, 1., r + (f - .5) * .95)) * smoothstep(0., .10, vida) * pow(1. - vida, 1.1) * .60;
        if (a < .01) discard; gl_FragColor = vec4(mix(vec3(.50, .48, .46), vec3(.90, .90, .89), clamp(vida * 1.3 + (f - .5) * .7 + vq.y * .12, 0., 1.)), a); }` });
  const g = new THREE.Group(), fogo = quadros(F, chama, 'chamas'), fumaca = quadros(R, fumo, 'fumaça'); fumaca.renderOrder = 2; fogo.renderOrder = 3; g.add(fumaca, fogo);
  return { g, fogo, fumaca, atualizar: t => { tempo.value = t; } };
}
