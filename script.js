const CHAVE = "volumefit_dados_v1";

function dadosIniciais() {
  return { atual: [], historico: [] };
}

function carregarDados() {
  try {
    const salvo = localStorage.getItem(CHAVE);
    if (!salvo) return dadosIniciais();

    const dados = JSON.parse(salvo);

    if (!Array.isArray(dados.atual) || !Array.isArray(dados.historico)) {
      return dadosIniciais();
    }

    return dados;
  } catch {
    return dadosIniciais();
  }
}

let dados = carregarDados();

function salvarDados() {
  try {
    localStorage.setItem(CHAVE, JSON.stringify(dados));
    salvarDadosNaNuvem();
  } catch {
    alert("Não foi possível salvar os dados no navegador.");
  }
}

function volumeDo(item) {
  if (Array.isArray(item.listaSeries)) {
    return item.listaSeries.reduce(
      (total, serie) => total + serie.carga * serie.repeticoes,
      0
    );
  }
  return item.carga * item.series * item.repeticoes;
}

function numeroSeries(item) {
  return Array.isArray(item.listaSeries) ? item.listaSeries.length : item.series;
}

function formatarNumero(valor) {
  return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 }).format(valor);
}

function elemento(tag, classe, texto) {
  const el = document.createElement(tag);
  if (classe) el.className = classe;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function criarBotao(texto, classe, acao) {
  const botao = elemento("button", classe, texto);
  botao.type = "button";
  botao.addEventListener("click", acao);
  return botao;
}

function adicionarSerie(carga = "", repeticoes = 12) {
  const lista = document.getElementById("listaSeries");
  if (!lista) return;
  const linha = elemento("div", "campos");

  const numero = lista.children.length + 1;
  const grupoCarga = elemento("div");
  const grupoReps = elemento("div");
  const grupoAcao = elemento("div");

  const labelCarga = elemento("label", "", `Série ${numero} — carga (kg)`);
  const inputCarga = elemento("input");
  inputCarga.type = "number";
  inputCarga.min = "0";
  inputCarga.max = "2000";
  inputCarga.step = "0.5";
  inputCarga.required = true;
  inputCarga.value = carga;
  inputCarga.className = "carga-serie";
  inputCarga.placeholder = "Ex.: 40";

  const labelReps = elemento("label", "", "Repetições");
  const inputReps = elemento("input");
  inputReps.type = "number";
  inputReps.min = "1";
  inputReps.max = "1000";
  inputReps.step = "1";
  inputReps.required = true;
  inputReps.value = repeticoes;
  inputReps.className = "reps-serie";

  const labelAcao = elemento("label", "", "Ação");
  const remover = criarBotao("Remover", "botao-excluir", () => {
    if (lista.children.length <= 1) {
      alert("O exercício precisa ter pelo menos uma série.");
      return;
    }
    linha.remove();
    renumerarSeries();
  });

  grupoCarga.append(labelCarga, inputCarga);
  grupoReps.append(labelReps, inputReps);
  grupoAcao.append(labelAcao, remover);

  linha.append(grupoCarga, grupoReps, grupoAcao);
  lista.append(linha);
}

function renumerarSeries() {
  const lista = document.getElementById("listaSeries");
  if (!lista) return;

  Array.from(lista.children).forEach((linha, indice) => {
    const label = linha.querySelector("label");
    if (label) {
      label.textContent = `Série ${indice + 1} — carga (kg)`;
    }
  });
}

const btnAddSerie = document.getElementById("adicionarSerie");
if (btnAddSerie) {
  btnAddSerie.addEventListener("click", () => adicionarSerie());
}

const formTreino = document.getElementById("formTreino");
if (formTreino) {
  formTreino.addEventListener("submit", function(evento) {
    evento.preventDefault();

    const listaSeries = Array.from(
      document.querySelectorAll("#listaSeries .campos")
    ).map(linha => ({
      carga: Number(linha.querySelector(".carga-serie").value),
      repeticoes: Number(linha.querySelector(".reps-serie").value)
    }));

    if (!listaSeries.length) {
      alert("Adicione pelo menos uma série.");
      return;
    }

    const item = {
      id: crypto.randomUUID(),
      musculo: document.getElementById("musculo").value,
      exercicio: document.getElementById("exercicio").value.trim(),
      listaSeries
    };

    if (!item.musculo || !item.exercicio) {
      alert("Preencha o músculo e o exercício.");
      return;
    }

    dados.atual.push(item);
    salvarDados();
    renderizar();

    document.getElementById("exercicio").value = "";
    document.getElementById("listaSeries").replaceChildren();
    adicionarSerie("", 12);
    document.getElementById("exercicio").focus();
  });
}

function removerExercicio(id) {
  dados.atual = dados.atual.filter(item => item.id !== id);
  salvarDados();
  renderizar();
}

function finalizarTreino() {
  if (!dados.atual.length) {
    alert("Adicione pelo menos um exercício antes de finalizar.");
    return;
  }

  dados.historico.push({
    id: crypto.randomUUID(),
    data: new Date().toISOString(),
    itens: dados.atual.map(item => ({ ...item }))
  });

  dados.atual = [];
  salvarDados();
  renderizar();

  alert("Treino finalizado e salvo no histórico!");
}

const btnFinalizar = document.getElementById("finalizarTreino");
if (btnFinalizar) {
  btnFinalizar.addEventListener("click", finalizarTreino);
}

function calcularResumo(itens) {
  return itens.reduce((total, item) => ({
    volume: total.volume + volumeDo(item),
    series: total.series + numeroSeries(item)
  }), { volume: 0, series: 0 });
}

function renderizarResumo() {
  const elVol = document.getElementById("volumeTotal");
  const elSer = document.getElementById("totalSeries");
  const elEx = document.getElementById("totalExercicios");
  if (!elVol || !elSer || !elEx) return;

  const resumo = calcularResumo(dados.atual);
  elVol.textContent = `${formatarNumero(resumo.volume)} kg`;
  elSer.textContent = resumo.series;
  elEx.textContent = dados.atual.length;
}

function renderizarLista() {
  const lista = document.getElementById("listaTreino");
  if (!lista) return;
  lista.replaceChildren();

  if (!dados.atual.length) {
    lista.className = "lista-vazia";
    lista.textContent = "Adicione exercícios para começar sua sessão.";
    return;
  }

  lista.className = "";

  dados.atual.forEach(item => {
    const cartao = elemento("article", "item-treino");
    const info = elemento("div");

    info.append(
      elemento("h3", "", item.exercicio),
      elemento("p", "", item.musculo)
    );

    const series = Array.isArray(item.listaSeries) ? item.listaSeries : [];
    series.forEach((serie, indice) => {
      info.append(elemento("p", "", `Série ${indice + 1}: ${formatarNumero(serie.carga)} kg × ${serie.repeticoes} reps`));
    });

    info.append(elemento("p", "destaque", `Volume: ${formatarNumero(volumeDo(item))} kg`));

    const acoes = elemento("div", "acoes-item");
    const btnEditar = criarBotao("Editar", "botao-editar", () => editarExercicio(item.id));
    const btnExcluir = criarBotao("Excluir", "botao-excluir", () => removerExercicio(item.id));
    
    acoes.append(btnEditar, btnExcluir);
    cartao.append(info, acoes);
    lista.append(cartao);
  });
}

function renderizarMusculos() {
  const area = document.getElementById("volumeMuscular");
  if (!area) return;
  area.replaceChildren();

  const grupos = {};
  dados.atual.forEach(item => {
    if (!grupos[item.musculo]) {
      grupos[item.musculo] = { volume: 0, series: 0 };
    }
    grupos[item.musculo].volume += volumeDo(item);
    grupos[item.musculo].series += numeroSeries(item);
  });

  const nomes = Object.keys(grupos);
  if (!nomes.length) {
    area.append(elemento("p", "lista-vazia", "Os grupos musculares aparecerão aqui."));
    return;
  }

  const maior = Math.max(...nomes.map(n => grupos[n].volume), 1);

  nomes.forEach(nome => {
    const grupo = grupos[nome];
    const linha = elemento("div", "barra-linha");
    const info = elemento("div", "barra-info");

    info.append(
      elemento("span", "", `${nome} · ${grupo.series} séries`),
      elemento("strong", "destaque", `${formatarNumero(grupo.volume)} kg`)
    );

    const fundo = elemento("div", "barra-fundo");
    const barra = elemento("div", "barra");
    barra.style.width = `${grupo.volume / maior * 100}%`;
    fundo.append(barra);
    linha.append(info, fundo);
    area.append(linha);
  });
}

function renderizarHistorico() {
  const area = document.getElementById("listaHistorico");
  if (!area) return;
  area.replaceChildren();

  if (!dados.historico.length) {
    area.className = "lista-vazia";
    area.textContent = "Nenhuma sessão finalizada ainda.";
    return;
  }

  area.className = "";

  [...dados.historico].reverse().forEach(treino => {
    const resumo = calcularResumo(treino.itens);
    const cartao = elemento("article", "item-historico");
    const info = elemento("div");

    info.append(
      elemento("h3", "", new Date(treino.data).toLocaleString("pt-BR")),
      elemento("p", "", `${treino.itens.length} exercícios · ${resumo.series} séries`),
      elemento("p", "destaque", `Volume: ${formatarNumero(resumo.volume)} kg`)
    );

    const btnExcluir = criarBotao("Excluir", "botao-excluir", () => removerTreinoHistorico(treino.id));
    cartao.append(info, btnExcluir);
    area.append(cartao);
  });
}

function renderizarGrafico() {
  const area = document.getElementById("grafico");
  if (!area) return;
  area.replaceChildren();

  const treinos = dados.historico.slice(-7);
  if (!treinos.length) {
    area.className = "grafico";
    area.textContent = "Finalize alguns treinos para visualizar sua evolução.";
    return;
  }

  area.className = "grafico";
  const volumes = treinos.map(t => calcularResumo(t.itens).volume);
  const maior = Math.max(...volumes, 1);

  treinos.forEach((treino, indice) => {
    const coluna = elemento("div", "coluna-grafico");
    const barra = elemento("div", "barra-vertical");
    const volume = volumes[indice];

    barra.style.height = `${Math.max(volume / maior * 125, 3)}px`;
    barra.title = `${formatarNumero(volume)} kg`;

    const data = new Date(treino.data).toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
    coluna.append(
      elemento("span", "", formatarNumero(volume)),
      barra,
      elemento("span", "", data)
    );
    area.append(coluna);
  });
}

function renderizar() {
  renderizarResumo();
  renderizarLista();
  renderizarMusculos();
  renderizarHistorico();
  renderizarGrafico();
}

adicionarSerie("", 12);
renderizar();

function editarExercicio(id) {
  const item = dados.atual.find(i => i.id === id);
  if (!item) return;

  const selectMusculo = document.getElementById("musculo");
  const inputExercicio = document.getElementById("exercicio");
  
  if (selectMusculo) selectMusculo.value = item.musculo;
  if (inputExercicio) inputExercicio.value = item.exercicio;

  const listaSeries = document.getElementById("listaSeries");
  if (listaSeries) {
    listaSeries.replaceChildren();
    if (Array.isArray(item.listaSeries) && item.listaSeries.length > 0) {
      item.listaSeries.forEach(serie => {
        adicionarSerie(serie.carga, serie.repeticoes);
      });
    } else {
      adicionarSerie("", 12);
    }
  }

  dados.atual = dados.atual.filter(i => i.id !== id);
  salvarDados();
  renderizar();

  document.getElementById("registrar").scrollIntoView({ behavior: "smooth" });
  if (inputExercicio) inputExercicio.focus();
}

function removerTreinoHistorico(id) {
  if (!confirm("Tem certeza que deseja excluir este treino do histórico?")) return;
  dados.historico = dados.historico.filter(treino => treino.id !== id);
  salvarDados();
  renderizar();
}

// --- CONFIGURAÇÃO DO SUPABASE ---
const SUPABASE_URL = 'https://eywpwqzfwlapzqsdzjfq.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV5d3B3cXpmd2xhcHFzc2R6amZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NDA5ODQ0NjgsImV4cCI6MjA1NjU2MDQ2OH0.ME12YD5YeOnFS2UgBkp3Yw_LRn39tSC';

let supabaseClient = null;
try {
  supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
} catch (e) {
  console.error("Erro ao iniciar Supabase:", e);
}

async function fazerLogin(email, senha) {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient.auth.signInWithPassword({ email, password: senha });
  if (error) {
    alert("❌ Erro ao entrar: " + error.message);
    return;
  }
  alert("✅ Login realizado com sucesso!");
  verificarSessao();
  carregarDadosDaNuvem();
}

async function cadastrarUsuario(email, senha) {
  if (!supabaseClient) return;
  const { data, error } = await supabaseClient.auth.signUp({ email, password: senha });
  if (error) {
    alert("❌ Erro ao cadastrar: " + error.message);
    return;
  }
  alert("✅ Conta criada com sucesso!");
}

async function fazerLogout() {
  if (supabaseClient) await supabaseClient.auth.signOut();
  localStorage.removeItem(CHAVE);
  alert("Sessão encerrada.");
  window.location.reload();
}

async function salvarDadosNaNuvem() {
  if (!supabaseClient) return;
  const { data: userData } = await supabaseClient.auth.getUser();
  if (!userData || !userData.user) return;

  await supabaseClient
    .from('treinos')
    .upsert({ user_id: userData.user.id, dados_json: dados, updated_at: new Date() }, { onConflict: 'user_id' });
}

async function carregarDadosDaNuvem() {
  if (!supabaseClient) return;
  const { data: userData } = await supabaseClient.auth.getUser();
  if (!userData || !userData.user) return;

  const { data } = await supabaseClient
    .from('treinos')
    .select('dados_json')
    .eq('user_id', userData.user.id)
    .single();

  if (data && data.dados_json) {
    dados = data.dados_json;
    localStorage.setItem(CHAVE, JSON.stringify(dados));
    renderizar();
  }
}

function tentarLogar() {
  const email = document.getElementById("inputEmail").value;
  const senha = document.getElementById("inputSenha").value;
  if (!email || !senha) {
    alert("Preencha o e-mail e a senha.");
    return;
  }
  fazerLogin(email, senha);
}

function tentarCadastrar() {
  const email = document.getElementById("inputEmail").value;
  const senha = document.getElementById("inputSenha").value;
  if (!email || !senha) {
    alert("Preencha o e-mail e a senha para se cadastrar.");
    return;
  }
  cadastrarUsuario(email, senha);
}

async function verificarSessao() {
  if (!supabaseClient) return;
  const { data } = await supabaseClient.auth.getSession();
  const painelLogin = document.getElementById("painelLogin");
  const infoUsuario = document.getElementById("infoUsuario");
  const conteudoPrivado = document.getElementById("conteudoPrivado");
  const sidebarMenu = document.getElementById("sidebarMenu");
  const timerDescanso = document.getElementById("timerDescanso");
  const barraInferiorMobile = document.getElementById("barraInferiorMobile");

  if (data.session) {
    if (painelLogin) painelLogin.style.display = "none";
    if (conteudoPrivado) conteudoPrivado.style.display = "block";
    if (sidebarMenu) sidebarMenu.style.display = "block";
    if (timerDescanso) timerDescanso.style.display = "flex";
    if (barraInferiorMobile) barraInferiorMobile.style.display = "flex";

    if (infoUsuario) {
      infoUsuario.innerHTML = `Logado como: <strong>${data.session.user.email}</strong> <button type="button" onclick="fazerLogout()" class="botao-excluir" style="padding: 2px 8px; font-size: 12px; margin-left: 10px;">Sair</button>`;
    }
    carregarDadosDaNuvem();
  } else {
    if (painelLogin) painelLogin.style.display = "block";
    if (conteudoPrivado) conteudoPrivado.style.display = "none";
    if (sidebarMenu) sidebarMenu.style.display = "none";
    if (timerDescanso) timerDescanso.style.display = "none";
    if (barraInferiorMobile) barraInferiorMobile.style.display = "none";
    if (infoUsuario) infoUsuario.innerHTML = "";
  }
}

document.addEventListener("DOMContentLoaded", () => {
  verificarSessao();
});