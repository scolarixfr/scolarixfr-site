import { initializeApp } from "https://gstatic.com";
import { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://gstatic.com";
import { getFirestore, collection, getDocs, addDoc, updateDoc, deleteDoc, doc, query, orderBy } from "https://gstatic.com";

const firebaseConfig = {
  apiKey: "AIzaSyC93Gl0vpSI_2spWQzG1JehIuNngmLCvIc",
  authDomain: "https://firebaseapp.com",
  projectId: "scolarix-f3eaa",
  storageBucket: "scolarix-f3eaa.firebasestorage.app",
  messagingSenderId: "272463666273",
  appId: "1:272463666273:web:18c8f988d994e483361e20"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

let tousLesCours = [];
let categorieActive = "tous";
let estAdmin = false;

// 1. Boutons d'interface (FAQ, Modales, Filtres, Menus)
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

// 2. Connexion et déconnexion Admin
onAuthStateChanged(auth, (user) => {
    estAdmin = !!user;
    document.getElementById('btnAdminNav').style.display = estAdmin ? 'inline-block' : 'none';
    document.getElementById('lienConnexionAdmin').style.display = estAdmin ? 'none' : 'inline';
    document.getElementById('lienDeconnexionAdmin').style.display = estAdmin ? 'inline' : 'none';
    afficherCours();
});

document.getElementById('btnDoLogin').addEventListener('click', async () => {
    const email = document.getElementById('adminEmail').value;
    const pass = document.getElementById('adminPass').value;
    try {
        await signInWithEmailAndPassword(auth, email, pass);
        document.getElementById('modalLogin').style.display = 'none';
        alert("✅ Connecté en mode Admin !");
    } catch (err) {
        alert("❌ Erreur Firebase : " + err.message);
    }
});

document.getElementById('lienDeconnexionAdmin').addEventListener('click', async (e) => {
    e.preventDefault();
    await signOut(auth);
    alert("Mode Admin désactivé.");
});

// 3. Ajout, modification et suppression de cours
document.getElementById('btnAdminNav').addEventListener('click', () => {
    document.getElementById('modalCoursTitre').innerText = "Publier un nouveau cours";
    document.getElementById('editCoursId').value = "";
    ['cBadge', 'cTitre', 'cDesc', 'cLecon', 'cExercices', 'cCorriges', 'cPdf'].forEach(id => document.getElementById(id).value = "");
    document.getElementById('modalCours').style.display = 'flex';
});

document.getElementById('btnSaveCours').addEventListener('click', async () => {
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

    try {
        if (id) {
            await updateDoc(doc(db, "cours", id), data);
        } else {
            await addDoc(collection(db, "cours"), data);
        }
        document.getElementById('modalCours').style.display = 'none';
        await chargerCours();
    } catch (err) {
        alert("❌ Erreur Firestore : " + err.message);
    }
});

async function chargerCours() {
    const container = document.getElementById('coursesContainer');
    try {
        const q = query(collection(db, "cours"), orderBy("date", "desc"));
        const snapshot = await getDocs(q);
        tousLesCours = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        afficherCours();
    } catch (err) {
        container.innerHTML = `<p style="grid-column:1/-1; text-align:center; color:#64748b; padding:2rem;">Connectez-vous en Admin en bas de page pour publier votre premier cours.</p>`;
    }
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
            btnDel.onclick = async () => {
                if (confirm("Supprimer ce cours ?")) {
                    await deleteDoc(doc(db, "cours", cours.id));
                    await chargerCours();
                }
            };

            actions.appendChild(btnEdit);
            actions.appendChild(btnDel);
        }

        container.appendChild(card);
    });
}

chargerCours();
