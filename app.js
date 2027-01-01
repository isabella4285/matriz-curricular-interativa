let dadosGrade = null;
// Guarda os códigos das disciplinas já marcadas (salvo no navegador)
const CHAVE_STORAGE = "grade_uff_concluidas";
let concluidas = new Set(JSON.parse(localStorage.getItem(CHAVE_STORAGE) || "[]"));

// Elementos da tela
const container = document.getElementById("grade-container");
const drawer = document.getElementById("drawer");
const drawerConteudo = document.getElementById("drawer-conteudo");

// 1. Carrega o JSON e inicia tudo
async function iniciar() {
  const resposta = await fetch("grade.json");
  dadosGrade = await resposta.json();

  document.getElementById("curso-titulo").textContent = dadosGrade.curso;
  document.getElementById("curso-subtitulo").textContent =
    `${dadosGrade.instituicao} • Currículo ${dadosGrade.curriculo}`;

  renderizar();
}

// 2. Regra de negócio: descobre o status real de cada matéria
function getStatus(disc) {
  if (concluidas.has(disc.codigo)) return "concluida";

  // Checa pré-requisitos diretos
  const prereqsOk = disc.prerequisitos.every((cod) => concluidas.has(cod));

  // Checa pré-requisito especial de períodos completos (ex: TCC00351)
  const periodosReq = disc.prerequisitosPeriodosCompletos || [];
  const periodosOk = periodosReq.every((numPeriodo) =>
    dadosGrade.disciplinas
      .filter((d) => d.periodo === numPeriodo)
      .every((d) => concluidas.has(d.codigo))
  );

  return prereqsOk && periodosOk ? "disponivel" : "bloqueada";
}

// Encontra quais matérias dependem de um dado código
function getDependentes(codigo) {
  return dadosGrade.disciplinas.filter(
    (d) => d.prerequisitos.includes(codigo) || d.corequisitos.includes(codigo)
  );
}

// 3. Atualiza barra de progresso
function atualizarProgresso() {
  const total = dadosGrade.disciplinas.length;
  const feitas = concluidas.size;
  const pct = total ? Math.round((feitas / total) * 100) : 0;

  const chFeita = dadosGrade.disciplinas
    .filter((d) => concluidas.has(d.codigo))
    .reduce((soma, d) => soma + d.cargaHoraria, 0);

  document.getElementById("progresso-label").textContent =
    `${feitas} / ${total} disciplinas • ${chFeita}h`;
  document.getElementById("progresso-pct").textContent = `${pct}%`;
  document.getElementById("barra-fill").style.width = `${pct}%`;
  document.getElementById("barra-aria").setAttribute("aria-valuenow", pct);
}

// 4. Desenha as colunas e os cards
function renderizar() {
  container.innerHTML = "";
  const totalPeriodos = dadosGrade.tempoIntegralizacao.previsto;

  for (let p = 1; p <= totalPeriodos; p++) {
    const coluna = document.createElement("section");
    coluna.className = "coluna-periodo";

    //const titulo = document.createElement("h2");
    //titulo.className = "coluna-titulo";
    //titulo.textContent = `${p}º Período`;
    //coluna.appendChild(titulo);
    
    const materias = dadosGrade.disciplinas.filter((d) => d.periodo === p);
    const todasFeitas = materias.length > 0 && materias.every((d) => concluidas.has(d.codigo));

    const headerColuna = document.createElement("div");
    headerColuna.className = "coluna-header";
    const titulo = document.createElement("h2");
    titulo.className = "coluna-titulo";
    titulo.textContent = `${p}º Período`;

    const btnPeriodo = document.createElement("button");
    btnPeriodo.type = "button";
    btnPeriodo.className = "btn-periodo";
    btnPeriodo.textContent = todasFeitas ? "Desmarcar" : "Concluir tudo";
    btnPeriodo.addEventListener("click", () => alternarPeriodo(p));

    headerColuna.appendChild(titulo);
    headerColuna.appendChild(btnPeriodo);
    coluna.appendChild(headerColuna);


    materias.forEach((disc) => {
      const status = getStatus(disc);
      const icone = status === "concluida" ? "✓" : status === "disponivel" ? "○" : "🔒";

      const card = document.createElement("button");
      card.type = "button";
      card.className = `card ${status}`;
      card.dataset.codigo = disc.codigo;
      card.innerHTML = `
        <div class="card-topo">
          <span>${disc.codigo}</span>
          <span>${icone}</span>
        </div>
        <div class="card-nome">${disc.nome}</div>
        <div class="card-meta">${disc.cargaHoraria}h</div>
      `;

      // Hover: destaca pré-requisitos e dependentes
      card.addEventListener("mouseenter", () => destacarRelacoes(disc));
      card.addEventListener("mouseleave", limparDestaques);

      // Clique: abre o painel lateral com detalhes
      card.addEventListener("click", () => abrirDrawer(disc));

      coluna.appendChild(card);
    });

    container.appendChild(coluna);
  }

  atualizarProgresso();
}

