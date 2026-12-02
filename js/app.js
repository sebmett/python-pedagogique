
/* =========================================
   PYTHON ACADEMY
   Application principale
========================================= */

let pyodide = null;
let pyodidePromise = null;
let executionEnCours = false;
let exercices = [];

/* =========================================
   1. INITIALISATION
========================================= */

document.addEventListener("DOMContentLoaded", async () => {

    // Menu de navigation
    const menuToggle = document.getElementById("menuToggle");
    const sidebar = document.getElementById("sidebar");

    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("active");
        });
    }

    // Initialisation des exercices
    exercices = Array.from(
        document.querySelectorAll(".exercise-card")
    ).map((card) => ({
        card,
        codeArea: card.querySelector(".python-code"),
        output: card.querySelector(".python-output"),
        runButton: card.querySelector(".run-python"),
        resetButton: card.querySelector(".reset-python"),
        inputContainer: card.querySelector(".python-input-container"),
        inputField: card.querySelector(".python-input"),
        inputPrompt: card.querySelector(".python-input-prompt"),
        inputSubmit: card.querySelector(".python-input-submit"),
        editor: null,
        codeInitial: "",
        inputResolver: null
    }));

    // Initialiser les éditeurs
    await initialiserCodeMirror();

    // Connecter les boutons
    exercices.forEach((exercice) => {
        if (!exercice.codeArea || !exercice.output) return;

        exercice.codeInitial = exercice.codeArea.value;

        exercice.runButton?.addEventListener("click", () => {
            executerPython(exercice);
        });

        exercice.resetButton?.addEventListener("click", () => {
            reinitialiserExercice(exercice);
        });

        exercice.inputSubmit?.addEventListener("click", () => {
            envoyerSaisie(exercice);
        });

        exercice.inputField?.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                envoyerSaisie(exercice);
            }
        });
    });

    // Charger Python
    await chargerPython();
});


/* =========================================
   2. CHARGEMENT DE PYTHON (PYODIDE)
========================================= */

async function chargerPython() {

    exercices.forEach((exercice) => {
        exercice.output.textContent = "Chargement de Python...";
        if (exercice.runButton) {
            exercice.runButton.disabled = true;
        }
    });

    try {

        if (!pyodidePromise) {

            pyodidePromise = (async () => {

                const script = document.createElement("script");

                script.src =
                    "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js";

                document.head.appendChild(script);

                await new Promise((resolve, reject) => {
                    script.onload = resolve;
                    script.onerror = reject;
                });

                return await loadPyodide();

            })();

        }

        pyodide = await pyodidePromise;

        exercices.forEach((exercice) => {
            exercice.output.textContent =
                "Python est prêt ! Tu peux exécuter ton programme.";

            if (exercice.runButton) {
                exercice.runButton.disabled = false;
            }
        });

    } catch (error) {

        exercices.forEach((exercice) => {
            exercice.output.textContent =
                "Impossible de charger Python :\n" + error.message;
        });

        console.error("Erreur de chargement de Python :", error);
    }
}


/* =========================================
   3. INITIALISATION DE CODEMIRROR
========================================= */

async function initialiserCodeMirror() {

    try {

        const [
            { EditorView, keymap, lineNumbers },
            { defaultKeymap, indentWithTab },
            { python },
            { oneDark }
        ] = await Promise.all([
            import("https://esm.sh/@codemirror/view@6"),
            import("https://esm.sh/@codemirror/commands@6"),
            import("https://esm.sh/@codemirror/lang-python@6"),
            import("https://esm.sh/@codemirror/theme-one-dark@6")
        ]);

        exercices.forEach((exercice, index) => {

            if (!exercice.codeArea) return;

            const editorContainer = document.createElement("div");

            editorContainer.className = "code-editor";
            editorContainer.id = "code-editor-" + index;

            exercice.codeArea.parentNode.insertBefore(
                editorContainer,
                exercice.codeArea
            );

            exercice.codeArea.style.display = "none";

            exercice.editor = new EditorView({

                doc: exercice.codeInitial || exercice.codeArea.value,

                extensions: [
                    lineNumbers(),

                    keymap.of([
                        indentWithTab,
                        ...defaultKeymap
                    ]),

                    python(),
                    oneDark,

                    EditorView.theme({
                        "&": {
                            minHeight: "200px",
                            fontSize: "14px"
                        },

                        ".cm-scroller": {
                            fontFamily: "'Fira Code', Consolas, monospace",
                            overflow: "auto"
                        },

                        ".cm-content": {
                            padding: "12px 0"
                        }
                    })
                ],

                parent: editorContainer

            });

        });

    } catch (error) {

        console.error("Erreur CodeMirror :", error);

        exercices.forEach((exercice) => {
            if (exercice.codeArea) {
                exercice.codeArea.style.display = "block";
            }
        });
    }
}


