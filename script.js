const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

const menuToggle = $(".menu-toggle");
const primaryNav = $("#primary-nav");

menuToggle.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  primaryNav.classList.toggle("is-open", !isOpen);
});

primaryNav.addEventListener("click", (event) => {
  if (event.target.closest("a")) {
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation");
    primaryNav.classList.remove("is-open");
  }
});

const topicDetails = {
  cpu: {
    title: "The CPU",
    description: "The central processing unit fetches an instruction, figures out what it means, and carries it out. It repeats that cycle billions of times a second.",
    fact: "Think of it like a super-fast chef: it follows a recipe one tiny step at a time, coordinating with the rest of the computer."
  },
  ram: {
    title: "RAM",
    description: "Random access memory holds the information your computer is using right now. It is quick to reach, but its contents disappear when the computer turns off.",
    fact: "Like a desk, RAM gives the CPU room to spread out its current work. A bigger desk can hold more things at once."
  },
  binary: {
    title: "Binary",
    description: "At the lowest level, computers represent information with two states: on and off. We write those states as 1 and 0, then combine them to encode numbers, words, images, and sound.",
    fact: "A single 1 or 0 is a bit. Group eight bits together and you have a byte—a tiny container for information."
  },
  storage: {
    title: "Storage",
    description: "Storage keeps information for later. Unlike RAM, it holds onto your files when the computer powers down, using a solid-state drive or a hard disk.",
    fact: "Think of it as a bookshelf: it keeps your things safe and ready, even when you are not using them."
  }
};

const topicDialog = $(".topic-dialog");
$$("[data-topic]").forEach((button) => {
  button.addEventListener("click", () => {
    const details = topicDetails[button.dataset.topic];
    if (!details) return;
    $("#dialog-title").textContent = details.title;
    $(".dialog-copy").textContent = details.description;
    $(".dialog-fact p").textContent = details.fact;
    topicDialog.showModal();
  });
});

const experimentNames = ["cpu", "ram", "binary", "storage", "build"];
const completedExperiments = new Set();

function updateProgress() {
  const completeCount = completedExperiments.size;
  $("#progress-count").textContent = `${completeCount} / ${experimentNames.length} COMPLETE`;
  $("#progress-fill").style.width = `${(completeCount / experimentNames.length) * 100}%`;
  $(".progress-track[role='progressbar']").setAttribute("aria-valuenow", String(completeCount));
}

$$("[data-complete]").forEach((button) => {
  button.addEventListener("click", () => {
    const name = button.dataset.complete;
    const isComplete = completedExperiments.has(name);
    if (isComplete) {
      completedExperiments.delete(name);
    } else {
      completedExperiments.add(name);
    }
    button.classList.toggle("is-complete", !isComplete);
    button.innerHTML = !isComplete
      ? 'Experiment complete <span aria-hidden="true">✓</span>'
      : 'Mark experiment complete <span aria-hidden="true">○</span>';
    button.setAttribute("aria-pressed", String(!isComplete));
    updateProgress();
  });
});

$$(".lab-nav-links a").forEach((link) => {
  link.addEventListener("click", () => {
    menuToggle.setAttribute("aria-expanded", "false");
    primaryNav.classList.remove("is-open");
  });
});

