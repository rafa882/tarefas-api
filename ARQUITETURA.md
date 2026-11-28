# Arquitetura e Funcionamento da API de Tarefas

Documentação técnica da API REST que serve o app de tarefas (Expo / React Native).
Validada com o servidor em execução em `http://localhost:3000` em **28/11/2026**.

---

## 1. Visão geral

A API é um serviço Node.js com Express 5. Ela expõe operações CRUD para a entidade
`Tarefa`, filtros de listagem, imagens estáticas e um endpoint de saúde. Os dados
**não são persistidos em banco**: ficam em memória, em um singleton, e voltam ao
estado inicial (5 tarefas) a cada reinício do processo.

Stack: `express`, `cors`, `dotenv` (dev: `nodemon`). Requer Node >= 18.

### Como executar

```powershell
cd "C:\Users\rafa_\OneDrive\Área de Trabalho\tarefas-api"
npm install
npm start        # produção
npm run dev      # recarrega automaticamente ao editar
```

Configuração via `.env` (ver `.env.example`):

| Variável      | Padrão                         | Função                                  |
| ------------- | ------------------------------ | --------------------------------------- |
| `PORT`        | `3000`                         | Porta HTTP                              |
| `IMAGENS_DIR` | `<projeto>/public/imagens`     | Pasta servida em `/imagens`             |

---

## 2. Arquitetura em camadas

```mermaid
flowchart LR
  Cliente[App Expo / curl / navegador] -->|HTTP JSON| App[app.js - middlewares globais]
  App --> Router[routes/tarefas.js - rotas + validação de ID]
  App --> Health[/health e /filtros/]
  App --> Static[/imagens - express.static/]
  Router --> Valida[middlewares/validacao.js]
  Router --> Service[services/TarefaRepository.js - singleton]
  Router --> Strategy[strategies/FiltroStrategy.js]
  Service --> Data[data/tarefas.js - 5 tarefas iniciais]
  Static --> Imgs[public/imagens/*.png]
```

### Estrutura de arquivos

| Arquivo                            | Responsabilidade                                                    |
| ---------------------------------- | ------------------------------------------------------------------- |
| `server.js`                        | Entry point: carrega `.env`, cria o app e chama `listen()`           |
| `src/app.js`                       | Configuração do Express, middlewares globais, rotas base e erros     |
| `src/routes/tarefas.js`            | Definição das rotas `/tarefas`, validação de `:id`, status HTTP      |
| `src/middlewares/validacao.js`     | Validação/normalização do corpo (`validarTarefa`)                    |
| `src/services/TarefaRepository.js` | Singleton com estado em memória e operações de domínio               |
| `src/data/tarefas.js`              | Seed com as 5 tarefas do app                                        |
| `src/strategies/FiltroStrategy.js` | Strategy dos filtros `Todas`, `Pendentes` e `Concluídas`             |
| `public/imagens/`                  | PNGs servidos estaticamente                                         |

### Padrões adotados

- **Separação em camadas**: HTTP (rotas/middlewares) → domínio (repository) → dados (seed).
- **Singleton**: `TarefaRepository.getInstance()` garante uma única instância do estado.
- **Strategy**: cada filtro é uma classe com `nome` e `filtrar(tarefas)`; `obterFiltro()`
  resolve o filtro pelo nome de forma case/accent-insensitive.
- **Cópia defensiva**: `listar()` e `buscarPorId()` retornam clones (`{ ...tarefa }`),
  evitando mutação acidental do estado interno pelo caller.
- **Normalização na borda**: prioridade e prazo são convertidos antes de chegar ao repositório.

### Fluxo de uma requisição

