<p align="center"><img src="assets/banner.png" alt="CR-Lock" width="720"></p>

# CR-Lock

Extensão do Firefox que trava a Crunchyroll na maior resolução (ou na que você escolher no ícone), sem o player ficar caindo de qualidade.

Ela intercepta o manifesto do vídeo (DASH `.mpd` / HLS `.m3u8`) e deixa só a melhor resolução de vídeo. Áudio, legendas e DRM ficam intactos.

## Estrutura

- `extension/`: código da extensão (é isso que vai para a Mozilla)
- `.github/workflows/assinar.yml`: assina automaticamente e cria uma Release com o `.xpi`

## Configuração (uma vez só)

1. Em https://addons.mozilla.org/developers/addon/api/key/ gere as chaves de API.
2. Neste repositório: **Settings → Secrets and variables → Actions → New repository secret**
   - `AMO_JWT_ISSUER` = JWT issuer
   - `AMO_JWT_SECRET` = JWT secret

## Para lançar uma versão nova

1. Altere o que precisar em `extension/`.
2. **Aumente o `version`** em `extension/manifest.json` (ex.: `1.0.0` → `1.0.1`).
3. Dê push na `main`.
4. Quando o Action terminar, baixe o `.xpi` em **Releases** e abra no Firefox.

Se der push sem mudar a versão, o Action só avisa e não assina (a Mozilla não aceita versão repetida).
Para rodar na mão: aba **Actions → Assinar extensão → Run workflow**.

## Download (sempre a versão mais recente)

https://github.com/oenningxp/CR-Lock/releases/latest/download/CR-Lock.xpi

## Atualização automática

O Firefox procura versão nova sozinho (mais ou menos uma vez por dia) em
`releases/latest/download/updates.json`. No ícone da extensão também tem o botão
**Verificar atualização**, que busca na hora e já aplica.

Por isso o repositório precisa continuar **público**.

## Debug

F12 na página do episódio → Console → linhas que começam com `[CR-Lock]`.
