
/* =========================================
   PYTHON PEDAGOGIQUE
   Application principale
========================================= */


/* =========================================
   1. MENU DE NAVIGATION
========================================= */

document.addEventListener("DOMContentLoaded", () => {

    const menuToggle = document.querySelector(".menu-toggle");
    const sidebar = document.querySelector(".sidebar");

    if (menuToggle && sidebar) {
        menuToggle.addEventListener("click", () => {
            sidebar.classList.toggle("active");
        });
    }

    // Initialisation de l'éditeur Python
    initialiserEditeurPython();

});


/* =========================================
   2. VARIABLES PYTHON
========================================= */

let pyodide = null;
let pythonEditor = null;
let codeInitial = "";
let codeArea = null;
let output = null;
let runButton = null;
let inputContainer = null;
let inputField = null;
let inputPrompt = null;
let inputSubmit = null;
let inputResolver = null;

/* =========================================
   3. CHARGEMENT DE PYODIDE
========================================= */

async function chargerPython() {

    output.textContent = "Chargement de Python...";
    runButton.disabled = true;

    try {

        const script = document.createElement("script");

        script.src =
            "https://cdn.jsdelivr.net/pyodide/v0.27.7/full/pyodide.js";

        document.head.appendChild(script);

        await new Promise((resolve, reject) => {
            script.onload = resolve;
            script.onerror = reject;
        });

        pyodide = await loadPyodide();

        output.textContent =
            "Python est prêt ! Tu peux exécuter ton programme.";

        runButton.disabled = false;

    } catch (error) {

        output.textContent =
            "Impossible de charger Python :\n" + error.message;

    }

}


/* =========================================
   4. INITIALISATION DE CODEMIRROR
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

    } catch (error) {

        console.error("Erreur CodeMirror :", error);

        codeArea.style.display = "block";

        output.textContent =
            "L'éditeur avancé n'a pas pu être chargé. " +
            "La zone de texte classique reste disponible.";

    }

}


/* =========================================
   5. INITIALISATION DE L'EXERCICE
========================================= */

async function initialiserEditeurPython() {

    codeArea = document.getElementById("python-code");
    output = document.getElementById("python-output");
    runButton = document.getElementById("run-python");
   inputContainer = document.getElementById("python-input-container");
   inputField = document.getElementById("python-input");
   inputPrompt = document.getElementById("python-input-prompt");
   inputSubmit = document.getElementById("python-input-submit");

if (inputSubmit && inputField) {
    inputSubmit.addEventListener("click", envoyerSaisie);

    inputField.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            envoyerSaisie();
        }
    });
}
    const resetButton = document.getElementById("reset-python");

    // Aucun exercice sur cette page
    if (!codeArea || !output || !runButton) {
        return;
    }

    codeInitial = codeArea.value;

    // Initialiser CodeMirror
    await initialiserCodeMirror();

    // Bouton Exécuter
    runButton.addEventListener("click", executerPython);

    // Bouton Réinitialiser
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

            output.textContent =
                "Le résultat apparaîtra ici...";

        });

    }

    // Charger Python
    await chargerPython();

}


function demanderSaisie() {
    return new Promise((resolve) => {

        inputResolver = resolve;

        inputPrompt.textContent = "Entre ta réponse :";
        inputField.value = "";
        inputContainer.hidden = false;
        inputField.focus();

    });
}
/* =========================================
   6. ENVOYER SAISIE
========================================= */
function envoyerSaisie() {
    if (!inputResolver) return;

    const reponse = inputField.value;

    inputContainer.hidden = true;

    const resolve = inputResolver;
    inputResolver = null;

    resolve(reponse);
}

/* =========================================
   6. EXECUTION DU CODE PYTHON
========================================= */



async function executerPython() {

    if (!pyodide) {
        output.textContent = "Python est encore en cours de chargement.";
        return;
    }

    const code = pythonEditor
        ? pythonEditor.state.doc.toString()
        : codeArea.value;

    runButton.disabled = true;
    inputContainer.hidden = true;
    output.textContent = "";

    let resultat = "";

    try {

        // Sortie standard de Python
        pyodide.setStdout({
            batched: (texte) => {
                resultat += texte + "\n";
                output.textContent = resultat;
            }
        });

        // Gestion des erreurs Python
        pyodide.setStderr({
            batched: (texte) => {
                resultat += texte + "\n";
                output.textContent = resultat;
            }
        });

        // Gestion personnalisée de input()
        pyodide.setStdin({
            stdin: async () => {

                const reponse = await demanderSaisie("");

                resultat += reponse + "\n";
                output.textContent = resultat;

                return reponse;
            }
        });

        // Exécution du programme Python
        await pyodide.runPythonAsync(code);

        if (!resultat) {
            output.textContent = "(Aucune sortie)";
        }

    } catch (error) {

        output.textContent +=
            "\nErreur Python :\n" + error.message;

    } finally {

        inputContainer.hidden = true;
        runButton.disabled = false;

    }
}


