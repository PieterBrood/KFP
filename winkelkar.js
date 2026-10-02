function voegToeAanWinkelwagen(naam, prijs, afbeelding) {

    let winkelwagen = JSON.parse(localStorage.getItem("winkelwagen")) || [];

    winkelwagen.push({
        naam: naam,
        prijs: Number(prijs),
        afbeelding: afbeelding
    });

    localStorage.setItem("winkelwagen", JSON.stringify(winkelwagen));

    const melding = document.createElement("div");
    melding.className = "winkelwagen-melding";
    melding.innerHTML = "Product toegevoegd!";
    document.body.appendChild(melding);

    setTimeout(function() {
        melding.remove();
    }, 2000);
}


function toonWinkelwagen() {

    const winkelwagenDiv = document.getElementById("winkelwagen");

    if (!winkelwagenDiv) {
        return;
    }

    const winkelwagen =
        JSON.parse(localStorage.getItem("winkelwagen")) || [];

    winkelwagenDiv.innerHTML = "";

    let totaal = 0;

    if (winkelwagen.length === 0) {

        winkelwagenDiv.innerHTML =
            "<p>Je winkelwagen is leeg.</p>";

        document.getElementById("totaal").textContent =
            "Totaal: €0,00";

        return;
    }

    winkelwagen.forEach(function(product, index) {

        totaal += Number(product.prijs);

        const div = document.createElement("div");

        div.className = "winkelwagen-product";

        div.innerHTML = `
            <img
                src="${product.afbeelding}"
                alt="${product.naam}"
                width="120"
            >

            <div>
                <h3>${product.naam}</h3>

                <p>
                    €${Number(product.prijs).toFixed(2)}
                </p>

                <button onclick="verwijderProduct(${index})">
                    Verwijderen
                </button>
            </div>
        `;

        winkelwagenDiv.appendChild(div);
    });

    document.getElementById("totaal").textContent =
        "Totaal: €" + totaal.toFixed(2);
}


function verwijderProduct(index) {

    let winkelwagen =
        JSON.parse(localStorage.getItem("winkelwagen")) || [];

    winkelwagen.splice(index, 1);

    localStorage.setItem(
        "winkelwagen",
        JSON.stringify(winkelwagen)
    );

    toonWinkelwagen();
}