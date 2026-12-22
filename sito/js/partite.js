/* ==================================================
   PARTITE E CAMPIONATI
   Dati e funzioni condivisi tra la home e la pagina risultati.
   I file JSON vengono aggiornati in automatico da GitHub
   (workflow "Aggiorna risultati FITeT").
================================================== */

window.TTPartite = (function () {

    const CAMPIONATI = {
        B2: {
            nome: "Serie B2",
            file: "risultati-b2.json",
            squadra: "TECO-CATTINA CORTEMAGGIORE",
            descrizione: "Campionato nazionale B2 · TECO-CATTINA CORTEMAGGIORE",
            calendario: "https://portale.fitet.org/risultati/campionati/Calendario.asp?CAM=10&ANNO=41"
        },
        C1: {
            nome: "Serie C1",
            file: "risultati-c1.json",
            squadra: "TECO-METE CORTEMAGGIORE",
            descrizione: "Campionato nazionale C1 · TECO-METE CORTEMAGGIORE",
            calendario: "https://portale.fitet.org/risultati/campionati/Calendario.asp?CAM=33&ANNO=41"
        },
        D1: {
            nome: "Serie D1",
            file: "risultati-d1.json",
            squadra: "TECO DEVOTI",
            descrizione: "Campionato regionale D1 · TECO DEVOTI",
            calendario: "https://portale.fitet.org/risultati/campionati/Calendario.asp?CAM=903&ANNO=41"
        },
        D2: {
            nome: "Serie D2",
            file: "risultati-d2.json",
            squadra: "TECO COSTANTINI",
            descrizione: "Campionato regionale D2 · TECO COSTANTINI",
            calendario: "https://portale.fitet.org/risultati/campionati/Calendario.asp?CAM=907&ANNO=41"
        },
        D3A: {
            nome: "Serie D3/A",
            file: "risultati-d3a.json",
            squadra: "TECO",
            descrizione: "Campionato regionale D3/A · TECO",
            calendario: "https://portale.fitet.org/risultati/campionati/Calendario.asp?CAM=913&ANNO=41"
        },
        D3B: {
            nome: "Serie D3/B",
            file: "risultati-d3b.json",
            squadra: "TECO COSTANTINI",
            descrizione: "Campionato regionale D3/B · TECO COSTANTINI",
            calendario: "https://portale.fitet.org/risultati/campionati/Calendario.asp?CAM=914&ANNO=41"
        },
        CF: {
            nome: "Femminile",
            file: "risultati-cf.json",
            squadra: "TECO CATTINA",
            descrizione: "Campionato femminile · TECO CATTINA",
            calendario: "https://portale.fitet.org/risultati/campionati/Calendario.asp?CAM=921&ANNO=41"
        }
    };

    function normalizza(testo) {
        return (testo || "")
            .trim()
            .toUpperCase()
            .replace(/\s+/g, " ");
    }

    // Legge date come "07/11/2026", "* 19/12/2026" o "18/01/2027 *".
    function leggiData(partita) {
        const trovata = (partita.data || "").match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);

        if (!trovata) return null;

        const ora = (partita.ora || "").match(/(\d{1,2})[.:](\d{2})/);

        return new Date(
            Number(trovata[3]),
            Number(trovata[2]) - 1,
            Number(trovata[1]),
            ora ? Number(ora[1]) : 0,
            ora ? Number(ora[2]) : 0
        );
    }

    // Restituisce [punti casa, punti trasferta] oppure null se non giocata.
    function punteggio(partita) {
        const trovato = (partita.risultato || "").match(/(\d+)\s*-\s*(\d+)/);

        return trovato ? [Number(trovato[1]), Number(trovato[2])] : null;
    }

    // Una squadra è nostra se ha il nome indicato oppure se inizia con "TECO":
    // così il sito continua a riconoscerla anche se FITeT cambia il nome
    // dello sponsor (es. D3/B, rinominata da TECO CORTEMAGGIORE a TECO COSTANTINI).
    function eNostra(nome, squadra) {
        const testo = normalizza(nome);

        return (squadra && testo.includes(normalizza(squadra))) ||
            /^TECO\b/.test(testo);
    }

    function coinvolge(partita, squadra) {
        return eNostra(partita.casa, squadra) || eNostra(partita.trasferta, squadra);
    }

    // Nome della nostra squadra come scritto oggi sul portale FITeT.
    function nomeNostra(partite, squadra) {
        for (const partita of partite) {
            if (eNostra(partita.casa, squadra)) return partita.casa.trim().replace(/\s+/g, " ");
            if (eNostra(partita.trasferta, squadra)) return partita.trasferta.trim().replace(/\s+/g, " ");
        }

        return "";
    }

    // "vittoria", "sconfitta" oppure "" dal punto di vista della squadra.
    function esito(partita, squadra) {
        const punti = punteggio(partita);

        if (!punti || punti[0] === punti[1]) return "";

        const inCasa = eNostra(partita.casa, squadra);
        const vinceCasa = punti[0] > punti[1];

        return inCasa === vinceCasa ? "vittoria" : "sconfitta";
    }

    // Scarica un campionato senza usare copie vecchie salvate dal browser.
    async function carica(codice) {
        const risposta = await fetch(CAMPIONATI[codice].file, { cache: "no-cache" });

        if (!risposta.ok) {
            throw new Error("Impossibile caricare " + CAMPIONATI[codice].file);
        }

        return risposta.json();
    }

    // Classifica calcolata dai risultati disponibili.
    function classifica(partite) {
        const squadre = new Map();

        function scheda(nome) {
            const chiave = normalizza(nome);

            if (!squadre.has(chiave)) {
                squadre.set(chiave, {
                    nome: nome.trim().replace(/\s+/g, " "),
                    giocate: 0,
                    vinte: 0,
                    perse: 0,
                    punti: 0,
                    incontriVinti: 0,
                    incontriPersi: 0
                });
            }

            return squadre.get(chiave);
        }

        partite.forEach(function (partita) {
            if (!partita.casa || !partita.trasferta) return;

            const casa = scheda(partita.casa);
            const trasferta = scheda(partita.trasferta);
            const punti = punteggio(partita);

            if (!punti) return;

            casa.giocate++;
            trasferta.giocate++;

            casa.incontriVinti += punti[0];
            casa.incontriPersi += punti[1];
            trasferta.incontriVinti += punti[1];
            trasferta.incontriPersi += punti[0];

            if (punti[0] === punti[1]) return;

            const vincente = punti[0] > punti[1] ? casa : trasferta;
            const perdente = punti[0] > punti[1] ? trasferta : casa;

            vincente.vinte++;
            perdente.perse++;

            // Punti in classifica (formula FITeT): vittoria di misura
            // (es. 4-3) 2 punti alla vincente e 1 alla perdente,
            // altrimenti 3 punti alla vincente e 0 alla perdente.
            if (Math.abs(punti[0] - punti[1]) === 1) {
                vincente.punti += 2;
                perdente.punti += 1;
            } else {
                vincente.punti += 3;
            }
        });

        return Array.from(squadre.values()).sort(function (a, b) {
            return (b.punti - a.punti) ||
                (b.vinte - a.vinte) ||
                (a.perse - b.perse) ||
                ((b.incontriVinti - b.incontriPersi) - (a.incontriVinti - a.incontriPersi)) ||
                (b.incontriVinti - a.incontriVinti) ||
                a.nome.localeCompare(b.nome);
        });
    }

    function formattaData(data) {
        return data.toLocaleDateString("it-IT", {
            weekday: "short",
            day: "numeric",
            month: "short"
        });
    }

    return {
        CAMPIONATI: CAMPIONATI,
        normalizza: normalizza,
        leggiData: leggiData,
        punteggio: punteggio,
        eNostra: eNostra,
        coinvolge: coinvolge,
        nomeNostra: nomeNostra,
        esito: esito,
        carica: carica,
        classifica: classifica,
        formattaData: formattaData
    };

})();
