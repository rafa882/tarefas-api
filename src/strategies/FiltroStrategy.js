// Mesmas estratégias de filtro do app: Todas, Pendentes e Concluídas.
class FiltroTodas {
  nome = "Todas";
  filtrar(tarefas) {
    return tarefas;
  }
}

class FiltroPendentes {
  nome = "Pendentes";
  filtrar(tarefas) {
    return tarefas.filter((tarefa) => !tarefa.concluida);
  }
}

class FiltroConcluidas {
  nome = "Concluídas";
  filtrar(tarefas) {
    return tarefas.filter((tarefa) => tarefa.concluida);
  }
}

const filtros = [new FiltroTodas(), new FiltroPendentes(), new FiltroConcluidas()];

function semAcento(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function obterFiltro(nome) {
  if (!nome) return filtros[0]; // padrão: Todas
  return filtros.find((filtro) => semAcento(filtro.nome) === semAcento(nome)) || null;
}

module.exports = { filtros, obterFiltro };