if ("IntersectionObserver" in window) {
  const experimentObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const current = entry.target.id;
      $$(".lab-nav-links a").forEach((link) => {
        const active = link.getAttribute("href") === `#${current}`;
        link.classList.toggle("is-current", active);
        if (active) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-25% 0px -65% 0px" });
  $$(".experiment-section").forEach((section) => experimentObserver.observe(section));
}

// CPU instruction-cycle simulator
const cpuSteps = [
  { title: "01 / INPUT", copy: "The input sends both numbers and your chosen instruction into the computer.", nodes: ["input"], links: [1] },
  { title: "02 / DECODE", copy: "The Control Unit reads the instruction and tells the other parts what to do.", nodes: ["control"], links: [2] },
  { title: "03 / LOAD REGISTERS", copy: "Registers hold the numbers close to the CPU so they are ready to be used.", nodes: ["registers"], links: [2] },
  { title: "04 / CALCULATE", copy: "The Arithmetic Logic Unit follows the instruction and works out the answer.", nodes: ["alu"], links: [3] },
  { title: "05 / STORE RESULT", copy: "The answer is placed in a register so the CPU can pass it along.", nodes: ["registers"], links: [4] },
  { title: "06 / OUTPUT", copy: "The result travels out of the CPU and appears on the screen.", nodes: ["output"], links: [4] }
];
let cpuStage = 0;
let cpuTimer = null;
let cpuData = null;

function formatNumber(number) {
  if (Number.isInteger(number)) return String(number);
  return String(Number(number.toPrecision(10)));
}

function selectedOperation() {
  return {
    add: { label: "ADD", symbol: "+", calculate: (a, b) => a + b },
    subtract: { label: "SUBTRACT", symbol: "−", calculate: (a, b) => a - b },
    multiply: { label: "MULTIPLY", symbol: "×", calculate: (a, b) => a * b }
  }[$("#cpu-operation").value];
}

function prepareCpuRun() {
  const first = Number($("#cpu-first").value);
  const second = Number($("#cpu-second").value);
  if ($("#cpu-first").value.trim() === "" || $("#cpu-second").value.trim() === "" ||
      !Number.isFinite(first) || !Number.isFinite(second)) {
    $("#cpu-stage-copy").textContent = "Enter two valid numbers before starting the instruction cycle.";
    return false;
  }
  const operation = selectedOperation();
  const result = operation.calculate(first, second);
  if (!Number.isFinite(result)) {
    $("#cpu-stage-copy").textContent = "That calculation is too large to display. Try smaller numbers.";
    return false;
  }
  cpuData = { first, second, operation, result: Number(result.toPrecision(10)) };
  $("#cpu-input-value").textContent = `${formatNumber(first)}, ${formatNumber(second)}`;
  $("#cpu-instruction").textContent = `${operation.label} ${formatNumber(first)} ${operation.symbol} ${formatNumber(second)}`;
  $("#cpu-alu-value").textContent = "Calculates";
  $("#cpu-register-result").textContent = "—";
  $("#cpu-output-value").textContent = "Waiting…";
  $("#cpu-result").textContent = "—";
  $("#cpu-challenge-feedback").textContent = "";
  return true;
}

function setCpuStage(stage) {
  cpuStage = stage;
  const step = cpuSteps[stage - 1];
  $$(".cpu-node").forEach((node) => {
    const nodeName = node.dataset.cpuNode;
    const stagesForNode = cpuSteps.reduce((list, item, index) => {
      if (item.nodes.includes(nodeName)) list.push(index + 1);
      return list;
    }, []);
    node.classList.toggle("is-active", step.nodes.includes(nodeName));
    node.classList.toggle("is-done", stagesForNode.some((usedStage) => usedStage < stage));
  });
  $$(".data-link[data-cpu-link]").forEach((link) => {
    const linkNumber = Number(link.dataset.cpuLink);
    link.classList.toggle("is-flowing", step.links.includes(linkNumber));
  });
  $("#cpu-stage-count").textContent = `${step.title} / 06`;
  $("#cpu-stage-copy").textContent = step.copy;
  if (stage === 4) $("#cpu-alu-value").textContent = `${formatNumber(cpuData.result)}`;
  if (stage === 5) $("#cpu-register-result").textContent = formatNumber(cpuData.result);
  if (stage === 6) {
    $("#cpu-result").textContent = formatNumber(cpuData.result);
    $("#cpu-output-value").textContent = formatNumber(cpuData.result);
  }
  $("#cpu-next").disabled = stage >= cpuSteps.length;
  $("#cpu-start").disabled = stage >= cpuSteps.length;
  $("#cpu-pause").disabled = stage >= cpuSteps.length;
}

function advanceCpu() {
  if (cpuStage >= cpuSteps.length) {
    clearInterval(cpuTimer);
    cpuTimer = null;
    return;
  }
  setCpuStage(cpuStage + 1);
  if (cpuStage >= cpuSteps.length) {
    clearInterval(cpuTimer);
    cpuTimer = null;
    $("#cpu-pause").textContent = "Pause Ⅱ";
  }
}

function stopCpuTimer() {
  if (cpuTimer !== null) {
    clearInterval(cpuTimer);
    cpuTimer = null;
  }
}

$("#cpu-start").addEventListener("click", () => {
  if (cpuStage === 0 && !prepareCpuRun()) return;
  if (cpuStage >= cpuSteps.length) return;
  if (cpuTimer !== null) return;
  if (cpuData === null && !prepareCpuRun()) return;
  advanceCpu();
  if (cpuStage < cpuSteps.length) {
    $("#cpu-pause").disabled = false;
    $("#cpu-pause").textContent = "Pause Ⅱ";
    cpuTimer = setInterval(advanceCpu, 1050);
  }
});

$("#cpu-pause").addEventListener("click", () => {
  if (cpuTimer !== null) {
    stopCpuTimer();
    $("#cpu-pause").textContent = "Resume ▶";
    $("#cpu-stage-copy").textContent += " Paused—resume or step through manually.";
  } else if (cpuStage > 0 && cpuStage < cpuSteps.length) {
    $("#cpu-pause").textContent = "Pause Ⅱ";
    cpuTimer = setInterval(advanceCpu, 1050);
  }
});

$("#cpu-next").addEventListener("click", () => {
  stopCpuTimer();
  if (cpuStage === 0 && !prepareCpuRun()) return;
  if (cpuData === null) return;
  advanceCpu();
});

$("#cpu-reset").addEventListener("click", () => {
  stopCpuTimer();
  cpuStage = 0;
  cpuData = null;
  $$(".cpu-node, .data-link").forEach((item) => item.classList.remove("is-active", "is-done", "is-flowing"));
  $("#cpu-stage-count").textContent = "WAITING / 06";
  $("#cpu-stage-copy").textContent = "Set up a calculation, then start the instruction cycle.";
  $("#cpu-input-value").textContent = `${$("#cpu-first").value || 0}, ${$("#cpu-second").value || 0}`;
  $("#cpu-instruction").textContent = "—";
  $("#cpu-register-result").textContent = "—";
  $("#cpu-alu-value").textContent = "Calculates";
  $("#cpu-output-value").textContent = "Waiting…";
  $("#cpu-result").textContent = "—";
  $("#cpu-next").disabled = false;
  $("#cpu-start").disabled = false;
  $("#cpu-pause").disabled = true;
  $("#cpu-pause").textContent = "Pause Ⅱ";
  $("#cpu-challenge-feedback").textContent = "";
});

["cpu-first", "cpu-second", "cpu-operation"].forEach((id) => {
  $(`#${id}`).addEventListener("input", () => {
    if (cpuStage === 0) {
      $("#cpu-input-value").textContent = `${$("#cpu-first").value || 0}, ${$("#cpu-second").value || 0}`;
    }
  });
});

$("#cpu-challenge").addEventListener("click", () => {
  const feedback = $("#cpu-challenge-feedback");
  if (cpuStage < cpuSteps.length) {
    feedback.textContent = "Run the calculation all the way to output first.";
    return;
  }
  feedback.textContent = cpuData.result === 42
    ? "Correct—your CPU produced 42. A perfect little instruction cycle."
    : `The CPU output is ${formatNumber(cpuData.result)}. Try another operation to make 42.`;
});

// RAM address-space simulator
const ramMemory = Array(8).fill(null);
let ramSelected = 0;
let ramLastRead = null;
const ramLocation = $("#ram-location");

for (let index = 0; index < ramMemory.length; index += 1) {
  const option = document.createElement("option");
  option.value = String(index);
  option.textContent = `0x${index.toString(16).padStart(2, "0").toUpperCase()}`;
  ramLocation.append(option);
}

function setRamMessage(message, isError = false) {
  $("#ram-message").textContent = message;
  $("#ram-message").classList.toggle("is-error", isError);
}

function renderRam() {
  const cells = $("#ram-cells");
  cells.replaceChildren();
  ramMemory.forEach((value, index) => {
    const cell = document.createElement("button");
    cell.type = "button";
    cell.className = "ram-cell";
    if (value !== null) cell.classList.add("is-filled");
    if (index === ramSelected) cell.classList.add("is-selected");
    if (ramLastRead === index) cell.classList.add("is-read");
    cell.setAttribute("aria-label", `Address 0x${index.toString(16).padStart(2, "0")}, ${value === null ? "empty" : `contains ${value}`}`);
    cell.innerHTML = `<span class="cell-address">0x${index.toString(16).padStart(2, "0").toUpperCase()}</span>`;
    const valueLabel = document.createElement("span");
    valueLabel.className = "cell-value";
    valueLabel.textContent = value === null ? "— empty —" : value;
    cell.append(valueLabel);
    cell.addEventListener("click", () => {
      ramSelected = index;
      ramLocation.value = String(index);
      ramLastRead = null;
      renderRam();
      setRamMessage(value === null
        ? `Address 0x${index.toString(16).padStart(2, "0").toUpperCase()} is empty. Select data to write here.`
        : `Address 0x${index.toString(16).padStart(2, "0").toUpperCase()} contains “${value}”.`);
    });
    cells.append(cell);
  });
  const used = ramMemory.filter((value) => value !== null).length;
  $("#ram-used").textContent = `${used} / ${ramMemory.length}`;
  $("#ram-available").textContent = `${ramMemory.length - used} slots`;
  $("#ram-fill").style.width = `${(used / ramMemory.length) * 100}%`;
}

function storeRamValue(address, value) {
  const cleanedValue = value.trim();
  if (!cleanedValue) {
    setRamMessage("Type a value before writing it to memory.", true);
    return false;
  }
  ramMemory[address] = cleanedValue;
  ramLastRead = null;
  renderRam();
  setRamMessage(`Stored “${cleanedValue}” at address 0x${address.toString(16).padStart(2, "0").toUpperCase()}.`);
  return true;
}

$("#ram-add").addEventListener("click", () => {
  const address = ramMemory.findIndex((value) => value === null);
  if (address === -1) {
    setRamMessage("All eight memory addresses are full. Change a value or clear a slot first.", true);
    return;
  }
  if (storeRamValue(address, $("#ram-value").value)) {
    ramSelected = address;
    ramLocation.value = String(address);
    renderRam();
  }
});

$("#ram-write").addEventListener("click", () => {
  storeRamValue(ramSelected, $("#ram-value").value);
});

ramLocation.addEventListener("change", () => {
  ramSelected = Number(ramLocation.value);
  ramLastRead = null;
  renderRam();
});

$("#ram-read").addEventListener("click", () => {
  const value = ramMemory[ramSelected];
  if (value === null) {
    ramLastRead = null;
    renderRam();
    setRamMessage(`Address 0x${ramSelected.toString(16).padStart(2, "0").toUpperCase()} is empty.`, true);
    return;
  }
  ramLastRead = ramSelected;
  renderRam();
  setRamMessage(`Read “${value}” from address 0x${ramSelected.toString(16).padStart(2, "0").toUpperCase()}.`);
});

function clearRam(message) {
  ramMemory.fill(null);
  ramSelected = 0;
  ramLastRead = null;
  ramLocation.value = "0";
  renderRam();
  setRamMessage(message);
}

$("#ram-clear").addEventListener("click", () => clearRam("Memory cleared. All eight addresses are available."));
$("#ram-power").addEventListener("click", () => clearRam("Power off simulated. RAM is volatile, so its contents have disappeared."));
$("#ram-challenge").addEventListener("click", () => {
  $("#ram-challenge-feedback").textContent = ramLastRead !== null && ramMemory[ramLastRead] === "NEON-42"
    ? "Challenge complete—you stored NEON-42 and read it back from RAM."
    : "Write NEON-42 to a memory address, select it, and press Read.";
});
renderRam();

// Binary converters, eight switches, and scored practice
const bitButtons = $$(".bit-column button");

function bitStringFromSwitches() {
  return bitButtons.map((button) => button.getAttribute("aria-checked") === "true" ? "1" : "0").join("");
}

function setBinarySwitches(bits) {
  bitButtons.forEach((button, index) => {
    const isOn = bits[index] === "1";
    button.setAttribute("aria-checked", String(isOn));
    button.textContent = isOn ? "1" : "0";
  });
  const decimal = parseInt(bits, 2);
  const activePlaces = bits.split("").flatMap((bit, index) => bit === "1" ? [String(2 ** (7 - index))] : []);
  $("#switch-decimal").textContent = String(decimal);
  $("#byte-equation").textContent = activePlaces.length ? activePlaces.join(" + ") : "0";
  $("#byte-total").textContent = String(decimal);
}

function updateFromDecimal() {
  const value = Number($("#decimal-input").value);
  if ($("#decimal-input").value === "" || !Number.isInteger(value) || value < 0 || value > 255) {
    $("#decimal-output").textContent = "—";
    return;
  }
  const bits = value.toString(2).padStart(8, "0");
  $("#decimal-output").textContent = bits;
  $("#binary-input").value = bits;
  $("#binary-output").textContent = String(value);
  $("#binary-input-hint").textContent = "Try changing one bit.";
  $("#binary-input-hint").classList.remove("is-error");
  setBinarySwitches(bits);
}

function updateFromBinary() {
  const bits = $("#binary-input").value;
  if (!/^[01]{8}$/.test(bits)) {
    $("#binary-output").textContent = "—";
    $("#binary-input-hint").textContent = "Enter exactly eight characters, using only 0 and 1.";
    $("#binary-input-hint").classList.add("is-error");
    return;
  }
  const decimal = parseInt(bits, 2);
  $("#binary-output").textContent = String(decimal);
  $("#decimal-input").value = String(decimal);
  $("#decimal-output").textContent = bits;
  $("#binary-input-hint").textContent = "Valid byte. Flip a bit to see the value change.";
  $("#binary-input-hint").classList.remove("is-error");
  setBinarySwitches(bits);
}

$("#decimal-input").addEventListener("input", updateFromDecimal);
$("#binary-input").addEventListener("input", updateFromBinary);
bitButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const bits = bitStringFromSwitches().split("");
    const index = Number(button.dataset.bit);
    bits[index] = bits[index] === "1" ? "0" : "1";
    const nextBits = bits.join("");
    const decimal = parseInt(nextBits, 2);
    $("#decimal-input").value = String(decimal);
    $("#decimal-output").textContent = nextBits;
    $("#binary-input").value = nextBits;
    $("#binary-output").textContent = String(decimal);
    $("#binary-input-hint").textContent = "Switches, binary, and decimal all show the same byte.";
    $("#binary-input-hint").classList.remove("is-error");
    setBinarySwitches(nextBits);
  });
});
setBinarySwitches("00101010");

