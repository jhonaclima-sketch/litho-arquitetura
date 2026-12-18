document.documentElement.classList.add('js');

(function(){
  "use strict";
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Abertura: a interface se monta ---------- */
  var loader = document.getElementById("loader");
  var fill = document.getElementById("loaderFill");
  var pct = document.getElementById("loaderPct");
  var status = document.getElementById("loaderStatus");
  var statuses = ["desenhando a planta…","levantando as paredes de pedra…","colocando o vidro…","acendendo a luz quente…","abrindo a Casa Cala…"];
  var finished = false;
  function finishLoader(){
    if(finished) return; finished = true;
    document.body.classList.add("loaded");
    if(loader){ loader.classList.add("done"); setTimeout(function(){ loader.remove(); }, 1150); }
  }
  if(reduced || !loader){ finishLoader(); }
  else{
    var start = null, DUR = 1450;
    function tick(ts){
      if(finished) return;
      if(!start) start = ts;
      var p = Math.min(1, (ts - start) / DUR);
      var eased = 1 - Math.pow(1 - p, 2);
      var v = Math.round(eased * 100);
      if(fill) fill.style.width = v + "%";
      if(pct) pct.textContent = v + "%";
      if(status) status.textContent = statuses[Math.min(statuses.length - 1, Math.floor(p * statuses.length))];
      if(p < 1) requestAnimationFrame(tick); else setTimeout(finishLoader, 180);
    }
    requestAnimationFrame(tick);
    setTimeout(finishLoader, 4200); /* segurança */
  }
  var skip = document.getElementById("skipLoader");
  if(skip) skip.addEventListener("click", finishLoader);

  /* ---------- Letreiro infinito ---------- */
  var track = document.getElementById("marqueeTrack");
  if(track) track.innerHTML += track.innerHTML;

  /* ---------- Menu mobile ---------- */
  var burger = document.getElementById("burger");
  var mobileMenu = document.getElementById("mobileMenu");
  if(burger && mobileMenu){
    burger.addEventListener("click", function(){
      var open = mobileMenu.classList.toggle("open");
      burger.setAttribute("aria-expanded", open ? "true" : "false");
      burger.textContent = open ? "✕" : "☰";
    });
    mobileMenu.querySelectorAll("a").forEach(function(a){
      a.addEventListener("click", function(){
        mobileMenu.classList.remove("open");
        burger.setAttribute("aria-expanded","false");
        burger.textContent = "☰";
      });
    });
  }

  /* ---------- Revelar ao rolar + contadores + passos ---------- */
  function animateCount(el){
    var target = parseInt(el.getAttribute("data-count"), 10) || 0;
    if(reduced){ el.textContent = target; return; }
    var t0 = null;
    function step(ts){
      if(!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / 1400);
      el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
      if(p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){
      if(!e.isIntersecting) return;
      e.target.classList.add("in");
      e.target.querySelectorAll("[data-count]").forEach(animateCount);
      if(e.target.hasAttribute("data-count")) animateCount(e.target);
      io.unobserve(e.target);
    });
  }, {threshold:.08});
  document.querySelectorAll(".reveal,.reveal-img,.step").forEach(function(el){ io.observe(el); });

  /* ---------- Manifesto palavra por palavra ---------- */
  var manifesto = document.getElementById("manifesto");
  if(manifesto){
    var words = [];
    (function wrap(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(child){
        if(child.nodeType === 3){
          var frag = document.createDocumentFragment();
          child.textContent.split(/(\s+)/).forEach(function(part){
            if(!part) return;
            if(/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(" ")); }
            else{
              var s = document.createElement("span");
              s.className = "w"; s.textContent = part;
              frag.appendChild(s); words.push(s);
            }
          });
          node.replaceChild(frag, child);
        } else if(child.nodeType === 1){ wrap(child); }
      });
    })(manifesto);
    if(reduced){ words.forEach(function(w){ w.classList.add("lit"); }); }
    else{
      var mio = new IntersectionObserver(function(entries){
        entries.forEach(function(e){
          if(!e.isIntersecting) return;
          words.forEach(function(w,i){ setTimeout(function(){ w.classList.add("lit"); }, i * 35); });
          mio.disconnect();
        });
      }, {threshold:.35});
      mio.observe(manifesto);
    }
  }

  /* ---------- Parallax + tour + topo (um rAF só) ---------- */
  var heroMedia = document.getElementById("heroMedia");
  var tour = document.getElementById("tour");
  var tourExt = document.getElementById("tourExt");
  var tourInt = document.getElementById("tourInt");
  var tourFill = document.getElementById("tourFill");
  var captions = document.querySelectorAll("#tourCaption article");
  var stepPills = document.querySelectorAll("#tourSteps span");
  var parallaxEls = document.querySelectorAll("[data-parallax]");
  var toTop = document.getElementById("toTop");
  var mouseX = 0, mouseY = 0;

  if(!reduced && window.matchMedia("(pointer:fine)").matches){
    document.querySelector(".hero").addEventListener("mousemove", function(e){
      mouseX = (e.clientX / window.innerWidth - .5) * 14;
      mouseY = (e.clientY / window.innerHeight - .5) * 10;
    });
  }

  function clamp(v,a,b){ return Math.max(a, Math.min(b, v)); }
  function onScroll(){
    var y = window.scrollY || 0;
    var vh = window.innerHeight;

    if(heroMedia && y < vh * 1.2){
      heroMedia.style.transform = "translate3d(" + (-mouseX) + "px," + (y * .32 - mouseY) + "px,0) scale(1.06)";
    }
    parallaxEls.forEach(function(el){
      var r = el.parentElement.getBoundingClientRect();
      if(r.bottom < 0 || r.top > vh) return;
      var off = (r.top + r.height/2 - vh/2) * -parseFloat(el.getAttribute("data-parallax") || .08);
      el.style.transform = "translateY(" + off + "px)";
    });

    if(tour && tourExt && tourInt){
      var rect = tour.getBoundingClientRect();
      var total = tour.offsetHeight - vh;
      var p = total > 0 ? clamp(-rect.top / total, 0, 1) : 0;
      var cross = clamp((p - .42) / .24, 0, 1);           /* 0 = fora, 1 = dentro */
      var crossE = cross * cross * (3 - 2 * cross);
      tourExt.style.transform = "scale(" + (1 + p * .55) + ")";
      tourExt.style.opacity = String(1 - crossE);
      tourInt.style.opacity = String(crossE);
      tourInt.style.transform = "scale(" + (1.28 - crossE * .28) + ")";
      if(tourFill) tourFill.style.width = (p * 100) + "%";
      var stage = p < .38 ? 0 : (p < .68 ? 1 : 2);
      captions.forEach(function(c,i){ c.classList.toggle("on", i === stage); });
      stepPills.forEach(function(s,i){ s.classList.toggle("on", i === stage); });
    }
    if(toTop) toTop.classList.toggle("show", y > vh * .9);
  }
  var ticking = false;
  function requestScroll(){
    if(ticking) return; ticking = true;
    requestAnimationFrame(function(){ onScroll(); ticking = false; });
  }
  window.addEventListener("scroll", requestScroll, {passive:true});
  window.addEventListener("resize", requestScroll);
  document.addEventListener("mousemove", requestScroll, {passive:true});
  onScroll();

  if(toTop) toTop.addEventListener("click", function(){ window.scrollTo({top:0, behavior: reduced ? "auto" : "smooth"}); });

  /* ---------- Filtro de projetos ---------- */
  var filterBtns = document.querySelectorAll(".filter");
  var cards = Array.prototype.slice.call(document.querySelectorAll(".project"));
  filterBtns.forEach(function(btn){
    btn.addEventListener("click", function(){
      filterBtns.forEach(function(b){ b.setAttribute("aria-pressed","false"); });
      btn.setAttribute("aria-pressed","true");
      var f = btn.getAttribute("data-filter");
      cards.forEach(function(card){
        var show = f === "todos" || card.getAttribute("data-cat") === f;
        card.classList.toggle("hide", !show);
        if(show){
          card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
          card.classList.add("in");
        }
      });
    });
  });

  /* ---------- Galeria (lightbox) ---------- */
  var lb = document.getElementById("lightbox");
  var lbImg = document.getElementById("lbImg");
  var lbCat = document.getElementById("lbCat");
  var lbTitle = document.getElementById("lbTitle");
  var lbDesc = document.getElementById("lbDesc");
  var lbMeta = document.getElementById("lbMeta");
  var current = 0, lastFocus = null;

  function visibleCards(){ return cards.filter(function(c){ return !c.classList.contains("hide"); }); }
  function showCard(card){
    var img = card.querySelector("img");
    lbImg.src = img.src; lbImg.alt = img.alt;
    lbImg.style.animation = "none"; void lbImg.offsetWidth; lbImg.style.animation = "";
    lbCat.textContent = card.getAttribute("data-catlabel") || "";
    lbTitle.textContent = card.getAttribute("data-title") || "";
    lbDesc.textContent = card.getAttribute("data-desc") || "";
    lbMeta.textContent = card.getAttribute("data-meta") || "";
  }
  function openLb(card){
    var list = visibleCards();
    current = Math.max(0, list.indexOf(card));
    lastFocus = document.activeElement;
    showCard(card);
    lb.classList.add("open");
    document.body.style.overflow = "hidden";
    document.getElementById("lbClose").focus();
  }
  function closeLb(){
    lb.classList.remove("open");
    document.body.style.overflow = "";
    if(lastFocus) lastFocus.focus();
  }
  function moveLb(dir){
    var list = visibleCards();
    if(!list.length) return;
    current = (current + dir + list.length) % list.length;
    showCard(list[current]);
  }
  cards.forEach(function(card){ card.addEventListener("click", function(){ openLb(card); }); });
  document.getElementById("lbClose").addEventListener("click", closeLb);
  document.getElementById("lbPrev").addEventListener("click", function(){ moveLb(-1); });
  document.getElementById("lbNext").addEventListener("click", function(){ moveLb(1); });
  lb.addEventListener("click", function(e){ if(e.target === lb) closeLb(); });
  document.addEventListener("keydown", function(e){
    if(!lb.classList.contains("open")) return;
    if(e.key === "Escape") closeLb();
    if(e.key === "ArrowRight") moveLb(1);
    if(e.key === "ArrowLeft") moveLb(-1);
  });
  var touchX = null;
  lb.addEventListener("touchstart", function(e){ touchX = e.touches[0].clientX; }, {passive:true});
  lb.addEventListener("touchend", function(e){
    if(touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    if(Math.abs(dx) > 48) moveLb(dx < 0 ? 1 : -1);
    touchX = null;
  }, {passive:true});

  /* ---------- Materiais ---------- */
  var MATERIAIS = {
    pedra:  {img:"casa-pedra.jpg",  alt:"Parede de pedra aparente da Casa Pedra ao anoitecer",
             text:"A pedra é a nossa origem — lithos, em grego. Paredes maciças que guardam o frescor do dia e devolvem calor à noite, com a textura que só o tempo sabe fazer."},
    vidro:  {img:"casa-cala.jpg",   alt:"Panos de vidro da Casa Cala voltados para a piscina e o mar",
             text:"O vidro apaga a fronteira entre dentro e fora. Panos inteiros do chão ao teto fazem a paisagem virar o quadro principal da casa — e a casa, parte da paisagem."},
    madeira:{img:"cozinha.jpg",alt:"Cozinha com marcenaria de madeira quente e ilhas de pedra",
             text:"A madeira entra para aquecer o que a pedra e o concreto têm de duro: marcenaria, forros e pisos que convidam a andar descalço e a ficar mais um pouco."},
    luz:    {img:"interior.jpg",   alt:"Sala clara com luminária de piso e luz quente do fim da tarde",
             text:"Projetamos a luz como material: aberturas calculadas para o sol da manhã, sombra generosa à tarde e luminárias que, à noite, abraçam os ambientes."}
  };
  var matImg = document.getElementById("matImg");
  var matText = document.getElementById("matText");
  document.querySelectorAll(".mat-tab").forEach(function(tab){
    tab.addEventListener("click", function(){
      document.querySelectorAll(".mat-tab").forEach(function(t){ t.setAttribute("aria-selected","false"); });
      tab.setAttribute("aria-selected","true");
      var m = MATERIAIS[tab.getAttribute("data-mat")];
      if(!m) return;
      matImg.classList.add("fading");
      setTimeout(function(){
        matImg.src = m.img; matImg.alt = m.alt;
        matText.textContent = m.text;
        matImg.onload = function(){ matImg.classList.remove("fading"); };
        setTimeout(function(){ matImg.classList.remove("fading"); }, 350);
      }, reduced ? 0 : 300);
    });
  });

  /* ---------- Formulário -> WhatsApp ---------- */
  var range = document.getElementById("fOrcamento");
  var rangeOut = document.getElementById("orcamentoOut");
  function fmtMoney(v){
    v = parseInt(v, 10);
    if(v >= 1000000){
      var m = (v / 1000000).toFixed(2).replace(/\.?0+$/,"").replace(".",",");
      return "R$ " + m + (v === 1000000 ? " milhão" : " milhões");
    }
    return "R$ " + Math.round(v / 1000) + " mil";
  }
  if(range && rangeOut){
    var syncRange = function(){ rangeOut.textContent = fmtMoney(range.value); };
    range.addEventListener("input", syncRange); syncRange();
  }

  var form = document.getElementById("projectForm");
  var formMsg = document.getElementById("formMsg");
  function briefing(){
    var nome = document.getElementById("fNome").value.trim();
    var whats = document.getElementById("fWhats").value.trim();
    var tipo = document.getElementById("fTipo").value;
    var cidade = document.getElementById("fCidade").value.trim();
    var msg = document.getElementById("fMsg").value.trim();
    return {nome:nome, whats:whats, tipo:tipo, cidade:cidade, msg:msg,
      text:"Olá, LITHO! Sou " + (nome || "…") + " e quero começar um projeto.\n" +
        "• Tipo: " + tipo + "\n" +
        (cidade ? "• Cidade: " + cidade + "\n" : "") +
        "• Investimento previsto: " + fmtMoney(range.value) + "\n" +
        (msg ? "• Como imagino: " + msg + "\n" : "") +
        "• Meu WhatsApp: " + (whats || "…")};
  }
  function validate(b){
    if(!b.nome) return "Conta pra gente seu nome para começarmos a conversa.";
    if(b.whats.replace(/\D/g,"").length < 10) return "Confira seu WhatsApp com DDD — é por ele que o estúdio responde.";
    return "";
  }
  function showMsg(kind, html){
    formMsg.className = "form-msg " + kind;
    formMsg.innerHTML = html;
  }
  if(form){
    form.addEventListener("submit", function(e){
      e.preventDefault();
      var b = briefing();
      var err = validate(b);
      if(err){ showMsg("err", err); return; }
      var url = "https://wa.me/5542999999999?text=" + encodeURIComponent(b.text);
      showMsg("ok", "Briefing pronto, " + b.nome.split(" ")[0] + "! Se o WhatsApp não abrir sozinho, <a href=\"" + url + "\" target=\"_blank\" rel=\"noopener\">toque aqui para enviar</a>.");
      window.open(url, "_blank", "noopener");
    });
  }
  var copyBtn = document.getElementById("copyBriefing");
  if(copyBtn){
    copyBtn.addEventListener("click", function(){
      var b = briefing();
      var err = validate(b);
      if(err){ showMsg("err", err); return; }
      function done(){ showMsg("ok", "Briefing copiado! É só colar na conversa com o estúdio."); }
      if(navigator.clipboard && navigator.clipboard.writeText){
        navigator.clipboard.writeText(b.text).then(done, function(){ fallback(); });
      } else fallback();
      function fallback(){
        var ta = document.createElement("textarea");
        ta.value = b.text; ta.style.position = "fixed"; ta.style.opacity = "0";
        document.body.appendChild(ta); ta.select();
        try{ document.execCommand("copy"); done(); }
        catch(e){ showMsg("err", "Não consegui copiar automaticamente — selecione o texto do formulário e copie manualmente."); }
        ta.remove();
      }
    });
  }
})();
