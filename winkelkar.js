function voegToeAanWinkelwagen(naam, prijs, afbeelding) {

    let winkelwagen =
        JSON.parse(localStorage.getItem("winkelwagen")) || [];

    let bestaandProduct = winkelwagen.find(function (product) {
        return product.naam === naam;
    });

    if (bestaandProduct) {

        if (!bestaandProduct.aantal) {
            bestaandProduct.aantal = 1;
        }

        bestaandProduct.aantal++;

    } else {

        winkelwagen.push({
            naam: naam,
            prijs: Number(prijs),
            afbeelding: afbeelding,
            aantal: 1
        });
    }

    localStorage.setItem(
        "winkelwagen",
        JSON.stringify(winkelwagen)
    );




    const melding = document.createElement("div");

    melding.className = "winkelwagen-melding";
    melding.innerHTML = "Product toegevoegd!";

    document.body.appendChild(melding);

    setTimeout(function () {
        melding.remove();
    }, 2000);




    toonWinkelwagen();
}



function toonWinkelwagen() {

    const winkelwagenDiv =
        document.getElementById("winkelwagen");

    if (!winkelwagenDiv) {
        return;
    }


    let winkelwagen =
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




    winkelwagen.forEach(function (product, index) {



        if (!product.aantal) {
            product.aantal = 1;
        }


        let prijs =
            Number(product.prijs);

        let subtotaal =
            prijs * product.aantal;

        totaal += subtotaal;


        const div =
            document.createElement("div");

        div.className =
            "winkelwagen-product";


        div.innerHTML = `
            <img
                src="${product.afbeelding}"
                alt="${product.naam}"
            >

            <div class="winkelwagen-info">

                <h3>${product.naam}</h3>

                <p>
                    €${prijs.toFixed(2)} per stuk
                </p>


                <div class="aantal">

                    <button
                        onclick="veranderAantal(${index}, -1)"
                    >
                        −
                    </button>

                    <span>
                        ${product.aantal}
                    </span>

                    <button
                        onclick="veranderAantal(${index}, 1)"
                    >
                        +
                    </button>

                </div>


                <strong class="product-subtotaal">
                    €${subtotaal.toFixed(2)}
                </strong>


                <br>


                <button
                    onclick="verwijderProduct(${index})"
                >
                    Verwijderen
                </button>

            </div>
        `;


        winkelwagenDiv.appendChild(div);
    });


    localStorage.setItem(
        "winkelwagen",
        JSON.stringify(winkelwagen)
    );




    document.getElementById("totaal").textContent =
        "Totaal: €" + totaal.toFixed(2);
}



function veranderAantal(index, verschil) {

    let winkelwagen =
        JSON.parse(localStorage.getItem("winkelwagen")) || [];


    if (!winkelwagen[index].aantal) {
        winkelwagen[index].aantal = 1;
    }


    winkelwagen[index].aantal += verschil;




    if (winkelwagen[index].aantal <= 0) {

        winkelwagen.splice(index, 1);
    }


    localStorage.setItem(
        "winkelwagen",
        JSON.stringify(winkelwagen)
    );


    toonWinkelwagen();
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



function winkelwagenLeegmaken() {

    localStorage.removeItem("winkelwagen");

    toonWinkelwagen();
}



toonWinkelwagen();