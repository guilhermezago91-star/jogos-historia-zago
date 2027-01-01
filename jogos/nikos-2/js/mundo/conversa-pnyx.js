const falas = [
  ['Quem paga se Atenas comprar o trigo?', 'E se os navios atrasarem de novo?'],
  ['O padeiro já aumentou o preço.', 'Quanto custa o pão no seu bairro?'],
  ['Meu irmão traz trigo pelo Pireu.', 'Ele venderia parte à cidade?']
]

export function conversa(assembleia) {
  const T = THREE
  const pares = [[5,4],[9,8],[12,11]]
  const balao = document.createElement('div')
  balao.id = 'pnyx-fala'
  balao.style.cssText = 'position:fixed;z-index:4;pointer-events:none;background:#271e19f5;color:#fff5df;border:2px solid #df9c57;border-radius:14px;padding:9px 14px;font:600 18px Georgia;text-align:center;max-width:min(315px,75vw);transform:translate(-50%,-100%);box-shadow:0 3px 9px #0006'
  const texto = document.createElement('span')
  const ponta = document.createElement('div')
  ponta.style.cssText='position:absolute;top:100%;border:10px solid transparent;border-top-color:#df9c57'
  balao.append(texto,ponta)
  balao.hidden=true
  document.body.append(balao)
  let anterior=-1,inicio=0,emMovimento=false
  const alvo = new T.Vector3()
  function limpar(){
    if(anterior>=0) for(const id of pares[anterior]) assembleia.gesto(id,0,0,0,0)
    balao.hidden=true
    anterior=-1
  }
  function animar(camera,tempo,permitido){
    if(!permitido){limpar();return}
    let escolhido=-1,menor=36
    for(const [k,par] of pares.entries()){
      const {p}=assembleia.hist[par[0]]
      alvo.set(p.x,p.y+1,p.z)
      const d=camera.position.distanceToSquared(alvo)
      alvo.project(camera)
      if(d<menor && alvo.z<1 && alvo.z>0 && Math.abs(alvo.x)<.94 && Math.abs(alvo.y)<.94){
        menor=d
        escolhido=k
      }
    }
    if(escolhido!==anterior){
      limpar()
      anterior=escolhido
      inicio=tempo
    }
    if(escolhido<0)return
    const t=(tempo-inicio)%26
    const par=pares[escolhido]
    const suave=(a,b)=>T.MathUtils.smoothstep(t,a,b)
    const janela=(a,b)=>suave(a,a+.55)*(1-suave(b-.48,b))
    balao.hidden=true
    for(const [i,id] of par.entries()){
      const {p,altura}=assembleia.hist[id],vizinho=assembleia.hist[par[1-i]].p
      const delta=Math.atan2(vizinho.x-p.x,vizinho.z-p.z)-p.rot
      const giro=Math.atan2(Math.sin(delta),Math.cos(delta))
      const comeco=i?4.25:.8,fim=i?7.95:4
      const voz=janela(comeco,fim)
      const virar=janela(i ? .65 : 0,8.65)
      const aceno=(i?janela(3.2,4.4):janela(6.5,7.7))*.22
      if(t<9 || emMovimento)assembleia.gesto(id,virar*Math.sign(giro)*1.04,aceno,voz*(.76+.22*Math.sin(5*t)),voz*Math.abs(Math.sin(12*t)))
      if(t<comeco||t>=fim)continue
      alvo.set(p.x,p.y+.883*altura+.20,p.z).project(camera)
      if(alvo.z>=1||alvo.z<0||Math.abs(alvo.x)>.97||Math.abs(alvo.y)>.96)continue
      texto.textContent=falas[escolhido][i]
      balao.hidden=false
      const x=(1+alvo.x)*innerWidth/2,y=(1-alvo.y)*innerHeight/2
      const margem=balao.offsetWidth/2+6
      const cx=Math.max(margem,Math.min(innerWidth-margem,x))
      balao.style.left=cx+'px'
      balao.style.top=Math.max(balao.offsetHeight+8,y)+'px'
      ponta.style.left=(balao.offsetWidth/2+x-cx-12)+'px'
    }
    emMovimento=t<9
  }
  return animar
}
