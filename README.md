# Controle VIP — Betas & Similar

Site estático (GitHub Pages) para controlar a entrega do VIP de 30 dias.

- Abas **Betas** e **Similar**, com nome, ID do Discord, e-mail e plataformas de cada membro.
- **Copiar** copia o `<@id>` ou o e-mail. **Copiar menções** copia o `<@id>` de todos os que estão na tela.
- **Marcar entregue** registra agora; o botão de calendário (ou tocar na data do card) registra ou corrige outro dia.
- **Não trabalhou** registra a falta do ciclo. Com 2 faltas seguidas, ou 60 dias sem VIP, o painel sugere retirar da equipe.
- **Copiar relatório** copia todos os membros da aba, separados por plataforma.
- A aba **Histórico** mostra quem alterou o quê, tem busca e permite reverter.
- A aba **Equipe** mostra os cargos (GM, ADM, Gerente, Supervisor, Moderador). O GM define o que cada cargo pode fazer.
  As permissões controlam a interface; quem tem uma senha válida consegue abrir o arquivo criptografado.
- O fundo muda conforme a hora do dia; dá para fixar um em Configurações.
- O GitHub Actions guarda um backup criptografado a cada 12 horas na branch `backups`: os dos últimos 3 dias e
  um por mês dos últimos 2 meses. A restauração fica em Histórico → **Backups**.
- A agenda do topo mostra quem vence em cada um dos próximos 30 dias; toque no dia para filtrar.
- Dá para instalar no celular: menu do navegador → **Adicionar à tela inicial**.
- Os dados ficam em `data.enc.json`, **criptografados** (AES-GCM + PBKDF2). Sem uma senha válida ninguém lê.
- O login pede usuário (o nome que aparece na Equipe) e senha.
- Várias senhas (uma por pessoa) abrem o mesmo painel: aba **Equipe**.
- Edições salvam na hora no navegador; **Salvar** grava no repositório
  (precisa de um fine-grained token com *Contents: Read and write* só neste repo).

## Ferramentas

- `VIP_PW="senha" node tools/encrypt.mjs dados.json > data.enc.json`: gera o arquivo criptografado a partir de um JSON.
- `node tools/recuperar-senha.mjs`: cria uma senha principal nova usando outra senha cadastrada. Os membros não mudam.