const binaryChallenges = [13, 29, 100, 173, 255];
let binaryChallengeIndex = 0;
let binaryScore = 0;
function showBinaryChallenge() {
  const value = binaryChallenges[binaryChallengeIndex % binaryChallenges.length];
  $("#binary-challenge-prompt").textContent = `Turn ${value} into an 8-bit binary number.`;
  $("#binary-answer").value = "";
  $("#binary-answer").placeholder = value.toString(2).padStart(8, "0");
}
$("#binary-check").addEventListener("click", () => {
  const value = binaryChallenges[binaryChallengeIndex % binaryChallenges.length];
  const answer = $("#binary-answer").value.trim();
  const correct = value.toString(2).padStart(8, "0");
  const feedback = $("#binary-feedback");
  if (!/^[01]{8}$/.test(answer)) {
    feedback.textContent = "Enter exactly eight binary digits.";
    return;
  }
  if (answer !== correct) {
    feedback.textContent = `Not quite. ${value} in an 8-bit byte is ${correct}. Try again.`;
    return;
  }
  binaryScore += 1;
  binaryChallengeIndex += 1;
  $("#binary-score").textContent = String(binaryScore);
  feedback.textContent = `Correct! ${value} = ${correct}. Your score is ${binaryScore}.`;
  showBinaryChallenge();
});
showBinaryChallenge();

