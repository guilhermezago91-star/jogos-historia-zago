// Protótipo autônomo; não integrado ao Nikos. URLs e coordenadas devem vir do jogo.
export function criarSomAtenas({catalogo, audioFactory = url => new Audio(url), doc = document, relogio = () => performance.now()/1000, maxEventos = 3}) {
  const config = new Map(catalogo.sons.map(s => [s.id,s]));
  const clamp = (n) => Math.min(1, Math.max(0,n));
  const ativos = new Map(), ultimos = new Map();
  let liberado = false, mudo = false, encerrado = false, conversa = false, noite = false, ouvinte = {x:0,z:0}, zona = null;
  const audivel = () => liberado && !mudo && !doc.hidden && !encerrado;
  const nivel = (s,p) => clamp(s.ganho * clamp(1-Math.hypot(ouvinte.x-p.x,ouvinte.z-p.z)/s.raio) * (conversa ? .12 : 1) * (noite && s.tipo==="ambiente" ? s.noite : 1));
  const parar = a => { a.audio.pause(); };
  function iniciar(a) {
    if (!audivel() || a.pending || a.failed || !a.audio.paused) return;
    a.pending = true;
    try { Promise.resolve(a.audio.play()).then(()=>{if(!audivel() || !ativos.has(a.key)) parar(a);}).catch(()=>{}).finally(()=>{a.pending=false;}); }
    catch { a.pending=false; }
  }
  function criar(key,s,p) {
    const audio = audioFactory(catalogo.base+s.arquivo);
    audio.preload="none"; audio.loop=s.tipo==="ambiente"; audio.volume=0;
    const a={key,s,p,audio,pending:false,failed:false};
    audio.addEventListener("error",()=>{a.failed=true;parar(a);});
    ativos.set(key,a); return a;
  }
  function retirar(key) {const a=ativos.get(key); if(a){parar(a); ativos.delete(key);}}
  function sincronizar() { for(const a of ativos.values()) if(!audivel()) parar(a); }
  function gesto(){ liberado=true; }
  function visibilidade(){ sincronizar(); }
  doc.addEventListener("pointerdown",gesto);doc.addEventListener("keydown",gesto);
  doc.addEventListener("visibilitychange",visibilidade);
  return {
    setZona(id,p) {
      if(zona?.id===id && zona.p.x===p?.x && zona.p.z===p?.z) return;
      retirar("zona"); zona=null;
      const s=config.get(id); if(s?.tipo==="ambiente" && p && Number.isFinite(p.x) && Number.isFinite(p.z)){zona={id,p};criar("zona",s,p);}
    },
    evento(id,p,fonte=id) {
      const s=config.get(id);
      if(!audivel() || s?.tipo!=="evento" || !p || !Number.isFinite(p.x) || !Number.isFinite(p.z) || nivel(s,p)<.01) return false;
      const key="evento:"+id+":"+fonte, t=relogio(), anterior=ultimos.get(key);
      if(anterior!==undefined && t-anterior<s.intervalo) return false;
      const eventos=[...ativos.values()].filter(a=>a.s.tipo==="evento");
      if(eventos.length>=maxEventos && !ativos.has(key)) return false;
      retirar(key); ultimos.set(key,t);
      const a=criar(key,s,p); a.audio.volume=nivel(s,p); iniciar(a); return true;
    },
    atualizar(dt,p,opcoes={}) {
      ouvinte=p; conversa=!!opcoes.conversa; noite=!!opcoes.noite;
      for(const [key,a] of ativos) {
        if(a.s.tipo==="evento" && (a.audio.ended || a.failed || !audivel())){retirar(key);continue;}
        const alvo=audivel()?nivel(a.s,a.p):0;
        a.audio.volume=clamp(a.audio.volume+(alvo-a.audio.volume)*Math.min(1,Math.max(0,dt)*6));
        if(a.s.tipo==="ambiente"){ if(alvo>.01) iniciar(a);else if(a.audio.volume<.01 || !audivel()) parar(a); }
      }
      for(const [k,t] of ultimos) if(relogio()-t>60) ultimos.delete(k);
    },
    silenciar(v){mudo=!!v;sincronizar();},
    destruir(){encerrado=true;for(const key of ativos.keys()) retirar(key);doc.removeEventListener("pointerdown",gesto);doc.removeEventListener("keydown",gesto);doc.removeEventListener("visibilitychange",visibilidade);}
  };
}

