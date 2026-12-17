(function () {
  "use strict";

  const festa = window.FESTA;
  const TEXTOS = window.TEXTOS;
  const $ = (id) => document.getElementById(id);
  const formulario = $("formulario");
  const listaPessoas = $("pessoas");

  // ---------- Idioma ----------
  // Ordem: ?lang=en na URL > escolha salva no botão PT/EN > idioma do celular.
  // Português para quem tem o aparelho em português; inglês para o resto.

  function idiomaInicial() {
    const daUrl = new URLSearchParams(location.search).get("lang");
    if (daUrl === "pt" || daUrl === "en") return daUrl;
    try {
      const salvo = localStorage.getItem("idioma");
      if (salvo === "pt" || salvo === "en") return salvo;
    } catch (e) { /* navegador sem armazenamento */ }
    const doAparelho = (navigator.languages && navigator.languages[0]) || navigator.language || "pt";
    return doAparelho.toLowerCase().startsWith("pt") ? "pt" : "en";
  }

  let idioma = idiomaInicial();
  let ultimoEnvio = null; // para refazer a mensagem de sucesso ao trocar de idioma

  function t(chave, valores) {
    let texto = (TEXTOS[idioma] && TEXTOS[idioma][chave]) || TEXTOS.pt[chave] || "";
    const tudo = Object.assign({ nome: festa.nome }, valores);
    return texto.replace(/\{(\w+)\}/g, (_, k) => (k in tudo ? tudo[k] : ""));
  }

  const localidade = () => (idioma === "en" ? "en-US" : "pt-BR");

  // ---------- Informações da festa ----------

  // "2027-03-20" -> data local (sem erro de fuso horário)
  function lerData(texto) {
    const partes = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto || "");
    return partes ? new Date(+partes[1], +partes[2] - 1, +partes[3]) : null;
  }
  const porExtenso = (data) => data.toLocaleDateString(localidade(), { day: "numeric", month: "long" });

  const dia = lerData(festa.data);
  const prazo = lerData(festa.confirmarAte);

  function mostrarHorario() {
    if (!festa.horario) return t("emBreve");
    if (idioma === "pt") return festa.horario.replace(":", "h").replace(/h00$/, "h");
    const [h, m] = festa.horario.split(":").map(Number);
    const d = new Date(2000, 0, 1, h, m || 0);
    return d.toLocaleTimeString("en-US", { hour: "numeric", minute: m ? "2-digit" : undefined });
  }

  function aplicarIdioma() {
    document.documentElement.lang = idioma === "en" ? "en" : "pt-BR";
    document.title = t("titulo") + (idioma === "en" ? " (test)" : " (teste)");

    document.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
    // estes textos têm negrito ou quebra de linha; vêm só do arquivo textos.js
    document.querySelectorAll("[data-th]").forEach((el) => { el.innerHTML = t(el.dataset.th); });
    document.querySelectorAll("[data-t-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.tAria)); });
    document.querySelectorAll('[data-festa="nome"]').forEach((el) => { el.textContent = festa.nome; });
    document.querySelectorAll('[data-festa="chamada"]').forEach((el) => { el.textContent = t("chamada"); });

    document.querySelectorAll("[data-idioma]").forEach((botao) => {
      botao.setAttribute("aria-pressed", String(botao.dataset.idioma === idioma));
    });

    $("info-local").textContent = festa.local;
    $("info-data").textContent = dia ? porExtenso(dia) : t("emBreve");
    $("info-semana").textContent = dia ? dia.toLocaleDateString(localidade(), { weekday: "long" }) : "";
    $("info-horario").textContent = mostrarHorario();
    $("info-endereco").textContent = festa.endereco || t("enderecoEmBreve");

    if (dia) {
      const hoje = new Date();
      hoje.setHours(0, 0, 0, 0);
      const faltam = Math.round((dia - hoje) / 86400000);
      if (faltam >= 0) {
        $("contagem").textContent = faltam === 0 ? t("eHoje") : faltam === 1 ? t("eAmanha") : t("faltam", { n: faltam });
        $("contagem").hidden = false;
      }
    }

    if (dia && festa.horario) {
      const [h, m] = festa.horario.split(":").map(Number);
      const inicio = new Date(dia);
      inicio.setHours(h, m || 0);
      const fim = new Date(inicio.getTime() + festa.duracaoHoras * 3600000);
      const dois = (n) => String(n).padStart(2, "0");
      const formato = (d) =>
        d.getFullYear() + dois(d.getMonth() + 1) + dois(d.getDate()) + "T" + dois(d.getHours()) + dois(d.getMinutes()) + "00";
      $("link-agenda").href =
        "https://calendar.google.com/calendar/render?" +
        new URLSearchParams({
          action: "TEMPLATE",
          text: t("eventoAgenda"),
          dates: formato(inicio) + "/" + formato(fim),
          ctz: "America/Sao_Paulo",
          location: festa.local + (festa.endereco ? " - " + festa.endereco : ""),
        });
      $("link-agenda").hidden = false;
    }

    if (prazo) {
      const fimDoPrazo = new Date(prazo);
      fimDoPrazo.setHours(23, 59, 59);
      const encerrado = new Date() > fimDoPrazo;
      $("prazo").textContent = t(encerrado ? "encerrado" : "confirmeAte", { data: porExtenso(prazo) });
      $("prazo").hidden = false;
      if (encerrado) formulario.hidden = true;
    }

    montarPresentes();
    numerar();
    if (!$("erro").hidden) $("erro").hidden = true;
    if (ultimoEnvio) escreverSucesso(ultimoEnvio);
  }

  document.querySelectorAll("[data-idioma]").forEach((botao) => {
    botao.addEventListener("click", () => {
      idioma = botao.dataset.idioma;
      try { localStorage.setItem("idioma", idioma); } catch (e) { /* sem armazenamento */ }
      aplicarIdioma();
    });
  });

  if (festa.endereco) {
    $("link-mapa").href =
      festa.mapa ||
      "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(festa.local + " " + festa.endereco);
    $("link-mapa").hidden = false;
  }

  if (!festa.urlPlanilha) $("aviso-teste").hidden = false;

  // ---------- Presentes ----------

  const presentes = festa.presentes || [];
  const janela = $("presentes");

  function montarPresentes() {
    const lista = $("presentes-lista");
    lista.replaceChildren();
    presentes.forEach((presente) => {
      const item = document.createElement("li");
      if (presente.imagem) {
        const figura = document.createElement("img");
        figura.src = presente.imagem;
        figura.alt = "";
        item.appendChild(figura);
      }
      const titulo = document.createElement("strong");
      titulo.textContent = (idioma === "en" && presente.tituloEn) || presente.titulo;
      item.appendChild(titulo);
      const textoDetalhe = (idioma === "en" && presente.detalheEn) || presente.detalhe;
      if (textoDetalhe) {
        const detalhe = document.createElement("span");
        detalhe.textContent = textoDetalhe;
        item.appendChild(detalhe);
      }
      lista.appendChild(item);
    });
  }

  if (presentes.length) {
    document.querySelectorAll(".abrir-presentes").forEach((botao) => {
      botao.hidden = false;
      botao.addEventListener("click", () => janela.showModal());
    });
    janela.querySelector(".fechar").addEventListener("click", () => janela.close());
    // tocar fora da janela também fecha
    janela.addEventListener("click", (e) => { if (e.target === janela) janela.close(); });
  }

  // ---------- Pessoas ----------

  function formatarCPF(valor) {
    const d = valor.replace(/\D/g, "").slice(0, 11);
    return d
      .replace(/^(\d{3})(\d)/, "$1.$2")
      .replace(/^(\d{3})\.(\d{3})(\d)/, "$1.$2.$3")
      .replace(/\.(\d{3})(\d)/, ".$1-$2");
  }

  function cpfValido(valor) {
    const d = valor.replace(/\D/g, "");
    if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
    for (let i = 9; i < 11; i++) {
      let soma = 0;
      for (let j = 0; j < i; j++) soma += Number(d[j]) * (i + 1 - j);
      if (((soma * 10) % 11) % 10 !== Number(d[i])) return false;
    }
    return true;
  }

  const nomeCompleto = (nome) => nome.trim().split(/\s+/).length >= 2;

  function traduzirCartao(cartao) {
    cartao.querySelectorAll("[data-t]").forEach((el) => { el.textContent = t(el.dataset.t); });
  }

  function adicionarPessoa() {
    if (listaPessoas.children.length >= festa.maxPessoas) return;
    const cartao = $("modelo-pessoa").content.firstElementChild.cloneNode(true);
    const campo = (nome) => cartao.querySelector('[data-campo="' + nome + '"]');

    campo("cpf").addEventListener("input", (e) => { e.target.value = formatarCPF(e.target.value); });
    campo("semDocumento").addEventListener("change", (e) => {
      cartao.querySelector(".documentos").hidden = e.target.checked;
    });
    cartao.querySelector(".remover").addEventListener("click", () => {
      cartao.remove();
      numerar();
      $("adicionar").focus();
    });

    traduzirCartao(cartao);
    listaPessoas.appendChild(cartao);
    numerar();
    return cartao;
  }

  function numerar() {
    [...listaPessoas.children].forEach((cartao, i) => {
      cartao.querySelector("h3").textContent = i === 0 ? t("seusDados") : t("acompanhante", { n: i });
      cartao.querySelector(".remover").hidden = i === 0;
      // quem preenche (primeira pessoa) é adulto e precisa de documento
      cartao.querySelector(".marcar").hidden = i === 0 || !festa.permitirCriancaSemDocumento;
    });
    $("adicionar").hidden = listaPessoas.children.length >= festa.maxPessoas;
  }

  $("adicionar").addEventListener("click", () => {
    const cartao = adicionarPessoa();
    if (cartao) cartao.querySelector("input").focus();
  });

  const vaiOuNao = () => (formulario.querySelector('input[name="vai"]:checked') || {}).value;

  formulario.addEventListener("change", (e) => {
    if (e.target.name !== "vai") return;
    const sim = e.target.value === "sim";
    $("bloco-sim").hidden = !sim;
    $("bloco-nao").hidden = sim;
    $("bloco-fim").hidden = false;
    $("erro").hidden = true;
    if (sim && !listaPessoas.children.length) adicionarPessoa();
  });

  // ---------- Envio ----------

  function mostrarErro(mensagem, campo) {
    $("erro").textContent = mensagem;
    $("erro").hidden = false;
    if (campo) {
      campo.setAttribute("aria-invalid", "true");
      campo.focus();
    }
  }

  formulario.addEventListener("input", (e) => {
    e.target.removeAttribute("aria-invalid");
    $("erro").hidden = true;
  });

  // Confere o formulário e devolve os dados, ou null se faltar algo
  function coletar() {
    const dados = { vai: vaiOuNao(), recado: $("recado").value.trim(), website: $("website").value, idioma, pessoas: [] };

    if (dados.vai === "nao") {
      const campo = $("nome-nao");
      if (!nomeCompleto(campo.value)) return mostrarErro(t("erroNome"), campo), null;
      dados.pessoas.push({ nome: campo.value.trim() });
      return dados;
    }

    const cpfs = new Set();
    for (const cartao of listaPessoas.children) {
      const campo = (nome) => cartao.querySelector('[data-campo="' + nome + '"]');
      const quem = cartao.querySelector("h3").textContent;
      const pessoa = { nome: campo("nome").value.trim(), semDocumento: campo("semDocumento").checked, cpf: "" };

      if (!nomeCompleto(pessoa.nome)) return mostrarErro(t("erroNomePessoa", { quem }), campo("nome")), null;

      if (!pessoa.semDocumento) {
        pessoa.cpf = campo("cpf").value.trim();
        if (!cpfValido(pessoa.cpf)) return mostrarErro(t("erroCpf", { quem }), campo("cpf")), null;
        if (cpfs.has(pessoa.cpf)) return mostrarErro(t("erroCpfRepetido", { quem }), campo("cpf")), null;
        cpfs.add(pessoa.cpf);
      }
      dados.pessoas.push(pessoa);
    }
    return dados;
  }

  async function enviar(dados) {
    if (!festa.urlPlanilha) return; // página de teste: não grava nada

    const limite = new AbortController();
    const relogio = setTimeout(() => limite.abort(), 30000);
    try {
      // "text/plain" é necessário para o Google aceitar o envio de outro site
      const resposta = await fetch(festa.urlPlanilha, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(dados),
        signal: limite.signal,
      });
      const resultado = await resposta.json();
      if (!resultado.ok) throw new Error(resultado.erro);
    } finally {
      clearTimeout(relogio);
    }
  }

  formulario.addEventListener("submit", async (e) => {
    e.preventDefault();
    const dados = coletar();
    if (!dados) return;

    const botao = $("enviar");
    botao.disabled = true;
    botao.textContent = t("enviando");
    try {
      await enviar(dados);
      mostrarSucesso(dados);
    } catch (erro) {
      console.error(erro);
      mostrarErro(t("erroEnvio"));
    } finally {
      botao.disabled = false;
      botao.textContent = t("enviar");
    }
  });

  function escreverSucesso(dados) {
    const sim = dados.vai === "sim";
    const total = dados.pessoas.length;
    $("sucesso-titulo").textContent = t(sim ? "sucessoSim" : "sucessoNao");
    $("sucesso-texto").textContent =
      (sim ? (total === 1 ? t("umNome") : t("variosNomes", { n: total })) : t("sentirFalta")) +
      (festa.urlPlanilha ? "" : t("nadaSalvo"));
  }

  function mostrarSucesso(dados) {
    ultimoEnvio = dados;
    escreverSucesso(dados);
    formulario.hidden = true;
    $("sucesso").hidden = false;
    $("sucesso").focus();
    $("sucesso").scrollIntoView({ block: "center" });
    if (dados.vai === "sim") soltarConfete();
  }

  $("outra").addEventListener("click", () => {
    ultimoEnvio = null;
    formulario.reset();
    listaPessoas.replaceChildren();
    ["bloco-sim", "bloco-nao", "bloco-fim", "sucesso"].forEach((id) => { $(id).hidden = true; });
    formulario.hidden = false;
  });

  function soltarConfete() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cores = ["#e3a1a3", "#f8d0d0", "#fee3ba", "#b85560", "#c9d29c"];
    for (let i = 0; i < 70; i++) {
      const pedaco = document.createElement("i");
      pedaco.className = "confete";
      pedaco.style.left = Math.random() * 100 + "vw";
      pedaco.style.background = cores[i % cores.length];
      pedaco.style.animationDuration = 2 + Math.random() * 2 + "s";
      pedaco.style.animationDelay = Math.random() + "s";
      pedaco.addEventListener("animationend", () => pedaco.remove());
      document.body.appendChild(pedaco);
    }
  }

  aplicarIdioma();
})();