// Persistent-drive file-size simulator
const driveCapacity = 2048;
const defaultFileSizes = { image: 4, video: 300, document: 1, audio: 8 };
const fileLabels = { image: "Image", video: "Video", document: "Document", audio: "Audio" };
const fileIcons = { image: "IMG", video: "VID", document: "DOC", audio: "AUD" };
const storedFiles = [];
let nextFileId = 1;

function formatStorageSize(sizeInMb) {
  if (sizeInMb >= 1024 * 1024) return `${(sizeInMb / (1024 * 1024)).toFixed(1)} TB`;
  if (sizeInMb >= 1024) {
    const sizeInGb = sizeInMb / 1024;
    return `${Number(sizeInGb.toFixed(2))} GB`;
  }
  return `${Number(sizeInMb.toFixed(2))} MB`;
}

function updateFileSizeOutput() {
  $("#file-size-output").textContent = `${$("#file-size").value} MB`;
}

function renderStoredFiles() {
  const totalUsed = storedFiles.reduce((sum, file) => sum + file.size, 0);
  $("#storage-used").textContent = formatStorageSize(totalUsed);
  $("#storage-available").textContent = formatStorageSize(driveCapacity - totalUsed);
  $("#storage-fill").style.width = `${(totalUsed / driveCapacity) * 100}%`;
  $(".storage-bar[role='progressbar']").setAttribute("aria-valuenow", String(totalUsed));
  $("#file-count").textContent = `${storedFiles.length} ${storedFiles.length === 1 ? "FILE" : "FILES"}`;
  const list = $("#file-list");
  list.replaceChildren();
  if (storedFiles.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty-files";
    empty.textContent = "Your drive is empty. Add a file to begin.";
    list.append(empty);
    return;
  }
  storedFiles.forEach((file) => {
    const row = document.createElement("div");
    row.className = "file-row";
    const icon = document.createElement("span");
    icon.className = "file-icon";
    icon.textContent = fileIcons[file.type];
    const name = document.createElement("span");
    name.className = "file-name";
    name.append(document.createTextNode(file.name));
    const type = document.createElement("small");
    type.className = "file-type-label";
    type.textContent = fileLabels[file.type];
    name.append(type);
    const size = document.createElement("span");
    size.className = "file-size";
    size.textContent = formatStorageSize(file.size);
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "delete-file";
    remove.dataset.deleteFile = String(file.id);
    remove.setAttribute("aria-label", `Delete ${file.name}`);
    remove.textContent = "×";
    row.append(icon, name, size, remove);
    list.append(row);
  });
}

