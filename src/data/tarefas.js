// Espelha os campos de tarefas-app/src/types/Tarefa.ts.
// No app, "imagem" é um require(...) local; na API ela é uma URL pública.
const tarefas = [
  {
    id: 1,
    titulo: "Estudar React Native",
    descricao: "Revisar componentes, props e navegação para a prova.",
    prioridade: "Alta",
    prazo: "25/10/2026",
    imagem: "/imagens/tarefa1.png",
    concluida: false,
  },
  {
    id: 2,
    titulo: "Fazer compras do mês",
    descricao: "Comprar itens de mercado e produtos de limpeza.",
    prioridade: "Média",
    prazo: "28/10/2026",
    imagem: "/imagens/tarefa2.png",
    concluida: true,
  },
  {
    id: 3,
    titulo: "Entregar trabalho de Banco de Dados",
    descricao: "Finalizar o modelo relacional e enviar pelo Classroom.",
    prioridade: "Alta",
    prazo: "30/10/2026",
    imagem: "/imagens/tarefa3.png",
    concluida: false,
  },
  {
    id: 4,
    titulo: "Ir para a academia",
    descricao: "Treino de pernas e 20 minutos de cardio.",
    prioridade: "Baixa",
    prazo: "24/10/2026",
    imagem: "/imagens/tarefa4.png",
    concluida: false,
  },
  {
    id: 5,
    titulo: "Pagar conta de internet",
    descricao: "Vencimento no dia 5. Pagar pelo aplicativo do banco.",
    prioridade: "Média",
    prazo: "05/11/2026",
    imagem: "/imagens/tarefa5.png",
    concluida: true,
  },
];

module.exports = tarefas;
