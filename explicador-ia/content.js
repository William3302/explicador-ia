let cardElement = null;

chrome.runtime.onMessage.addListener((request) => {
  if (request.action === "showLoading") {
    showCard("Analisando trecho...", true);
  } else if (request.action === "showExplanation") {
    showCard(request.text, false);
  }
});

function showCard(text, isLoading) {
  if (!cardElement) {
    cardElement = document.createElement("div");
    cardElement.id = "ai-explainer-card";
    document.body.appendChild(cardElement);

    // Fecha ao clicar fora do card
    document.addEventListener("mousedown", (e) => {
      if (cardElement && !cardElement.contains(e.target)) {
        cardElement.style.display = "none";
      }
    });
  }

  // Posiciona próximo ao texto selecionado
  const selection = window.getSelection();
  if (selection.rangeCount > 0 && isLoading) {
    const rect = selection.getRangeAt(0).getBoundingClientRect();
    cardElement.style.top = `${window.scrollY + rect.bottom + 10}px`;
    cardElement.style.left = `${Math.min(window.scrollX + rect.left, window.innerWidth - 380)}px`;
  }

  cardElement.innerHTML = `
    <div class="ai-explainer-header">
      <span>Explicação da IA</span>
      <button id="ai-explainer-close" title="Fechar">&times;</button>
    </div>
    <div class="ai-explainer-body ${isLoading ? "ai-loading" : ""}">
      ${escapeHtml(text).replace(/\n/g, "<br>")}
    </div>
  `;

  cardElement.style.display = "block";

  document.getElementById("ai-explainer-close").onclick = () => {
    cardElement.style.display = "none";
  };
}

function escapeHtml(str) {
  return str.replace(/[&<>"']/g, (m) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[m]);
}