require("dotenv").config();

const app = require("./src/app");
const conectarBanco = require("./src/db");
const TarefaRepository = require("./src/services/TarefaRepository");

const porta = Number(process.env.PORT) || 3000;

async function iniciar() {
  try {
    await conectarBanco();

    // Opcional: popula o banco com as tarefas iniciais se a coleção estiver vazia.
    await TarefaRepository.getInstance().garantirSeed();

    app.listen(porta, () => {
      console.log(`API de tarefas rodando em http://localhost:${porta}`);
    });
  } catch (erro) {
    console.error("Falha ao iniciar a API:", erro);
    process.exit(1);
  }
}

iniciar();
