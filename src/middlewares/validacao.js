const PRIORIDADES = ["Alta", "Média", "Baixa"];
const PRIORIDADES_NORMALIZADAS = new Map([
  ["alta", "Alta"],
  ["media", "Média"],
  ["baixa", "Baixa"],
]);

function semAcento(texto) {
  return String(texto)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

function normalizarPrioridade(valor, erros) {
  const prioridade = PRIORIDADES_NORMALIZADAS.get(semAcento(valor));
  if (!prioridade) {
    erros.push(`prioridade deve ser um de: ${PRIORIDADES.join(", ")}.`);
    return undefined;
  }
  return prioridade;
}

function normalizarPrazo(valor, erros) {
  if (typeof valor !== "string") {
    erros.push("O campo prazo deve ser um texto.");
    return undefined;
  }
  const texto = valor.trim();
  // Aceita o formato usado no app (DD/MM/AAAA) e ISO (AAAA-MM-DD).
  if (/^\d{2}\/\d{2}\/\d{4}$/.test(texto)) return texto;

  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
  if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;

  erros.push("prazo deve estar no formato DD/MM/AAAA (ou AAAA-MM-DD).");
  return undefined;
}

// Valida o corpo da requisição e devolve somente os campos da entidade Tarefa.
function validarTarefa(dados = {}, { parcial = false } = {}) {
  const erros = [];
  const valores = {};
  const tem = (campo) => Object.prototype.hasOwnProperty.call(dados, campo) && dados[campo] !== undefined;

  const texto = (campo, obrigatorio) => {
    if (!tem(campo)) {
      if (obrigatorio) erros.push(`O campo ${campo} é obrigatório.`);
      return;
    }
    if (typeof dados[campo] !== "string") {
      erros.push(`O campo ${campo} deve ser um texto.`);
      return;
    }
    const valor = dados[campo].trim();
    if (obrigatorio && campo === "titulo" && !valor) {
      erros.push("O campo titulo não pode ficar vazio.");
      return;
    }
    valores[campo] = valor;
  };

  texto("titulo", !parcial);
  texto("descricao", !parcial);

  if (tem("prioridade")) valores.prioridade = normalizarPrioridade(dados.prioridade, erros);
  else if (!parcial) erros.push("O campo prioridade é obrigatório.");

  if (tem("prazo")) valores.prazo = normalizarPrazo(dados.prazo, erros);
  else if (!parcial) erros.push("O campo prazo é obrigatório.");

  if (tem("imagem")) {
    if (typeof dados.imagem !== "string") erros.push("O campo imagem deve ser um texto (URL ou caminho).");
    else valores.imagem = dados.imagem.trim();
  }

  if (tem("concluida")) {
    if (typeof dados.concluida !== "boolean") erros.push("O campo concluida deve ser booleano.");
    else valores.concluida = dados.concluida;
  }

  return { valores, erros };
}

module.exports = { validarTarefa, PRIORIDADES };
