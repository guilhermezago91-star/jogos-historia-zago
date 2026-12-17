# AGENTS.md — instruções gerais do repositório

Para Codex e demais agentes que atuem neste repositório. Leia também [CLAUDE.md](CLAUDE.md) e as instruções locais do projeto.

## Protocolo permanente dos projetos históricos

Antes de trabalhar em Nikos, Piratininga ou Rio 1808, leia [PROTOCOLO-DESENVOLVIMENTO.md](PROTOCOLO-DESENVOLVIMENTO.md). Regras essenciais: preservar conteúdo e versões estáveis; comparar paridade com o original; respeitar cronologia e mapa aprovado; limitar alterações ao escopo; reutilizar sistemas; testar regressões; adiar otimizações para a fase acordada; documentar e enviar somente com autorização. As regras específicas de cada jogo continuam valendo.

**Modelagem 3D com Blender (diretriz permanente).** Antes de produzir um modelo 3D: verifique se já existe asset adequado, consulte `Memoria-Central/13-IA/13-Biblioteca-de-Skills.md`, escolha a skill (Ozan `blender-lpm-skill` para arquitetura e objetos modulares; Arthur Pedro Object Bundle para vegetação, casas e artesanato; Arjun988 para personagens e animação, ainda não validada; instaladas em `C:\Users\guilh\.agents\skills`), produza via Blender MCP, priorize referência histórica e geometria enxuta, apresente para aprovação, exporte GLB e valide no Three.js antes de integrar, e registre na Memória Central. Primitivas simples seguem válidas quando bastam. Não substitua assets existentes nem amplie o escopo sem autorização. Detalhes na seção "Modelagem 3D com Blender" do [PROTOCOLO-DESENVOLVIMENTO.md](PROTOCOLO-DESENVOLVIMENTO.md).

Trabalhe somente no jogo e na tarefa autorizados. Confira a revisão remota e preserve o trabalho de outras conversas. Push e publicação exigem autorização expressa; nunca use force push. Para Nikos 2.0, consulte também [AGENTS.md local](jogos/nikos-2/AGENTS.md) e a arquitetura da versão ativa.
