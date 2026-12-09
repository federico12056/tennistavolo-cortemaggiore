/* Funzioni comuni a tutte le pagine del sito. */

(function () {

    // Anno corrente nel footer: si aggiorna da solo ogni anno.
    document.querySelectorAll(".anno-corrente").forEach(function (elemento) {
        elemento.textContent = String(new Date().getFullYear());
    });

    // Menu mobile, solo nelle pagine che non lo gestiscono già
    // (lo script viene incluso con l'attributo data-menu).
    const script = document.currentScript;

    if (!script || !script.hasAttribute("data-menu")) return;

    const button = document.querySelector(".mobile-menu-toggle");
    const menu = document.querySelector("#site-menu");

    if (!button || !menu) return;

    button.addEventListener("click", function () {
        const isOpen = menu.classList.toggle("is-open");

        button.setAttribute("aria-expanded", String(isOpen));
        button.querySelector("span").textContent =
            isOpen ? "Chiudi menu" : "Menu";
    });

    menu.querySelectorAll("a").forEach(function (link) {
        link.addEventListener("click", function () {
            menu.classList.remove("is-open");
            button.setAttribute("aria-expanded", "false");
            button.querySelector("span").textContent = "Menu";
        });
    });

})();