// Destaque visual ao passar o mouse
function destacarRelacoes(disc) {
  const todosCards = document.querySelectorAll(".card");
  const prereqs = new Set([...disc.prerequisitos, ...disc.corequisitos]);
  const dependentes = new Set(getDependentes(disc.codigo).map((d) => d.codigo));

  todosCards.forEach((el) => {
    const cod = el.dataset.codigo;
    if (cod === disc.codigo) return;
    if (prereqs.has(cod)) el.classList.add("destaque-prereq");
    else if (dependentes.has(cod)) el.classList.add("destaque-dep");
    else el.classList.add("esmaecido");
  });
}

function limparDestaques() {
  document.querySelectorAll(".card").forEach((el) => {
    el.classList.remove("destaque-prereq", "destaque-dep", "esmaecido");
  });
}

// 5. Painel lateral de detalhes
function abrirDrawer(disc) {
  const status = getStatus(disc);
  const nomePorCodigo = (cod) => {
    const m = dadosGrade.disciplinas.find((d) => d.codigo === cod);
    return m ? `${m.codigo} — ${m.nome}` : cod;
  };

  const listaPrereqs = disc.prerequisitos.length
    ? disc.prerequisitos.map((c) => `<li>${concluidas.has(c) ? "✓" : "○"} ${nomePorCodigo(c)}</li>`).join("")
    : "<li>Nenhum</li>";

  const listaCoreqs = disc.corequisitos.length
    ? `<div class="drawer-secao">
         <h3>Co-requisitos</h3>
         <ul class="drawer-lista">${disc.corequisitos.map((c) => `<li>⇄ ${nomePorCodigo(c)}</li>`).join("")}</ul>
       </div>`
    : "";

  const deps = getDependentes(disc.codigo);
  const listaDeps = deps.length
    ? deps.map((d) => `<li>→ ${d.codigo} — ${d.nome}</li>`).join("")
    : "<li>Nenhuma disciplina depende desta</li>";

  const avisoPeriodos = disc.prerequisitosPeriodosCompletos?.length
    ? `<p class="subtitulo" style="margin-top:0.5rem;">Exige também: ${disc.prerequisitosPeriodosCompletos.join("º, ")}º períodos completos.</p>`
    : "";

  drawerConteudo.innerHTML = `
    <span class="badge ${status}">${status.toUpperCase()}</span>
    <h2>${disc.nome}</h2>
    <p class="subtitulo">${disc.codigo} • ${disc.periodo}º período • ${disc.cargaHoraria}h</p>
    ${avisoPeriodos}

    <div class="drawer-secao">
      <h3>Pré-requisitos</h3>
      <ul class="drawer-lista">${listaPrereqs}</ul>
    </div>
    ${listaCoreqs}
    <div class="drawer-secao">
      <h3>O que ela destrava</h3>
      <ul class="drawer-lista">${listaDeps}</ul>
    </div>

    <button id="btn-toggle-status" class="btn-primario" ${status === "bloqueada" ? "disabled" : ""}>
      ${status === "concluida" ? "Desmarcar como concluída" : status === "disponivel" ? "Marcar como concluída" : "Complete os pré-requisitos primeiro"}
    </button>
  `;

  document.getElementById("btn-toggle-status").addEventListener("click", () => {
    alternarConclusao(disc.codigo);
    abrirDrawer(disc); // Atualiza o próprio painel
  });

  drawer.classList.add("aberto");
  drawer.setAttribute("aria-hidden", "false");
}

function alternarConclusao(codigo) {
  if (concluidas.has(codigo)) concluidas.delete(codigo);
  else concluidas.add(codigo);

  localStorage.setItem(CHAVE_STORAGE, JSON.stringify([...concluidas]));
  renderizar();
}

function alternarPeriodo(numPeriodo) {
    const materias = dadosGrade.disciplinas.filter((d) => d.periodo === numPeriodo);
    const todasFeitas = materias.length > 0 && materias.every((d) => concluidas.has(d.codigo));

    if (todasFeitas) {
        materias.forEach((d) => concluidas.delete(d.codigo));
    } else {
        materias.forEach((d) => concluidas.add(d.codigo));
    }
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify([...concluidas]));
    renderizar();
}

// Fechar drawer e resetar
document.getElementById("btn-fechar-drawer").addEventListener("click", () => {
  drawer.classList.remove("aberto");
  drawer.setAttribute("aria-hidden", "true");
});

document.getElementById("btn-resetar").addEventListener("click", () => {
  concluidas.clear();
  localStorage.removeItem(CHAVE_STORAGE);
  renderizar();
});

iniciar();