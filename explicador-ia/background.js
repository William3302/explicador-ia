// === CONFIGURAÇÃO ===
const USE_LOCAL_OLLAMA = false; // Mude para true se quiser rodar localmente com Ollama
const GEMINI_API_KEY = "API_KEY_AQUI"; // Cole sua chave do Google AI Studio
const GEMINI_MODEL = "gemini-3.5-flash-lite"; // Mais rápido para explicações curtas
const OLLAMA_MODEL = "llama3.2"; // Modelo instalado no seu Ollama

// Cria o item no menu de contexto ao instalar ou atualizar a extensão
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "explicar-texto-ia",
    title: "Explicar trecho com IA",
    contexts: ["selection"]
  });
});

// Envia mensagem para a aba; se o content.js não estiver carregado, injeta automaticamente
async function sendMessageSafe(tabId, message) {
  try {
    await chrome.tabs.sendMessage(tabId, message);
  } catch (err) {
    await chrome.scripting.insertCSS({ target: { tabId }, files: ["styles.css"] });
    await chrome.scripting.executeScript({ target: { tabId }, files: ["content.js"] });
    await chrome.tabs.sendMessage(tabId, message);
  }
}

// Escuta o clique no menu de contexto
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId !== "explicar-texto-ia" || !info.selectionText) return;

  // Ignora páginas internas onde o Chrome bloqueia injeção de scripts
  if (!tab.url || tab.url.startsWith("chrome://") || tab.url.startsWith("edge://")) {
    return;
  }

  try {
    await sendMessageSafe(tab.id, { action: "showLoading" });

    const prompt = `Explique o trecho abaixo de forma objetiva, em no máximo 3 frases curtas:\n\n"${info.selectionText}"`;
    const explanation = USE_LOCAL_OLLAMA
      ? await fetchOllama(prompt)
      : await fetchGemini(prompt);

    await sendMessageSafe(tab.id, { action: "showExplanation", text: explanation });
  } catch (error) {
    await sendMessageSafe(tab.id, {
      action: "showExplanation",
      text: `Erro ao consultar a IA: ${error.message}`
    }).catch(() => {});
  }
});

async function fetchGemini(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: 10000,
        temperature: 0.3
      }
    })
  });

  const data = await response.json();

  if (!response.ok) {
    const apiMessage = data.error?.message || `HTTP ${response.status}`;
    throw new Error(apiMessage);
  }

  return data.candidates?.[0]?.content?.parts?.[0]?.text || "Sem resposta da IA.";
}

async function fetchOllama(prompt) {
  const response = await fetch("http://localhost:11434/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false
    })
  });

  if (!response.ok) {
    throw new Error(`HTTP ${response.status} - Verifique se o Ollama está rodando com OLLAMA_ORIGINS="*".`);
  }

  const data = await response.json();
  return data.response || "Sem resposta do Ollama.";
}