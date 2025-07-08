function loadCSS() {
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.type = "text/css";
  link.href = chrome.runtime.getURL("content/content.css");
  document.head.appendChild(link);
}

function initialize() {
  console.time("🧠 TOPAZ INITIAL: Total Load Time");
  console.log(
    "🧠 TOPAZ INITIAL: Script started, readyState:",
    document.readyState,
  );

  loadCSS();

  const controller = new ExtensionController();

  window.__topazController = controller;

  async function handleInitialExtraction() {
    if (document.readyState !== "complete") {
      console.log("🧠 TOPAZ INITIAL: Waiting for page complete load...");
      window.addEventListener(
        "load",
        () => {
          console.log("🧠 TOPAZ INITIAL: Page fully loaded");
          handleInitialExtraction();
        },
        { once: true },
      );
      return;
    }

    console.time("🧠 TOPAZ INITIAL: Controller Enable Time");
    console.log("🧠 TOPAZ INITIAL: Starting controller.enable()");

    // Enable the extension
    await controller.enable();

    console.timeEnd("🧠 TOPAZ INITIAL: Controller Enable Time");
    console.timeEnd("🧠 TOPAZ INITIAL: Total Load Time");
  }

  // Start when DOM is ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      console.log("🧠 TOPAZ INITIAL: DOM ready, starting extraction");
      handleInitialExtraction();
    });
  } else {
    console.log("🧠 TOPAZ INITIAL: DOM already ready, starting extraction");
    handleInitialExtraction();
  }
}

// Initialize the extension
initialize();