$("#file-type").addEventListener("change", () => {
  $("#file-size").value = String(defaultFileSizes[$("#file-type").value]);
  updateFileSizeOutput();
});
$("#file-size").addEventListener("input", updateFileSizeOutput);
$("#add-file").addEventListener("click", () => {
  const type = $("#file-type").value;
  const size = Number($("#file-size").value);
  const nameInput = $("#file-name");
  const name = nameInput.value.trim() || `${fileLabels[type].toLowerCase()}-${nextFileId}`;
  const message = $("#storage-message");
  if (!Number.isFinite(size) || size <= 0) {
    message.textContent = "Choose a file size greater than zero.";
    message.classList.add("is-error");
    return;
  }
  const currentUsage = storedFiles.reduce((sum, file) => sum + file.size, 0);
  if (currentUsage + size > driveCapacity) {
    message.textContent = "That file will not fit. Delete a file or choose a smaller size first.";
    message.classList.add("is-error");
    return;
  }
  storedFiles.push({ id: nextFileId, name, type, size });
  nextFileId += 1;
  nameInput.value = "";
  message.textContent = `${name} (${formatStorageSize(size)}) saved to the drive.`;
  message.classList.remove("is-error");
  renderStoredFiles();
});
$("#file-list").addEventListener("click", (event) => {
  const removeButton = event.target.closest("[data-delete-file]");
  if (!removeButton) return;
  const index = storedFiles.findIndex((file) => file.id === Number(removeButton.dataset.deleteFile));
  if (index === -1) return;
  const [removed] = storedFiles.splice(index, 1);
  $("#storage-message").textContent = `${removed.name} deleted. ${formatStorageSize(removed.size)} is available again.`;
  $("#storage-message").classList.remove("is-error");
  renderStoredFiles();
});
$("#storage-challenge").addEventListener("click", () => {
  const hasVideo = storedFiles.some((file) => file.type === "video" && file.size === 300);
  const hasImage = storedFiles.some((file) => file.type === "image" && file.size === 4);
  $("#storage-challenge-feedback").textContent = hasVideo && hasImage
    ? `Nice work. ${formatStorageSize(driveCapacity - storedFiles.reduce((sum, file) => sum + file.size, 0))} remains after those files.`
    : "Add a 300 MB video and a 4 MB image. The size slider can set each file.";
});
updateFileSizeOutput();
renderStoredFiles();

