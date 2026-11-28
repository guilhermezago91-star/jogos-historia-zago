/** Utilitários de tempo para os minijogos. */
export class MotorJogo {
  constructor() { this.tarefas = new Set(); }
  repetir(funcao, intervalo) {
    const id = window.setInterval(funcao, intervalo);
    this.tarefas.add(id);
    return id;
  }
  agendar(funcao, atraso) {
    const id = window.setTimeout(() => { this.tarefas.delete(id); funcao(); }, atraso);
    this.tarefas.add(id);
    return id;
  }
  cancelar(id) {
    window.clearInterval(id);
    window.clearTimeout(id);
    this.tarefas.delete(id);
  }
  cancelarTudo() { for (const id of this.tarefas) this.cancelar(id); }
}
