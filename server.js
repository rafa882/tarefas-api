require("dotenv").config();

const app = require("./src/app");

const porta = Number(process.env.PORT) || 3000;

app.listen(porta, () => {
  console.log(`API de tarefas rodando em http://localhost:${porta}`);
});
