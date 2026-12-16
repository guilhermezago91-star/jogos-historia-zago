// Missão de Atena (Livro dos Deuses, capítulo 1): a sacerdotisa junto da oliveira sagrada, os sinais da deusa
// dentro do Partenon e a colheita no olival. Textos do Nikos original (index.html, etapas 2 a 4 do STEPS).
// Lugares da Planta C: sacred_olive (Pandroseion), parthenon (porta leste) e olives (fora da muralha).
import { $, shuffle } from '../util.js';
import { P } from '../estado.js';
import { LOC } from '../mundo/planta.js';
import { groundY } from '../mundo/colisao.js';
import { ACROPOLE, quadroInterior, prepararEstatua, mostrarInterior } from '../mundo/acropole.js';
import { rumoAoGuarda } from '../mundo/partenon-aberto.js';
import { PARTENON_NOVO } from '../config.js';
import { criarNpc } from '../personagens/npcs.js';
import { virarPara } from '../jogador/nikos.js';
import { fixar, soltarFixo, reiniciarCamera } from '../jogador/camera.js';
import { dlg, setBtns, sequencia, proxima, perguntas, ordenar, aviso, htmlTempo, iniciarTempo, acertouTempo, pararTempo, facilitarTempo } from '../ui/dialogo.js';
import { mostrarMissao } from '../ui/hud.js';
import { placar, avancar, prender, soltar } from './missao.js';
import { recompensa } from './deuses.js';

