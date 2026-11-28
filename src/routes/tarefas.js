const express = require("express");
const TarefaRepository = require("../services/TarefaRepository");
const { filtros, obterFiltro } = require("../strategies/FiltroStrategy");
const { validarTarefa } = require("../middlewares/validacao");

const router = express.Router();
const repositorio = TarefaRepository.getInstance();

router.param("id", (req, res, next, valor) => {
  const id = Number(valor);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ erro: "ID inválido." });
  }
  req.idTarefa = id;
  next();
});

// GET /tarefas?filtro=Todas|Pendentes|Concluídas
router.get("/", (req, res) => {
  const nomeFiltro = typeof req.query.filtro === "string" ? req.query.filtro : undefined;
  const filtro = obterFiltro(nomeFiltro);

  if (nomeFiltro && !filtro) {
    return res.status(400).json({
      erro: `Filtro inválido. Use: ${filtros.map((f) => f.nome).join(", ")}.`,
    });
  }

  res.json(filtro.filtrar(repositorio.listar()));
});

// GET /tarefas/:id
router.get("/:id", (req, res) => {
  const tarefa = repositorio.buscarPorId(req.idTarefa);
  if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
  res.json(tarefa);
});

// POST /tarefas
router.post("/", (req, res) => {
  const { valores, erros } = validarTarefa(req.body);
  if (erros.length) return res.status(400).json({ erros });

  const tarefa = repositorio.criar({
    imagem: "/imagens/tarefa1.png",
    concluida: false,
    ...valores,
  });
  res.status(201).json(tarefa);
});

// PUT /tarefas/:id - substitui todos os campos editáveis
router.put("/:id", (req, res) => {
  const { valores, erros } = validarTarefa(req.body);
  if (erros.length) return res.status(400).json({ erros });

  const tarefa = repositorio.atualizar(req.idTarefa, {
    imagem: "/imagens/tarefa1.png",
    concluida: false,
    ...valores,
  });
  if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
  res.json(tarefa);
});

// PATCH /tarefas/:id - atualização parcial
router.patch("/:id", (req, res) => {
  const { valores, erros } = validarTarefa(req.body, { parcial: true });
  if (erros.length) return res.status(400).json({ erros });
  if (!Object.keys(valores).length) {
    return res.status(400).json({ erro: "Informe ao menos um campo: titulo, descricao, prioridade, prazo, imagem ou concluida." });
  }

  const tarefa = repositorio.atualizar(req.idTarefa, valores, { parcial: true });
  if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
  res.json(tarefa);
});

// PATCH /tarefas/:id/concluir - alterna concluida (equivalente a alternarStatus do app)
router.patch("/:id/concluir", (req, res) => {
  const tarefa = repositorio.alternarStatus(req.idTarefa);
  if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
  res.json(tarefa);
});

// Alias para quem preferir o nome usado no repositório do app
router.post("/:id/alternar-status", (req, res) => {
  const tarefa = repositorio.alternarStatus(req.idTarefa);
  if (!tarefa) return res.status(404).json({ erro: "Tarefa não encontrada." });
  res.json(tarefa);
});

// DELETE /tarefas/:id
router.delete("/:id", (req, res) => {
  if (!repositorio.remover(req.idTarefa)) {
    return res.status(404).json({ erro: "Tarefa não encontrada." });
  }
  res.status(204).send();
});

module.exports = router;
