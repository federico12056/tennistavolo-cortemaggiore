/* ==================================================
   HOMEPAGE: ULTIMI RISULTATI E PROSSIME PARTITE
   Legge i file JSON di tutti i campionati e mostra
   le partite più recenti e quelle in programma.
================================================== */

(async function () {

    const sezione = document.querySelector(".home-partite");

    if (!sezione || !window.TTPartite) return;

    const listaRisultati = sezione.querySelector("[data-elenco='risultati']");
    const listaProssime = sezione.querySelector("[data-elenco='prossime']");
    const QUANTE = 4;

    const codici = Object.keys(TTPartite.CAMPIONATI);

    const esiti = await Promise.allSettled(
        codici.map(codice => TTPartite.carica(codice))
    );

    const tutte = [];

    esiti.forEach(function (esitoCaricamento, indice) {
        if (esitoCaricamento.status !== "fulfilled") return;

        const codice = codici[indice];
        const campionato = TTPartite.CAMPIONATI[codice];

        esitoCaricamento.value.forEach(function (partita) {
            if (!TTPartite.coinvolge(partita, campionato.squadra)) return;

            const data = TTPartite.leggiData(partita);

            if (!data) return;

            tutte.push({ partita, data, codice, campionato });
        });
    });

    const adesso = new Date();
    const inizioOggi = new Date(adesso.getFullYear(), adesso.getMonth(), adesso.getDate());

    const giocate = tutte
        .filter(voce => TTPartite.punteggio(voce.partita) !== null)
        .sort((a, b) => b.data - a.data)
        .slice(0, QUANTE);

    const prossime = tutte
        .filter(voce => TTPartite.punteggio(voce.partita) === null && voce.data >= inizioOggi)
        .sort((a, b) => a.data - b.data)
        .slice(0, QUANTE);

    function riga(voce, giocata) {
        const { partita, data, codice, campionato } = voce;

        const elemento = document.createElement("li");
        elemento.className = "home-partita";

        const esito = giocata ? TTPartite.esito(partita, campionato.squadra) : "";

        if (esito) elemento.classList.add(esito);

        const link = document.createElement("a");
        link.href = "risultati.html#" + codice;

        const intestazione = document.createElement("span");
        intestazione.className = "home-partita-info";

        const badge = document.createElement("span");
        badge.className = "home-partita-campionato";
        badge.textContent = campionato.nome;

        const quando = document.createElement("span");
        quando.textContent = TTPartite.formattaData(data) +
            (!giocata && partita.ora ? " · ore " + partita.ora : "");

        intestazione.append(badge, quando);

        // Tabellone: una squadra per riga, con i punti a destra.
        const squadre = document.createElement("span");
        squadre.className = "home-partita-squadre";

        const punti = TTPartite.punteggio(partita);

        [
            [partita.casa, punti ? punti[0] : null, punti ? punti[1] : null],
            [partita.trasferta, punti ? punti[1] : null, punti ? punti[0] : null]
        ].forEach(function ([nome, fatti, subiti]) {
            const squadra = document.createElement("span");
            squadra.className = "home-partita-squadra";
            squadra.textContent = nome;

            const valore = document.createElement("span");
            valore.className = "home-partita-punti";
            valore.textContent = fatti === null ? "" : String(fatti);

            if (fatti !== null && fatti > subiti) {
                squadra.classList.add("vincente");
                valore.classList.add("vincente");
            }

            squadre.append(squadra, valore);
        });

        if (esito) {
            const etichetta = document.createElement("span");
            etichetta.className = "home-partita-esito";
            etichetta.textContent = esito === "vittoria" ? "Vittoria" : "Sconfitta";
            intestazione.appendChild(etichetta);
        }

        link.append(intestazione, squadre);
        elemento.appendChild(link);

        return elemento;
    }

    function riempi(lista, voci, giocata, messaggioVuoto) {
        lista.innerHTML = "";

        if (voci.length === 0) {
            const vuoto = document.createElement("li");
            vuoto.className = "home-partita-vuota";
            vuoto.textContent = messaggioVuoto;
            lista.appendChild(vuoto);
            return;
        }

        voci.forEach(voce => lista.appendChild(riga(voce, giocata)));
    }

    if (tutte.length === 0) {
        sezione.hidden = true;
        return;
    }

    riempi(listaRisultati, giocate, true, "Nessun risultato ancora disponibile.");
    riempi(listaProssime, prossime, false, "Nessuna partita in programma al momento.");

})();
