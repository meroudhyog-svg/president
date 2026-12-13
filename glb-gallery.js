(() => {
  const models = [
    { name: "Abandoned school", file: "abandoned_school.glb" },
    { name: "Army soldier", file: "army_soldier_character.glb" },
    { name: "City building set", file: "ccity_building_set_1.glb" },
    { name: "Corvette Stingray", file: "corvette_stingray.glb" },
    { name: "House", file: "house.glb" },
    { name: "HK33 rifle", file: "low-poly_hk33.glb" },
    { name: "Maple lantern house", file: "maple_lantern_house.glb" },
    { name: "Maple tree", file: "maple_tree.glb" },
    { name: "Venom", file: "marvels_spider-man_2_-_venom_-_rigged.glb" },
    { name: "MH-6 Little Bird", file: "mh-6_little_bird_low_poly.glb" },
    { name: "Police dog", file: "police_dog.glb" },
    { name: "Terrorist soldier", file: "terrorist_soldier.glb" },
    { name: "DP-27 / DP-28 machine gun", file: "the_degtyaryov_machine_gun_dp-27dp-28.glb" },
    { name: "Tracen Academy field", file: "umamusume_tracen_academy_school_field.glb" }
  ];

  const style = document.createElement("style");
  style.textContent = `
    #glb-gallery-open {
      position: fixed; right: 18px; bottom: 18px; z-index: 10000;
      border: 1px solid #d5b36c; border-radius: 6px; padding: 11px 15px;
      background: #101725; color: #fff1c8; font: 700 12px/1.2 system-ui, sans-serif;
      letter-spacing: .08em; cursor: pointer; box-shadow: 0 4px 18px #0008;
    }
    #glb-gallery-open:hover { background: #263248; }
    #glb-gallery {
      position: fixed; inset: 0; z-index: 10001; display: grid; place-items: center;
      padding: 20px; background: #050912eF; color: #f3f5f8;
      font: 14px/1.45 system-ui, sans-serif;
    }
    #glb-gallery[hidden] { display: none; }
    #glb-gallery-card {
      width: min(1050px, 100%); max-height: min(760px, 94vh); overflow: auto;
      border: 1px solid #465267; border-radius: 10px; background: #101725;
      box-shadow: 0 18px 70px #000b;
    }
    #glb-gallery-header {
      display: flex; align-items: center; justify-content: space-between;
      gap: 16px; padding: 16px 20px; border-bottom: 1px solid #303b4e;
    }
    #glb-gallery-header h2 { margin: 0; font-size: 18px; }
    #glb-gallery-close {
      border: 1px solid #657187; border-radius: 5px; padding: 7px 12px;
      background: #202b3c; color: white; cursor: pointer;
    }
    #glb-gallery-content {
      display: grid; grid-template-columns: minmax(210px, 280px) 1fr; gap: 18px;
      padding: 18px;
    }
    #glb-gallery-list { display: grid; align-content: start; gap: 8px; }
    .glb-gallery-item {
      width: 100%; text-align: left; border: 1px solid #3a465a; border-radius: 5px;
      padding: 10px 12px; background: #182235; color: #e7ebf2; cursor: pointer;
      font: inherit;
    }
    .glb-gallery-item:hover, .glb-gallery-item[aria-pressed="true"] {
      border-color: #d5b36c; background: #29364b;
    }
    #glb-gallery-actions { display: grid; gap: 8px; margin-top: 14px; }
    .glb-gallery-action {
      width: 100%; border: 1px solid #53627a; border-radius: 5px;
      padding: 10px 12px; background: #202b3c; color: #f3f5f8;
      cursor: pointer; font: 700 12px/1.3 system-ui, sans-serif;
    }
    .glb-gallery-action:hover:not(:disabled) { border-color: #d5b36c; }
    .glb-gallery-action:disabled { cursor: wait; opacity: .6; }
    #glb-gallery-game-status { min-height: 36px; margin: 10px 0 0; color: #c4ccda; font-size: 12px; }
    #glb-gallery-view {
      display: grid; grid-template-rows: minmax(300px, 52vh) auto; gap: 8px;
    }
    #glb-gallery-view model-viewer {
      width: 100%; height: 100%; min-height: 300px; border-radius: 6px;
      background: radial-gradient(ellipse at 50% 40%, #344055, #121a27 75%);
      --poster-color: transparent;
    }
    #glb-gallery-status { min-height: 22px; margin: 0; color: #c4ccda; }
    #glb-gallery-note { margin: 0 0 12px; color: #aab5c6; font-size: 12px; }
    @media (max-width: 650px) {
      #glb-gallery-content { grid-template-columns: 1fr; }
      #glb-gallery-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      #glb-gallery-view { grid-template-rows: minmax(250px, 42vh) auto; }
    }
  `;
  document.head.append(style);

  const openButton = document.createElement("button");
  openButton.id = "glb-gallery-open";
  openButton.type = "button";
  openButton.textContent = "3D MODELS (14)";
  openButton.setAttribute("aria-haspopup", "dialog");

  const gallery = document.createElement("section");
  gallery.id = "glb-gallery";
  gallery.hidden = true;
  gallery.setAttribute("role", "dialog");
  gallery.setAttribute("aria-modal", "true");
  gallery.setAttribute("aria-labelledby", "glb-gallery-title");
  gallery.innerHTML = `
    <div id="glb-gallery-card">
      <header id="glb-gallery-header">
        <h2 id="glb-gallery-title">3D Model Collection</h2>
        <button id="glb-gallery-close" type="button">Return to game</button>
      </header>
      <div id="glb-gallery-content">
        <div>
          <p id="glb-gallery-note">All 14 supplied GLB models are added together after gameplay starts. Buildings, the school and field, house, trees, vehicles, and characters are arranged in separate world areas. Nearby street lamps and vehicles illuminate the roads after dark. The dog uses its included walk/run/bark clips; the soldier's supplied clip is a single pose, so the game adds a procedural rifle-burst motion. Texture sizes and render resolution adapt for performance.</p>
          <nav id="glb-gallery-list" aria-label="Available 3D models"></nav>
          <div id="glb-gallery-actions">
            <button id="glb-gallery-load-all" class="glb-gallery-action" type="button">Load all models now / retry missing models</button>
            <button id="glb-gallery-place" class="glb-gallery-action" type="button" disabled>Place selected model in game</button>
            <button id="glb-gallery-remove" class="glb-gallery-action" type="button">Remove GLB world and placed model</button>
            <button id="glb-gallery-performance" class="glb-gallery-action" type="button" aria-pressed="true">Performance mode: ON</button>
          </div>
          <p id="glb-gallery-game-status" role="status">The full GLB world loads automatically when gameplay begins. Use Play Game.bat to launch locally.</p>
        </div>
        <div id="glb-gallery-view">
          <model-viewer camera-controls auto-rotate shadow-intensity="1"
            exposure="1" interaction-prompt="auto" loading="eager"
            alt="Selected 3D model"></model-viewer>
          <p id="glb-gallery-status" role="status">Select a model to start.</p>
        </div>
      </div>
    </div>
  `;

  document.body.append(openButton, gallery);

  const viewer = gallery.querySelector("model-viewer");
  const status = gallery.querySelector("#glb-gallery-status");
  const gameStatus = gallery.querySelector("#glb-gallery-game-status");
  const list = gallery.querySelector("#glb-gallery-list");
  const closeButton = gallery.querySelector("#glb-gallery-close");
  const placeButton = gallery.querySelector("#glb-gallery-place");
  const loadAllButton = gallery.querySelector("#glb-gallery-load-all");
  const removeButton = gallery.querySelector("#glb-gallery-remove");
  const performanceButton = gallery.querySelector("#glb-gallery-performance");
  let viewerReady;
  let selectedButton;
  let selectedModel;

  function loadViewerLibrary() {
    if (!viewerReady) {
      viewerReady = new Promise((resolve, reject) => {
        const script = document.createElement("script");
        script.type = "module";
        script.src = "https://ajax.googleapis.com/ajax/libs/model-viewer/4.0.0/model-viewer.min.js";
        script.onload = resolve;
        script.onerror = () => reject(new Error("Could not load the 3D model viewer library."));
        document.head.append(script);
      });
    }
    return viewerReady;
  }

  function selectModel(model, button) {
    if (selectedButton) selectedButton.setAttribute("aria-pressed", "false");
    selectedButton = button;
    selectedModel = model;
    selectedButton.setAttribute("aria-pressed", "true");
    placeButton.disabled = false;
    status.textContent = `Loading ${model.name}...`;
    viewer.removeAttribute("src");
    viewer.pause?.();
    loadViewerLibrary().then(() => {
      viewer.src = `./${encodeURIComponent(model.file)}`;
      viewer.alt = model.name;
    }).catch((error) => {
      status.textContent = `${error.message} Check your internet connection and reopen this panel.`;
      console.error(error);
    });
  }

  for (const model of models) {
    const button = document.createElement("button");
    button.className = "glb-gallery-item";
    button.type = "button";
    button.textContent = model.name;
    button.setAttribute("aria-pressed", "false");
    button.addEventListener("click", () => selectModel(model, button));
    list.append(button);
  }

  viewer.addEventListener("load", () => {
    status.textContent = `Previewing ${selectedButton.textContent}.`;
  });
  viewer.addEventListener("error", () => {
    status.textContent = `Could not load ${selectedButton?.textContent ?? "the model"}. Keep the GLB files next to the game and open it with Play Game.bat.`;
  });
  placeButton.addEventListener("click", async () => {
    if (!selectedModel || typeof globalThis.__rtpPlaceGlb !== "function") {
      gameStatus.textContent = "The in-game model loader is unavailable. Restart the game with Play Game.bat.";
      return;
    }
    placeButton.disabled = true;
    gameStatus.textContent = `Loading ${selectedModel.name} into the game...`;
    try {
      await globalThis.__rtpPlaceGlb(selectedModel.file);
      gameStatus.textContent = `${selectedModel.name} is placed near you. Select another model to replace it.`;
    } catch (error) {
      gameStatus.textContent = error.message;
      console.error(error);
    } finally {
      placeButton.disabled = false;
    }
  });
  loadAllButton.addEventListener("click", async () => {
    if (typeof globalThis.__rtpLoadAllGlbs !== "function") {
      gameStatus.textContent = "The world loader is unavailable. Restart the game with Play Game.bat.";
      return;
    }
    loadAllButton.disabled = true;
    gameStatus.textContent = "Loading the complete GLB world...";
    try {
      const result = await globalThis.__rtpLoadAllGlbs();
      gameStatus.textContent = result.failures.length
        ? `Loaded ${result.loaded.length}/${result.total} GLB models. Fix the listed missing files, then retry: ${result.failures.join("; ")}`
        : `Loaded all ${result.loaded.length} GLB models. The dog cycles through walk/run/bark; the soldier uses procedural rifle-burst motion.`;
    } catch (error) {
      gameStatus.textContent = error.message;
      console.error(error);
    } finally {
      loadAllButton.disabled = false;
    }
  });
  removeButton.addEventListener("click", () => {
    if (typeof globalThis.__rtpRemoveGlb === "function") {
      globalThis.__rtpRemoveGlb();
      gameStatus.textContent = "The supplied GLB world and manually placed model were removed.";
    }
  });
  function updatePerformanceButton() {
    const enabled = globalThis.__rtpPerformanceMode !== false;
    const scale = Number.isFinite(globalThis.__rtpRenderScale)
      ? ` (adaptive render scale ${Math.round(globalThis.__rtpRenderScale * 100)}%)`
      : "";
    performanceButton.textContent = `Performance mode: ${enabled ? `ON${scale}` : "OFF"}`;
    performanceButton.setAttribute("aria-pressed", String(enabled));
  }
  updatePerformanceButton();
  performanceButton.addEventListener("click", () => {
    const enabled = globalThis.__rtpPerformanceMode === false;
    if (typeof globalThis.__rtpSetPerformanceMode !== "function") {
      gameStatus.textContent = "Performance settings are unavailable. Restart the game with Play Game.bat.";
      return;
    }
    globalThis.__rtpSetPerformanceMode(enabled);
    updatePerformanceButton();
    gameStatus.textContent = enabled
      ? "Performance mode is on. It starts at full render scale and lowers internal resolution if frame timing drops; the displayed canvas remains full size. 60 FPS depends on your PC."
      : "Performance mode is off. Restore it if the game becomes slow.";
  });
  globalThis.addEventListener("rtp-glb-world-progress", (event) => {
    const detail = event.detail;
    if (detail.status === "loading") {
      gameStatus.textContent = `Loading GLB ${detail.index}/${detail.total}: ${detail.filename}`;
    } else if (detail.status === "complete") {
      gameStatus.textContent = detail.failures.length
        ? `Loaded ${detail.loaded.length}/${detail.total} models. Missing files: ${detail.failures.join("; ")}`
        : `All ${detail.loaded.length} GLB models are in the world. The dog cycles through walk/run/bark; the soldier fires in short procedural bursts.`;
    } else if (detail.status === "error") {
      gameStatus.textContent = detail.message;
    }
  });
  globalThis.addEventListener("rtp-render-scale", updatePerformanceButton);
  openButton.addEventListener("click", () => {
    gallery.hidden = false;
    closeButton.focus();
  });
  closeButton.addEventListener("click", () => {
    gallery.hidden = true;
    viewer.pause?.();
    viewer.removeAttribute("src");
    status.textContent = "Select a model to preview it.";
    openButton.focus();
  });
  gallery.addEventListener("click", (event) => {
    if (event.target === gallery) closeButton.click();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !gallery.hidden) closeButton.click();
  });
})();
