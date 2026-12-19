# Gerador de perfil da Stella

Site estático (HTML, CSS e JS, sem build) para montar o cartão do `*perfil` e baixar o
arquivo `.stella`. O formato está em `../docs/perfil-layout.md`.

## Atualizar

`lib/draw.js`, `lib/layout.js` e `assets/` são gerados a partir do bot. Depois de mudar
o desenho ou o layout no bot, rode na pasta do bot:

```
npm run gerador
```

Assim a prévia do site continua igual à imagem do bot.

## Testar localmente

```
node scripts/serve-gerador.mjs
```

e abra http://localhost:5178.

## Publicar no GitHub Pages

Publique o conteúdo desta pasta (com o `.nojekyll`) na raiz de um repositório, ou numa
pasta `docs/`, e ative o Pages em Settings → Pages. Depois coloque o endereço no `.env`
do bot como `PROFILE_GENERATOR_URL`, para ele aparecer no `*perfil layout`.
