const Tarefa = require("../models/Tarefa");
const tarefasIniciais = require("../data/tarefas");

// Campos retornados pela API (mesmo formato do app, sem metadados do Mongo).
const CAMPOS_PUBLICOS = { _id: 0, __v: 0, createdAt: 0, updatedAt: 0 };

function paraTarefa(doc) {
  if (!doc) return undefined;
  const { _id, __v, createdAt, updatedAt, ...tarefa } = doc;
  return tarefa;
}

// Repositório singleton com persistência no MongoDB.
class TarefaRepository {
  static instancia = null;

  static getInstance() {
    if (TarefaRepository.instancia === null) {
      TarefaRepository.instancia = new TarefaRepository();
    }
    return TarefaRepository.instancia;
  }

  async listar() {
    const tarefas = await Tarefa.find({}, CAMPOS_PUBLICOS).sort({ id: 1 }).lean();
    return tarefas.map(paraTarefa);
  }

  async buscarPorId(id) {
    const tarefa = await Tarefa.findOne({ id }, CAMPOS_PUBLICOS).lean();
    return paraTarefa(tarefa);
  }

  async criar(dados) {
    const ultima = await Tarefa.findOne({}, { id: 1 }).sort({ id: -1 }).lean();
    const proximoId = (ultima?.id ?? 0) + 1;

    const tarefa = await Tarefa.create({ id: proximoId, ...dados });
    return paraTarefa(tarefa.toObject());
  }

  async atualizar(id, dados, { parcial = false } = {}) {
    const campos = parcial
      ? dados
      : { imagem: "/imagens/tarefa1.png", concluida: false, ...dados };

    const tarefa = await Tarefa.findOneAndUpdate(
      { id },
      { $set: campos },
      { new: true, projection: CAMPOS_PUBLICOS }
    ).lean();

    return paraTarefa(tarefa);
  }

  async alternarStatus(id) {
    const tarefa = await Tarefa.findOne({ id });
    if (!tarefa) return undefined;

    tarefa.concluida = !tarefa.concluida;
    await tarefa.save();
    return paraTarefa(tarefa.toObject());
  }

  async remover(id) {
    const resultado = await Tarefa.deleteOne({ id });
    return resultado.deletedCount > 0;
  }

  // Popula a coleção com as tarefas iniciais se ela estiver vazia.
  async garantirSeed() {
    const total = await Tarefa.countDocuments();
    if (total === 0) {
      await Tarefa.insertMany(tarefasIniciais);
      console.log(`Seed: ${tarefasIniciais.length} tarefas inseridas no MongoDB`);
    }
  }
}

module.exports = TarefaRepository;
