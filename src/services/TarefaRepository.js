const tarefasIniciais = require("../data/tarefas");

// Mesmo padrão do app: singleton com operações de listar, buscar e alternar status.
class TarefaRepository {
  static instancia = null;

  constructor() {
    this.tarefas = tarefasIniciais.map((tarefa) => ({ ...tarefa }));
    this.proximoId = Math.max(...this.tarefas.map((t) => t.id), 0) + 1;
  }

  static getInstance() {
    if (TarefaRepository.instancia === null) {
      TarefaRepository.instancia = new TarefaRepository();
    }
    return TarefaRepository.instancia;
  }

  listar() {
    return this.tarefas.map((tarefa) => ({ ...tarefa }));
  }

  buscarPorId(id) {
    const tarefa = this.tarefas.find((t) => t.id === id);
    return tarefa ? { ...tarefa } : undefined;
  }

  criar(dados) {
    const tarefa = { id: this.proximoId++, ...dados };
    this.tarefas.push(tarefa);
    return { ...tarefa };
  }

  atualizar(id, dados, { parcial = false } = {}) {
    const indice = this.tarefas.findIndex((t) => t.id === id);
    if (indice === -1) return undefined;

    const atual = this.tarefas[indice];
    this.tarefas[indice] = parcial ? { ...atual, ...dados } : { id: atual.id, ...dados };
    return { ...this.tarefas[indice] };
  }

  alternarStatus(id) {
    const tarefa = this.buscarPorId(id);
    if (!tarefa) return undefined;
    return this.atualizar(id, { concluida: !tarefa.concluida }, { parcial: true });
  }

  remover(id) {
    const indice = this.tarefas.findIndex((t) => t.id === id);
    if (indice === -1) return false;
    this.tarefas.splice(indice, 1);
    return true;
  }
}

module.exports = TarefaRepository;
