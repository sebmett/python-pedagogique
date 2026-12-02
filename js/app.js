
const menuToggle = document.querySelector("#menuToggle");
const sidebar = document.querySelector("#sidebar");

if (menuToggle && sidebar) {
    menuToggle.addEventListener("click", () => {
        sidebar.classList.toggle("open");
    });

    sidebar.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => {
            sidebar.classList.remove("open");
        });
    });
}

document.querySelectorAll(".nav-link").forEach(link => {
    link.addEventListener("click", () => {
        document.querySelectorAll(".nav-link")
            .forEach(item => item.classList.remove("active"));

        link.classList.add("active");
    });
});

// ========================================
// EXECUTION PYTHON AVEC PYODIDE
// ========================================

let pyodide = null;

async function chargerPython() {
    const output = document.getElementById("python-output");
    const runButton = document.getElementById("run-python");

    output.textContent = "Chargement de Python...";

    runButton.disabled = true;

    try {
        const script = document.createElement("script");
        script.src = "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js";

        document.head.appendChild(script);

        await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
        });

        pyodide = await loadPyodide();

        output.textContent = "Python est prêt ! Tu peux exécuter ton programme.";
        runButton.disabled = false;

    } catch (error) {
        output.textContent = "Erreur lors du chargement de Python : " + error.message;
    }
}

async function executerPython() {
    const code = document.getElementById("python-code").value;
    const output = document.getElementById("python-output");
    const runButton = document.getElementById("run-python");

    if (!pyodide) {
        output.textContent = "Python est encore en cours de chargement.";
        return;
    }

    runButton.disabled = true;
    output.textContent = "Exécution...";

    try {
        let resultat = "";

        pyodide.setStdout({
            batched: (texte) => {
                resultat += texte + "\n";
            }
        });

        pyodide.setStderr({
            batched: (texte) => {
                resultat += texte + "\n";
            }
        });

        await pyodide.runPythonAsync(code);

        output.textContent = resultat || "(Aucune sortie)";

    } catch (error) {
        output.textContent = "Erreur Python :\n" + error.message;

    } finally {
        runButton.disabled = false;
    }
}

function initialiserEditeurPython() {
    const runButton = document.getElementById("run-python");
    const resetButton = document.getElementById("reset-python");
    const codeArea = document.getElementById("python-code");

    if (!runButton || !codeArea) return;

    runButton.addEventListener("click", executerPython);

    if (resetButton) {
        const codeInitial = codeArea.value;

        resetButton.addEventListener("click", () => {
            codeArea.value = codeInitial;
            document.getElementById("python-output").textContent =
                "Le résultat apparaîtra ici...";
        });
    }

    chargerPython();
}

document.addEventListener("DOMContentLoaded", initialiserEditeurPython);
