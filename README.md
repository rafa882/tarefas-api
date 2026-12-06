# API de Tarefas (Node.js + Express)

API REST para o app de tarefas (Expo / React Native). Os campos seguem exatamente o tipo `Tarefa` de `tarefas-app/src/types/Tarefa.ts`:

| Campo        | Tipo                        | Observação                                    |
| ------------ | --------------------------- | --------------------------------------------- |
| `id`         | `number`                    | gerado automaticamente                        |
| `titulo`     | `string`                    | obrigatório                                   |
| `descricao`  | `string`                    | obrigatório                                   |
| `prioridade` | `"Alta" \| "Média" \| "Baixa"` | obrigatório (aceita `media` sem acento)   |
| `prazo`      | `string`                    | obrigatório (`DD/MM/AAAA` ou `AAAA-MM-DD`)    |
| `imagem`     | `string`                    | URL/caminho; padrão `/imagens/tarefa1.png`    |
| `concluida`  | `boolean`                   | padrão `false`                                |

> No app, `imagem` é um `require(...)` local. Na API, ela vira uma URL pública servida em `/imagens/...`.

## Rodar

```powershell
cd "C:\Users\rafa_\OneDrive\Área de Trabalho\tarefas-api"
npm install
npm start          # produção
npm run dev        # recarrega ao editar (nodemon)
```

Servidor padrão: `http://localhost:3000`. Para mudar, crie um `.env` com `PORT=3001` (veja `.env.example`).

Os dados são persistidos no **MongoDB** (`MONGODB_URI` do `.env`). Na primeira execução, a coleção é populada com as 5 tarefas do app se estiver vazia.

### Verificar os dados no banco

```powershell
# conexão + coleções + contagem
node -e "require('dotenv').config();const m=require('mongoose');m.connect(process.env.MONGODB_URI).then(async()=>{const db=m.connection.db;console.log('DB:',m.connection.name);for(const c of await db.listCollections().toArray())console.log(c.name,await db.collection(c.name).countDocuments(),'docs');await m.disconnect()})"

# com mongosh / MongoDB Compass
mongosh "mongodb://127.0.0.1:27017/tarefas" --eval "db.tarefas.find().pretty()"
```

Se as tarefas continuarem lá depois de reiniciar o servidor, a persistência está funcionando.

## Endpoints

| Método   | Rota                          | Descrição                                      |
| -------- | ----------------------------- | ---------------------------------------------- |
| `GET`    | `/health`                     | verificação de saúde                            |
| `GET`    | `/filtros`                    | `["Todas","Pendentes","Concluídas"]`            |
| `GET`    | `/tarefas`                    | lista todas (mesmo formato do `listar()` do app)|
| `GET`    | `/tarefas?filtro=Pendentes`   | aplica uma das estratégias de filtro            |
| `GET`    | `/tarefas/:id`                | busca por id                                    |
| `POST`   | `/tarefas`                    | cria tarefa (201)                               |
| `PUT`    | `/tarefas/:id`                | substitui todos os campos editáveis             |
| `PATCH`  | `/tarefas/:id`                | atualização parcial                             |
| `PATCH`  | `/tarefas/:id/concluir`       | alterna `concluida` (`alternarStatus`)          |
| `POST`   | `/tarefas/:id/alternar-status`| alias do anterior                               |
| `DELETE` | `/tarefas/:id`                | remove (204)                                    |
| `GET`    | `/imagens/tarefa1.png`        | arquivos estáticos de imagem                    |

Filtros aceitos: `Todas`, `Pendentes`, `Concluídas` (sem acento também funciona).

## Exemplos

```powershell
# Listar pendentes
Invoke-RestMethod "http://localhost:3000/tarefas?filtro=Pendentes"

# Buscar uma tarefa
Invoke-RestMethod "http://localhost:3000/tarefas/1"

# Criar
Invoke-RestMethod -Method Post "http://localhost:3000/tarefas" -ContentType "application/json" -Body @'
{"titulo":"Estudar API","descricao":"Node + Express","prioridade":"Alta","prazo":"10/12/2026"}
'@

# Alternar status
Invoke-RestMethod -Method Patch "http://localhost:3000/tarefas/1/concluir"

# Atualizar parcialmente
Invoke-RestMethod -Method Patch "http://localhost:3000/tarefas/1" -ContentType "application/json" -Body '{"prioridade":"Baixa"}'

# Excluir
Invoke-RestMethod -Method Delete "http://localhost:3000/tarefas/1"
```

Erros de validação retornam `400` com `{ "erros": [...] }`; inexistência retorna `404` com `{ "erro": "Tarefa não encontrada." }`.

## Como ligar ao app Expo

Substitua o `TarefaRepository` por um serviço HTTP. No dispositivo/emulador, troque `localhost` pelo IP da máquina na rede (ex.: `http://192.168.1.10:3000`).

```ts
const API_URL = "http://192.168.1.10:3000";

export async function listarTarefas(): Promise<Tarefa[]> {
  const resposta = await fetch(`${API_URL}/tarefas`);
  if (!resposta.ok) throw new Error("Falha ao carregar tarefas");
  return resposta.json();
}

export async function alternarStatus(id: number): Promise<Tarefa> {
  const resposta = await fetch(`${API_URL}/tarefas/${id}/concluir`, { method: "PATCH" });
  if (!resposta.ok) throw new Error("Falha ao atualizar tarefa");
  return resposta.json();
}

// Para exibir a imagem vinda da API:
<Image source={{ uri: `${API_URL}${tarefa.imagem}` }} />
```

