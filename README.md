# Monitor Studio

[![License: MIT](https://img.shields.io/badge/license-MIT-6366f1?style=flat-square)](./LICENSE)

Aplicação web para ampliar a nitidez de imagens e ajustar o enquadramento na resolução nativa do monitor sem esticar ou perder qualidade. Todo o processamento roda localmente no navegador via Web Workers, sem envio de arquivos para servidores.

**Acesso online:** https://fox0-dev.github.io/monitor-studio/

## Como rodar no computador sem internet

Não é necessário instalar dependências nem usar linha de comando:

- **Pelo navegador:** abra o link acima, clique em **Usar no PC / Offline** no topo e escolha **Instalar Aplicativo**.
- **Por arquivo .ZIP:** [baixe o .ZIP aqui](https://github.com/fox0-dev/monitor-studio/archive/refs/heads/main.zip), extraia a pasta no computador e abra o arquivo `abrir.bat` (ou `index.html`).

## Funcionalidades

- Detecção automática da resolução física e proporção real da tela (Full HD, 2K, 4K, 16:10, Ultrawide 21:9, 32:9 e Vertical).
- Redimensionamento progressivo em múltiplas etapas combinado com filtro Unsharp Mask e redução de artefatos de compressão JPG.
- Modos de preenchimento com ajuste livre de corte pelo mouse/toque, fundo desfocado, borda preta ou escala direta.
- Exportação sem perda em PNG, WebP 100% e JPEG 100%.

## Licença

Distribuído sob a licença [MIT](./LICENSE).
