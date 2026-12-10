# Auditoria de modelos 3D (.glb) — Cardápio Petry 3D

## Modelos disponíveis em `assets/models/`

| Arquivo | Tamanho | Uso |
|---|---|---|
| `prato.glb` | 1,15 MB | Genérico — **fallback limpo** para pratos sem modelo de comida específico |
| `ham__cheese_sandwich.glb` | 7,27 MB | X-Bacon (lanche) |
| `extra_chocolate_marshmallow_cupcake.glb` | 15,18 MB | Pudim de Leite / sobremesas |
| `cheese_board.glb` | 8,13 MB | Hero do cardápio público (comida real: tábua de queijos) |
| `steak_sandwich_scaniverse_lidar.glb` | 15,58 MB | Sem uso mapeado (não há prato correspondente no cardápio padrão) |
| `94896da583dd41d99a8c25558bb3ae98.glb` | 6,93 MB | Conteúdo não identificado — não mapeado por segurança |

Todos os modelos acima de `prato.glb` excedem 5 MB; por isso `prato.glb` (1,15 MB) continua como **fallback limpo** sempre que não exista um modelo de comida correspondente. O viewer 3D (`assets/js/viewer.js`) já cai para `assets/models/prato.glb` quando não há modelo definido, e pratos sem 3D usam `has3d:false`.

## Mapeamento em `PRATOS_PADRAO` (`assets/js/core.js`)

| # | Prato | Categoria | glb | Status |
|---|---|---|---|---|
| 1 | Moqueca de Peixe | destaque | `assets/models/prato.glb` | fallback — sem modelo de peixe disponível |
| 2 | Pizza Margherita | destaque | `assets/models/prato.glb` | fallback — sem modelo de pizza disponível |
| 3 | Feijoada Completa | prato | `assets/models/prato.glb` | fallback |
| 4 | Strogonoff de Frango | prato | `assets/models/prato.glb` | fallback |
| 5 | X-Bacon | lanche | `ham__cheese_sandwich.glb` | ✓ modelo de comida real |
| 6 | Pizza Calabresa | pizza | `assets/models/prato.glb` | fallback — sem modelo de pizza disponível |
| 7 | Pudim de Leite | sobremesa | `extra_chocolate_marshmallow_cupcake.glb` | ✓ modelo de comida real (sobremesa) |
| 8 | Refrigerante Lata | bebida | — | `has3d:false` — sem 3D (bebida em lata) |

Não há referências a controle de videogame (PlayStation/Xbox) no código; o único placeholder não-específico era o `prato.glb` do Hero.

## Hero (`index.html`)

O `<model-viewer id="hero-model">` do Hero agora carrega `assets/models/cheese_board.glb` (comida real), substituindo o genérico `prato.glb`.

## Pratos que ainda precisam de um `.glb` correspondente

1. **Moqueca de Peixe** — necessário: modelo de peixe/moqueca
2. **Pizza Margherita** — necessário: modelo de pizza
3. **Feijoada Completa** — necessário: modelo de feijoada/prato quente
4. **Strogonoff de Frango** — necessário: modelo de strogonoff/prato quente
5. **Pizza Calabresa** — necessário: modelo de pizza

Enquanto não existirem esses modelos, eles exibem o fallback limpo `prato.glb` e continuam funcionando normalmente no viewer 3D. O mesmo vale para os cardápios dos nichos `?r=burger` e `?r=sushi`, que reutilizam os modelos disponíveis e caem em `prato.glb` quando não há correspondência.