export function etapasAtena(scene) {
  // sacerdotisa ao lado da oliveira cercada (oeste do Erecteion); agricultor na borda do olival, perto da estrada da Academia
  const [ox, oz] = ACROPOLE.oliveira, SAC = [ox + 4.6, oz + 4.4], FALA_SAC = [ox + 3.4, oz + 6.2];
  const ol = LOC.olives, AGR = [ol.x + 12, ol.z + 13.5], FALA_AGR = [ol.x + 12, ol.z + 16.5];   // entre duas fileiras de oliveiras, na borda norte
  const sacerdotisa = criarNpc(scene, { dress: true, tunic: 0xefe6d2, veil: 0xd8c6a4, hair: 0x2e2018 }, ...SAC, FALA_SAC);
  const agricultor = criarNpc(scene, { tunic: 0x9a8a6a, short: true, beard: true, hair: 0x4a3a2a }, ...AGR, FALA_AGR);
  const conversa = (npc, alt) => { prender(npc.x, npc.z, alt); virarPara(npc.x, npc.z); npc.gesture = 1; };

  // dentro do Partenon: câmera parada; Nikos espera na porta
  const camInterior = (a, b, corte) => fixar(...quadroInterior(a, b), corte);
  const sairDoTemplo = () => {
    mostrarInterior(false); soltarFixo(); soltar();
    if (PARTENON_NOVO) { P.face = -Math.PI / 2; reiniciarCamera(); }   // Nikos continua lá dentro e sai andando
    else { [P.x, P.z] = ACROPOLE.porta; P.y = groundY(P.x, P.z); P.face = Math.PI / 2; reiniciarCamera(); }
    avancar();
  };
  // observar a estátua: cada pergunta tem o seu enquadramento; a certa é sempre a primeira de Q.o
  const observar = (Q, cam, depois, primeira = true) => {
    camInterior(cam[0], cam[1]);
    dlg('Dentro do Partenon', 'Observe a estátua', '<p>' + Q.q + '</p>', shuffle(Q.o.map((t, k) => ({ t, k }))).map((o, n) => ({ t: (n + 1) + '. ' + o.t, f: () => {
      const ok = o.k === 0; if (primeira) placar(ok);
      if (ok) { $('dTxt').innerHTML = '<div class="fb ok"><b>Achou!</b> ' + Q.e + '</div>'; setBtns([{ t: 'Continuar ▸', main: true, f: depois }]); }
      else { $('dTxt').innerHTML = '<div class="fb no"><b>Olhe de novo.</b> ' + Q.h + '</div>'; setBtns([{ t: 'Tentar de novo ↺', main: true, f: () => observar(Q, cam, depois, false) }]); }
    } })));
  };

  return [
    // ---------- Atena: o mito, junto da oliveira sagrada ----------
    {
      m: 'atena', titulo: 'Atena · a disputa pela cidade', desc: () => 'Suba à Acrópole e encontre a sacerdotisa ao lado da oliveira sagrada, junto do Erecteion.', alvo: () => FALA_SAC,
      pontos: () => [{ id: 'sacerdotisa', x: FALA_SAC[0], z: FALA_SAC[1], r: 2.8, texto: 'Falar com a sacerdotisa', f: () => { conversa(sacerdotisa); sequencia([
        () => dlg('Acrópole · ao lado do Erecteion', 'A sacerdotisa de Atena', '<p>Uma sacerdotisa cuida de uma oliveira, dentro de um recinto de pedra.</p><p>"Você procura Atena? Então ouça como ela ganhou a nossa cidade. Há muito tempo, <b>Atena</b> e <b>Poseidon</b>, o deus do mar, queriam ser os protetores desta terra."</p>'),
        () => dlg('A sacerdotisa de Atena', 'A disputa', '<p>"Poseidon bateu o <b>tridente</b> na rocha, e dela brotou uma fonte de <b>água salgada</b>. Atena tocou o chão e fez nascer uma <b>oliveira</b>."</p><p>"Os juízes escolheram a oliveira: ela dava comida, azeite e madeira. Por isso a cidade tem o nome de Atena."</p>'),
        () => dlg('A sacerdotisa de Atena', 'A oliveira sagrada', '<p>"Esta é a <b>oliveira sagrada</b>. Dentro do templo novo, que ainda está em obras, mostramos a marca do tridente na rocha."</p><p>"Quando os persas queimaram a Acrópole, há 65 anos, contam que a oliveira brotou de novo <b>no dia seguinte</b>."</p><p class="src">Essa história foi contada pelo historiador Heródoto.</p>'),
        () => perguntas('Missão de Atena', [{ who: 'A sacerdotisa pergunta', q: 'Na disputa, que presente Atena deu à cidade?', o: ['Uma oliveira', 'Um cavalo', 'Uma fonte de água salgada'], c: 0, h: 'Olhe a árvore dentro do recinto, ao lado da sacerdotisa.', e: 'A <b>oliveira</b> venceu, e Atena virou a protetora da cidade.' }], placar,
          () => { sacerdotisa.gesture = 0; dlg('A sacerdotisa de Atena', 'Próxima pista', '<p>"Agora vá ver a deusa. Entre no grande templo, o <b>Partenon</b>. A porta fica do lado do <b>nascer do sol</b>."</p>', [{ t: 'Ir ao Partenon ▸', main: true, f: () => { soltar(); avancar(); } }]); })
      ]); } }]
    },
    // ---------- Atena: dentro do Partenon ----------
    {
      m: 'atena', titulo: 'Atena · dentro do Partenon', desc: () => PARTENON_NOVO ? 'Entre no Partenon pelo lado leste (do nascer do sol) e fale com o guarda.' : 'Vá até a porta do Partenon, do lado leste (do nascer do sol).', alvo: () => PARTENON_NOVO ? rumoAoGuarda() : ACROPOLE.porta,
      chegada: PARTENON_NOVO ? () => ACROPOLE.porta : null,   // "Mostrar o caminho" deixa Nikos diante da porta leste, não atrás da parede
      entrar: prepararEstatua,
      pontos: () => [{ id: 'partenon', x: (PARTENON_NOVO ? ACROPOLE.guarda : ACROPOLE.porta)[0], z: (PARTENON_NOVO ? ACROPOLE.guarda : ACROPOLE.porta)[1], r: PARTENON_NOVO ? 2.4 : 3, texto: PARTENON_NOVO ? 'Falar com o guarda' : 'Entrar no Partenon', f: () => {
        P.locked = true; mostrarMissao(null); mostrarInterior(true);
        camInterior([9.2, 3.2, 1.2], [-6.4, 5.4, 0], true);
        sequencia([
          () => dlg('Dentro do Partenon', 'O guarda do templo', '<p>' + (PARTENON_NOVO ? 'O guarda recebe você. Aqui dentro, a luz é pouca: a da porta e a dos <b>braseiros</b>.' : 'O guarda abre a grande porta. Lá dentro, só a luz das <b>lamparinas</b>.') + ' No fundo, a deusa brilha: <b>Atena Pártenos</b>, de ouro e marfim, com uns <b>12 metros</b> de altura.</p><p>"Observe bem. Você consegue achar os três sinais da deusa?"</p>'),
          () => observar({ q: '<b>1 de 3.</b> O que Atena segura na <b>mão direita</b>?', o: ['Uma pequena Nike, a Vitória com asas', 'Uma coruja', 'Uma tocha acesa'], h: 'Procure uma figura pequena com asas, em cima da mão.', e: 'A <b>Nike</b> mostra que Atena dá a <b>vitória</b> à cidade.' }, [[-2.2, 4.4, 3.4], [-6.3, 5.9, 1.2]], proxima),
          () => observar({ q: '<b>2 de 3.</b> O que está apoiado no chão, do lado <b>esquerdo</b> da deusa?', o: ['Um grande escudo redondo', 'Um tear', 'Uma lira'], h: 'É redondo e serve para proteger o corpo na guerra.', e: 'No <b>escudo</b> havia batalhas esculpidas: gregos contra amazonas e deuses contra gigantes.' }, PARTENON_NOVO ? [[.4, 4.4, 1.4], [-6, 4.6, -1.1]] : [[-2.4, 2.6, -3.2], [-6, 3.2, -1.1]], proxima),
          () => observar({ q: '<b>3 de 3.</b> O que se esconde atrás do escudo?', o: ['Uma serpente', 'Um cão de guarda', 'Um golfinho'], h: 'É um animal comprido, enrolado perto do chão.', e: 'A <b>serpente</b> lembra <b>Erictônio</b>, um rei antigo de Atenas que, segundo o mito, foi criado por Atena.' }, PARTENON_NOVO ? [[-1.4, 4.2, 1.2], [-6, 4.3, -1.2]] : [[-3.2, 1.9, -1.6], [-5.9, 2, -.9]], proxima),
          () => { camInterior([4, 2.4, 2.8], [-6.4, 4.6, 0]); dlg('Muito bem!', 'O guarda do templo', '<p>"Você tem olhos de coruja! A <b>coruja</b> também é ave de Atena: está até nas nossas moedas."</p><p>"Agora vá ver o presente da deusa de perto. Lá fora dos muros há <b>olivais</b>. Hoje estão colhendo azeitonas."</p><p class="src">A Atena deste jogo foi feita a partir do escaneamento 3D da <b>Atena Varvakeion</b>, uma cópia pequena da estátua, que está no Museu Arqueológico Nacional de Atenas (Scan-the-World, CC BY-NC-SA 4.0).</p>', [{ t: PARTENON_NOVO ? 'Continuar ▸' : 'Sair do templo ▸', main: true, f: sairDoTemplo }]); }
        ]);
      } }]
    },
    // ---------- Atena: o olival ----------
    {
      m: 'atena', titulo: 'Atena · o presente da deusa', desc: () => 'Saia da cidade pelo Dípilo e encontre o agricultor no olival.', alvo: () => FALA_AGR,
      pontos: () => [{ id: 'agricultor', x: FALA_AGR[0], z: FALA_AGR[1], r: 3, texto: 'Falar com o agricultor', f: () => {
        conversa(agricultor); let hits = 0, miss = 0;
        sequencia([
          () => dlg('No olival', 'A colheita', '<p>Um agricultor acena: "Veio ajudar? Para colher, a gente <b>bate nos galhos com varas</b>, e as azeitonas caem em panos estendidos no chão."</p><p class="src">Vasos pintados em Atenas mostram exatamente essa cena.</p>'),
          () => {
            dlg('No olival', 'Bater nos galhos', htmlTempo('Toque quando o marcador estiver na <b>faixa verde</b> para acertar o galho. <b id="olN">0 de 4</b>', 'Botão, barra de espaço ou Enter.'),
              [{ t: 'Bater! 🫒', main: true, f: () => {
                if (acertouTempo()) { hits++; $('olN').textContent = hits + ' de 4'; aviso('Choveram azeitonas no pano!'); if (hits >= 4) { pararTempo(); proxima(); } }
                else { miss++; $('tInfo').textContent = miss < 3 ? 'A vara passou longe. Tente de novo.' : 'O agricultor mostra o jeito. Agora fica mais fácil.'; if (miss >= 3) facilitarTempo(.6, .32); }
              } }]);
            iniciarTempo({ speed: 1.2, zone: .2 });
          },
          () => ordenar('No olival', 'Como se faz o azeite?', 'As azeitonas foram colhidas. Agora coloque o resto do trabalho na ordem certa.',
            ['Amassar as azeitonas na mó de pedra', 'Pôr a massa em cestos e prensar', 'Esperar o azeite subir e separar da água', 'Guardar o azeite em ânforas'], proxima),
          () => dlg('No olival', 'Para que serve o azeite?', '<p>"O azeite é a riqueza de Atena! Serve para <b>cozinhar</b>, para acender as <b>lamparinas</b> e para os atletas passarem no corpo."</p><p>"Nos jogos da grande festa de Atena, o prêmio é <b>azeite das oliveiras sagradas</b>, dentro de ânforas pintadas."</p>'),
          () => perguntas('Missão de Atena', [
            { who: 'O agricultor pergunta', q: 'Para que os atenienses usavam o azeite?', o: ['Para cozinhar, acender lamparinas e cuidar do corpo', 'Só para pintar vasos', 'Para fazer moedas'], c: 0, h: 'Lembre da lamparina do Partenon e da comida da sua casa.', e: 'O azeite estava em <b>quase tudo</b> na vida dos atenienses.' },
            { who: 'Relembre', q: 'O que Atena segura na mão direita, no Partenon?', o: ['A Nike, a Vitória com asas', 'Uma lira', 'Um tridente'], c: 0, h: 'Era uma figura pequena com asas.', e: 'Atena dá a <b>vitória</b> aos atenienses.' }
          ], placar, () => { agricultor.gesture = 0; recompensa('atena'); })
        ]);
      } }]
    }
  ];
}