// Component matching challenge
const componentAnswers = {
  cpu: { good: ["cpu-good", "cpu-good2"], role: "processes instructions and calculations" },
  ram: { good: ["ram-good", "ram-good2"], role: "holds the active work temporarily" },
  storage: { good: ["storage-good", "storage-good2"], role: "keeps files after power is off" },
  input: { good: ["input-good", "input-good2"], role: "sends information and commands in" },
  output: { good: ["output-good", "output-good2"], role: "shows or plays the computer’s result" }
};

function updateBuildChecklist() {
  $$("[data-component]").forEach((select) => {
    const definition = componentAnswers[select.dataset.component];
    const correct = definition.good.includes(select.value);
    const slot = select.closest(".build-slot");
    slot.classList.toggle("is-correct", correct);
    slot.classList.toggle("is-wrong", Boolean(select.value) && !correct);
    const checklistItem = $(`[data-check="${select.dataset.component}"]`);
    checklistItem.classList.toggle("is-ready", correct);
  });
}

$$("[data-component]").forEach((select) => select.addEventListener("change", updateBuildChecklist));

$("#assemble-computer").addEventListener("click", () => {
  const selections = $$("[data-component]");
  const missing = selections.filter((select) => !select.value);
  const incorrect = selections.filter((select) => {
    const definition = componentAnswers[select.dataset.component];
    return select.value && !definition.good.includes(select.value);
  });
  const result = $("#build-result");
  const status = $("#build-status");
  result.replaceChildren();
  result.classList.remove("is-success", "is-error");
  if (missing.length || incorrect.length) {
    status.textContent = "SYSTEM CHECK REQUIRED";
    result.classList.add("is-error");
    const message = document.createElement("p");
    const issues = [];
    if (missing.length) issues.push(`Choose a component for ${missing.map((select) => select.dataset.component).join(", ")}.`);
    if (incorrect.length) issues.push("Some selected parts do not do the job listed in their slot.");
    message.textContent = issues.join(" ");
    result.append(message);
  } else {
    status.textContent = "SYSTEM ONLINE";
    result.classList.add("is-success");
    const message = document.createElement("p");
    message.textContent = "Boot successful. Your computer can receive, process, remember, and share information:";
    const roles = document.createElement("ul");
    roles.className = "build-role-list";
    selections.forEach((select) => {
      const item = document.createElement("li");
      const selectedLabel = select.options[select.selectedIndex].textContent;
      item.textContent = `${selectedLabel} ${componentAnswers[select.dataset.component].role}.`;
      roles.append(item);
    });
    result.append(message, roles);
  }
  updateBuildChecklist();
});

