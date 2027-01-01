# Mapa da Grade Curricular - Ciência da Computação (UFF)

Interface web interativa para visulizar a matriz curricular obrigatória do curso de Ciência da Computação da Universidade Federal Fluminense (UFF) (Currículo 31.02.003, versão de 2025), acompanhando progresso, pré-requisitos, co-requisitos e dependências entre disciplinas.

Obs: Esta versão leva em consideração **apenas** disciplinas obrigatórias.

## Funcionalidades

- Fluxograma por períodos (1º ao 8º): organização em colunas com as 43 disciplinas.
- Acompanhamento de progresso: barra de progresso dinâmica com contagem de disciplinas e carga horária concluída.
- Estados das disciplinas: cada matéria é classificada como "Concluída", "Disponível" ou "Bloqueada".
- Destaque de dependências no hover: ao passar o mouse sobre um card, os pré-requisitos são destacados.
- Painel Lateral de detalhes: exibe ementa básica de relações.
- Persistência local: o progresso fica salvo no navgador via 'localStorage'.

## Tecnologias
- HTML5
- CSS3 (variáveis CSS, Flexbox)
- JavaScript (ES6+, 'fetch', 'localStorage')
- JSON ('grade.json')
## Como rodar localmente
Como o projeto carrega os dados via 'fetch("grade.json")', é necessário abrir por um servidor local:

'''bash
# Usando Python
python -m http.server 8000
