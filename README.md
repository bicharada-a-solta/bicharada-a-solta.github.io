# Bicharada à Solta

Desenha um bicho, dá-lhe vida e não deixes que o apanhem.

Um desenha uma forma simples, o outro transforma-a num bicho. O jogo recebe uma fotografia do desenho, limpa o papel sem mexer no traço, deixa-te pintá-lo e põe-no a viver no aquário ou na selva. Quem for apanhado só sai com um desenho novo.

## Como está feito

HTML, CSS e JavaScript sem dependências nem passo de compilação. Basta servir a pasta: `python3 -m http.server`.

- `tracar.js`: passa a fotografia a traço
- `peixe.js`: pinta cada bicho
- `mundo.js`: palavras e cenários de cada mundo
- `mar.js`: o jogo
- `oficina.js`: fotografar, limpar e pintar
- `peixes.json`: os desenhos incluídos

Os desenhos que juntares e as vitórias ficam guardados no teu navegador. As fotografias não são enviadas para lado nenhum.

A letra é a Grandstander, com licença SIL Open Font License (`letra/LICENSE.txt`).
