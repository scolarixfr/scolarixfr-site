const host = "https://" + "www.gstatic." + "com/firebasejs/10.12.0/";
["firebase-app-compat.js", "firebase-firestore-compat.js"].forEach(f => {
    document.write('<script src="' + host + f + '"><\/script>');
});
