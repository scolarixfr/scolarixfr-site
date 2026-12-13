// 1. BOUTONS D'INTERFACE (Fonctionnent immédiatement, indépendamment de Firebase)
document.querySelectorAll('.faq-item').forEach(item => {
    item.addEventListener('click', () => {
        const ans = item.querySelector('.faq-answer');
        ans.style.display = (ans.style.display === 'block') ? 'none' : 'block';
    });
});

document.getElementById('lienConnexionAdmin').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('modalLogin').style.display = 'flex';
});

document.querySelectorAll('.btn-close-modal').forEach(btn => {
    btn.addEventListener('click', () => {
        document.getElementById('modalLogin').style.display = 'none';
        document.getElementById('modalCours').style.display = 'none';
    });
});

let tousLesCours = [];
let categorieActive = "tous";
let estAdmin = false;

document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
        categorieActive = btn.dataset.filter;
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        afficherCours();
    });
});

document.querySelectorAll('[data-cat]').forEach(el => {
    el.addEventListener('click', () => {
        categorieActive = el.dataset.cat;
        document.getElementById('searchInput').value = el.dataset.kw || "";
        afficherCours();
    });
});

document.getElementById('searchInput').addEventListener('keyup', afficherCours);

// 2. CONNEXION FIREBASE
const firebaseConfig = {
    apiKey: "AIzaSyC93Gl0vpSI_2spWQzG1JehIuNngmLCvIc",
    authDomain: "https://firebaseapp.com",
    projectId: "scolarix-f3eaa",
    storageBucket: "scolarix-f3eaa.firebasestorage.app",
    messagingSenderId: "272463666273",
    appId: "1:272463666273:web:18c8f988d994e483361e20"
};

firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db = firebase.firestore();

auth.onAuthStateChanged((user) => {
    estAdmin = !!user;
    document.getElementById('btnAdminNav').style.display = estAdmin ? 'inline-block' : 'none';
    document.getElementById('lienConnexionAdmin').style.display = estAdmin ? 'none' : 'inline';
    document.getElementById('lienDeconnexionAdmin').style.display = estAdmin ? 'inline' : 'none';
    afficherCours();
});

document.getElementById('btnDoLogin').addEventListener('click', () => {
    const email = document.getElementById('adminEmail').value;
    const pass = document.getElementById('adminPass').value;
    auth.signInWithEmailAndPassword(email, pass)
        .then(() => {
            document.getElementById('modalLogin').style.display = 'none';
            alert("✅ Connecté en mode Admin !");
        })
        .catch((err) => {
            alert("❌ Erreur Firebase : " + err.message);
        });
});

document.getElementById('lienDeconnexionAdmin').addEventListener('click', (e) => {
    e.preventDefault();
    auth.signOut().then(() => alert("Mode Admin désactivé."));
});

// 3. AJOUT, MODIFICATION ET SUPPRESSION DE COURS
document.getElementById('btnAdminNav').addEventListener('click', () => {
    document.getElementById('modalCoursTitre').innerText = "Publier un nouveau cours";
    document.getElementById('editCoursId').value = "";
    ['cBadge', 'cTitre', 'cDesc', 'cLecon', 'cExercices', 'cCorriges', 'cPdf'].forEach(id => document.getElementById(id).value = "");
    document.getElementById('modalCours').style.display = 'flex';
});

document.getElementById('btnSaveCours').addEventListener('click', () => {
    const id = document.getElementById('editCoursId').value;
    const data = {
        categorie: document.getElementById('cCategorie').value,
        badge: document.getElementById('cBadge').value,
        titre: document.getElementById('cTitre').value,
        description: document.getElementById('cDesc').value,
        lecon: document.getElementById('cLecon').value,
        exercices: document.getElementById('cExercices').value,
        corriges: document.getElementById('cCorriges').value,
        lienpdf: document.getElementById('cPdf').value,
        date: Date.now()
    };

    if (!data.titre || !data.lecon) {
        alert("Veuillez remplir au moins le titre et la leçon.");
        return;
    }

    const action = id ? db.collection("cours").doc(id).update(data) : db.collection("cours").add(data);
    action.then(() => {
        document.getElementById('modalCours').style.display = 'none';
        chargerCours();
    }).catch((err) => {
        alert("❌ Erreur Firestore : " + err.message);
    });
});

