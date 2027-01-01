// Orquestrador de acontecimentos AV; sem dependências de DOM ou Three.js.
// Intenções não concluem ações. Somente confirmação de contato real pelo adaptador.
export function criarAcontecimentos(catalogo,{maxAtivos=2,habilitado=false}={}){
 const lista=catalogo.eventos, defs=new Map(lista.map(e=>[e.id,e]));
 if(defs.size!==lista.length) throw Error("IDs duplicados");
 for(const e of lista){
  if(!e.passos.length||new Set(e.passos.map(p=>p.id)).size!==e.passos.length||!e.atores.length)throw Error("Evento inválido: "+e.id);
  for(const d of e.dependeDe)if(!defs.has(d)||d===e.id)throw Error("Dependência inválida: "+d);
 }
 const visita=(id,linha=new Set())=>{if(linha.has(id))throw Error("Ciclo de dependências");const n=new Set(linha).add(id);for(const d of defs.get(id).dependeDe)visita(d,n);};
 for(const e of lista)visita(e.id);
 const ativos=new Map(),feitos=new Set(),falhas=new Set(),fatos=new Set(),ocupados=new Set(),historico=[];
 let seq=0,ligado=habilitado,ultimo=null;
 const reg=(tipo,id,extra={})=>{historico.push({tipo,id,...extra});if(historico.length>200)historico.shift();};
 const liberar=(e)=>{for(const a of e.atores)ocupados.delete(a);};
 const habilita=(e,c)=>ligado&&!c.bloqueado&&!c.oculto&&c.regiao===e.regiao&&c.prontos.has(e.id)&&e.fases.includes(c.fase)&&e.dependeDe.every(d=>feitos.has(d))&&e.fatos.every(f=>fatos.has(f));
 const saida=(a,e,tipo)=>({tipo,id:e.id,regiao:e.regiao,atores:[...e.atores],passo:e.passos[a.i].id,acao:e.passos[a.i].acao,token:a.token});
 const liberarAtivo=(id)=>{const a=ativos.get(id);if(!a)return;liberar(defs.get(id));ativos.delete(id);};
 const cancelar=(id,motivo)=>{const a=ativos.get(id);if(!a)return null;const e=defs.get(id),o=saida(a,e,"cancelar");liberarAtivo(id);falhas.add(id);reg("cancelado",id,{motivo});return {...o,motivo};};
 function contexto(c){if(!c||!["amanhecer","dia","entardecer","noite"].includes(c.fase))throw Error("Fase inválida");return {...c,prontos:new Set(c.prontos??[])};}
 return {
  habilitar(v){ligado=!!v;if(!ligado){ultimo=null;return [...ativos.keys()].map(id=>cancelar(id,"desativado"));}return [];},
  registrarFato(f){if(typeof f==="string"&&f)fatos.add(f);},
  atualizar(dt,ctx){
   const c=contexto(ctx);ultimo=c;const result=[];if(!ligado)return result;
   const tempo=Number.isFinite(dt)?Math.max(0,Math.min(dt,.25)):0;
   // Pausar primeiro evita que uma região distante consuma o orçamento da região atual.
   let rodando=0;
   for(const [id,a] of ativos){
    const e=defs.get(id);
    if(!habilita(e,c)&&!a.suspenso){a.suspenso=true;if(a.emitido)result.push(saida(a,e,"pausar"));}
    if(!a.suspenso)rodando++;
   }
   for(const [id,a] of ativos){
    const e=defs.get(id);if(!habilita(e,c))continue;
    if(a.suspenso){if(rodando>=maxAtivos)continue;a.suspenso=false;rodando++;if(a.emitido)result.push(saida(a,e,"retomar"));}
    if(!a.emitido){a.emitido=true;result.push(saida(a,e,"iniciar_passo"));}
    a.tempo+=tempo;if(a.tempo>=e.passos[a.i].limiteSegundos){result.push(cancelar(id,"sem confirmação no tempo observado"));rodando--;}
   }
   for(const e of [...lista].sort((a,b)=>b.prioridade-a.prioridade)){
    if(rodando>=maxAtivos)break;
    if(feitos.has(e.id)||falhas.has(e.id)||ativos.has(e.id)||!habilita(e,c)||e.atores.some(x=>ocupados.has(x)))continue;
    const a={i:0,tempo:0,token:++seq,emitido:true,suspenso:false};
    ativos.set(e.id,a);rodando++;for(const x of e.atores)ocupados.add(x);reg("iniciado",e.id);
    result.push(saida(a,e,"iniciar_passo"));
   }return result;
  },
  confirmar({id,token,passo,evidencia}){
   const a=ativos.get(id),e=defs.get(id);
   if(!a||!e||!ultimo||!habilita(e,ultimo)||a.suspenso||!a.emitido||token!==a.token||passo!==e.passos[a.i].id||typeof evidencia!=="string"||!evidencia.trim())return {aceito:false};
   reg("passo_confirmado",id,{passo,evidencia});a.i++;
   if(a.i===e.passos.length){liberarAtivo(id);feitos.add(id);reg("concluido",id,{resultado:e.resultado});return {aceito:true,concluido:true,resultado:e.resultado};}
   a.tempo=0;a.emitido=false;a.token=++seq;return {aceito:true,concluido:false};
  },
  cancelar(id,motivo="adaptador indisponível"){return cancelar(id,motivo);},
  reiniciarSessao(){const comandos=[...ativos.keys()].map(id=>cancelar(id,"nova sessão"));feitos.clear();falhas.clear();fatos.clear();historico.length=0;ultimo=null;return comandos;},
  estado(){return {habilitado:ligado,feitos:[...feitos],falhas:[...falhas],fatos:[...fatos],ativos:[...ativos].map(([id,a])=>({id,passo:defs.get(id).passos[a.i].id,token:a.token,suspenso:a.suspenso})),historico:historico.map(h=>({...h}))};}
 };
}



