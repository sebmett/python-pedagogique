let pythonEditor = null;
let codeInitial = "";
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
    const code = pythonEditor
    ? pythonEditor.state.doc.toString()
    : document.getElementById("python-code").value;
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


async function initialiserEditeurPython() {
    const runButton = document.getElementById("run-python");
    const resetButton = document.getElementById("reset-python");
    const codeArea = document.getElementById("python-code");

    if (!runButton || !codeArea) return;

    codeInitial = codeArea.value;

    try {
        // Chargement de CodeMirror
        const { basicSetup, EditorView } =
            await import("https://esm.sh/codemirror");

        const { python } =
            await import("https://esm.sh/@codemirror/lang-python");

        const { oneDark } =
            await import("https://esm.sh/@codemirror/theme-one-dark");

        // Création de la zone d'édition
        const editorContainer = document.createElement("div");
        editorContainer.id = "code-editor";

        codeArea.parentNode.insertBefore(
            editorContainer,
            codeArea
        );

        codeArea.style.display = "none";

        pythonEditor = new EditorView({
            doc: codeInitial,
            extensions: [
                basicSetup,
                python(),
                oneDark,
                EditorView.theme({
                    "&": {
                        minHeight: "200px",
                        fontSize: "14px"
                    },
                    ".cm-scroller": {
                        fontFamily: "'Fira Code', Consolas, monospace"
                    }
                })
            ],
            parent: editorContainer
        });

    } catch (error) {
        console.error("Erreur CodeMirror :", error);
        codeArea.style.display = "block";
    }

    runButton.addEventListener("click", executerPython);

    if (resetButton) {
        resetButton.addEventListener("click", () => {
            if (pythonEditor) {
                pythonEditor.dispatch({
                    changes: {
                        from: 0,
                        to: pythonEditor.state.doc.length,
                        insert: codeInitial
                    }
                });
            } else {
                codeArea.value = codeInitial;
            }

            document.getElementById("python-output").textContent =
                "Le résultat apparaîtra ici...";
        });
    }

    chargerPython();
}

document.addEventListener(
    "DOMContentLoaded",
    initialiserEditeurPython
);

document.addEventListener("DOMContentLoaded", initialiserEditeurPython);
