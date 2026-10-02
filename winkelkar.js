function voegToeAanWinkelwagen(naam, prijs, afbeelding) {

    let winkelwagen =
        JSON.parse(localStorage.getItem("winkelwagen")) || [];

    let product = {
        naam: naam,
        prijs: prijs,
        afbeelding: afbeelding
    };

    winkelwagen.push(product);

    localStorage.setItem(
        "winkelwagen",
        JSON.stringify(winkelwagen)
    );

    alert(naam + " is toegevoegd aan de winkelwagen!");
}