// Final five-question knowledge check
const quizQuestions = [
    {
      question: "Which CPU component performs arithmetic such as 6 × 7?",
      options: ["The Control Unit", "The Arithmetic Logic Unit (ALU)", "RAM", "The storage drive"],
      correctIndex: 1,
      explanation: "The ALU handles arithmetic and logical operations. The Control Unit coordinates the instruction cycle."
    },
    {
      question: "What normally happens to the information in RAM when a computer powers off?",
      options: ["It is saved forever in RAM.", "It moves automatically to the CPU.", "It is lost because RAM is temporary working memory.", "It becomes a permanent file."],
      correctIndex: 2,
      explanation: "RAM is volatile memory: it is fast workspace for active tasks, and its contents normally disappear when power is removed."
    },
    {
      question: "What decimal number does the 8-bit binary value 00001010 represent?",
      options: ["10", "8", "12", "2"],
      correctIndex: 0,
      explanation: "The on bits are in the 8 and 2 places. Add them together: 8 + 2 = 10."
    },
    {
      question: "On the same drive, which file uses more space: a 300 MB video or a 4 MB image?",
      options: ["The 300 MB video", "The 4 MB image", "They use the same space", "Neither uses storage space"],
      correctIndex: 0,
      explanation: "A 300 MB video uses much more space than a 4 MB image. File size tells you how much storage a file occupies."
    },
    {
      question: "What is a keyboard's role in a computer?",
      options: ["It permanently stores files.", "It calculates instructions for the CPU.", "It sends input—like letters and commands—into the computer.", "It displays the computer's results."],
      correctIndex: 2,
      explanation: "A keyboard is an input device. It sends information and commands to the computer; a screen is an output device."
    }
];

const quizOptions = $$("[data-quiz-option]");
let quizIndex = 0;
let quizScore = 0;
let quizAnswered = false;

