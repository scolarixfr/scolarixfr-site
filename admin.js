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
let listeCours = new Array();

document.querySelectorAll(".side-btn").forEach(btn => {
    btn.onclick = () => {
        document.querySelectorAll(".side-btn").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".tab-section").forEach(t => t.classList.remove("active"));
        btn.classList.add("active");
        document.getElementById(btn.dataset.tab).classList.add("active");
    };
});

document.querySelectorAll(".btn-close").forEach(b => {
    b.onclick = () => {
        document.getElementById("modalCours").style.display = "none";
        document.getElementById("modalScript").style.display = "none";
        document.getElementById("modalVisio").style.display = "none";
    };
});

auth.onAuthStateChanged(user => {
    document.getElementById("loginView").style.display = user ? "none" : "block";
    document.getElementById("dashView").style.display = user ? "flex" : "none";
    document.getElementById("btnLogout").style.display = user ? "inline-block" : "none";
    if (user) { chargerCours(); chargerScripts(); chargerVisio(); }
});

document.getElementById("btnLogin").onclick = () => {
    const email = document.getElementById("adminEmail").value;
    const pass = document.getElementById("adminPass").value;
    auth.signInWithEmailAndPassword(email, pass).catch(e => alert("Erreur : " + e.message));
};

document.getElementById("btnLogout").onclick = () => auth.signOut();

function chargerCours() {
    db.collection("cours").orderBy("date", "desc").get().then(snap => {
        listeCours = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        document.getElementById("statTotal").innerText = listeCours.length;
        document.getElementById("statEcole").innerText = listeCours.filter(c => c.categorie === "ecole").length;
        document.getElementById("statCollege").innerText = listeCours.filter(c => c.categorie === "college").length;
        document.getElementById("statLycee").innerText = listeCours.filter(c => c.categorie === "lycee-gt" || c.categorie === "lycee-pro").length;
        afficherCours();
    });
}
function afficherCours() {
    const tbody = document.getElementById("adminTableBody");
    const kw = document.getElementById("adminSearch").value.toLowerCase();
    tbody.innerHTML = "";
    listeCours.filter(c => (c.titre + c.badge).toLowerCase().includes(kw)).forEach(c => {
        const tr = document.createElement("tr");
        const pdf = (c.lienpdf && c.lienpdf.startsWith("http")) ? "✅ Oui" : "—";
        tr.innerHTML = `<td><span class="tag tag-${c.categorie}" style="margin:0;">${c.badge}</span></td><td><strong>${c.titre}</strong></td><td>${pdf}</td><td style="text-align:right; white-space:nowrap;"><a href="cours.html?id=${c.id}" target="_blank" class="btn-sm">👁️</a> <button class="btn-sm btn-edit" style="background:#fef3c7; color:#b45309;">✏️</button> <button class="btn-sm btn-del" style="background:#fee2e2; color:#dc2626;">🗑️</button></td>`;
        tr.querySelector(".btn-edit").onclick = () => {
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
        };
        tr.querySelector(".btn-del").onclick = () => { if (confirm("Supprimer ce cours ?")) db.collection("cours").doc(c.id).delete().then(chargerCours); };
        tbody.appendChild(tr);
    });
}

document.getElementById("adminSearch").onkeyup = afficherCours;
document.getElementById("btnNewCours").onclick = () => {
    document.getElementById("modalTitle").innerText = "Nouveau cours";
    document.getElementById("editId").value = "";
    ["cBadge", "cTitre", "cDesc", "cLecon", "cExercices", "cCorriges", "cPdf"].forEach(id => document.getElementById(id).value = "");
    document.getElementById("modalCours").style.display = "flex";
};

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

    if (!data.titre || !data.lecon) {
        alert("Veuillez remplir au moins le titre et la leçon.");
        return;
    }

    const req = id ? db.collection("cours").doc(id).update(data) : db.collection("cours").add(data);
    req.then(() => {
        document.getElementById("modalCours").style.display = "none";
        alert("✅ Cours publié avec succès !");
        chargerCours();
    }).catch((err) => {
        alert("❌ Erreur Firebase : " + err.message);
    });
};


function chargerScripts() {
    db.collection("scripts").orderBy("date", "desc").get().then(snap => {
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        document.getElementById("statScripts").innerText = docs.length;
        const tbody = document.getElementById("scriptsTableBody");
        tbody.innerHTML = "";
        docs.forEach(s => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td><strong>${s.statut}</strong></td><td>${s.titre}</td><td style="max-width:300px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${s.contenu}</td><td style="text-align:right;"><button class="btn-sm btn-copy" style="background:#eff6ff; color:#1d4ed8;">📋</button> <button class="btn-sm btn-del-s" style="background:#fee2e2; color:#dc2626;">🗑️</button></td>`;
            tr.querySelector(".btn-copy").onclick = () => { navigator.clipboard.writeText(s.contenu); alert("Copié !"); };
            tr.querySelector(".btn-del-s").onclick = () => { if (confirm("Supprimer ?")) db.collection("scripts").doc(s.id).delete().then(chargerScripts); };
            tbody.appendChild(tr);
        });
    });
}

document.getElementById("btnNewScript").onclick = () => { ["sTitre", "sContenu"].forEach(id => document.getElementById(id).value = ""); document.getElementById("modalScript").style.display = "flex"; };
document.getElementById("btnSaveScript").onclick = () => {
    const data = { titre: document.getElementById("sTitre").value, statut: document.getElementById("sStatut").value, contenu: document.getElementById("sContenu").value, date: Date.now() };
    if (!data.titre) return alert("Indique un sujet.");
    db.collection("scripts").add(data).then(() => { document.getElementById("modalScript").style.display = "none"; chargerScripts(); });
};

function chargerVisio() {
    db.collection("visio").orderBy("dateAjout", "desc").get().then(snap => {
        const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        document.getElementById("statVisio").innerText = docs.length;
        const tbody = document.getElementById("visioTableBody");
        tbody.innerHTML = "";
        docs.forEach(v => {
            const tr = document.createElement("tr");
            tr.innerHTML = `<td><strong>${v.date}</strong></td><td>${v.eleve}</td><td>${v.sujet}</td><td>${v.statut}</td><td style="text-align:right;"><button class="btn-sm btn-del-v" style="background:#fee2e2; color:#dc2626;">🗑️</button></td>`;
            tr.querySelector(".btn-del-v").onclick = () => { if (confirm("Supprimer ?")) db.collection("visio").doc(v.id).delete().then(chargerVisio); };
            tbody.appendChild(tr);
        });
    });
}

document.getElementById("btnNewVisio").onclick = () => { ["vDate", "vEleve", "vSujet"].forEach(id => document.getElementById(id).value = ""); document.getElementById("modalVisio").style.display = "flex"; };
document.getElementById("btnSaveVisio").onclick = () => {
    const data = { date: document.getElementById("vDate").value, eleve: document.getElementById("vEleve").value, sujet: document.getElementById("vSujet").value, statut: document.getElementById("vStatut").value, dateAjout: Date.now() };
    if (!data.eleve) return alert("Indique le nom de l'élève.");
    db.collection("visio").add(data).then(() => { document.getElementById("modalVisio").style.display = "none"; chargerVisio(); });
};
