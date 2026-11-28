const path = require("node:path");
const express = require("express");
const cors = require("cors");
const tarefasRoutes = require("./routes/tarefas");
const { filtros } = require("./strategies/FiltroStrategy");

const app = express();

app.use(cors());
app.use(express.json({ limit: "1mb" }));

// Imagens servidas em /imagens/tarefa1.png etc.
const diretorioImagens = process.env.IMAGENS_DIR || path.join(__dirname, "..", "public", "imagens");
app.use("/imagens", express.static(diretorioImagens));

app.get("/health", (req, res) => {
  res.json({ status: "ok", agora: new Date().toISOString() });
});

app.get("/filtros", (req, res) => {
  res.json(filtros.map((filtro) => filtro.nome));
});

app.use("/tarefas", tarefasRoutes);

app.use((req, res) => {
  res.status(404).json({ erro: `Rota ${req.method} ${req.path} não encontrada.` });
});

app.use((erro, req, res, next) => {
  if (erro instanceof SyntaxError && "body" in erro) {
    return res.status(400).json({ erro: "JSON inválido no corpo da requisição." });
  }
  console.error(erro);
  res.status(500).json({ erro: "Erro interno do servidor." });
});

module.exports = app;