function renderQuizQuestion() {
  const question = quizQuestions[quizIndex];
  $("#quiz-question-panel").hidden = false;
  $("#quiz-result").hidden = true;
  $("#quiz-question-text").textContent = question.question;
  $("#quiz-progress-label").textContent = `QUESTION ${quizIndex + 1} OF ${quizQuestions.length}`;
  $("#quiz-progress-count").textContent = `${quizIndex} ANSWERED`;
  $("#quiz-progress-fill").style.width = `${(quizIndex / quizQuestions.length) * 100}%`;
  $(".quiz-progress-track").setAttribute("aria-valuenow", String(quizIndex));
  $("#quiz-feedback").textContent = "";
  $("#quiz-feedback").className = "quiz-feedback";
  $(".quiz-instruction").textContent = "Choose one answer to continue.";
  $("#quiz-next").textContent = quizIndex === quizQuestions.length - 1 ? "See Final Score" : "Next Question";
  $("#quiz-next").disabled = true;
  quizAnswered = false;

  quizOptions.forEach((button, index) => {
    button.disabled = false;
    button.classList.remove("is-correct", "is-incorrect");
    button.setAttribute("aria-pressed", "false");
    button.querySelector(".option-copy").textContent = question.options[index];
    button.querySelector(".option-state").textContent = "";
  });
}

function finishQuiz() {
  $("#quiz-question-panel").hidden = true;
  $("#quiz-progress-label").textContent = "QUIZ COMPLETE";
  $("#quiz-progress-count").textContent = `${quizQuestions.length} ANSWERED`;
  $("#quiz-progress-fill").style.width = "100%";
  $(".quiz-progress-track").setAttribute("aria-valuenow", String(quizQuestions.length));
  $("#quiz-result-score").textContent = `${quizScore} / ${quizQuestions.length} correct`;
  $("#quiz-percentage").textContent = `${Math.round((quizScore / quizQuestions.length) * 100)}%`;

  let message;
  if (quizScore === quizQuestions.length) {
    message = "Outstanding—you can see the clever teamwork happening inside a computer.";
  } else if (quizScore >= 4) {
    message = "Excellent work. You have a strong grasp of the parts and how they work together.";
  } else if (quizScore >= 3) {
    message = "A solid foundation. Keep exploring the experiments to connect the remaining ideas.";
  } else {
    message = "Every great computer scientist starts with questions. Revisit the experiments and give it another go.";
  }
  $("#quiz-result-message").textContent = message;
  $("#quiz-result").hidden = false;
}

quizOptions.forEach((button) => {
  button.addEventListener("click", () => {
    if (quizAnswered) return;
    quizAnswered = true;

    const question = quizQuestions[quizIndex];
    const selectedIndex = quizOptions.indexOf(button);
    const isCorrect = selectedIndex === question.correctIndex;
    if (isCorrect) quizScore += 1;
    $("#quiz-score").textContent = String(quizScore);

    quizOptions.forEach((option, index) => {
      option.disabled = true;
      option.setAttribute("aria-pressed", String(index === selectedIndex));
      if (index === question.correctIndex) {
        option.classList.add("is-correct");
        option.querySelector(".option-state").textContent = "✓";
      } else if (index === selectedIndex) {
        option.classList.add("is-incorrect");
        option.querySelector(".option-state").textContent = "×";
      }
    });

    const feedback = $("#quiz-feedback");
    feedback.classList.add(isCorrect ? "is-correct" : "is-incorrect");
    feedback.textContent = `${isCorrect ? "Correct." : "Not quite."} ${question.explanation}`;
    $("#quiz-progress-count").textContent = `${quizIndex + 1} ANSWERED`;
    $("#quiz-progress-fill").style.width = `${((quizIndex + 1) / quizQuestions.length) * 100}%`;
    $(".quiz-progress-track").setAttribute("aria-valuenow", String(quizIndex + 1));
    $(".quiz-instruction").textContent = "Answer saved. Continue when you're ready.";
    $("#quiz-next").disabled = false;
  });
});

$("#quiz-next").addEventListener("click", () => {
  if (!quizAnswered) return;
  if (quizIndex === quizQuestions.length - 1) {
    finishQuiz();
    return;
  }
  quizIndex += 1;
  renderQuizQuestion();
});

$("#quiz-restart").addEventListener("click", () => {
  quizIndex = 0;
  quizScore = 0;
  $("#quiz-score").textContent = "0";
  renderQuizQuestion();
});

renderQuizQuestion();

$("#reset-build").addEventListener("click", () => {
  $$("[data-component]").forEach((select) => { select.value = ""; });
  updateBuildChecklist();
  $("#build-status").textContent = "AWAITING COMPONENTS";
  $("#build-result").classList.remove("is-success", "is-error");
  $("#build-result").textContent = "Choose a part for every slot, then power on your build.";
});

updateBuildChecklist();
