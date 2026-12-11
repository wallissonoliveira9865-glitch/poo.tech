/* Info Bancada - navegação, formulários e envio pelo WhatsApp */

// TROQUE PELO NÚMERO DA LOJA: país + DDD + número, só dígitos. Ex.: 5537999998888
var NUMERO = "5500000000000";
var MARCA = "Info Bancada";

(function () {
  "use strict";

  var views = Array.prototype.slice.call(document.querySelectorAll(".view"));
  var root = document.documentElement;
  var pedido = null; // { titulo, campos: [[rotulo, valor]], foto, origem }

  function wa(texto) {
    return "https://wa.me/" + NUMERO + (texto ? "?text=" + encodeURIComponent(texto) : "");
  }

  /* ---------- Botão flutuante "Falar agora" ---------- */
  var btnWa = document.getElementById("wa");
  if (btnWa) {
    btnWa.href = wa("Olá! Vim pelo site da " + MARCA + " e gostaria de falar com vocês.");
  }

  /* ---------- Tema claro / escuro ---------- */
  var btnTema = document.getElementById("theme");
  var ICONE_LUA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
  var ICONE_SOL = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>';

  function temaAtual() {
    var salvo = root.getAttribute("data-theme");
    if (salvo) return salvo;
    return window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function pintarTema() {
    if (!btnTema) return;
    var escuro = temaAtual() === "dark";
    btnTema.innerHTML = escuro ? ICONE_SOL : ICONE_LUA;
    btnTema.setAttribute("aria-label", escuro ? "Mudar para tema claro" : "Mudar para tema escuro");
  }

  try {
    var guardado = localStorage.getItem("tema");
    if (guardado === "light" || guardado === "dark") root.setAttribute("data-theme", guardado);
  } catch (e) {}

  if (btnTema) {
    btnTema.addEventListener("click", function () {
      var novo = temaAtual() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", novo);
      try { localStorage.setItem("tema", novo); } catch (e) {}
      pintarTema();
    });
  }
  pintarTema();

  /* ---------- Navegação entre telas (hash) ---------- */
  function mostrar() {
    var id = (location.hash || "#home").slice(1);
    var alvo = document.getElementById(id);
    if (!alvo || views.indexOf(alvo) === -1) { id = "home"; alvo = document.getElementById("home"); }
    if (id === "resumo" && !pedido) { location.replace("#home"); return; }
    views.forEach(function (v) { v.classList.toggle("on", v === alvo); });
    window.scrollTo(0, 0);
  }
  window.addEventListener("hashchange", mostrar);
  mostrar();

  /* ---------- Campos condicionais da tela de Redes ---------- */
  var tipo = document.getElementById("tipo");
  function atualizarSub() {
    var valor = tipo ? tipo.value : "";
    Array.prototype.forEach.call(document.querySelectorAll(".sub[data-for]"), function (bloco) {
      var lista = bloco.getAttribute("data-for").split(",");
      bloco.classList.toggle("on", valor !== "" && lista.indexOf(valor) !== -1);
    });
  }
  if (tipo) tipo.addEventListener("change", atualizarSub);
  atualizarSub();

  /* ---------- Coleta dos campos de um formulário ---------- */
  function rotuloDe(campo) {
    var label = campo.closest("label");
    if (label && !label.closest(".chips")) {
      var texto = "";
      Array.prototype.forEach.call(label.childNodes, function (n) {
        if (n.nodeType === 3) texto += n.nodeValue;
      });
      texto = texto.trim();
      if (texto) return texto.replace(/\?$/, "");
    }
    return campo.name;
  }

  function rotuloGrupo(campo) {
    var q = campo.closest(".q");
    if (q) {
      var t = "";
      Array.prototype.forEach.call(q.childNodes, function (n) {
        if (n.nodeType === 3) t += n.nodeValue;
      });
      t = t.trim().replace(/\?$/, "");
      if (t) return t;
    }
    return campo.name;
  }

  function coletar(form) {
    var campos = [];
    var grupos = {};
    var foto = false;

    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name && el.type !== "file") return;
      var sub = el.closest(".sub");
      if (sub && !sub.classList.contains("on")) return; // bloco escondido

      if (el.type === "file") {
        if (el.files && el.files.length) foto = true;
        return;
      }
      if (el.type === "checkbox") {
        if (!el.checked) return;
        if (!grupos[el.name]) {
          grupos[el.name] = { rotulo: rotuloGrupo(el), valores: [] };
          campos.push(grupos[el.name]);
        }
        grupos[el.name].valores.push(el.value);
        return;
      }
      if (el.tagName === "BUTTON") return;
      var valor = (el.value || "").trim();
      if (!valor) return;
      campos.push({ rotulo: rotuloDe(el), valores: [valor] });
    });

    return {
      campos: campos.map(function (c) { return [c.rotulo, c.valores.join(", ")]; }),
      foto: foto
    };
  }

  /* ---------- Envio dos formulários -> resumo ---------- */
  Array.prototype.forEach.call(document.querySelectorAll("form[data-title]"), function (form) {
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var dados = coletar(form);
      var secao = form.closest(".view");
      pedido = {
        titulo: form.getAttribute("data-title"),
        campos: dados.campos,
        foto: dados.foto,
        origem: secao ? secao.id : "home"
      };
      desenharResumo();
      location.hash = "#resumo";
    });
  });

  function escapar(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function desenharResumo() {
    var lista = document.getElementById("lista");
    var html = '<h3>' + escapar(pedido.titulo) + '</h3>';
    pedido.campos.forEach(function (par) {
      html += '<p class="row"><b>' + escapar(par[0]) + '</b><span>' + escapar(par[1]) + '</span></p>';
    });
    lista.innerHTML = html;

    var foto = document.getElementById("foto");
    if (foto) foto.style.display = pedido.foto ? "block" : "none";

    var editar = document.getElementById("editar");
    if (editar) editar.setAttribute("href", "#" + pedido.origem);
  }

  function montarMensagem() {
    var linhas = ["*" + MARCA + " - " + pedido.titulo + "*", ""];
    pedido.campos.forEach(function (par) {
      linhas.push("*" + par[0] + ":* " + par[1]);
    });
    if (pedido.foto) {
      linhas.push("");
      linhas.push("(Vou anexar uma foto nesta conversa.)");
    }
    return linhas.join("\n");
  }

  var enviar = document.getElementById("enviar");
  if (enviar) {
    enviar.addEventListener("click", function () {
      if (!pedido) return;
      var url = wa(montarMensagem());
      var janela = window.open(url, "_blank", "noopener");
      if (!janela) location.href = url;
    });
  }
})();
