const menuButton = document.querySelector(".menu-toggle");
const navigation = document.querySelector("#primary-nav");

if (menuButton && navigation) {
  menuButton.addEventListener("click", () => {
    const isOpen = menuButton.getAttribute("aria-expanded") === "true";
    menuButton.setAttribute("aria-expanded", String(!isOpen));
    menuButton.setAttribute("aria-label", isOpen ? "Ouvrir le menu" : "Fermer le menu");
    navigation.classList.toggle("open", !isOpen);
  });

  navigation.querySelectorAll("a").forEach((link) => {
    link.addEventListener("click", () => {
      menuButton.setAttribute("aria-expanded", "false");
      menuButton.setAttribute("aria-label", "Ouvrir le menu");
      navigation.classList.remove("open");
    });
  });
}

const year = document.querySelector("#year");
if (year) year.textContent = String(new Date().getFullYear());

const contactForm = document.querySelector("#contact-form");
if (contactForm) {
  const status = document.querySelector("#contact-status");
  const submit = contactForm.querySelector('button[type="submit"]');

  contactForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!contactForm.reportValidity()) return;

    submit.disabled = true;
    submit.textContent = "Envoi en cours…";
    status.textContent = "Votre message est en cours de transmission.";

    const payload = Object.fromEntries(new FormData(contactForm).entries());
    payload.consent = document.querySelector("#contact-consent").checked;

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(payload)
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.error || "L’envoi n’est pas disponible pour le moment.");
      contactForm.reset();
      status.textContent = "Merci ! Votre message a bien été transmis à Novaryx.";
    } catch (error) {
      status.textContent = error.message || "Une erreur est survenue. Réessayez plus tard.";
    } finally {
      submit.disabled = false;
      submit.innerHTML = 'Envoyer le message <span aria-hidden="true">↗</span>';
    }
  });
}