1. `cors()` libera requisições de outras origens (`Access-Control-Allow-Origin: *`).
2. `express.json({ limit: "1mb" })` parseia o corpo e rejeita JSON malformado.
3. `express.static` resolve `/imagens/...` diretamente do disco.
4. Rotas fixas (`/health`, `/filtros`) e o roteador `/tarefas` são registrados.
5. Em `/tarefas/:id`, `router.param("id")` converte o parâmetro e exige inteiro > 0.
6. Nos endpoints com corpo, `validarTarefa()` devolve `{ valores, erros }`; erros => `400`.
7. O repositório executa a operação; a rota escolhe o status (`200`, `201`, `204`) ou `404`.
8. Nenhuma rota encontrada => fallback `404`. Erros não tratados => `500` (com log no console).

---

## 3. Modelo de dados

Espelha o tipo `Tarefa` do app:

| Campo        | Tipo                            | Regra na API                                                     |
| ------------ | ------------------------------- | ---------------------------------------------------------------- |
| `id`         | `number`                        | gerado sequencialmente, somente leitura                          |
| `titulo`     | `string`                        | obrigatório, não pode ser vazio                                  |
| `descricao`  | `string`                        | obrigatório (no `PATCH`, opcional)                                |
| `prioridade` | `Alta \| Média \| Baixa`        | aceita `alta`, `media`/`Média`, `baixa` (sem acento e minúsculas) |
| `prazo`      | `string`                        | `DD/MM/AAAA` ou `AAAA-MM-DD` (convertido para `DD/MM/AAAA`)       |
| `imagem`     | `string`                        | padrão `/imagens/tarefa1.png` em criações                         |
| `concluida`  | `boolean`                       | padrão `false` em criações                                       |

Exemplo:

```json
{
  "id": 1,
  "titulo": "Estudar React Native",
  "descricao": "Revisar componentes, props e navegação para a prova.",
  "prioridade": "Alta",
  "prazo": "25/10/2026",
  "imagem": "/imagens/tarefa1.png",
  "concluida": false
}
```

No app, `imagem` é um `require(...)` local; na API é uma URL relativa servida em
`/imagens/...`. Campos desconhecidos no corpo são descartados pelo validador.

---

## 4. Rotas e endpoints

Base URL: `http://localhost:3000`. Corpo e respostas usam `application/json`
(exceção: `DELETE` e arquivos estáticos).

| Método | Rota                        | Descrição                                      | Sucesso | Erros possíveis        |
| ------ | --------------------------- | ---------------------------------------------- | ------- | ---------------------- |
| GET    | `/health`                   | Health check com timestamp ISO                 | 200     | —                      |
| GET    | `/filtros`                  | Nomes dos filtros disponíveis                  | 200     | —                      |
| GET    | `/tarefas`                  | Lista todas (padrão)                           | 200     | —                      |
| GET    | `/tarefas?filtro=Pendentes` | Aplica um filtro                               | 200     | 400 (filtro inválido)  |
| GET    | `/tarefas/:id`              | Busca por id                                   | 200     | 400 (id), 404          |
| POST   | `/tarefas`                  | Cria tarefa                                    | 201     | 400 (corpo/JSON)       |
| PUT    | `/tarefas/:id`              | Substitui todos os campos editáveis            | 200     | 400, 404               |
| PATCH  | `/tarefas/:id`              | Atualização parcial                            | 200     | 400, 404               |
| PATCH  | `/tarefas/:id/concluir`     | Inverte `concluida`                            | 200     | 400 (id), 404          |
| POST   | `/tarefas/:id/alternar-status` | Alias do anterior                           | 200     | 400 (id), 404          |
| DELETE | `/tarefas/:id`              | Remove a tarefa (sem corpo)                    | 204     | 400 (id), 404          |
| GET    | `/imagens/:arquivo`         | Arquivo estático de imagem                     | 200     | 404 (padrão Express)   |
| —      | qualquer outra rota         | Fallback                                       | —       | 404                    |

Filtros aceitos: `Todas`, `Pendentes`, `Concluídas` — sem acento e em qualquer caixa
também funcionam (ex.: `?filtro=concluidas`).

### Detalhes por rota

**`GET /health`**

```json
{ "status": "ok", "agora": "2026-11-28T16:03:50.156Z" }
```

