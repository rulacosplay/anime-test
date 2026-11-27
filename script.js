(() => {
  const config = window.SITE_CONFIG;
  const $ = (id) => document.getElementById(id);

  // Applica colori, font e immagini scelti in config.js
  const theme = config.theme || {};
  const colors = theme.colors || {};
  const fonts = theme.fonts || {};
  const images = theme.images || {};
  const rootStyle = document.documentElement.style;
  const colorMap = {
    background: "--bg", panel: "--panel", panelAlt: "--panel2",
    text: "--text", muted: "--muted", accent: "--purple",
    accentSecondary: "--pink", border: "--line"
  };
  Object.entries(colorMap).forEach(([key, variable]) => {
    if (colors[key]) rootStyle.setProperty(variable, colors[key]);
  });
  if (fonts.heading) rootStyle.setProperty("--font-heading", `"${fonts.heading}"`);
  if (fonts.body) rootStyle.setProperty("--font-body", `"${fonts.body}"`);
  const fontNames = [...new Set([fonts.heading, fonts.body].filter(Boolean))];
  if (fontNames.length) {
    const href = "https://fonts.googleapis.com/css2?family=" +
      fontNames.map(name => encodeURIComponent(name).replace(/%20/g, "+") + ":wght@400;500;600;700;800").join("&family=") +
      "&display=swap";
    const fontLink = document.createElement("link");
    fontLink.rel = "stylesheet"; fontLink.href = href; document.head.appendChild(fontLink);
  }
  if (images.profile) {
    const avatar = document.querySelector(".avatar");
    avatar.classList.add("has-image");
    avatar.style.backgroundImage = `url("${images.profile}")`;
  }
  if (images.quiz) {
    const quizCard = document.querySelector(".quiz-card");
    quizCard.classList.add("has-image");
    quizCard.style.backgroundImage = `url("${images.quiz}")`;
  }
  const home = $("quiz-card"), panel = $("quiz-panel"), resultPanel = $("result-panel");
  let questionIndex = 0, selected = null, answers = [], totals = {};

  $("site-title").innerHTML = config.title.replace(" per un anime", "<br><span>per un anime") + "</span>";
  $("site-description").textContent = config.description;
  $("year").textContent = new Date().getFullYear();

  const links = $("social-links");
  config.links.filter(link => link.enabled).forEach(link => {
    const a = document.createElement("a");
    a.className = "social-link"; a.href = link.url; a.target = "_blank"; a.rel = "noopener noreferrer";
    a.innerHTML = `<span class="link-name"><span class="social-icon">${escapeHTML(link.icon)}</span>${escapeHTML(link.name)}</span><span class="arrow">↗</span>`;
    links.appendChild(a);
  });

  function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  }
  function start() {
    questionIndex = 0; selected = null; answers = [];
    home.classList.add("hidden"); resultPanel.classList.add("hidden"); panel.classList.remove("hidden");
    renderQuestion(); panel.scrollIntoView({behavior:"smooth",block:"start"});
  }
  function renderQuestion() {
    const q = config.questions[questionIndex]; selected = null;
    $("question-count").textContent = `DOMANDA ${questionIndex+1} / ${config.questions.length}`;
    $("progress-fill").style.width = `${((questionIndex+1)/config.questions.length)*100}%`;
    $("question-title").textContent = q.text;
    $("answers").innerHTML = "";
    q.options.forEach((option, index) => {
      const button = document.createElement("button");
      button.className = "answer"; button.type = "button"; button.textContent = option.text;
      button.addEventListener("click", () => {
        selected = index;
        document.querySelectorAll(".answer").forEach(el => el.classList.remove("selected"));
        button.classList.add("selected"); $("next-question").disabled = false;
      });
      $("answers").appendChild(button);
    });
    $("next-question").disabled = true;
    $("next-question").innerHTML = questionIndex === config.questions.length-1 ? "Scopri il risultato <span>✦</span>" : "Continua <span>→</span>";
  }
  function finish() {
    totals = {};
    answers.forEach((answer, qi) => {
      const scores = config.questions[qi].options[answer].scores || {};
      Object.entries(scores).forEach(([genre, value]) => totals[genre] = (totals[genre] || 0) + value);
    });
    const ranked = [...config.anime].map(anime => ({
      anime,
      score: anime.genres.reduce((sum, genre) => sum + (totals[genre] || 0), 0)
    })).sort((a,b) => b.score-a.score);
    const bestScore = ranked[0]?.score || 0;
    const tied = ranked.filter(item => item.score === bestScore);
    const winner = tied[Math.floor(Math.random()*tied.length)].anime;
    $("result-title").textContent = winner.title;
    $("result-genre").textContent = winner.tags;
    $("result-description").textContent = winner.description;
    $("result-reason").textContent = winner.reason;
    $("more-info").href = winner.info || "#";
    const resultImage = winner.image || images.resultDefault;
    $("result-art").innerHTML = resultImage
      ? `<img src="${escapeHTML(resultImage)}" alt="Immagine di ${escapeHTML(winner.title)}">`
      : "<span>✦</span>";
    panel.classList.add("hidden"); resultPanel.classList.remove("hidden");
    resultPanel.scrollIntoView({behavior:"smooth",block:"start"});
  }
  $("start-quiz").addEventListener("click", start);
  $("retry-quiz").addEventListener("click", start);
  $("quit-quiz").addEventListener("click", () => { panel.classList.add("hidden"); home.classList.remove("hidden"); home.scrollIntoView({behavior:"smooth"}); });
  $("next-question").addEventListener("click", () => {
    if (selected === null) return;
    answers.push(selected);
    if (questionIndex < config.questions.length-1) { questionIndex++; renderQuestion(); }
    else finish();
  });
})();