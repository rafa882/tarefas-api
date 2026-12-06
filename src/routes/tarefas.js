const express = require("express");
const TarefaRepository = require("../services/TarefaRepository");
const { filtros, obterFiltro } = require("../strategies/FiltroStrategy");
const { validarTarefa } = require("../middlewares/validacao");

const router = express.Router();
const repositorio = TarefaRepository.getInstance();

const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

router.param("id", (req, res, next, valor) => {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "ID inválido." });
  }
  req.idTarefa = id;
  next();
});

// GET /tarefas?filtro=Todas|Pendentes|Concluídas
router.get(
  "/",
  asyncHandler(async (req, res) => {
    const nomeFiltro = typeof req.query.filtro === "string" ? req.query.filtro : undefined;
    const filtro = obterFiltro(nomeFiltro);

    if (nomeFiltro && !filtro) {
      return res.status(400).json({
        erro: `Filtro inválido. Use: ${filtros.map((f) => f.nome).join(", ")}.`,
      });
    }

    const tarefas = await repositorio.listar();
    res.json(filtro.filtrar(tarefas));
  })
);

// GET /tarefas/:id
router.get(
  "/:id",
  asyncHandler(async (req, res) => {
    const tarefa = await repositorio.buscarPorId(req.idTarefa);
    if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
    res.json(tarefa);
  })
);

// POST /tarefas
router.post(
  "/",
  asyncHandler(async (req, res) => {
    const { valores, erros } = validarTarefa(req.body);
    if (erros.length) return res.status(400).json({ erros });

    const tarefa = await repositorio.criar({
      imagem: "/imagens/tarefa1.png",
      concluida: false,
      ...valores,
    });
    res.status(201).json(tarefa);
  })
);

// PUT /tarefas/:id - substitui todos os campos editáveis
router.put(
  "/:id",
  asyncHandler(async (req, res) => {
    const { valores, erros } = validarTarefa(req.body);
    if (erros.length) return res.status(400).json({ erros });

    const tarefa = await repositorio.atualizar(req.idTarefa, {
      imagem: "/imagens/tarefa1.png",
      concluida: false,
      ...valores,
    });
    if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
    res.json(tarefa);
  })
);

// PATCH /tarefas/:id - atualização parcial
router.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const { valores, erros } = validarTarefa(req.body, { parcial: true });
    if (erros.length) return res.status(400).json({ erros });
    if (!Object.keys(valores).length) {
      return res.status(400).json({
        erro: "Informe ao menos um campo: titulo, descricao, prioridade, prazo, imagem ou concluida.",
      });
    }

    const tarefa = await repositorio.atualizar(req.idTarefa, valores, { parcial: true });
    if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
    res.json(tarefa);
  })
);

// PATCH /tarefas/:id/concluir - alterna concluida (equivalente a alternarStatus do app)
router.patch(
  "/:id/concluir",
  asyncHandler(async (req, res) => {
    const tarefa = await repositorio.alternarStatus(req.idTarefa);
    if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
    res.json(tarefa);
  })
);

// Alias para quem preferir o nome usado no repositório do app
router.post(
  "/:id/alternar-status",
  asyncHandler(async (req, res) => {
    const tarefa = await repositorio.alternarStatus(req.idTarefa);
    if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
    res.json(tarefa);
  })
);

// DELETE /tarefas/:id
router.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const removida = await repositorio.remover(req.idTarefa);
    if (!removida) {
      return res.status(404).json({ erro: "Tarefa não encontrada." });
    }
    res.status(204).send();
  })
);

module.exports = router;