**`GET /filtros`**

```json
["Todas", "Pendentes", "Concluídas"]
```

**`GET /tarefas`** — retorna um array de `Tarefa`. Com `?filtro=Pendentes` retorna
somente `concluida === false`; com `Concluídas`, somente `concluida === true`;
sem filtro (ou `Todas`), retorna todas. Mantém a ordem do repositório.

**`GET /tarefas/:id`** — retorna uma `Tarefa`; `404` se não existir.

**`POST /tarefas`** — exige `titulo`, `descricao`, `prioridade` e `prazo`.
`imagem` e `concluida` têm valores padrão. Retorna a tarefa criada com o novo `id`.

**`PUT /tarefas/:id`** — exige os mesmos campos obrigatórios. Substitui os campos
editáveis; `imagem`/`concluida` voltam aos padrões quando omitidos, e `id` é preservado.
Retorna `404` se a tarefa não existir (a validação do corpo acontece antes da busca).

**`PATCH /tarefas/:id`** — aceita apenas os campos enviados entre `titulo`,
`descricao`, `prioridade`, `prazo`, `imagem` e `concluida`. Corpo vazio ou sem campos
válidos => `400`.

**`PATCH /tarefas/:id/concluir`** e **`POST /tarefas/:id/alternar-status`** —
equivalentes ao `alternarStatus` do app; retornam a tarefa com `concluida` invertido.

**`DELETE /tarefas/:id`** — retorna `204` com corpo vazio; `404` se não existir.

### Respostas de erro

| Situação                                   | Status | Corpo                                                                     |
| ------------------------------------------ | ------ | ------------------------------------------------------------------------- |
| ID não inteiro positivo                    | 400    | `{ "erro": "ID inválido." }`                                              |
| Filtro desconhecido                        | 400    | `{ "erro": "Filtro inválido. Use: Todas, Pendentes, Concluídas." }`        |
| Validação de corpo                         | 400    | `{ "erros": ["...", "..."] }`                                             |
| JSON malformado                            | 400    | `{ "erro": "JSON inválido no corpo da requisição." }`                      |
| PATCH sem campos                           | 400    | `{ "erro": "Informe ao menos um campo: titulo, descricao, prioridade, prazo, imagem ou concluida." }` |
| Tarefa inexistente                         | 404    | `{ "erro": "Tarefa não encontrada." }`                                     |
| Rota inexistente                           | 404    | `{ "erro": "Rota GET /nao-existe não encontrada." }`                        |
| Erro interno não tratado                   | 500    | `{ "erro": "Erro interno do servidor." }`                                  |

---

## 5. Testes realizados (servidor ao vivo)

Comandos executados com `curl.exe`, exibindo código HTTP e corpo:

| # | Cenário                                                       | Resultado |
| - | ------------------------------------------------------------- | --------- |
| 1 | `GET /health`                                                 | 200, `{status:"ok"}` + data/hora |
| 2 | `GET /filtros`                                                | 200, 3 filtros |
| 3 | `GET /tarefas`                                                | 200, 5 tarefas iniciais |
| 4 | `GET /tarefas?filtro=Pendentes`                               | 200, 3 pendentes (ids 1, 3, 4) |
| 5 | `GET /tarefas?filtro=concluidas`                              | 200, 2 concluídas (ids 2, 5) |
| 6 | `GET /tarefas?filtro=Invalido`                                | 400, erro de filtro |
| 7 | `GET /tarefas/1`                                              | 200, tarefa 1 |
| 8 | `GET /tarefas/999`                                            | 404 |
| 9 | `GET /tarefas/abc`                                            | 400, ID inválido |
| 10 | `POST /tarefas` com `prioridade:"media"` e prazo ISO          | 201, id 6, prioridade normalizada para `Média`, prazo `10/12/2026` |
| 11 | `POST /tarefas` com campos inválidos                          | 400, 4 mensagens em `erros` |
| 12 | `POST /tarefas` com JSON quebrado                             | 400, JSON inválido |
| 13 | `PUT /tarefas/6` com todos os campos                          | 200, campos substituídos, `id` preservado |
| 14 | `PUT /tarefas/999`                                            | 404 |
| 15 | `PATCH /tarefas/6` com `{prioridade:"Alta"}`                  | 200, só a prioridade alterada |
| 16 | `PATCH /tarefas/6` com `{}`                                   | 400, "Informe ao menos um campo" |
| 17 | `PATCH /tarefas/999`                                          | 404 |
| 18 | `PATCH /tarefas/6/concluir`                                   | 200, `concluida` invertido para `false` |
| 19 | `POST /tarefas/6/alternar-status`                             | 200, `concluida` invertido para `true` |
| 20 | `DELETE /tarefas/6`                                           | 204, corpo vazio |
| 21 | `DELETE /tarefas/6` repetido                                  | 404 |
| 22 | `GET /imagens/tarefa1.png`                                    | 200, `image/png`, 6428 bytes |
| 23 | `GET /nao-existe`                                             | 404, erro com método e caminho |
| 24 | `GET /health` com `Origin: http://localhost:19006`            | 200, `Access-Control-Allow-Origin: *` |