function chargerCours() {
    const container = document.getElementById('coursesContainer');
    db.collection("cours").orderBy("date", "desc").get()
        .then((snapshot) => {
            tousLesCours = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
            afficherCours();
        })
        .catch((err) => {
            container.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:#64748b; padding:2rem;">Connectez-vous en Admin en bas de page pour publier votre premier cours.</p>`;
        });
}

function afficherCours() {
    const container = document.getElementById('coursesContainer');
    const recherche = document.getElementById('searchInput').value.toLowerCase();
    container.innerHTML = "";

    const filtres = tousLesCours.filter(c => {
        const matchCat = (categorieActive === "tous") || (c.categorie === categorieActive);
        const matchText = (c.titre || "").toLowerCase().includes(recherche) ||
                          (c.badge || "").toLowerCase().includes(recherche) ||
                          (c.description || "").toLowerCase().includes(recherche);
        return matchCat && matchText;
    });

    if (filtres.length === 0) {
        container.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:#64748b; padding:2rem;">Aucun cours publié dans cette catégorie pour le moment.</p>`;
        return;
    }

    filtres.forEach(cours => {
        const card = document.createElement('div');
        card.className = 'course-card';

        const boutonPdf = (cours.lienpdf && cours.lienpdf.startsWith("http"))
            ? `<a href="${cours.lienpdf}" target="_blank" class="btn-sm" style="background:#f1f5f9; color:#0f172a; border:1px solid #cbd5e1;">📄 PDF</a>`
            : "";

        card.innerHTML = `
            <div>
                <span class="tag tag-${cours.categorie}">${cours.badge}</span>
                <h3>${cours.titre}</h3>
                <p style="color:#64748b; font-size:0.95rem; margin-top:0.5rem;">${cours.description}</p>
            </div>
            <div class="card-actions">
                <a href="cours.html?id=${cours.id}" class="btn-sm" style="background:#1d4ed8; color:white; flex:1; text-align:center;">Lire le cours</a>
                ${boutonPdf}
            </div>
        `;

        if (estAdmin) {
            const actions = card.querySelector('.card-actions');
            const btnEdit = document.createElement('button');
            btnEdit.className = 'btn-sm';
            btnEdit.style.cssText = 'background:#f59e0b; color:white;';
            btnEdit.innerText = '✏️';
            btnEdit.onclick = () => {
                document.getElementById('modalCoursTitre').innerText = "Modifier le cours";
                document.getElementById('editCoursId').value = cours.id;
                document.getElementById('cCategorie').value = cours.categorie;
                document.getElementById('cBadge').value = cours.badge;
                document.getElementById('cTitre').value = cours.titre;
                document.getElementById('cDesc').value = cours.description;
                document.getElementById('cLecon').value = cours.lecon;
                document.getElementById('cExercices').value = cours.exercices;
                document.getElementById('cCorriges').value = cours.corriges;
                document.getElementById('cPdf').value = cours.lienpdf || "";
                document.getElementById('modalCours').style.display = 'flex';
            };

            const btnDel = document.createElement('button');
            btnDel.className = 'btn-sm';
            btnDel.style.cssText = 'background:#ef4444; color:white;';
            btnDel.innerText = '🗑️';
            btnDel.onclick = () => {
                if (confirm("Supprimer ce cours ?")) {
                    db.collection("cours").doc(cours.id).delete().then(() => chargerCours());
                }
            };

            actions.appendChild(btnEdit);
            actions.appendChild(btnDel);
        }

        container.appendChild(card);
    });
}

chargerCours();
