const mongoose = require("mongoose");

const tarefaSchema = new mongoose.Schema(
  {
    id: { type: Number, required: true, unique: true, index: true },
    titulo: { type: String, required: true, trim: true },
    descricao: { type: String, required: true, trim: true },
    prioridade: { type: String, required: true, enum: ["Alta", "Média", "Baixa"] },
    prazo: { type: String, required: true },
    imagem: { type: String, required: true },
    concluida: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

module.exports = mongoose.model("Tarefa", tarefaSchema);