**Resultado:** todos os comportamentos esperados foram confirmados. O estado foi
restaurado ao final (a tarefa 6 criada durante os testes foi excluída).

Exemplo rápido de teste:

```powershell
Invoke-RestMethod "http://localhost:3000/tarefas?filtro=Pendentes"
Invoke-RestMethod -Method Post "http://localhost:3000/tarefas" -ContentType "application/json" -Body '{"titulo":"Estudar API","descricao":"Node + Express","prioridade":"Alta","prazo":"10/12/2026"}'
Invoke-RestMethod -Method Patch "http://localhost:3000/tarefas/1/concluir"
Invoke-RestMethod -Method Delete "http://localhost:3000/tarefas/1"
```

> Dica: ao usar `curl.exe` no PowerShell 5.1, aspas dentro de `--data-raw` podem ser
> removidas pelo shell. Para corps JSON, grave o JSON em um arquivo e use
> `--data-binary @arquivo.json` (foi o que garantiu os testes acima).

---

## 6. Integração com o app Expo

Troque o repositório local por chamadas HTTP. No dispositivo/emulador, use o IP da
máquina na rede em vez de `localhost` (ex.: `http://192.168.1.10:3000`).

```ts
const API_URL = "http://192.168.1.10:3000";

export async function listarTarefas(filtro = "Todas"): Promise<Tarefa[]> {
  const resposta = await fetch(`${API_URL}/tarefas?filtro=${encodeURIComponent(filtro)}`);
  if (!resposta.ok) throw new Error("Falha ao carregar tarefas");
  return resposta.json();
}

export async function alternarStatus(id: number): Promise<Tarefa> {
  const resposta = await fetch(`${API_URL}/tarefas/${id}/concluir`, { method: "PATCH" });
  if (!resposta.ok) throw new Error("Falha ao atualizar tarefa");
  return resposta.json();
}

// Exibindo a imagem vinda da API:
<Image source={{ uri: `${API_URL}${tarefa.imagem}` }} />;
```

O CORS já está habilitado, portanto não é necessária configuração extra no Metro.

---

## 7. Limitações e evoluções possíveis

- **Persistência**: o singleton em memória é volátil; reiniciar o processo descarta
  alterações. Para produção, trocar o repositório por banco de dados (implementando
  os mesmos métodos) sem alterar as rotas.
- **Autenticação**: não há auth; qualquer cliente pode alterar/apagar tarefas.
- **Concorrência**: o ID sequencial e o estado em memória não são seguros entre
  múltiplas instâncias do processo.
- **Imagens**: apenas arquivos estáticos locais; não há upload nem validação de URL.
- **Seed de imagem na criação**: o padrão `/imagens/tarefa1.png` é fixo, independente
  do título ou prioridade.
