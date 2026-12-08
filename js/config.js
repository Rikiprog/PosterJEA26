/* =========================================================
   CONFIGURATION – modifie ici tes informations (section
   « Qui a développé cette application ? ») et les réglages
   de l'affiche. Aucun autre fichier à toucher.
   ========================================================= */
window.CONFIG = {

  /* ---- Tes informations ---- */
  dev: {
    name: "Rikidi Hassan",
    role: "Développeur · Graphiste · Étudiant en L3 STG",
    bio:  "Passionné de technologie et de design, je crée des applications web et des visuels pour valoriser les initiatives de notre faculté.",
    // Laisse "" pour afficher tes initiales, ou mets le chemin d'une photo, ex : "assets/moi.jpg"
    photo: "",
    // Supprime ou ajoute des lignes ("icon" = nom d'une icône Bootstrap Icons, ex : bi-facebook, bi-instagram, bi-linkedin, bi-github). "href" peut être tel:, mailto:, https://...
    links: [
      { icon: "bi-telephone-fill", label: "Téléphone", text: "+237 6XX XX XX XX",   href: "tel:+2376XXXXXXXX" },
      { icon: "bi-envelope-fill", label: "Email", text: "ton.email@gmail.com", href: "mailto:ton.email@gmail.com" },
      { icon: "bi-whatsapp", label: "WhatsApp", text: "Discuter sur WhatsApp", href: "https://wa.me/2376XXXXXXXX" },
      { icon: "bi-globe2", label: "Portfolio", text: "Voir mes réalisations", href: "https://" }
    ]
  },

  /* ---- Zone photo (en pixels de l'image modèle 2000×2000) ---- */
  photoBox: { x: 1212, y: 456, w: 715, h: 767, radius: 52 },

  /* ---- Zone du nom (la pastille rouge) ---- */
  nameBox: { cx: 1563, cy: 1328, maxW: 590, maxH: 140 },

  /* ---- Nom du fichier téléchargé ---- */
  fileName: "je-serai-la-journees-excellence-FSEG"
};
