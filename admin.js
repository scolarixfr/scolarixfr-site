const firebaseConfig = {
    apiKey: "AIzaSyC93Gl0vpSI_2spWQzG1JehIuNngmLCvIc",
    authDomain: "scolarix-f3eaa" + ".firebaseapp.com",
    projectId: "scolarix-f3eaa",
    storageBucket: "scolarix-f3eaa" + ".firebasestorage.app",
    messagingSenderId: "272463666273",
    appId: "1:272463666273:web:18c8f988d994e483361e20"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();
let liste = [];

auth.onAuthStateChanged(user => {
    document.getElementById("loginView").style.display = user ? "none" : "block";
    document.getElementById("dashView").style.display = user ? "block" : "none";
    document.getElementById("btnLogout").style.display = user ? "inline-block" : "none";
    if (user) chargerTableau();
});

document.getElementById("btnLogin").onclick = () => {
    const email = document.getElementById("adminEmail").value;
    const pass = document.getElementById("adminPass").value;
    auth.signInWithEmailAndPassword(email, pass).catch(e => alert("Erreur : " + e.message));
};

document.getElementById("btnLogout").onclick = () => auth.signOut();

function chargerTableau() {
    db.collection("cours").orderBy("date", "desc").get().then(snap => {
        liste = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        document.getElementById("statTotal").innerText = liste.length;
        document.getElementById("statEcole").innerText = liste.filter(c => c.categorie === "ecole").length;
        document.getElementById("statCollege").innerText = liste.filter(c => c.categorie === "college").length;
        document.getElementById("statLycee").innerText = liste.filter(c => c.categorie === "lycee-gt" || c.categorie === "lycee-pro").length;
        afficherLignes();
    });
}

function afficherLignes() {
    const tbody = document.getElementById("adminTableBody");
    const kw = document.getElementById("adminSearch").value.toLowerCase();
    tbody.innerHTML = "";
    liste.filter(c => (c.titre + c.badge).toLowerCase().includes(kw)).forEach(c => {
        const tr = document.createElement("tr");
        const hasPdf = (c.lienpdf && c.lienpdf.startsWith("http")) ? "✅ Oui" : "—";
        tr.innerHTML = `<td><span class="tag tag-${c.categorie}" style="margin:0;">${c.badge}</span></td><td><strong>${c.titre}</strong></td><td>${hasPdf}</td><td style="text-align:right; white-space:nowrap;"><a href="cours.html?id=${c.id}" target="_blank" class="btn-sm" style="background:#f1f5f9; color:#1e293b;">👁️</a> <button class="btn-sm btn-edit" style="background:#facc15;">✏️ Modifier</button> <button class="btn-sm btn-del" style="background:#ef4444; color:white;">🗑️</button></td>`;
        tr.querySelector(".btn-edit").onclick = () => ouvrirEdition(c);
        tr.querySelector(".btn-del").onclick = () => { if (confirm("Supprimer ce cours ?")) db.collection("cours").doc(c.id).delete().then(chargerTableau); };
        tbody.appendChild(tr);
    });
}

document.getElementById("adminSearch").onkeyup = afficherLignes;

document.getElementById("btnNewCours").onclick = () => {
    document.getElementById("modalTitle").innerText = "Publier un nouveau cours";
    document.getElementById("editId").value = "";
    ["cBadge", "cTitre", "cDesc", "cLecon", "cExercices", "cCorriges", "cPdf"].forEach(id => document.getElementById(id).value = "");
    document.getElementById("modalCours").style.display = "flex";
};

function ouvrirEdition(c) {
    document.getElementById("modalTitle").innerText = "Modifier le cours";
    document.getElementById("editId").value = c.id;
    document.getElementById("cCategorie").value = c.categorie;
    document.getElementById("cBadge").value = c.badge;
    document.getElementById("cTitre").value = c.titre;
    document.getElementById("cDesc").value = c.description;
    document.getElementById("cLecon").value = c.lecon;
    document.getElementById("cExercices").value = c.exercices;
    document.getElementById("cCorriges").value = c.corriges;
    document.getElementById("cPdf").value = c.lienpdf || "";
    document.getElementById("modalCours").style.display = "flex";
}

document.getElementById("btnCloseModal").onclick = () => document.getElementById("modalCours").style.display = "none";

document.getElementById("btnSave").onclick = () => {
    const id = document.getElementById("editId").value;
    const data = {
        categorie: document.getElementById("cCategorie").value,
        badge: document.getElementById("cBadge").value,
        titre: document.getElementById("cTitre").value,
        description: document.getElementById("cDesc").value,
        lecon: document.getElementById("cLecon").value,
        exercices: document.getElementById("cExercices").value,
        corriges: document.getElementById("cCorriges").value,
        lienpdf: document.getElementById("cPdf").value,
        date: Date.now()
    };
    if (!data.titre || !data.lecon) return alert("Remplis au moins le titre et la leçon.");
    const req = id ? db.collection("cours").doc(id).update(data) : db.collection("cours").add(data);
    req.then(() => { document.getElementById("modalCours").style.display = "none"; chargerTableau(); }).catch(e => alert("Erreur : " + e.message));
};