/* =========================================
   4. RÉINITIALISER UN EXERCICE
========================================= */

function reinitialiserExercice(exercice) {

    if (executionEnCours) return;

    if (exercice.editor) {

        exercice.editor.dispatch({
            changes: {
                from: 0,
                to: exercice.editor.state.doc.length,
                insert: exercice.codeInitial
            }
        });

    } else if (exercice.codeArea) {

        exercice.codeArea.value = exercice.codeInitial;

    }

    exercice.output.textContent =
        "Le résultat apparaîtra ici...";

    exercice.inputContainer.hidden = true;
}


/* =========================================
   5. GESTION DE input()
========================================= */

function demanderSaisie(exercice, promptTexte = "") {

    return new Promise((resolve) => {

        exercice.inputResolver = resolve;

        // Afficher le message dans la console
        if (promptTexte) {
            exercice.output.textContent += String(promptTexte);
        }

        exercice.inputPrompt.textContent = "Ta réponse :";
        exercice.inputField.value = "";
        exercice.inputContainer.hidden = false;
        exercice.inputField.focus();

    });
}


function envoyerSaisie(exercice) {

    if (!exercice.inputResolver) return;

    const reponse = exercice.inputField.value;

    // Afficher la réponse dans la console
    exercice.output.textContent += reponse + "\n";

    exercice.inputContainer.hidden = true;

    const resolve = exercice.inputResolver;
    exercice.inputResolver = null;

    resolve(reponse);
}


/* =========================================
   6. EXÉCUTION DU CODE PYTHON
========================================= */

async function executerPython(exercice) {

    if (!pyodide) {
        exercice.output.textContent =
            "Python est encore en cours de chargement.";
        return;
    }

    if (executionEnCours) {
        exercice.output.textContent =
            "Un autre exercice est en cours d'exécution.";
        return;
    }

    executionEnCours = true;

    // Désactiver les boutons pendant l'exécution
    exercices.forEach((item) => {
        if (item.runButton) item.runButton.disabled = true;
    });

    exercice.inputContainer.hidden = true;
    exercice.output.textContent = "";

    const code = exercice.editor
        ? exercice.editor.state.doc.toString()
        : exercice.codeArea.value;

    let resultat = "";

    function afficherResultat(texte) {
        resultat += texte;
        exercice.output.textContent = resultat;
    }

    try {

        // Sortie standard
        pyodide.setStdout({
            batched: (texte) => {
                afficherResultat(texte + "\n");
            }
        });

        // Gestion des erreurs Python
        pyodide.setStderr({
            batched: (texte) => {
                afficherResultat(texte + "\n");
            }
        });

        // Gestion de input()
      // Gestion de input() avec le champ de saisie intégré
pyodide.globals.set(
    "__python_input",
    (promptTexte) => demanderSaisie(exercice, promptTexte)
);

// Transformer input() en appel asynchrone
const codeAsynchrone = code.replace(
    /\binput\s*\(/g,
    "await __python_input("
);

// Exécuter le programme
await pyodide.runPythonAsync(codeAsynchrone);

        if (!resultat) {
            exercice.output.textContent = "(Aucune sortie)";
        }

    } catch (error) {

        exercice.output.textContent +=
            "\nErreur Python :\n" + error.message;

    } finally {

        exercice.inputContainer.hidden = true;
        executionEnCours = false;

        exercices.forEach((item) => {
            if (item.runButton) item.runButton.disabled = false;
        });

    }
}
